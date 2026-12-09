import { db } from './store.svelte'
import type { WeatherCache } from './types'
import { getWeather } from './weather'

export const wx = $state({
    data: null as WeatherCache | null,
    offline: false,
    loading: false,
})

export async function refreshWeather(force = false) {
    const { lat, lon } = db.settings.weather
    if (lat === undefined || lon === undefined) {
        wx.data = null
        return
    }
    wx.loading = true
    const res = await getWeather(lat, lon, force)
    wx.data = res.data
    wx.offline = res.offline
    wx.loading = false
}
