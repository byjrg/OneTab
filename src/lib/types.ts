export type IconType = 'web' | 'letters' | 'image'

export interface LinkIcon {
    type: IconType
    /** Letras para 'letters', data URL para 'image'. */
    value?: string
    /** Color de fondo para 'letters'. */
    color?: string
}

export interface LinkItem {
    id: string
    type: 'link'
    title: string
    url: string
    icon: LinkIcon
    group: string
    /** Id de la carpeta que lo contiene, si está dentro de una. */
    parent?: string
    order: number
}

export interface FolderItem {
    id: string
    type: 'folder'
    title: string
    group: string
    parent?: undefined
    order: number
}

export type Item = LinkItem | FolderItem

export interface Group {
    id: string
    title: string
}

export type Theme = 'system' | 'light' | 'dark'
export type IconShape = 'oneui' | 'ios' | 'pixel'
export type FontWeight = 400 | 500 | 700

export interface CustomFont {
    family: string
    /** woff2 en base64, por grosor. */
    files: Partial<Record<FontWeight, string>>
}

export interface Settings {
    theme: Theme
    accent: string
    iconShape: IconShape
    font: { id: string; weight: FontWeight; custom?: CustomFont }
    perRow: number
    pages: boolean
    groups: boolean
    showNames: boolean
    newTab: boolean
    hideBar: boolean
    hideButtons: boolean
    replaceWith: 'weather' | 'search'
    weather: { label?: string; lat?: number; lon?: number }
}

export interface Data {
    version: 2
    welcomed: boolean
    settings: Settings
    groups: Group[]
    items: Item[]
}

export interface WeatherPart {
    label: string
    temp: number
    prob: number
    code: number
}

export interface WeatherDay {
    date: string
    max: number
    min: number
    code: number
}

export interface WeatherCache {
    at: number
    key: string
    now: { temp: number; code: number; max: number; min: number; isDay: boolean }
    parts: WeatherPart[]
    days: WeatherDay[]
}
