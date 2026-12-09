import type { WeatherCache, WeatherDay, WeatherPart } from './types'

const CACHE_KEY = 'weatherCache'
const MAX_AGE = 30 * 60 * 1000

export type WeatherIcon = 'sun' | 'moon' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

/** Códigos WMO de Open-Meteo → descripción e icono. */
export function describe(code: number, isDay = true): { text: string; icon: WeatherIcon } {
    if (code === 0) return { text: 'Despejado', icon: isDay ? 'sun' : 'moon' }
    if (code === 1) return { text: 'Casi despejado', icon: isDay ? 'sun' : 'moon' }
    if (code === 2) return { text: 'Nubes y claros', icon: 'partly' }
    if (code === 3) return { text: 'Nublado', icon: 'cloud' }
    if (code === 45 || code === 48) return { text: 'Niebla', icon: 'fog' }
    if (code >= 51 && code <= 55) return { text: 'Llovizna', icon: 'rain' }
    if (code === 56 || code === 57) return { text: 'Llovizna helada', icon: 'rain' }
    if (code === 61) return { text: 'Lluvia débil', icon: 'rain' }
    if (code === 63) return { text: 'Lluvia', icon: 'rain' }
    if (code === 65) return { text: 'Lluvia fuerte', icon: 'rain' }
    if (code === 66 || code === 67) return { text: 'Lluvia helada', icon: 'rain' }
    if (code >= 71 && code <= 77) return { text: 'Nieve', icon: 'snow' }
    if (code >= 80 && code <= 82) return { text: 'Chubascos', icon: 'rain' }
    if (code === 85 || code === 86) return { text: 'Chubascos de nieve', icon: 'snow' }
    if (code >= 95) return { text: 'Tormenta', icon: 'storm' }
    return { text: 'Variable', icon: 'partly' }
}

export async function geocode(name: string): Promise<{ label: string; lat: number; lon: number }> {
    const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name.trim())}&count=1&language=es&format=json`,
    )
    if (!res.ok) throw new Error('No se ha podido buscar la ciudad.')
    const json = await res.json()
    const place = json.results?.[0]
    if (!place) throw new Error(`No se ha encontrado «${name.trim()}».`)
    return { label: place.name, lat: place.latitude, lon: place.longitude }
}

export function currentPosition(): Promise<{ lat: number; lon: number }> {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) return reject(new Error('Este navegador no permite usar la ubicación.'))
        navigator.geolocation.getCurrentPosition(
            (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
            () => reject(new Error('No se ha podido obtener tu ubicación.')),
            { timeout: 15000, maximumAge: 60 * 60 * 1000 },
        )
    })
}

const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length))

export async function fetchWeather(lat: number, lon: number): Promise<WeatherCache> {
    const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        current: 'temperature_2m,weather_code,is_day',
        hourly: 'temperature_2m,precipitation_probability,weather_code',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min',
        timezone: 'auto',
        forecast_days: '5',
    })
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
    if (!res.ok) throw new Error('No se ha podido cargar el tiempo.')
    const j = await res.json()

    const today: string = j.daily.time[0]
    const hours: { h: number; temp: number; prob: number; code: number }[] = j.hourly.time
        .map((t: string, i: number) => ({
            day: t.slice(0, 10),
            h: Number(t.slice(11, 13)),
            temp: j.hourly.temperature_2m[i],
            prob: j.hourly.precipitation_probability[i] ?? 0,
            code: j.hourly.weather_code[i],
        }))
        .filter((x: { day: string }) => x.day === today)

    const part = (label: string, from: number, to: number, pick: number): WeatherPart => {
        const slice = hours.filter((x) => x.h >= from && x.h < to)
        return {
            label,
            temp: avg(slice.map((x) => x.temp)),
            prob: Math.max(0, ...slice.map((x) => x.prob)),
            code: (slice.find((x) => x.h === pick) ?? slice[0])?.code ?? 0,
        }
    }

    const days: WeatherDay[] = j.daily.time.slice(1, 5).map((date: string, i: number) => ({
        date,
        max: Math.round(j.daily.temperature_2m_max[i + 1]),
        min: Math.round(j.daily.temperature_2m_min[i + 1]),
        code: j.daily.weather_code[i + 1],
    }))

    return {
        at: Date.now(),
        key: `${lat.toFixed(3)},${lon.toFixed(3)}`,
        now: {
            temp: Math.round(j.current.temperature_2m),
            code: j.current.weather_code,
            isDay: j.current.is_day === 1,
            max: Math.round(j.daily.temperature_2m_max[0]),
            min: Math.round(j.daily.temperature_2m_min[0]),
        },
        parts: [part('Mañana', 6, 13, 10), part('Tarde', 13, 20, 16), part('Noche', 20, 24, 22)],
        days,
    }
}

export async function cachedWeather(): Promise<WeatherCache | null> {
    return ((await browser.storage.local.get(CACHE_KEY))[CACHE_KEY] as WeatherCache | undefined) ?? null
}

/** Devuelve el tiempo guardado y lo renueva si tiene más de media hora. */
export async function getWeather(lat: number, lon: number, force = false): Promise<{ data: WeatherCache | null; offline: boolean }> {
    const key = `${lat.toFixed(3)},${lon.toFixed(3)}`
    const cache = await cachedWeather()
    const fresh = cache && cache.key === key && Date.now() - cache.at < MAX_AGE
    if (fresh && !force) return { data: cache, offline: false }
    try {
        const data = await fetchWeather(lat, lon)
        await browser.storage.local.set({ [CACHE_KEY]: data })
        return { data, offline: false }
    } catch {
        return { data: cache && cache.key === key ? cache : null, offline: true }
    }
}
