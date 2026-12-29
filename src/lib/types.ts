export type IconType = 'web' | 'letters' | 'emoji' | 'image'

export interface LinkIcon {
    type: IconType
    /** Letras para 'letters', el emoji para 'emoji', data URL para 'image'. */
    value?: string
    /** Color de fondo para 'letters' y 'emoji' (en 'emoji', sin color se usa el fondo suave del tema). */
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
/** Clásico: el aspecto original. CrystalOS: cristal translúcido sobre degradado. */
export type StyleMode = 'clasico' | 'crystal'
export type Palette = 'azul' | 'oceano' | 'aurora' | 'atardecer' | 'bosque'
export type IconShape = 'oneui' | 'ios' | 'pixel'
export type FontWeight = 400 | 500 | 700

export interface CustomFont {
    family: string
    /** woff2 en base64, por grosor. */
    files: Partial<Record<FontWeight, string>>
}

export interface Settings {
    theme: Theme
    style: StyleMode
    palette: Palette
    accent: string
    iconShape: IconShape
    /** Favicon centrado sobre fondo blanco, o ampliado hasta cubrir todo el icono. */
    iconFill: 'center' | 'fill'
    font: { id: string; weight: FontWeight; custom?: CustomFont }
    perRow: number
    pages: boolean
    groups: boolean
    showNames: boolean
    newTab: boolean
    noGoogleIcons: boolean
}

export interface Data {
    version: 2
    welcomed: boolean
    settings: Settings
    groups: Group[]
    items: Item[]
}
