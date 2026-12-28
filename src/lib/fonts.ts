import type { CustomFont, FontWeight } from './types'

import inter400 from '@fontsource/inter/files/inter-latin-400-normal.woff2?url'
import inter500 from '@fontsource/inter/files/inter-latin-500-normal.woff2?url'
import inter700 from '@fontsource/inter/files/inter-latin-700-normal.woff2?url'
import roboto400 from '@fontsource/roboto/files/roboto-latin-400-normal.woff2?url'
import roboto500 from '@fontsource/roboto/files/roboto-latin-500-normal.woff2?url'
import roboto700 from '@fontsource/roboto/files/roboto-latin-700-normal.woff2?url'
import manrope400 from '@fontsource/manrope/files/manrope-latin-400-normal.woff2?url'
import manrope500 from '@fontsource/manrope/files/manrope-latin-500-normal.woff2?url'
import manrope700 from '@fontsource/manrope/files/manrope-latin-700-normal.woff2?url'
import jakarta400 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2?url'
import jakarta500 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2?url'
import jakarta700 from '@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2?url'
import dm400 from '@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2?url'
import dm500 from '@fontsource/dm-sans/files/dm-sans-latin-500-normal.woff2?url'
import dm700 from '@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2?url'
import outfit400 from '@fontsource/outfit/files/outfit-latin-400-normal.woff2?url'
import outfit500 from '@fontsource/outfit/files/outfit-latin-500-normal.woff2?url'
import outfit700 from '@fontsource/outfit/files/outfit-latin-700-normal.woff2?url'
import figtree400 from '@fontsource/figtree/files/figtree-latin-400-normal.woff2?url'
import figtree500 from '@fontsource/figtree/files/figtree-latin-500-normal.woff2?url'
import figtree700 from '@fontsource/figtree/files/figtree-latin-700-normal.woff2?url'
import nunito400 from '@fontsource/nunito/files/nunito-latin-400-normal.woff2?url'
import nunito500 from '@fontsource/nunito/files/nunito-latin-500-normal.woff2?url'
import nunito700 from '@fontsource/nunito/files/nunito-latin-700-normal.woff2?url'
import lexend400 from '@fontsource/lexend/files/lexend-latin-400-normal.woff2?url'
import lexend500 from '@fontsource/lexend/files/lexend-latin-500-normal.woff2?url'
import lexend700 from '@fontsource/lexend/files/lexend-latin-700-normal.woff2?url'

export interface BundledFont {
    id: string
    name: string
    family: string
    files: Record<FontWeight, string>
}

export const SYSTEM_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

/** Fuentes incluidas en la extensión: funcionan sin conexión y solo se cargan cuando se usan. */
export const BUNDLED: BundledFont[] = [
    { id: 'inter', name: 'Inter', family: 'Inter', files: { 400: inter400, 500: inter500, 700: inter700 } },
    { id: 'roboto', name: 'Roboto', family: 'Roboto', files: { 400: roboto400, 500: roboto500, 700: roboto700 } },
    { id: 'manrope', name: 'Manrope', family: 'Manrope', files: { 400: manrope400, 500: manrope500, 700: manrope700 } },
    { id: 'jakarta', name: 'Plus Jakarta Sans', family: 'Plus Jakarta Sans', files: { 400: jakarta400, 500: jakarta500, 700: jakarta700 } },
    { id: 'dm', name: 'DM Sans', family: 'DM Sans', files: { 400: dm400, 500: dm500, 700: dm700 } },
    { id: 'outfit', name: 'Outfit', family: 'Outfit', files: { 400: outfit400, 500: outfit500, 700: outfit700 } },
    { id: 'figtree', name: 'Figtree', family: 'Figtree', files: { 400: figtree400, 500: figtree500, 700: figtree700 } },
    { id: 'nunito', name: 'Nunito', family: 'Nunito', files: { 400: nunito400, 500: nunito500, 700: nunito700 } },
    { id: 'lexend', name: 'Lexend', family: 'Lexend', files: { 400: lexend400, 500: lexend500, 700: lexend700 } },
]

const loaded = new Set<string>()

async function addFace(family: string, source: string | ArrayBuffer, weight: FontWeight) {
    const key = `${family}|${weight}`
    if (loaded.has(key)) return
    loaded.add(key)
    try {
        const face = new FontFace(family, typeof source === 'string' ? `url(${source})` : source, { weight: String(weight), display: 'swap' })
        document.fonts.add(await face.load())
    } catch {
        loaded.delete(key)
    }
}

export function loadBundled(id: string, weight: FontWeight) {
    const font = BUNDLED.find((f) => f.id === id)
    return font ? addFace(font.family, font.files[weight], weight) : Promise.resolve()
}

function b64ToBuffer(b64: string): ArrayBuffer {
    const bin = atob(b64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes.buffer
}

function bufferToB64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer)
    let bin = ''
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(bin)
}

export function loadCustom(font: CustomFont, weight: FontWeight) {
    const file = font.files[weight] ?? font.files[400] ?? Object.values(font.files)[0]
    return file ? addFace(font.family, b64ToBuffer(file), weight) : Promise.resolve()
}

/**
 * Descarga una fuente de Google Fonts una sola vez (solo el alfabeto latino, que incluye el español)
 * y la devuelve para guardarla en la extensión.
 */
export async function downloadGoogleFont(name: string): Promise<CustomFont> {
    const family = name.trim().replace(/\s+/g, ' ')
    if (!family) throw new Error('Escribe el nombre de una fuente.')
    const query = encodeURIComponent(family).replace(/%20/g, '+')
    let css = ''
    for (const axis of [':wght@400;500;700', '']) {
        const res = await fetch(`https://fonts.googleapis.com/css2?family=${query}${axis}&display=swap`)
        if (res.ok) {
            css = await res.text()
            break
        }
    }
    if (!css) throw new Error(`No se ha encontrado «${family}» en Google Fonts.`)

    const files: CustomFont['files'] = {}
    const blocks = css.split('@font-face').slice(1)
    for (const weight of [400, 500, 700] as FontWeight[]) {
        const candidates = blocks.filter((b) => new RegExp(`font-weight:\\s*${weight}\\b`).test(b))
        const block = candidates.find((b) => b.includes('U+0000-00FF')) ?? candidates.at(-1)
        const url = block?.match(/url\((https:[^)]+)\)/)?.[1]
        if (!url || files[weight]) continue
        const res = await fetch(url)
        if (res.ok) files[weight] = bufferToB64(await res.arrayBuffer())
    }
    if (!Object.keys(files).length) throw new Error(`No se ha podido descargar «${family}».`)
    return { family, files }
}

/** Familia CSS para un id de fuente guardado. */
export function cssFamily(id: string, custom?: CustomFont): string {
    if (id === 'system') return SYSTEM_FONT
    const bundled = BUNDLED.find((f) => f.id === id)
    if (bundled) return `"${bundled.family}", ${SYSTEM_FONT}`
    if (id.startsWith('google:') && custom) return `"${custom.family}", ${SYSTEM_FONT}`
    return SYSTEM_FONT
}

export function fontLabel(id: string, custom?: CustomFont): string {
    if (id === 'system') return 'Del sistema'
    return BUNDLED.find((f) => f.id === id)?.name ?? custom?.family ?? id.replace(/^google:/, '')
}
