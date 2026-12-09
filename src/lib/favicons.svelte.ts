// Busca el mejor icono de cada web probando varias fuentes por orden,
// y recuerda cuál funcionó para no repetir la búsqueda en cada pestaña.

const KEY = 'faviconSources'

/** dominio → número de la fuente que funcionó, o -1 si ninguna (se usan letras). */
const known: Record<string, number> = $state({})
let loaded = false
let saveTimer: ReturnType<typeof setTimeout> | undefined

export async function loadFavicons() {
    if (loaded) return
    loaded = true
    try {
        const data = await browser.storage.local.get([KEY, `${KEY}At`])
        const stored = data[KEY] as Record<string, number> | undefined
        if (stored) Object.assign(known, stored)
        // Una vez por semana se vuelve a probar en las webs que no tenían icono.
        const at = Number(data[`${KEY}At`] ?? 0)
        if (Date.now() - at > 7 * 24 * 3600 * 1000) {
            for (const [host, index] of Object.entries(known)) if (index === -1) delete known[host]
            browser.storage.local.set({ [`${KEY}At`]: Date.now() })
            persist()
        }
    } catch {
        // sin datos guardados: se buscan de nuevo
    }
}

function persist() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => browser.storage.local.set({ [KEY]: $state.snapshot(known) }), 500)
}

/**
 * Fuentes por orden de calidad:
 * 1. Google, a 128 px (si no conoce la web devuelve un globo de 16 px, que se descarta).
 * 2. El icono para pantallas de inicio de la propia web (apple-touch-icon, 180 px).
 * 3. El favicon.ico de la propia web, aunque sea pequeño.
 * 4. DuckDuckGo.
 */
export function faviconSources(url: string): { src: string; minSize: number }[] {
    let origin = ''
    let host = ''
    try {
        const u = new URL(url)
        origin = u.origin
        host = u.hostname
    } catch {
        return []
    }
    const bare = host.replace(/^www\./, '')
    return [
        { src: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(bare)}&sz=128`, minSize: 17 },
        { src: `${origin}/apple-touch-icon.png`, minSize: 32 },
        { src: `${origin}/favicon.ico`, minSize: 16 },
        { src: `https://icons.duckduckgo.com/ip3/${encodeURIComponent(bare)}.ico`, minSize: 16 },
    ]
}

export function knownSource(host: string): number | undefined {
    return known[host]
}

export function rememberSource(host: string, index: number) {
    if (known[host] === index) return
    known[host] = index
    persist()
}

/** Para volver a buscar el icono de una web (al editar el enlace). */
export function forgetSource(host: string) {
    if (!(host in known)) return
    delete known[host]
    persist()
}
