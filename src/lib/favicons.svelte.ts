// Busca el mejor icono de cada web probando varias fuentes por orden,
// y recuerda cuál funcionó para no repetir la búsqueda en cada pestaña.

// v2: la lista de fuentes cambió en la 2.4, así que los números guardados antes ya no valen.
const KEY = 'faviconSources2'
const DATA_KEY = 'faviconData2'
const DATA_AT_KEY = 'faviconDataAt'
const WEEK = 7 * 24 * 3600 * 1000
const MAX_BYTES = 60_000
/** Presupuesto total de copias guardadas: sin límite, cientos de enlaces llenarían el almacenamiento. */
const MAX_TOTAL = 2_500_000

/** dominio → número de la fuente que funcionó, o -1 si ninguna (se usan letras). */
const known: Record<string, number> = $state({})
/** dominio → icono guardado como data URL, para mostrarlo al instante sin ir a internet. */
const stored: Record<string, string> = {}
/** dominio → cuándo se guardó su copia o se intentó por última vez: ni renovar ni reintentar antes de una semana. */
const storedAt: Record<string, number> = {}
let loaded = false
let saveTimer: ReturnType<typeof setTimeout> | undefined
let dataTimer: ReturnType<typeof setTimeout> | undefined
const fetching = new Set<string>()
/** Webs en las que ya se buscó un icono más grande (se hace una sola vez por web). */
const probed: Record<string, true> = {}
const running = new Set<string>()
/** Fuente cuya copia se quiere guardar para cada web (una copia antigua que llegue tarde se descarta). */
const wanted: Record<string, string> = {}
const PROBED_KEY = 'faviconProbed'
/** Por debajo de este tamaño (en píxeles reales) un icono se ve borroso al rellenar el botón. */
export const SHARP_SIZE = 96

export async function loadFavicons() {
    if (loaded) return
    loaded = true
    try {
        const data = await browser.storage.local.get([KEY, `${KEY}At`, DATA_KEY, DATA_AT_KEY, PROBED_KEY])
        Object.assign(probed, (data[PROBED_KEY] as Record<string, true> | undefined) ?? {})
        const sources = data[KEY] as Record<string, number> | undefined
        if (sources) Object.assign(known, sources)
        const icons = data[DATA_KEY] as Record<string, string> | undefined
        if (icons) Object.assign(stored, icons)
        const iconsAt = data[DATA_AT_KEY] as Record<string, number> | undefined
        if (iconsAt) Object.assign(storedAt, iconsAt)
        // Copias guardadas antes de que existieran las fechas: se les pone la de hoy,
        // para no renovarlas todas de golpe la primera vez que se abre la 5.1.
        let dated = false
        for (const host of Object.keys(stored)) {
            if (!storedAt[host]) {
                storedAt[host] = Date.now()
                dated = true
            }
        }
        if (pruneStored() || dated) persistData()
        browser.storage.local.remove(['faviconSources', 'faviconSourcesAt', 'faviconData'])
        // Una vez por semana se vuelve a probar en las webs que no tenían icono.
        const at = Number(data[`${KEY}At`] ?? 0)
        if (Date.now() - at > WEEK) {
            for (const [host, index] of Object.entries(known)) if (index === -1) delete known[host]
            // Las copias guardadas no se borran: cada una se renueva por detrás cuando
            // cumple una semana (keepCopy), sin que se vea refrescar ningún icono.
            for (const host of Object.keys(probed)) delete probed[host]
            browser.storage.local.set({ [PROBED_KEY]: {} })
            browser.storage.local.set({ [`${KEY}At`]: Date.now() })
            persist()
        }
    } catch {
        // sin datos guardados: se buscan de nuevo
    }
    // Al ocultar o cerrar la pestaña se vuelca lo que esperara temporizador,
    // para no perder la fuente o la copia recién aprendidas y repetir la búsqueda.
    const flush = () => {
        if (saveTimer) {
            clearTimeout(saveTimer)
            saveTimer = undefined
            browser.storage.local.set({ [KEY]: $state.snapshot(known) })
        }
        if (dataTimer) {
            clearTimeout(dataTimer)
            dataTimer = undefined
            browser.storage.local.set({ [DATA_KEY]: { ...stored }, [DATA_AT_KEY]: { ...storedAt } })
        }
    }
    document.addEventListener('visibilitychange', () => document.hidden && flush())
    window.addEventListener('pagehide', flush)
}

function persist() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => browser.storage.local.set({ [KEY]: $state.snapshot(known) }), 500)
}

