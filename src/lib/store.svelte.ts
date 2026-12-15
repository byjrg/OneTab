import { defaultSettings, emptyData } from './data'
import { loadFavicons } from './favicons.svelte'
import { fromLegacy } from './importer'
import type { Data, Item } from './types'

const KEY = 'onetab'
/** Versiones anteriores de los enlaces (copia automática). */
const VERSIONS_KEY = 'onetabVersions'
/** Cuándo se exportó la última copia a un archivo y cuántos cambios ha habido desde entonces. */
const BACKUP_KEY = 'onetabBackup'
const MAX_VERSIONS = 3
/** Como mucho una versión cada 10 minutos: así una tarde ordenando no llena la lista. */
const VERSION_EVERY = 10 * 60 * 1000

export interface Version {
    at: number
    data: Pick<Data, 'groups' | 'items' | 'settings'>
}
export interface BackupInfo {
    exportedAt?: number
    /** Cuándo se guardó la última versión: evita leer la lista de versiones en cada cambio. */
    lastVersionAt?: number
    changes: number
}

export const db: Data = $state(emptyData())

/** 'home' y 'arrange' son de la pestaña; 'settings', 'fonts' y 'versions', del menú de la extensión. */
export type Screen = 'home' | 'arrange' | 'settings' | 'fonts' | 'versions'

export const ui = $state({
    ready: false,
    screen: 'home' as Screen,
    /** Panel de editar: id del elemento, 'new' para uno nuevo, o null. */
    edit: null as string | null,
    folder: null as string | null,
    /** Panel para elegir un archivo de ajustes (se abre desde el menú de la extensión). */
    importPick: false,
    groupDialog: null as string | null,
    toast: null as null | { text: string; undo: Item[]; id: number },
    importText: null as string | null,
})

export const backup: BackupInfo = $state({ changes: 0 })

let writer = ''
/** Lo último que hay guardado: al cambiar algo, esto pasa a ser la versión anterior. */
let saved: Data | null = null
let timer: ReturnType<typeof setTimeout> | undefined
/** Último estado guardado o recibido: si no cambia, no se vuelve a guardar (evita el ir y venir entre pestañas). */
let lastJson = ''

function apply(data: Partial<Data>) {
    const base = emptyData()
    db.version = 2
    db.welcomed = data.welcomed ?? base.welcomed
    // Se quedan solo los ajustes que existen en esta versión (la 3.0 quitó los de la barra inferior).
    const settings = defaultSettings()
    for (const key of Object.keys(settings) as (keyof typeof settings)[]) {
        const value = data.settings?.[key]
        if (value !== undefined) (settings as unknown as Record<string, unknown>)[key] = value
    }
    db.settings = settings
    db.groups = data.groups?.length ? data.groups : base.groups
    db.items = data.items ?? []
}

/** Primera vez con la 2.0: si había enlaces de la 1.x (formato antiguo), se traen. */
async function migrateFromV1(): Promise<Partial<Data> | null> {
    try {
        const sync = await browser.storage.sync.get(null)
        const local = await browser.storage.local.get('syncStorage')
        const source = Object.keys(sync).length ? sync : (local.syncStorage as Record<string, unknown> | undefined)
        if (!source) return null
        const result = fromLegacy(source)
        if (!result.items.length) return null
        return {
            welcomed: true,
            groups: result.groups,
            items: result.items,
            settings: { ...defaultSettings(), ...result.settings },
        }
    } catch {
        return null
    }
}

export async function load(): Promise<void> {
    await loadFavicons()
    // Una sola lectura: los enlaces y el pequeño registro de copias (las versiones no se leen al cargar).
    const got = await browser.storage.local.get([KEY, BACKUP_KEY])
    const stored = got[KEY] as (Partial<Data> & { writer?: string }) | undefined
    const info = got[BACKUP_KEY] as BackupInfo | undefined
    if (info) Object.assign(backup, info)
    if (stored?.version === 2) {
        apply(stored)
        lastJson = JSON.stringify(db)
        saved = $state.snapshot(db) as Data
    } else {
        const migrated = await migrateFromV1()
        if (migrated) {
            apply(migrated)
            saveNow()
        }
    }
    ui.ready = true
    // Ya con los enlaces en pantalla: la primera vez con la copia automática se guarda lo que había
    // como primera versión. Las versiones solo se leen aquí (una vez) y al cambiar algo, nunca al cargar.
    if (saved?.items.length && !backup.lastVersionAt) void keepVersion(saved, true)

    // Otras pestañas abiertas se actualizan solas cuando cambias algo.
    browser.storage.onChanged.addListener((changes, area) => {
        const change = changes[KEY]
        if (area !== 'local' || !change?.newValue) return
        const value = change.newValue as Data & { writer?: string }
        if (value.writer && value.writer === writer) return
        apply(value)
        lastJson = JSON.stringify(db)
        saved = $state.snapshot(db) as Data
    })
    browser.storage.onChanged.addListener((changes, area) => {
        const info = changes[BACKUP_KEY]?.newValue as BackupInfo | undefined
        if (area === 'local' && info) Object.assign(backup, { exportedAt: undefined, ...info })
    })
}

