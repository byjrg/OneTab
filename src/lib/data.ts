import type { Data, FolderItem, Group, Item, LinkItem, Settings, Wallpaper } from './types'

export const ACCENTS = [
    { name: 'Azul', short: 'Azul', value: '#2F6BEA' },
    { name: 'Verde azulado', short: 'Verde', value: '#0A7C6E' },
    { name: 'Violeta', short: 'Violeta', value: '#7A4FE0' },
    { name: 'Naranja', short: 'Naranja', value: '#C2410C' },
]

/** Fondos de pantalla: tres paradas por mitad (día y noche; en los sólidos, las tres iguales),
 *  el color de la barra del navegador y el acento que le corresponde en cada mitad. */
export const WALLPAPERS: {
    value: Wallpaper
    name: string
    day: [string, string, string]
    night: [string, string, string]
    barDay: string
    barNight: string
    accentDay: string
    accentNight: string
}[] = [
    // Color suave de día, profundo de noche, como el Clásico de siempre.
    { value: 'clasico', name: 'Clásico', day: ['#D3E0F7', '#D3E0F7', '#D3E0F7'], night: ['#07111F', '#07111F', '#07111F'], barDay: '#ffffff', barNight: '#07111f', accentDay: '#2F6BEA', accentNight: '#5B8DEF' },
    { value: 'arena', name: 'Arena', day: ['#F1E4D0', '#F1E4D0', '#F1E4D0'], night: ['#241A12', '#241A12', '#241A12'], barDay: '#F1E4D0', barNight: '#241A12', accentDay: '#B45309', accentNight: '#F59E0B' },
    { value: 'rosa', name: 'Rosa', day: ['#FBE3EC', '#FBE3EC', '#FBE3EC'], night: ['#2A1420', '#2A1420', '#2A1420'], barDay: '#FBE3EC', barNight: '#2A1420', accentDay: '#C2185B', accentNight: '#F48FB1' },
    { value: 'salvia', name: 'Salvia', day: ['#DDEBD9', '#DDEBD9', '#DDEBD9'], night: ['#12241A', '#12241A', '#12241A'], barDay: '#DDEBD9', barNight: '#12241A', accentDay: '#2E7D32', accentNight: '#81C784' },
    { value: 'lavanda', name: 'Lavanda', day: ['#E4DEF7', '#E4DEF7', '#E4DEF7'], night: ['#1D1833', '#1D1833', '#1D1833'], barDay: '#E4DEF7', barNight: '#1D1833', accentDay: '#6D4AC8', accentNight: '#B39DDB' },
    { value: 'humo', name: 'Humo', day: ['#E5E7EB', '#E5E7EB', '#E5E7EB'], night: ['#15181D', '#15181D', '#15181D'], barDay: '#E5E7EB', barNight: '#15181D', accentDay: '#374151', accentNight: '#9CA3AF' },
    { value: 'periwinkle', name: 'Periwinkle', day: ['#B6C4F6', '#B6C4F6', '#B6C4F6'], night: ['#1B2340', '#1B2340', '#1B2340'], barDay: '#B6C4F6', barNight: '#1B2340', accentDay: '#950314', accentNight: '#FF8A94' },
    { value: 'ignicion', name: 'Ignición', day: ['#F3E9E2', '#F3E9E2', '#F3E9E2'], night: ['#2A1408', '#2A1408', '#2A1408'], barDay: '#F3E9E2', barNight: '#2A1408', accentDay: '#942702', accentNight: '#FF9A5C' },
    { value: 'mantequilla', name: 'Mantequilla', day: ['#FFEFC0', '#FFEFC0', '#FFEFC0'], night: ['#2E2408', '#2E2408', '#2E2408'], barDay: '#FFEFC0', barNight: '#2E2408', accentDay: '#AB1D0B', accentNight: '#FFB35C' },
    { value: 'oliva', name: 'Oliva', day: ['#E6E8D5', '#E6E8D5', '#E6E8D5'], night: ['#20240F', '#20240F', '#20240F'], barDay: '#E6E8D5', barNight: '#20240F', accentDay: '#5B6236', accentNight: '#C4CC8A' },
    { value: 'petroleo', name: 'Petróleo', day: ['#D7E8EA', '#D7E8EA', '#D7E8EA'], night: ['#0B2429', '#0B2429', '#0B2429'], barDay: '#D7E8EA', barNight: '#0B2429', accentDay: '#0E5A63', accentNight: '#5CC8D6' },
    { value: 'ciruela', name: 'Ciruela', day: ['#EFDCE8', '#EFDCE8', '#EFDCE8'], night: ['#2B1220', '#2B1220', '#2B1220'], barDay: '#EFDCE8', barNight: '#2B1220', accentDay: '#7A2E5A', accentNight: '#E58FC0' },
    { value: 'herbes', name: 'Herbes', day: ['#3A5F49', '#3A5F49', '#3A5F49'], night: ['#14241B', '#14241B', '#14241B'], barDay: '#3A5F49', barNight: '#14241B', accentDay: '#2E7D5B', accentNight: '#99C1CC' },
    { value: 'acuatico', name: 'Acuático', day: ['#99C1CC', '#99C1CC', '#99C1CC'], night: ['#16262C', '#16262C', '#16262C'], barDay: '#99C1CC', barNight: '#16262C', accentDay: '#3A5F49', accentNight: '#8FD0B8' },
    { value: 'coral', name: 'Coral', day: ['#FBE0D8', '#FBE0D8', '#FBE0D8'], night: ['#2E1712', '#2E1712', '#2E1712'], barDay: '#FBE0D8', barNight: '#2E1712', accentDay: '#D64550', accentNight: '#FF9A8A' },
]

