import type { Data, FolderItem, Group, Item, LinkItem, Settings, Wallpaper, WallpaperKind } from './types'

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
    kind: WallpaperKind
    name: string
    day: [string, string, string] | [string, string, string, string]
    night: [string, string, string] | [string, string, string, string]
    barDay: string
    barNight: string
    accentDay: string
    accentNight: string
}[] = [
    // Sólidos: color suave de día, profundo de noche, como el Clásico de siempre.
    { value: 'clasico', kind: 'solid', name: 'Clásico', day: ['#D3E0F7', '#D3E0F7', '#D3E0F7'], night: ['#07111F', '#07111F', '#07111F'], barDay: '#ffffff', barNight: '#07111f', accentDay: '#2F6BEA', accentNight: '#5B8DEF' },
    { value: 'arena', kind: 'solid', name: 'Arena', day: ['#F1E4D0', '#F1E4D0', '#F1E4D0'], night: ['#241A12', '#241A12', '#241A12'], barDay: '#F1E4D0', barNight: '#241A12', accentDay: '#B45309', accentNight: '#F59E0B' },
    { value: 'rosa', kind: 'solid', name: 'Rosa', day: ['#FBE3EC', '#FBE3EC', '#FBE3EC'], night: ['#2A1420', '#2A1420', '#2A1420'], barDay: '#FBE3EC', barNight: '#2A1420', accentDay: '#C2185B', accentNight: '#F48FB1' },
    { value: 'salvia', kind: 'solid', name: 'Salvia', day: ['#DDEBD9', '#DDEBD9', '#DDEBD9'], night: ['#12241A', '#12241A', '#12241A'], barDay: '#DDEBD9', barNight: '#12241A', accentDay: '#2E7D32', accentNight: '#81C784' },
    { value: 'lavanda', kind: 'solid', name: 'Lavanda', day: ['#E4DEF7', '#E4DEF7', '#E4DEF7'], night: ['#1D1833', '#1D1833', '#1D1833'], barDay: '#E4DEF7', barNight: '#1D1833', accentDay: '#6D4AC8', accentNight: '#B39DDB' },
    { value: 'humo', kind: 'solid', name: 'Humo', day: ['#E5E7EB', '#E5E7EB', '#E5E7EB'], night: ['#15181D', '#15181D', '#15181D'], barDay: '#E5E7EB', barNight: '#15181D', accentDay: '#374151', accentNight: '#9CA3AF' },
    // Degradados: saturados de día, profundos de noche.
    { value: 'azul', kind: 'gradient', name: 'Azul', day: ['#7FB0F5', '#2F6BEA', '#1D4FA3'], night: ['#33507F', '#14233D', '#07111F'], barDay: '#2F6BEA', barNight: '#14233D', accentDay: '#2F6BEA', accentNight: '#5B8DEF' },
    { value: 'oceano', kind: 'gradient', name: 'Océano', day: ['#7DD3FC', '#0EA5C6', '#155E8A'], night: ['#164E63', '#0B2E42', '#04141F'], barDay: '#0EA5C6', barNight: '#0B2E42', accentDay: '#0A7C6E', accentNight: '#2BB3A3' },
    { value: 'aurora', kind: 'gradient', name: 'Aurora', day: ['#FFB3C8', '#A78BFA', '#6D4AC8'], night: ['#5B2A5E', '#2A1650', '#120826'], barDay: '#A78BFA', barNight: '#2A1650', accentDay: '#7A4FE0', accentNight: '#A78BFA' },
    { value: 'atardecer', kind: 'gradient', name: 'Atardecer', day: ['#FFC46B', '#FF7A7A', '#B84A6E'], night: ['#6E2145', '#38142E', '#160812'], barDay: '#FF7A7A', barNight: '#38142E', accentDay: '#C93A54', accentNight: '#FF8FA3' },
    { value: 'bosque', kind: 'gradient', name: 'Bosque', day: ['#8FE3C0', '#1FA37A', '#0E6B4F'], night: ['#14532D', '#0B2E22', '#04150E'], barDay: '#1FA37A', barNight: '#0B2E22', accentDay: '#12805C', accentNight: '#3ECF9B' },
    { value: 'sakura', kind: 'gradient', name: 'Sakura', day: ['#F9A8C9', '#EC5F92', '#B83A6E'], night: ['#5E2440', '#33142A', '#180812'], barDay: '#EC5F92', barNight: '#33142A', accentDay: '#C2185B', accentNight: '#F48FB1' },
    { value: 'ambar', kind: 'gradient', name: 'Ámbar', day: ['#FBBF24', '#D97706', '#92400E'], night: ['#5C3A10', '#33200A', '#170E04'], barDay: '#D97706', barNight: '#33200A', accentDay: '#B45309', accentNight: '#FBBF24' },
    { value: 'granate', kind: 'gradient', name: 'Granate', day: ['#E57373', '#C62828', '#7F1D1D'], night: ['#4A1420', '#2A0A12', '#12040A'], barDay: '#C62828', barNight: '#2A0A12', accentDay: '#B91C1C', accentNight: '#F87171' },
    { value: 'grafito', kind: 'gradient', name: 'Grafito', day: ['#94A3B8', '#475569', '#1E293B'], night: ['#334155', '#111827', '#030712'], barDay: '#475569', barNight: '#111827', accentDay: '#334155', accentNight: '#94A3B8' },
    { value: 'bruma', kind: 'gradient', name: 'Bruma', day: ['#C7D6EE', '#8FA8CC', '#5B76A3'], night: ['#2A3A55', '#18263D', '#0A1220'], barDay: '#8FA8CC', barNight: '#18263D', accentDay: '#3D5A8A', accentNight: '#9DB8E2' },
    { value: 'coral', kind: 'gradient', name: 'Coral', day: ['#FFB59E', '#FF7E67', '#D64550'], night: ['#5E2430', '#38141F', '#180A10'], barDay: '#FF7E67', barNight: '#38141F', accentDay: '#D64550', accentNight: '#FF9E8A' },
    { value: 'menta', kind: 'gradient', name: 'Menta', day: ['#A7F3D0', '#34C79A', '#0E7C66'], night: ['#123C33', '#0A2822', '#04120F'], barDay: '#34C79A', barNight: '#0A2822', accentDay: '#0E7C66', accentNight: '#5EEAD4' },
    { value: 'ultravioleta', kind: 'gradient', name: 'Ultravioleta', day: ['#C4B5FD', '#7C3AED', '#4C1D95'], night: ['#2E1065', '#1B0B40', '#0A0518'], barDay: '#7C3AED', barNight: '#1B0B40', accentDay: '#6D28D9', accentNight: '#C4B5FD' },
    // Malla: manchas de luz suaves sobre una base, estáticas y con grano. Cuatro paradas:
    // luz de arriba, luz del lado, base y profundidad de abajo.
    { value: 'aurora-malla', kind: 'mesh', name: 'Aurora', day: ['#FFB3C8', '#7DD3FC', '#A78BFA', '#6D4AC8'], night: ['#7A3358', '#1E4A6E', '#2A1650', '#120826'], barDay: '#A78BFA', barNight: '#2A1650', accentDay: '#7A4FE0', accentNight: '#A78BFA' },
    { value: 'coral-malla', kind: 'mesh', name: 'Coral', day: ['#FDE68A', '#FF7E67', '#FF7A7A', '#7F1D3D'], night: ['#6E4A1E', '#6E2A30', '#38142E', '#160812'], barDay: '#FF7A7A', barNight: '#38142E', accentDay: '#D64550', accentNight: '#FF9E8A' },
    { value: 'oceano-malla', kind: 'mesh', name: 'Océano', day: ['#A7F3D0', '#38BDF8', '#14B8A6', '#0B3B5E'], night: ['#14532D', '#164E63', '#0B2E42', '#04141F'], barDay: '#14B8A6', barNight: '#0B2E42', accentDay: '#0A7C6E', accentNight: '#2BB3A3' },
    { value: 'noche-malla', kind: 'mesh', name: 'Noche', day: ['#F9A8D4', '#818CF8', '#312E81', '#111827'], night: ['#5E2440', '#2E1065', '#1B0B40', '#030712'], barDay: '#312E81', barNight: '#1B0B40', accentDay: '#4F46E5', accentNight: '#A5B4FC' },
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
