import { cssFamily, downloadGoogleFont, loadBundled, loadCustom } from './fonts'
import { db, ui } from './store.svelte'

// Mismo color que la barra del navegador en cada modo (como en la 1.x).
const THEME_COLORS = { light: '#ffffff', dark: '#07111f' }

/** Tema, color de acento y fuente: lo comparten la pestaña y el menú de la extensión. */
export function useAppearance() {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    let systemDark = $state(mq.matches)
    const onChange = () => (systemDark = mq.matches)

    $effect(() => {
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    })

    $effect(() => {
        const dark = db.settings.theme === 'dark' || (db.settings.theme === 'system' && systemDark)
        const root = document.documentElement
        root.dataset.theme = dark ? 'dark' : 'light'
        root.style.setProperty('--accent', db.settings.accent)
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light)
        if (!ui.ready) return
        try {
            localStorage.setItem('onetab-theme', dark ? 'dark' : 'light')
            localStorage.setItem('onetab-accent', db.settings.accent)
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
        if (custom && id.startsWith('google:')) loadCustom(custom, weight)
        else loadBundled(id, weight)
    })

    // Fuente de Google traída de la 1.x sin descargar todavía: se descarga una vez.
    $effect(() => {
        const font = db.settings.font
        if (ui.ready && font.id.startsWith('google:') && !font.custom && navigator.onLine) {
            downloadGoogleFont(font.id.slice(7))
                .then((custom) => (db.settings.font = { ...db.settings.font, custom }))
                .catch(() => {})
        }
    })
}

/** Pinta ya el último tema usado, antes de leer los datos, para que no haya destello. */
export function earlyTheme() {
    try {
        const theme = localStorage.getItem('onetab-theme')
        const accent = localStorage.getItem('onetab-accent')
        if (theme) document.documentElement.dataset.theme = theme
        if (accent) document.documentElement.style.setProperty('--accent', accent)
    } catch {
        // sin almacenamiento local: se usa el tema por defecto
    }
}
