// Busca el mejor icono de cada web probando varias fuentes por orden,
// y recuerda cuál funcionó para no repetir la búsqueda en cada pestaña.

// v2: la lista de fuentes cambió en la 2.4, así que los números guardados antes ya no valen.
const KEY = 'faviconSources2'
const DATA_KEY = 'faviconData2'
const MAX_BYTES = 60_000

/** dominio → número de la fuente que funcionó, o -1 si ninguna (se usan letras). */
const known: Record<string, number> = $state({})
/** dominio → icono guardado como data URL, para mostrarlo al instante sin ir a internet. */
const stored: Record<string, string> = {}
let loaded = false
let saveTimer: ReturnType<typeof setTimeout> | undefined
let dataTimer: ReturnType<typeof setTimeout> | undefined
const fetching = new Set<string>()

export async function loadFavicons() {
    if (loaded) return
    loaded = true
    try {
        const data = await browser.storage.local.get([KEY, `${KEY}At`, DATA_KEY])
        const sources = data[KEY] as Record<string, number> | undefined
        if (sources) Object.assign(known, sources)
        const icons = data[DATA_KEY] as Record<string, string> | undefined
        if (icons) Object.assign(stored, icons)
        browser.storage.local.remove(['faviconSources', 'faviconSourcesAt', 'faviconData'])
        // Una vez por semana se vuelve a probar en las webs que no tenían icono.
        const at = Number(data[`${KEY}At`] ?? 0)
        if (Date.now() - at > 7 * 24 * 3600 * 1000) {
            for (const [host, index] of Object.entries(known)) if (index === -1) delete known[host]
            // y se renuevan los iconos guardados, por si la web los ha cambiado
            for (const host of Object.keys(stored)) delete stored[host]
            persistData()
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
 * Fuentes por orden:
 * 1. Google, a 128 px: rápido y con caché de una semana. Si no conoce la web devuelve
 *    un globo de 16 px, que se descarta.
 * 2. El servicio de iconos de Bonjourr (el que usaba la 1.x): busca el mejor icono de la web.
 * 3. Los iconos de la propia web (apple-touch-icon y favicon.ico).
 * Si ninguno funciona se muestra el icono de «sin icono» de OneTab.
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
        { src: `https://services.bonjourr.fr/favicon/blob/${url}`, minSize: 16 },
        { src: `${origin}/apple-touch-icon.png`, minSize: 32 },
        { src: `${origin}/favicon.ico`, minSize: 16 },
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
    if (host in stored) {
        delete stored[host]
        persistData()
    }
    if (!(host in known)) return
    delete known[host]
    persist()
}

function persistData() {
    clearTimeout(dataTimer)
    dataTimer = setTimeout(() => browser.storage.local.set({ [DATA_KEY]: { ...stored } }), 800)
}

export function storedIcon(host: string): string | undefined {
    return stored[host]
}

/**
 * Guarda una copia del icono dentro de la extensión. Solo es posible si el servidor
 * lo permite (cabecera CORS); si no, el icono se sigue cargando de internet como hasta ahora.
 */
export async function keepCopy(host: string, src: string) {
    if (stored[host] || fetching.has(host)) return
    fetching.add(host)
    try {
        const res = await fetch(src, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
        if (!res.ok) return
        const blob = await res.blob()
        if (!blob.type.startsWith('image/') || blob.size > MAX_BYTES) return
        stored[host] = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(blob)
        })
        persistData()
    } catch {
        // el servidor no permite copiarlo: no pasa nada
    } finally {
        fetching.delete(host)
    }
}
