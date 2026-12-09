import { defaultSettings, emptyData } from './data'
import { loadFavicons } from './favicons.svelte'
import { fromBonjourr } from './importer'
import type { Data, Item } from './types'

const KEY = 'onetab'

export const db: Data = $state(emptyData())

export type Screen = 'home' | 'arrange' | 'settings' | 'fonts'

export const ui = $state({
    ready: false,
    screen: 'home' as Screen,
    /** Panel de editar: id del elemento, 'new' para uno nuevo, o null. */
    edit: null as string | null,
    folder: null as string | null,
    weather: false,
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
    db.settings = { ...defaultSettings(), ...(data.settings ?? {}) }
    db.groups = data.groups?.length ? data.groups : base.groups
    db.items = data.items ?? []
}

/** Primera vez con la 2.0: si había enlaces de la 1.x (formato Bonjourr), se traen. */
async function migrateFromV1(): Promise<Partial<Data> | null> {
    try {
        const sync = await browser.storage.sync.get(null)
        const local = await browser.storage.local.get('syncStorage')
        const source = Object.keys(sync).length ? sync : (local.syncStorage as Record<string, unknown> | undefined)
        if (!source) return null
        const result = fromBonjourr(source)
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
    const stored = (await browser.storage.local.get(KEY))[KEY] as (Partial<Data> & { writer?: string }) | undefined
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
