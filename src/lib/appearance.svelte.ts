import { BUNDLED, cssFamily, loadBundled, loadCustom, SYSTEM_FONT } from './fonts'
import { PALETTES } from './data'
import { db, ui } from './store.svelte'

// Mismo color que la barra del navegador en cada modo (como en la 1.x).
const THEME_COLORS = { light: '#ffffff', dark: '#07111f' }

const SYSTEM_KEY = 'onetab-system-dark'

/** Modo del móvil según la última pestaña de OneTab; si no hay ninguno guardado, oscuro. */
function tabSystemDark(): boolean {
    try {
        const v = localStorage.getItem(SYSTEM_KEY)
        return v === null ? true : v === '1'
    } catch {
        return true
    }
}

/**
 * Tema, color de acento y fuente: lo comparten la pestaña y el menú de la extensión.
 * `popup`: en el menú de la extensión, Brave para Android no avisa bien del modo oscuro
 * del móvil, así que con «Sistema» se usa el que detectó la pestaña.
 */
export function useAppearance(popup = false) {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    let systemDark = $state(popup ? tabSystemDark() : mq.matches)
    const onChange = () => (systemDark = mq.matches)

    $effect(() => {
        if (popup) {
            // Si la pestaña cambia de modo con el menú abierto, el menú la sigue.
            const onStorage = (e: StorageEvent) => e.key === SYSTEM_KEY && (systemDark = tabSystemDark())
            window.addEventListener('storage', onStorage)
            return () => window.removeEventListener('storage', onStorage)
        }
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    })

    // La pestaña guarda el modo del móvil para que lo use el menú.
    $effect(() => {
        if (popup) return
        try {
            localStorage.setItem(SYSTEM_KEY, systemDark ? '1' : '0')
        } catch {
            // no pasa nada si no se puede guardar
        }
    })

    $effect(() => {
        const dark = db.settings.theme === 'dark' || (db.settings.theme === 'system' && systemDark)
        const root = document.documentElement
        root.dataset.theme = dark ? 'dark' : 'light'
        root.dataset.style = db.settings.style
        root.dataset.palette = db.settings.palette
        const pal = PALETTES.find((p) => p.value === db.settings.palette)
        const accent = db.settings.style === 'crystal' && pal ? (dark ? pal.accentNight : pal.accent) : db.settings.accent
        root.style.setProperty('--accent', accent)
        const bar = db.settings.style === 'crystal' && pal ? (dark ? pal.night : pal.day) : dark ? THEME_COLORS.dark : THEME_COLORS.light
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar)
        if (!ui.ready) return
        try {
            localStorage.setItem('onetab-theme', dark ? 'dark' : 'light')
            localStorage.setItem('onetab-style', db.settings.style)
            localStorage.setItem('onetab-palette', db.settings.palette)
            localStorage.setItem('onetab-accent', accent)
        } catch {
            // no pasa nada si no se puede guardar
        }
    })

    // Fuente: solo se carga la elegida.
    $effect(() => {
        const { id, weight, custom } = db.settings.font
        const root = document.documentElement
        root.style.setProperty('--font', cssFamily(id, custom))
        root.style.setProperty('--font-weight', String(weight))
        try {
            localStorage.setItem('onetab-font', `${id}|${weight}`)
        } catch {
            // sin almacenamiento local: la fuente se carga como hasta ahora
        }
        // Los tres pesos: la interfaz pide 500 y 600 (que cae en el 700 real);
        // con solo el peso elegido, el resto salía en negrita sintética débil.
        const load = (w: 400 | 500 | 700) => (custom && id.startsWith('google:') ? loadCustom(custom, w) : loadBundled(id, w))
        load(weight)
        const rest = ([400, 500, 700] as const).filter((w) => w !== weight)
        if ('requestIdleCallback' in window) requestIdleCallback(() => rest.forEach(load), { timeout: 2000 })
        else setTimeout(() => rest.forEach(load), 300)
    })

    // Fuente de Google traída de la 1.x sin descargar todavía: se descarga una vez.
    $effect(() => {
        const font = db.settings.font
        if (ui.ready && font.id.startsWith('google:') && !font.custom && navigator.onLine) {
            // Solo en este caso raro hace falta el descargador: se carga entonces.
            import('./fonts')
                .then(({ downloadGoogleFont }) => downloadGoogleFont(font.id.slice(7)))
                .then((custom) => (db.settings.font = { ...db.settings.font, custom }))
                .catch(() => {})
        }
    })
}

/** Pinta ya el último tema usado, antes de leer los datos, para que no haya destello. */
export function earlyTheme(popup = false) {
    try {
        const theme = localStorage.getItem('onetab-theme') ?? (popup ? 'dark' : null)
        const accent = localStorage.getItem('onetab-accent')
        if (theme) document.documentElement.dataset.theme = theme
        const style = localStorage.getItem('onetab-style')
        const palette = localStorage.getItem('onetab-palette')
        if (style === 'clasico' || style === 'crystal') document.documentElement.dataset.style = style
        if (palette && PALETTES.some((p) => p.value === palette)) document.documentElement.dataset.palette = palette
        if (accent) document.documentElement.style.setProperty('--accent', accent)
        // Fuente elegida la última vez: se precarga y se aplica antes de leer los datos,
        // para que el texto no cambie de fuente a mitad de pintado.
        const [fontId, fontWeight] = (localStorage.getItem('onetab-font') ?? '').split('|')
        const bundled = BUNDLED.find((f) => f.id === fontId)
        if (bundled) {
            const weight = (Number(fontWeight) || 400) as 400 | 500 | 700
            document.documentElement.style.setProperty('--font', `"${bundled.family}", ${SYSTEM_FONT}`)
            document.documentElement.style.setProperty('--font-weight', String(weight))
            const link = document.createElement('link')
            link.rel = 'preload'
            link.as = 'font'
            link.type = 'font/woff2'
            link.crossOrigin = 'anonymous'
            link.href = bundled.files[weight] ?? bundled.files[400]
            document.head.append(link)
        }
    } catch {
        // sin almacenamiento local: se usa el tema por defecto
    }
}
