import { BUNDLED, cssFamily, loadBundled, loadCustom, SYSTEM_FONT } from './fonts'
import { WALLPAPERS } from './data'
import { db, ui } from './store.svelte'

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
 * `popup`: en el menú de la extensión, el navegador no avisa bien del modo oscuro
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
        // Hasta leer los datos guardados no se toca la apariencia: montar con los
        // ajustes de fábrica pintaba el fondo Clásico encima del arranque (destello azul).
        if (!ui.ready) return
        const dark = db.settings.theme === 'dark' || (db.settings.theme === 'system' && systemDark)
        const root = document.documentElement
        root.dataset.theme = dark ? 'dark' : 'light'
        const wp = WALLPAPERS.find((w) => w.value === db.settings.wallpaper) ?? WALLPAPERS[0]!
        root.dataset.wallpaper = wp.value
        root.dataset.wallpaperKind = 'solid'
        const stops = dark ? wp.night : wp.day
        root.style.background = stops[0]
        root.style.setProperty('--bg', stops[0])
        root.style.setProperty('--grad-a', stops[0])
        root.style.setProperty('--grad-b', stops[1])
        root.style.setProperty('--grad-c', stops[2])
        const accent = db.settings.accentAuto ? (dark ? wp.accentNight : wp.accentDay) : db.settings.accent
        root.style.setProperty('--accent', accent)
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? wp.barNight : wp.barDay)
        // La transición de fondo se arma tras dos fotogramas, para que al abrir
        // no anime desde el color inicial de la hoja de estilos.
        requestAnimationFrame(() => requestAnimationFrame(() => (root.dataset.ready = '1')))
        try {
            localStorage.setItem('onetab-theme', dark ? 'dark' : 'light')
            localStorage.setItem('onetab-mode', db.settings.theme)
            localStorage.setItem('onetab-bg', stops[0])
            localStorage.setItem('onetab-wallpaper', db.settings.wallpaper)
            localStorage.removeItem('onetab-style')
            localStorage.removeItem('onetab-palette')
            localStorage.setItem('onetab-accent', accent)
        } catch {
            // no pasa nada si no se puede guardar
        }
    })

    // Fuente: solo se carga la elegida.
    $effect(() => {
        if (!ui.ready) return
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
        // Fondo guardado; si aún es de la época CrystalOS, su paleta pasa a ser el fondo.
        let wallpaper = localStorage.getItem('onetab-wallpaper')
        const legacyStyle = localStorage.getItem('onetab-style')
        if (!wallpaper && legacyStyle === 'crystal') wallpaper = localStorage.getItem('onetab-palette')
        const wp = WALLPAPERS.find((w) => w.value === wallpaper) ?? WALLPAPERS[0]!
        document.documentElement.dataset.wallpaper = wp.value
        document.documentElement.dataset.wallpaperKind = 'solid'
        const stops = document.documentElement.dataset.theme === 'dark' ? wp.night : wp.day
        document.documentElement.style.setProperty('--bg', stops[0])
        document.documentElement.style.setProperty('--grad-a', stops[0])
        document.documentElement.style.setProperty('--grad-b', stops[1])
        document.documentElement.style.setProperty('--grad-c', stops[2])
        // En CrystalOS el acento guardado era el de la paleta, no el elegido: no se precarga.
        if (accent && legacyStyle !== 'crystal') document.documentElement.style.setProperty('--accent', accent)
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
