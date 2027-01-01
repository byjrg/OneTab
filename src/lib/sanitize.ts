import { DEFAULT_GROUP, defaultSettings, normalizeUrl, renumber, titleFromUrl, topLevel } from './data'
import type { CustomFont, Data, FontWeight, Group, Item, LinkIcon, Settings } from './types'

/**
 * Saneamiento de datos que vienen de fuera del código: lo guardado en el
 * navegador y los archivos de copia que se importan. Un archivo tocado o
 * corrupto no debe romper la rejilla: lo que no encaja se descarta o se
 * repara con el valor por defecto, y el resto se conserva tal cual.
 */

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const HEX = /^#[0-9a-f]{6}$/i
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/

const MAX_GROUPS = 50
const MAX_ITEMS = 2000
/** Un icono personalizado es una imagen de 128 px: de sobra con unos 225 KB. */
const MAX_IMAGE_CHARS = 300_000
/** Una fuente woff2 latina ronda los 20 KB; el margen es amplio a propósito. */
const MAX_FONT_CHARS = 2_000_000

function sanitizeCustomFont(v: unknown): CustomFont | undefined {
    if (!isObj(v)) return undefined
    const family = str(v.family, 80).trim()
    if (!family || !isObj(v.files)) return undefined
    const files: CustomFont['files'] = {}
    for (const weight of [400, 500, 700] as FontWeight[]) {
        const file = v.files[weight] ?? v.files[String(weight)]
        if (typeof file === 'string' && file.length <= MAX_FONT_CHARS && BASE64.test(file)) files[weight] = file
    }
    return Object.keys(files).length ? { family, files } : undefined
}

const LEGACY_WALLPAPERS: Record<string, Settings['wallpaper']> = {
    azul: 'clasico', oceano: 'clasico', bruma: 'clasico', grafito: 'humo',
    aurora: 'lavanda', ultravioleta: 'lavanda', 'aurora-malla': 'lavanda', 'noche-malla': 'lavanda',
    atardecer: 'rosa', sakura: 'rosa', granate: 'rosa', coral: 'rosa', 'coral-malla': 'rosa',
    bosque: 'salvia', menta: 'salvia', 'oceano-malla': 'salvia', ambar: 'arena',
}

export function sanitizeSettings(v: unknown): Settings {
    const s = defaultSettings()
    if (!isObj(v)) return s
    if (v.theme === 'system' || v.theme === 'light' || v.theme === 'dark') s.theme = v.theme
    if (v.wallpaper === 'clasico' || v.wallpaper === 'arena' || v.wallpaper === 'rosa' || v.wallpaper === 'salvia' || v.wallpaper === 'lavanda' || v.wallpaper === 'humo' || v.wallpaper === 'periwinkle' || v.wallpaper === 'ignicion' || v.wallpaper === 'mantequilla' || v.wallpaper === 'oliva' || v.wallpaper === 'petroleo' || v.wallpaper === 'ciruela' || v.wallpaper === 'herbes' || v.wallpaper === 'acuatico' || v.wallpaper === 'coral') {
        s.wallpaper = v.wallpaper
    } else if (typeof v.wallpaper === 'string' && v.wallpaper in LEGACY_WALLPAPERS) {
        // Degradados y mallas retirados en la 5.5: cada uno cae en el sólido más cercano.
        s.wallpaper = LEGACY_WALLPAPERS[v.wallpaper]!
    }
    if (typeof v.accentAuto === 'boolean') s.accentAuto = v.accentAuto
    if (typeof v.accent === 'string' && HEX.test(v.accent)) s.accent = v.accent
    if (v.iconShape === 'oneui' || v.iconShape === 'ios' || v.iconShape === 'pixel') s.iconShape = v.iconShape
    if (v.iconFill === 'center' || v.iconFill === 'fill') s.iconFill = v.iconFill
    if (typeof v.perRow === 'number' && Number.isFinite(v.perRow)) s.perRow = Math.min(6, Math.max(3, Math.round(v.perRow)))
    if (typeof v.pages === 'boolean') s.pages = v.pages
    if (typeof v.groups === 'boolean') s.groups = v.groups
    if (typeof v.dock === 'boolean') s.dock = v.dock
    if (typeof v.anchorBottom === 'boolean') s.anchorBottom = v.anchorBottom
    if (v.groupTitle === 'bar' || v.groupTitle === 'band' || v.groupTitle === 'line') s.groupTitle = v.groupTitle
    if (typeof v.showNames === 'boolean') s.showNames = v.showNames
    if (typeof v.newTab === 'boolean') s.newTab = v.newTab
    if (typeof v.noGoogleIcons === 'boolean') s.noGoogleIcons = v.noGoogleIcons
    if (isObj(v.font)) {
        const id = str(v.font.id, 100).trim()
        if (/^[\p{L}\p{N} :_-]+$/u.test(id)) s.font.id = id
        if (v.font.weight === 400 || v.font.weight === 500 || v.font.weight === 700) s.font.weight = v.font.weight
        const custom = sanitizeCustomFont(v.font.custom)
        if (custom) s.font.custom = custom
    }
    return s
}

