import { defaultSettings, emptyData } from './data'
import { loadFavicons } from './favicons.svelte'
import { fromLegacy } from './importer'
import type { Data, Item } from './types'

const KEY = 'onetab'
/** Versiones anteriores que guardaba la 4.0: se borran al cargar. */
const OLD_VERSIONS_KEY = 'onetabVersions'
/** Cuándo se exportó la última copia a un archivo y cuántos cambios ha habido desde entonces. */
const BACKUP_KEY = 'onetabBackup'

export interface BackupInfo {
    exportedAt?: number
    changes: number
}

export const db: Data = $state(emptyData())

/** 'home' y 'arrange' son de la pestaña; 'settings' y 'fonts', del menú de la extensión. */
export type Screen = 'home' | 'arrange' | 'settings' | 'fonts'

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
    // Una sola lectura: los enlaces y el pequeño registro de copias.
    const got = await browser.storage.local.get([KEY, BACKUP_KEY])
    const stored = got[KEY] as (Partial<Data> & { writer?: string }) | undefined
    const info = got[BACKUP_KEY] as (BackupInfo & { lastVersionAt?: number }) | undefined
    if (info) {
        backup.exportedAt = info.exportedAt
        backup.changes = info.changes ?? 0
    }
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
    // La 4.0 guardaba versiones anteriores; si quedan, se borran (ya con los enlaces en pantalla).
    if (info?.lastVersionAt !== undefined) {
        void browser.storage.local.remove(OLD_VERSIONS_KEY)
        void browser.storage.local.set({ [BACKUP_KEY]: $state.snapshot(backup) })
    }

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
        if (area === 'local' && info) {
            backup.exportedAt = info.exportedAt
            backup.changes = info.changes ?? 0
        }
    })
}

const linksOf = (d: Pick<Data, 'groups' | 'items'>) => JSON.stringify([d.groups, d.items])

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