/**
 * Fuentes por orden:
 * 1. Google, a 128 px: rápido y con caché de una semana. Si no conoce la web devuelve
 *    un globo de 16 px, que se descarta.
 * 2. El servicio de iconos de Bonjourr: busca el mejor icono de la web.
 * 3. Los iconos de la propia web (apple-touch-icon y favicon.ico).
 * Si ninguno funciona se muestra el icono de «sin icono» de OneTab.
 */
export function faviconSources(url: string, skipGoogle = false): { src: string; minSize: number }[] {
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
        ...(skipGoogle ? [] : [{ src: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(bare)}&sz=128`, minSize: 17 }]),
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
    delete wanted[host]
    delete probed[host]
    if (host in stored || host in storedAt) {
        delete stored[host]
        delete storedAt[host]
        persistData()
    }
    if (!(host in known)) return
    delete known[host]
    persist()
}

function persistData() {
    clearTimeout(dataTimer)
    dataTimer = setTimeout(() => browser.storage.local.set({ [DATA_KEY]: { ...stored }, [DATA_AT_KEY]: { ...storedAt } }), 800)
}

export function storedIcon(host: string): string | undefined {
    return stored[host]
}

/** Deja las copias guardadas dentro del presupuesto, quitando primero las más antiguas. */
function pruneStored(keep?: string): boolean {
    let total = 0
    for (const copy of Object.values(stored)) total += copy.length
    let pruned = false
    for (const host of Object.keys(stored)) {
        if (total <= MAX_TOTAL) break
        if (host === keep) continue
        total -= stored[host]?.length ?? 0
        delete stored[host]
        delete storedAt[host]
        pruned = true
    }
    return pruned
}

/**
 * El trabajo de red secundario (buscar un icono más grande, guardar su copia)
 * espera a que la pestaña esté libre y nunca pasa de tres peticiones a la vez:
 * el primer pintado y los iconos visibles van antes.
 */
let active = 0
const waiters: (() => void)[] = []
async function networkSlot(): Promise<() => void> {
    await new Promise<void>((resolve) => {
        if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 1500 })
        else setTimeout(resolve, 700)
    })
    if (active >= 3) await new Promise<void>((resolve) => waiters.push(resolve))
    active++
    return () => {
        active--
        waiters.shift()?.()
    }
}

/** Las imágenes de prueba se guardan aquí mientras cargan: si nada las referencia, el navegador puede descartarlas sin avisar. */
const probing = new Set<HTMLImageElement>()

function loadSize(src: string): Promise<number> {
    return new Promise((resolve) => {
        const img = new Image()
        probing.add(img)
        const done = (w: number) => {
            probing.delete(img)
            resolve(w)
        }
        img.referrerPolicy = 'no-referrer'
        const timer = setTimeout(() => done(0), 4000)
        img.onload = () => {
            clearTimeout(timer)
            done(img.naturalWidth)
        }
        img.onerror = () => {
            clearTimeout(timer)
            done(0)
        }
        img.src = src
    })
}

/**
 * Si el icono de una web es pequeño, prueba una vez las demás fuentes por si alguna lo tiene
 * más grande. Si lo encuentra, lo recuerda (y guarda su copia) y devuelve su dirección.
 */
export async function findBigger(host: string, url: string, currentSize: number, skipGoogle = false): Promise<string | null> {
    if (probed[host] || running.has(host) || !navigator.onLine) return null
    running.add(host)
    const release = await networkSlot()
    const list = faviconSources(url, skipGoogle)
    // Se prueban todas a la vez; en cuanto una es de buen tamaño (128 px o más) no se espera al resto.
    const sizes: number[] = list.map(() => 0)
    let best = -1
    await new Promise<void>((resolve) => {
        let pending = list.length
        list.forEach((source, i) => {
            loadSize(source.src).then((w) => {
                sizes[i] = w
                if (w >= source.minSize && w > currentSize * 1.4 && (best === -1 || w > (sizes[best] ?? 0))) best = i
                if (--pending === 0 || (sizes[best] ?? 0) >= 128) resolve()
            })
        })
    })
    const winner = list[best]
    release()
    // Se marca como comprobada solo al terminar: si la pestaña se cierra a medias, se repite otro día.
    running.delete(host)
    probed[host] = true
    if (winner) {
        // El número guardado es siempre sobre la lista completa, con Google incluido.
        known[host] = best + (skipGoogle ? 1 : 0)
        wanted[host] = winner.src
    }
    // Todo se guarda a la vez y sin esperar, para que no quede a medias si se cierra la pestaña.
    await browser.storage.local.set({ [PROBED_KEY]: { ...probed }, [KEY]: $state.snapshot(known) })
    if (!winner) return null
    keepCopy(host, winner.src, true)
    return winner.src
}

/**
 * Guarda una copia del icono dentro de la extensión. Solo es posible si el servidor
 * lo permite (cabecera CORS); si no, el icono se sigue cargando de internet como hasta ahora.
 */
export async function keepCopy(host: string, src: string, force = false) {
    if (wanted[host] && wanted[host] !== src) return
    wanted[host] = src
    // Con copia o intento recientes no se toca la red; pasada una semana se renueva
    // (o se reintenta) por detrás y la copia solo se sustituye si la descarga sale bien.
    if (fetching.has(host)) return
    if (!force && Date.now() - (storedAt[host] ?? 0) < WEEK) return
    fetching.add(host)
    const release = await networkSlot()
    try {
        const res = await fetch(src, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' })
        if (!res.ok) throw new Error(String(res.status))
        const blob = await res.blob()
        if (!blob.type.startsWith('image/') || blob.size > MAX_BYTES) throw new Error('icono no copiable')
        const copy = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.onerror = () => reject(reader.error)
            reader.readAsDataURL(blob)
        })
        if (wanted[host] !== src) return
        delete stored[host] // al reinsertarla queda como la más reciente para la poda
        stored[host] = copy
        storedAt[host] = Date.now()
        pruneStored(host)
        persistData()
    } catch {
        // No se ha podido copiar (sin CORS, error o demasiado grande): se conserva la
        // copia anterior si la había y no se reintenta hasta dentro de una semana.
        if (wanted[host] === src) {
            storedAt[host] = Date.now()
            persistData()
        }
    } finally {
        release()
        fetching.delete(host)
    }
}

const plates = new Map<string, { color: string; sparse: boolean } | null>()

/**
 * Color de fondo para el relleno inteligente, sacado del color medio del propio icono:
 * un tono pastel algo más intenso, para que los iconos claros no se fundan con el recuadro.
 * Solo se puede leer un icono guardado dentro de la extensión; si no, devuelve null.
 */
export function plateFor(img: HTMLImageElement, host = ''): { color: string; sparse: boolean } | null {
    // La clave es el dominio, no la data URL entera del icono guardado.
    const src = host || (img.getAttribute('src') ?? '')
    if (plates.has(src)) return plates.get(src) ?? null
    let plate: { color: string; sparse: boolean } | null = null
    try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 16
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (ctx) {
            ctx.drawImage(img, 0, 0, 16, 16)
            const data = ctx.getImageData(0, 0, 16, 16).data
            let r = 0
            let g = 0
            let b = 0
            let weight = 0
            let covered = 0
            let lum = 0
            for (let i = 0; i < data.length; i += 4) {
                const a = (data[i + 3] ?? 0) / 255
                if (a < 0.2) continue
                covered += a
                lum += ((data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0)) / 3 * a
                // Los píxeles casi blancos cuentan poco: el color del icono está en el resto.
                const light = Math.min(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0) > 235 ? 0.15 : 1
                r += (data[i] ?? 0) * a * light
                g += (data[i + 1] ?? 0) * a * light
                b += (data[i + 2] ?? 0) * a * light
                weight += a * light
            }
            if (weight > 0) {
                const [h, s] = toHsl(r / weight, g / weight, b / weight)
                // Icono transparente o blanco sobre transparente: flota o desaparece sobre la
                // tarjeta, así que también lleva placa aunque sea grande. Si el dibujo es casi
                // blanco, la placa va oscura para que se vea.
                const sparse = covered / 256 < 0.6
                const pale = covered > 0 && lum / covered > 225
                const color =
                    sparse && pale
                        ? 'hsl(220 18% 16%)'
                        : s < 0.12
                          ? 'hsl(220 14% 86%)'
                          : `hsl(${Math.round(h)} ${Math.round(Math.min(75, Math.max(40, s * 100)))}% 84%)`
                plate = { color, sparse }
            }
        }
    } catch {
        plate = null // el icono viene de otra web y no deja leer sus colores
    }
    if (plates.size >= 200) plates.delete(plates.keys().next().value as string)
    plates.set(src, plate)
    return plate
}

function toHsl(r: number, g: number, b: number): [number, number, number] {
    r /= 255
    g /= 255
    b /= 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2
    if (max === min) return [0, 0, l]
    const d = max - min
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    return [h * 60, s, l]
}