/** Colores para los iconos de letras. */
export const LETTER_COLORS = ['#2F6BEA', '#0A7C6E', '#C8001A', '#7A4FE0', '#C2410C', '#1F7A3A', '#334155', '#B5179E']

/** Fondos suaves para los iconos de emoji. */
export const EMOJI_COLORS = ['#DCE7FF', '#D3F1EB', '#FFDDE1', '#E7DEFF', '#FFE4CF', '#DAF2D9', '#E3E8EF', '#FAD9F1']

/** Primer carácter visible de un texto (un emoji puede ocupar varios). */
export function firstGrapheme(text: string): string {
    const trimmed = text.trim()
    if (!trimmed) return ''
    try {
        const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        for (const { segment } of seg.segment(trimmed)) return segment
    } catch {
        /* sin Intl.Segmenter: se usa el primer punto de código */
    }
    return Array.from(trimmed)[0] ?? ''
}

export const DEFAULT_GROUP: Group = { id: 'g-default', title: 'Enlaces' }

export function defaultSettings(): Settings {
    return {
        theme: 'system',
        wallpaper: 'clasico',
        accentAuto: true,
        accent: '#2F6BEA',
        iconShape: 'oneui',
        iconFill: 'center',
        font: { id: 'system', weight: 400 },
        perRow: 4,
        pages: false,
        groups: false,
        dock: false,
        anchorBottom: false,
        groupTitle: 'bar',
        showNames: true,
        newTab: false,
        noGoogleIcons: false,
    }
}

export function emptyData(): Data {
    return { version: 2, welcomed: false, settings: defaultSettings(), groups: [{ ...DEFAULT_GROUP }], items: [] }
}

export function uid(prefix = 'i'): string {
    return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}

/** Añade https:// si falta y comprueba que la dirección sea válida. */
export function normalizeUrl(input: string): string | null {
    const raw = input.trim()
    if (!raw) return null
    const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
    try {
        const url = new URL(withScheme)
        if (!['http:', 'https:'].includes(url.protocol)) return null
        if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
        return url.href
    } catch {
        return null
    }
}

export function domainOf(url: string): string {
    try {
        return new URL(url).hostname.replace(/^www\./, '')
    } catch {
        return url
    }
}

/** Nombre a partir de la dirección: "www.marca.com" → "Marca". */
export function titleFromUrl(url: string): string {
    const host = domainOf(url).split('.')
    const main = host.length > 1 ? host[host.length - 2] : host[0]
    return main ? main.charAt(0).toUpperCase() + main.slice(1) : url
}

/** Una o dos letras para el icono: "El Comercio" → "EC", "Marca" → "M". */
export function initials(title: string): string {
    const words = title.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) return '?'
    const [a = '', b = ''] = words
    if (words.length === 1) return a.charAt(0).toUpperCase()
    return (a.charAt(0) + b.charAt(0)).toUpperCase()
}

export function colorFor(text: string): string {
    let hash = 0
    for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
    return LETTER_COLORS[hash % LETTER_COLORS.length] ?? '#2F6BEA'
}

export const byOrder = (a: Item, b: Item) => a.order - b.order