export function sanitizeGroups(v: unknown): Group[] {
    const groups: Group[] = []
    const seen = new Set<string>()
    if (Array.isArray(v)) {
        for (const g of v) {
            if (groups.length >= MAX_GROUPS) break
            if (!isObj(g)) continue
            const id = str(g.id, 100).trim()
            if (!id || seen.has(id)) continue
            seen.add(id)
            groups.push({ id, title: str(g.title, 60).trim() || 'Grupo' })
        }
    }
    return groups.length ? groups : [{ ...DEFAULT_GROUP }]
}

function sanitizeIcon(v: unknown): LinkIcon {
    if (!isObj(v)) return { type: 'web' }
    const color = typeof v.color === 'string' && HEX.test(v.color) ? v.color : undefined
    if (v.type === 'letters') return { type: 'letters', value: str(v.value, 8), color }
    if (v.type === 'emoji') return { type: 'emoji', value: str(v.value, 16), color }
    if (v.type === 'image' && typeof v.value === 'string') {
        const value = v.value
        const dataImage = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
        const remoteImage = /^https:\/\/[^\s]+$/.test(value) && value.length <= 2048
        if ((dataImage && value.length <= MAX_IMAGE_CHARS) || remoteImage) return { type: 'image', value }
    }
    return { type: 'web' }
}

export function sanitizeItems(v: unknown, groups: Group[]): Item[] {
    const groupIds = new Set(groups.map((g) => g.id))
    const firstGroup = groups[0]?.id ?? DEFAULT_GROUP.id
    const items: Item[] = []
    const seen = new Set<string>()
    if (Array.isArray(v)) {
        for (const raw of v) {
            if (items.length >= MAX_ITEMS) break
            if (!isObj(raw)) continue
            const id = str(raw.id, 100).trim()
            if (!id || seen.has(id)) continue
            const group = typeof raw.group === 'string' && groupIds.has(raw.group) ? raw.group : firstGroup
            const order = typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : items.length
            const dock = typeof raw.dock === 'number' && Number.isInteger(raw.dock) && raw.dock >= 0 && raw.dock < 5 ? raw.dock : undefined
            if (raw.type === 'folder') {
                seen.add(id)
                items.push({ id, type: 'folder', title: str(raw.title, 200).trim() || 'Carpeta', group, order, dock })
            } else if (raw.type === 'link') {
                const url = normalizeUrl(str(raw.url, 4096))
                if (!url) continue
                seen.add(id)
                const parent = typeof raw.parent === 'string' ? raw.parent : undefined
                items.push({
                    id, type: 'link', title: str(raw.title, 200).trim() || titleFromUrl(url), url,
                    icon: sanitizeIcon(raw.icon), group, parent, order, dock: parent ? undefined : dock,
                })
            }
        }
    }
    // El padre tiene que ser una carpeta que exista; si no, el enlace sale a primer nivel.
    const folderIds = new Set(items.filter((i) => i.type === 'folder').map((i) => i.id))
    for (const item of items) {
        if (item.type === 'link' && item.parent && !folderIds.has(item.parent)) item.parent = undefined
        if (item.type === 'link' && item.parent) {
            const folder = items.find((i) => i.id === item.parent)
            if (folder) item.group = folder.group
        }
    }
    // Carpetas vacías o de un solo enlace se deshacen, como en el resto de la app.
    for (const folder of items.filter((i) => i.type === 'folder')) {
        const kids = items.filter((i) => i.type === 'link' && i.parent === folder.id)
        if (kids.length === 0) {
            items.splice(items.indexOf(folder), 1)
        } else if (kids.length === 1) {
            const kid = kids[0]!
            kid.parent = undefined
            kid.group = folder.group
            kid.order = folder.order
            items.splice(items.indexOf(folder), 1)
        }
    }
    // Posiciones del dock únicas, compactas y como mucho cinco.
    const pinned = items.filter((i) => !i.parent && i.dock !== undefined).sort((a, b) => (a.dock ?? 0) - (b.dock ?? 0))
    pinned.forEach((item, index) => (item.dock = index < 5 ? index : undefined))
    for (const g of groups) renumber(topLevel(items, g.id))
    for (const folder of items.filter((i) => i.type === 'folder')) {
        renumber(items.filter((i) => i.type === 'link' && i.parent === folder.id).sort((a, b) => a.order - b.order))
    }
    return items
}

export function sanitizeData(v: unknown): Data {
    const d = isObj(v) ? v : {}
    const groups = sanitizeGroups(d.groups)
    return {
        version: 2,
        welcomed: d.welcomed === true,
        settings: sanitizeSettings(d.settings),
        groups,
        items: sanitizeItems(d.items, groups),
    }
}
