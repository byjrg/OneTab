import { defaultSettings, emptyData } from './data'
import { sanitizeData } from './sanitize'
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
    /** Vuelo al dock (o de vuelta): elemento y rectángulo de origen, para animarlo en inicio. */
    dockFlight: null as null | { id: string; x: number; y: number; w: number },
    /** Panel para elegir un archivo de ajustes (se abre desde el menú de la extensión). */
    importPick: false,
    groupDialog: null as string | null,
    toast: null as null | { text: string; undo?: Item[]; saveError?: boolean; id: number },
    importText: null as string | null,
})

let writer = ''
let timer: ReturnType<typeof setTimeout> | undefined
/** Último estado guardado o recibido: si no cambia, no se vuelve a guardar (evita el ir y venir entre pestañas). */
let lastJson = ''

function apply(data: Partial<Data>) {
    // Lo guardado también se sanea al cargar: si algo se corrompió, se repara
    // con valores sanos en lugar de romper la rejilla.
    const clean = sanitizeData(data)
    db.version = 2
    db.welcomed = clean.welcomed
    db.settings = clean.settings
    db.groups = clean.groups
    db.items = clean.items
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

let pending = false
let toastSeq = 0
let saving: Promise<void> = Promise.resolve()
let saveFailed = false

function saveNow() {
    pending = false
    writer = `${Date.now()}-${Math.random()}`
    const snapshot = { ...$state.snapshot(db), writer }
    // En cola: un guardado nunca adelanta a otro anterior y pisa datos más nuevos.
    const run = async () => {
        try {
            await browser.storage.local.set({ [KEY]: snapshot })
            if (saveFailed) {
                saveFailed = false
                if (ui.toast?.saveError) ui.toast = null
            }
        } catch {
            // Guardar no puede fallar en silencio: se avisa y queda pendiente de reintento.
            pending = true
            if (!saveFailed) {
                saveFailed = true
                ui.toast = { text: 'No se han podido guardar los cambios', saveError: true, id: ++toastSeq }
            }
        }
    }
    saving = saving.then(run, run)
    return saving
}

export function save() {
    pending = true
    clearTimeout(timer)
    timer = setTimeout(saveNow, 250)
}

/** Guarda ya lo que hubiera pendiente, sin esperar al temporizador. */
export function flushSave() {
    if (!pending) return
    clearTimeout(timer)
    void saveNow()
}

/** Guarda automáticamente cualquier cambio en los datos. */
export function autosave() {
    $effect(() => {
        const json = JSON.stringify(db)
        if (!ui.ready || json === lastJson) return
        lastJson = json
        save()
    })
    // Al ocultar o cerrar la página se guarda al momento: el temporizador de
    // 250 ms no debe comerse el último cambio si la pestaña se cierra justo después.
    $effect(() => {
        const onHide = () => {
            if (document.visibilityState === 'hidden') flushSave()
        }
        document.addEventListener('visibilitychange', onHide)
        window.addEventListener('pagehide', flushSave)
        return () => {
            document.removeEventListener('visibilitychange', onHide)
            window.removeEventListener('pagehide', flushSave)
        }
    })
}

export function itemById(id: string | null | undefined): Item | undefined {
    return id ? db.items.find((i) => i.id === id) : undefined
}

export function showToast(text: string) {
    ui.toast = { text, id: ++toastSeq }
}

export function showRemovedToast(title: string, undo: Item[]) {
    ui.toast = { text: `${title} ha sido eliminada`, undo, id: ++toastSeq }
}
