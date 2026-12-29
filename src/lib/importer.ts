import { DEFAULT_GROUP, defaultSettings, normalizeUrl, renumber, topLevel, uid } from './data'
import { sanitizeData, sanitizeSettings } from './sanitize'
import type { Data, FontWeight, Group, Item, LinkItem, Settings } from './types'

export interface ImportResult {
    groups: Group[]
    items: Item[]
    settings?: Partial<Settings>
    counts: { links: number; folders: number; groups: number; appearance: boolean }
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown) => (typeof v === 'string' ? v : '')

/** Lee un archivo de copia de OneTab (el actual o el de la 1.x). */
export function parseSettingsFile(text: string): ImportResult {
    let json: unknown
    try {
        json = JSON.parse(text)
    } catch {
        throw new Error('El archivo no es un JSON válido.')
    }
    if (!isObj(json)) throw new Error('El archivo no tiene el formato esperado.')

    if (json.onetab === 2 && isObj(json.data)) return fromOneTab(json.data)
    if (Object.keys(json).some((k) => k.startsWith('links') && isObj(json[k]) && '_id' in (json[k] as Obj))) {
        return fromLegacy(json)
    }
    throw new Error('No se han encontrado enlaces ni ajustes de OneTab.')
}

function count(groups: Group[], items: Item[], settings?: Partial<Settings>): ImportResult {
    return {
        groups,
        items,
        settings,
        counts: {
            links: items.filter((i) => i.type === 'link').length,
            folders: items.filter((i) => i.type === 'folder').length,
            groups: groups.length,
            appearance: !!settings && Object.keys(settings).length > 0,
        },
    }
}

function fromOneTab(data: Obj): ImportResult {
    // Todo lo que entra de un archivo pasa por el saneamiento: ids únicos,
    // padres que existen, ajustes dentro de rango e iconos con tamaño sano.
    const clean = sanitizeData(data)
    let settings: Partial<Settings> | undefined
    if (isObj(data.settings)) {
        // Solo viajan los ajustes que el archivo trae; el resto conserva lo que haya.
        const sane = sanitizeSettings(data.settings)
        settings = {}
        for (const key of Object.keys(sane) as (keyof Settings)[]) {
            if (key in data.settings) (settings as Record<string, unknown>)[key] = sane[key]
        }
        // Una copia de la época CrystalOS trae style/palette en lugar de wallpaper: viaja el fondo migrado.
        if (!('wallpaper' in data.settings) && ('style' in data.settings || 'palette' in data.settings)) settings.wallpaper = sane.wallpaper
        // Una copia anterior al acento automático trae solo el color: al importarla, ese color manda.
        if ('accent' in data.settings && !('accentAuto' in data.settings)) settings.accentAuto = false
        if (settings.font?.custom) delete settings.font.custom // las fuentes descargadas no viajan en el archivo
    }
    return count(clean.groups, clean.items, settings)
}

interface LegacyLink {
    _id: string
    parent?: string | number
    folder?: boolean
    order?: number
    title?: string
    url?: string
    icon?: { type?: string; value?: string }
}

export function fromLegacy(sync: Obj): ImportResult {
    const raw = Object.entries(sync)
        .filter(([k, v]) => k.startsWith('links') && isObj(v) && typeof (v as Obj)._id === 'string')
        .map(([, v]) => v as unknown as LegacyLink)

    const lg = isObj(sync.linkgroups) ? sync.linkgroups : undefined
    const names = Array.isArray(lg?.groups) ? (lg.groups as unknown[]).map(str).filter(Boolean) : []
    const groupNames = names.length ? names : ['default']
    const groups: Group[] = groupNames.map((name) =>
        name === 'default' ? { id: uid('g'), title: groupNames.length > 1 ? 'Principal' : DEFAULT_GROUP.title } : { id: uid('g'), title: name },
    )
    const groupByName = new Map(groupNames.map((n, i) => [n, groups[i]!]))
    const firstGroup = groups[0]!
    const folderIds = new Set(raw.filter((l) => l.folder).map((l) => l._id))
    const idMap = new Map(raw.map((l) => [l._id, uid(l.folder ? 'f' : 'i')]))

    const groupOf = (l: LegacyLink): Group => {
        const parent = String(l.parent ?? 'default')
        if (folderIds.has(parent)) {
            const folder = raw.find((r) => r._id === parent)
            return folder ? groupOf(folder) : firstGroup
        }
        return groupByName.get(parent) ?? firstGroup
    }

    const items: Item[] = []
    for (const l of raw) {
        const id = idMap.get(l._id)!
        const group = groupOf(l).id
        const parentKey = String(l.parent ?? '')
        const parent = folderIds.has(parentKey) ? idMap.get(parentKey) : undefined
        if (l.folder) {
            items.push({ id, type: 'folder', title: str(l.title) || 'Carpeta', group, order: l.order ?? 0 })
            continue
        }
        const url = normalizeUrl(str(l.url))
        if (!url) continue
        const icon: LinkItem['icon'] =
            (l.icon?.type === 'url' || l.icon?.type === 'library') && l.icon.value ? { type: 'image', value: l.icon.value } : { type: 'web' }
        items.push({ id, type: 'link', title: str(l.title), url, icon, group, parent, order: l.order ?? 0 })
    }

    // Carpetas vacías o de un solo enlace no tienen sentido en OneTab.
    for (const f of items.filter((i) => i.type === 'folder')) {
        const kids = items.filter((i) => i.parent === f.id)
        if (kids.length === 0) items.splice(items.indexOf(f), 1)
    }
    for (const g of groups) renumber(topLevel(items, g.id))

    const settings: Partial<Settings> = {}
    const def = defaultSettings()
    if (typeof sync.linksrow === 'number') settings.perRow = Math.min(6, Math.max(3, sync.linksrow))
    if (typeof sync.linknewtab === 'boolean') settings.newTab = sync.linknewtab
    if (typeof sync.linktitles === 'boolean') settings.showNames = sync.linktitles
    if (sync.dark === 'enable') settings.theme = 'dark'
    if (sync.dark === 'disable') settings.theme = 'light'
    if (lg && typeof lg.on === 'boolean') settings.groups = lg.on && groups.length > 1
    if (isObj(sync.font) && str(sync.font.family) && !sync.font.system) {
        const weight = Number(sync.font.weight)
        settings.font = { ...def.font, id: `google:${str(sync.font.family)}`, weight: ([400, 500, 700].includes(weight) ? weight : 400) as FontWeight }
    }
    return count(groups, items, settings)
}

/** Exporta los enlaces y los ajustes en el formato de OneTab. */
export function exportData(data: Data): string {
    const clean = structuredClone(data)
    if (clean.settings.font.custom) delete clean.settings.font.custom
    return JSON.stringify({ onetab: 2, exported: new Date().toISOString(), data: clean }, null, 2)
}