const linksOf = (d: Pick<Data, 'groups' | 'items'>) => JSON.stringify([d.groups, d.items])

async function readVersions(): Promise<Version[]> {
    const list = (await browser.storage.local.get(VERSIONS_KEY))[VERSIONS_KEY]
    return Array.isArray(list) ? (list as Version[]) : []
}

/** Lista de versiones anteriores, de la más reciente a la más antigua. */
export async function listVersions(): Promise<Version[]> {
    return (await readVersions()).slice().reverse()
}

/**
 * Guarda `data` como versión anterior. Sin `force`, solo si los enlaces o los grupos son
 * distintos de la última versión y han pasado 10 minutos desde ella.
 */
async function keepVersion(data: Data, force = false) {
    if (!force && backup.lastVersionAt && Date.now() - backup.lastVersionAt < VERSION_EVERY) return
    const list = await readVersions()
    const last = list.at(-1)
    if (last && linksOf(last.data) === linksOf(data)) return
    if (!force && last && Date.now() - last.at < VERSION_EVERY) return
    const settings = structuredClone(data.settings)
    // Las fuentes descargadas ocupan mucho y no hacen falta para recuperar los enlaces.
    delete settings.font.custom
    list.push({ at: Date.now(), data: { groups: structuredClone(data.groups), items: structuredClone(data.items), settings } })
    backup.lastVersionAt = Date.now()
    await browser.storage.local.set({ [VERSIONS_KEY]: list.slice(-MAX_VERSIONS), [BACKUP_KEY]: $state.snapshot(backup) })
}

/** Vuelve a una versión anterior. Lo que había antes queda guardado como otra versión. */
export async function restoreVersion(version: Version) {
    const current = $state.snapshot(db) as Data
    await keepVersion(current, true)
    const custom = current.settings.font.custom
    const settings = { ...version.data.settings, font: { ...version.data.settings.font } }
    if (custom && settings.font.id === current.settings.font.id) settings.font.custom = custom
    apply({ welcomed: true, groups: version.data.groups, items: version.data.items, settings })
}

/** Antes de importar un archivo se guarda lo que había. */
export async function keepBeforeImport() {
    await keepVersion($state.snapshot(db) as Data, true)
}

/** Apunta que se ha exportado una copia a un archivo. */
export function markExported() {
    backup.exportedAt = Date.now()
    backup.changes = 0
    return browser.storage.local.set({ [BACKUP_KEY]: $state.snapshot(backup) })
}

/** Aviso de copia: solo si nunca se ha exportado o si ha habido bastantes cambios desde la última vez. */
export function backupReminder(): string | null {
    const links = db.items.filter((i) => i.type === 'link').length
    if (links < 5) return null
    if (!backup.exportedAt) return 'Aún no has guardado ninguna copia en un archivo.'
    if (backup.changes >= 15) return `Has hecho ${backup.changes} cambios desde la última copia.`
    return null
}

async function saveNow() {
    writer = `${Date.now()}-${Math.random()}`
    const snapshot = { ...$state.snapshot(db), writer } as Data & { writer: string }
    const before = saved
    saved = snapshot
    await browser.storage.local.set({ [KEY]: snapshot })
    if (before && linksOf(before) !== linksOf(snapshot)) {
        if (before.items.length) await keepVersion(before)
        backup.changes++
        await browser.storage.local.set({ [BACKUP_KEY]: $state.snapshot(backup) })
    }
}

export function save() {
    clearTimeout(timer)
    timer = setTimeout(saveNow, 250)
}

/** Guarda automáticamente cualquier cambio en los datos. */
export function autosave() {
    $effect(() => {
        const json = JSON.stringify(db)
        if (!ui.ready || json === lastJson) return
        lastJson = json
        save()
    })
}

export function itemById(id: string | null | undefined): Item | undefined {
    return id ? db.items.find((i) => i.id === id) : undefined
}

let toastSeq = 0
export function showRemovedToast(title: string, undo: Item[]) {
    ui.toast = { text: `${title} ha sido eliminada`, undo, id: ++toastSeq }
}