/** Elementos de primer nivel (fuera de carpetas), en orden. */
export function topLevel(items: Item[], group?: string): Item[] {
    return items.filter((i) => !i.parent && (group === undefined || i.group === group)).sort(byOrder)
}

export const DOCK_MAX = 5

/** Imprescindibles fijados al dock, en su orden. */
export function dockItems(items: Item[]): Item[] {
    return items.filter((i) => !i.parent && i.dock !== undefined).sort((a, b) => (a.dock ?? 0) - (b.dock ?? 0))
}

/** Fija un elemento al final del dock. Devuelve false si el dock ya está lleno. */
export function pinToDock(items: Item[], id: string): boolean {
    const item = items.find((i) => i.id === id)
    if (!item || item.parent || item.dock !== undefined) return item?.dock !== undefined
    const dock = dockItems(items)
    if (dock.length >= DOCK_MAX) return false
    item.dock = dock.length
    return true
}

/** Quita un elemento del dock y compacta las posiciones restantes. */
export function unpinFromDock(items: Item[], id: string): void {
    const item = items.find((i) => i.id === id)
    if (!item || item.dock === undefined) return
    item.dock = undefined
    dockItems(items).forEach((i, index) => (i.dock = index))
}

export function childrenOf(items: Item[], folderId: string): LinkItem[] {
    return items.filter((i): i is LinkItem => i.type === 'link' && i.parent === folderId).sort(byOrder)
}

/** Vuelve a numerar el orden según la posición en la lista dada. */
export function renumber(list: Item[]): void {
    list.forEach((item, index) => (item.order = index))
}

/** Mueve un elemento a la posición `index` dentro de la lista de primer nivel de su grupo (o de todos). */
export function moveTo(items: Item[], id: string, index: number, group?: string): void {
    const item = items.find((i) => i.id === id)
    if (!item) return
    if (group !== undefined) item.group = group
    item.parent = undefined as never
    const list = topLevel(items, group).filter((i) => i.id !== id)
    list.splice(Math.max(0, Math.min(index, list.length)), 0, item)
    renumber(list)
}

/**
 * Suelta `dragId` sobre `targetId`: si el destino es una carpeta, entra en ella;
 * si es un enlace, se crea una carpeta nueva con los dos. Devuelve la carpeta.
 */
export function mergeInto(items: Item[], dragId: string, targetId: string): FolderItem | null {
    const drag = items.find((i) => i.id === dragId)
    const target = items.find((i) => i.id === targetId)
    if (!drag || !target || drag === target || drag.type !== 'link') return null

    if (target.type === 'folder') {
        unpinFromDock(items, drag.id)
        drag.parent = target.id
        drag.group = target.group
        drag.order = childrenOf(items, target.id).length
        renumber(topLevel(items))
        return target
    }

    unpinFromDock(items, drag.id)
    unpinFromDock(items, target.id)
    const folder: FolderItem = { id: uid('f'), type: 'folder', title: 'Carpeta', group: target.group, order: target.order }
    items.push(folder)
    target.parent = folder.id
    target.order = 0
    drag.parent = folder.id
    drag.group = target.group
    drag.order = 1
    renumber(topLevel(items))
    return folder
}

/** Saca un enlace de su carpeta; si la carpeta queda con uno o ninguno, se deshace. */
export function takeOut(items: Item[], id: string): void {
    const item = items.find((i) => i.id === id)
    if (!item || !item.parent) return
    const folderId = item.parent
    const folder = items.find((i) => i.id === folderId)
    item.parent = undefined
    item.order = (folder?.order ?? 0) + 0.5
    dissolveIfSmall(items, folderId)
    renumber(topLevel(items))
}

export function dissolveIfSmall(items: Item[], folderId: string): void {
    const folder = items.find((i) => i.id === folderId)
    const kids = childrenOf(items, folderId)
    if (!folder || kids.length > 1) return
    for (const kid of kids) {
        kid.parent = undefined
        kid.order = folder.order
    }
    items.splice(items.indexOf(folder), 1)
}

/** Quita un elemento (y, si es carpeta, su contenido). Devuelve lo quitado para poder deshacer. */
export function removeItem(items: Item[], id: string): Item[] {
    const removed = items.filter((i) => i.id === id || i.parent === id)
    for (const r of removed) items.splice(items.indexOf(r), 1)
    const first = removed.find((i) => i.id === id)
    if (first?.parent) dissolveIfSmall(items, first.parent)
    dockItems(items).forEach((i, index) => (i.dock = index))
    return removed
}
