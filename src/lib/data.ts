import type { Data, FolderItem, Group, Item, LinkItem, Palette, Settings } from './types'

export const ACCENTS = [
    { name: 'Azul', value: '#2F6BEA' },
    { name: 'Verde azulado', value: '#0A7C6E' },
    { name: 'Violeta', value: '#7A4FE0' },
    { name: 'Naranja', value: '#C2410C' },
]

/** Paletas de CrystalOS: cada una, su mitad de día y su mitad de noche. */
export const PALETTES: { value: Palette; name: string; day: string; night: string; accent: string; accentNight: string }[] = [
    { value: 'azul', name: 'Azul', day: '#2F6BEA', night: '#14233D', accent: '#2F6BEA', accentNight: '#5B8DEF' },
    { value: 'oceano', name: 'Océano', day: '#0EA5C6', night: '#0B2E42', accent: '#0A7C6E', accentNight: '#2BB3A3' },
    { value: 'aurora', name: 'Aurora', day: '#A78BFA', night: '#2A1650', accent: '#7A4FE0', accentNight: '#A78BFA' },
    { value: 'atardecer', name: 'Atardecer', day: '#FF7A7A', night: '#38142E', accent: '#C93A54', accentNight: '#FF8FA3' },
    { value: 'bosque', name: 'Bosque', day: '#1FA37A', night: '#0B2E22', accent: '#12805C', accentNight: '#3ECF9B' },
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
        style: 'clasico',
        palette: 'azul',
        accent: '#2F6BEA',
        iconShape: 'oneui',
        iconFill: 'center',
        font: { id: 'system', weight: 400 },
        perRow: 4,
        pages: false,
        groups: false,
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
        drag.parent = target.id
        drag.group = target.group
        drag.order = childrenOf(items, target.id).length
        renumber(topLevel(items))
        return target
    }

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
    return removed
}
