import { defaultSettings, emptyData } from './data'
import { loadFavicons } from './favicons.svelte'
import type { Data, Item } from './types'

const KEY = 'onetab'
/** Registro de copias de la 4.0 y 4.1 (ya no se usa). */
const OLD_BACKUP_KEY = 'onetabBackup'

export const db: Data = $state(emptyData())

/** 'home' y 'arrange' son de la pestaña; 'settings' y 'fonts', del menú de la extensión. */
export type Screen = 'home' | 'arrange' | 'settings' | 'fonts'

export const ui = $state({
    ready: false,
    screen: 'home' as Screen,
    /** Panel de editar: id del elemento, 'new' para uno nuevo, o null. */
    edit: null as string | null,
    folder: null as string | null,
    /** Centro del icono tocado, para que la carpeta crezca desde él. */
    folderOrigin: null as null | { x: number; y: number },
    /** Menú contextual de la pulsación larga: elemento y rectángulo del icono. */
    contextMenu: null as null | { id: string; x: number; y: number; w: number; h: number },
    /** Panel para elegir un archivo de ajustes (se abre desde el menú de la extensión). */
    importPick: false,
    groupDialog: null as string | null,
    toast: null as null | { text: string; undo: Item[]; id: number },
    importText: null as string | null,
})

let writer = ''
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
        // El importador solo hace falta en la migración de la 1.x: fuera del arranque.
        const { fromLegacy } = await import('./importer')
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
    // Iconos y datos se leen a la vez: una espera menos antes del primer pintado.
    const [, got] = await Promise.all([loadFavicons(), browser.storage.local.get([KEY, OLD_BACKUP_KEY])])
    const stored = got[KEY] as (Partial<Data> & { writer?: string }) | undefined
    if (stored?.version === 2) {
        apply(stored)
        lastJson = JSON.stringify(db)
    } else {
        const migrated = await migrateFromV1()
        if (migrated) {
            apply(migrated)
            saveNow()
        }
    }
    ui.ready = true
    // La 4.0 guardaba versiones anteriores y un registro de copias: si quedan, se borran.
    if (got[OLD_BACKUP_KEY]) void browser.storage.local.remove([OLD_BACKUP_KEY, 'onetabVersions'])

    // Otras pestañas abiertas se actualizan solas cuando cambias algo.
    browser.storage.onChanged.addListener((changes, area) => {
        const change = changes[KEY]
        if (area !== 'local' || !change?.newValue) return
        const value = change.newValue as Data & { writer?: string }
        if (value.writer && value.writer === writer) return
        apply(value)
        lastJson = JSON.stringify(db)
    })
}

function saveNow() {
    writer = `${Date.now()}-${Math.random()}`
    const snapshot = { ...$state.snapshot(db), writer }
    return browser.storage.local.set({ [KEY]: snapshot })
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
