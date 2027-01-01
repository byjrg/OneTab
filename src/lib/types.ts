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
    /** Posición en el dock de imprescindibles (0-4), si está fijado. */
    dock?: number
}

export interface FolderItem {
    id: string
    type: 'folder'
    title: string
    group: string
    parent?: undefined
    order: number
    /** Posición en el dock de imprescindibles (0-4), si está fijada. */
    dock?: number
}

export type Item = LinkItem | FolderItem

export interface Group {
    id: string
    title: string
}

export type Theme = 'system' | 'light' | 'dark'
/** Fondos de pantalla predefinidos, sólidos o en degradado, cada uno con su mitad de día y su mitad de noche. No hay foto propia. */
export type Wallpaper =
    | 'clasico' | 'arena' | 'rosa' | 'salvia' | 'lavanda' | 'humo'
    | 'azul' | 'oceano' | 'aurora' | 'atardecer' | 'bosque' | 'sakura' | 'ambar' | 'granate' | 'grafito'
    | 'bruma' | 'coral' | 'menta' | 'ultravioleta'
    | 'aurora-malla' | 'coral-malla' | 'oceano-malla' | 'noche-malla'
export type WallpaperKind = 'solid' | 'gradient' | 'mesh'
export type IconShape = 'oneui' | 'ios' | 'pixel'
export type GroupTitle = 'bar' | 'band' | 'line'
export type FontWeight = 400 | 500 | 700

export interface CustomFont {
    family: string
    /** woff2 en base64, por grosor. */
    files: Partial<Record<FontWeight, string>>
}

export interface Settings {
    theme: Theme
    wallpaper: Wallpaper
    /** Con acento automático, el color sale del fondo elegido (con su variante de noche); si no, manda `accent`. */
    accentAuto: boolean
    accent: string
    iconShape: IconShape
    /** Favicon centrado sobre fondo blanco, o ampliado hasta cubrir todo el icono. */
    iconFill: 'center' | 'fill'
    font: { id: string; weight: FontWeight; custom?: CustomFont }
    perRow: number
    pages: boolean
    groups: boolean
    /** Dock inferior con hasta cinco imprescindibles fijados, siempre visible en inicio. */
    dock: boolean
    /** Rejilla anclada abajo, cerca del pulgar, en lugar de arriba. */
    anchorBottom: boolean
    /** Estilo del título de grupo: barrita de acento, banda tintada o línea que se desvanece. */
    groupTitle: GroupTitle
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
