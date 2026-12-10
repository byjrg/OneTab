<script lang="ts">
    // El toque que abre el panel no debe cerrarlo al caer sobre el fondo recién aparecido.
    const openedAt = Date.now()
    const closeFromScrim = (close: () => void) => {
        if (Date.now() - openedAt > 400) close()
    }
    import { db, ui } from '../lib/store.svelte'
    import { describe } from '../lib/weather'
    import { refreshWeather, wx } from '../lib/weatherState.svelte'
    import Icon from './Icon.svelte'

    const close = () => (ui.weather = false)
    const place = $derived(db.settings.weather.label)
    const hasPlace = $derived(db.settings.weather.lat !== undefined)
    const data = $derived(wx.data)
    const now = $derived(data ? describe(data.now.code, data.now.isDay) : null)

    $effect(() => {
        refreshWeather()
    })

    const dayName = (iso: string) => {
        const text = new Date(`${iso}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long' })
        return text.charAt(0).toUpperCase() + text.slice(1)
    }
    const hhmm = (ms: number) => new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    const partIcon = (code: number, label: string) => describe(code, label !== 'Noche').icon

    function openSettings() {
        close()
        ui.screen = 'settings'
    }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

<button class="scrim" type="button" aria-label="Cerrar el tiempo" onclick={() => closeFromScrim(close)}></button>
<div class="panel" role="dialog" aria-modal="true" aria-labelledby="w-title">
    <h2 id="w-title" class="panel-title">{place ? `El tiempo · ${place}` : 'El tiempo'}</h2>

    {#if !hasPlace}
        <p class="empty">Elige una ciudad o usa tu ubicación para ver el tiempo.</p>
        <button class="btn btn-primary" type="button" onclick={openSettings}>Ir a Opciones</button>
    {:else if !data}
        <p class="empty">{wx.loading ? 'Cargando el tiempo…' : 'No se ha podido cargar el tiempo. Comprueba la conexión.'}</p>
    {:else}
        <div class="now">
            <span class="accent"><Icon name={now!.icon} size={44} stroke={1.6} /></span>
            <span class="big">{data.now.temp}°</span>
            <span class="desc">
                <strong>{now!.text}</strong>
                <span>Máx. {data.now.max}° · Mín. {data.now.min}°</span>
            </span>
        </div>

        <div class="parts">
            {#each data.parts as p (p.label)}
                <div class="part">
                    <span class="label">{p.label}</span>
                    <span class="accent"><Icon name={partIcon(p.code, p.label)} size={28} /></span>
                    <span class="t">{p.temp}°</span>
                    <span class="prob">Lluvia {p.prob}%</span>
                </div>
            {/each}
        </div>

        <ul class="days">
            {#each data.days as d (d.date)}
                <li>
                    <span class="day">{dayName(d.date)}</span>
                    <span class="accent"><Icon name={describe(d.code).icon} size={24} /></span>
                    <span class="ddesc">{describe(d.code).text}</span>
                    <span class="max">{d.max}°</span>
                    <span class="min">{d.min}°</span>
                </li>
            {/each}
        </ul>

        {#if wx.offline}
            <p class="foot"><Icon name="offline" size={16} />Sin conexión · datos de las {hhmm(data.at)}</p>
        {:else}
            <p class="foot">Actualizado a las {hhmm(data.at)} · Open-Meteo</p>
        {/if}
    {/if}
</div>

<style>
    .panel {
        padding: 22px 18px 18px;
        display: flex;
        flex-direction: column;
        gap: 18px;
    }
    .empty {
        margin: 0;
        text-align: center;
        color: var(--soft);
        font-size: 15px;
        line-height: 1.45;
    }
    .accent {
        color: var(--accent-text);
        display: flex;
    }
    .now {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
    }
    .big {
        font-size: 52px;
        font-weight: 600;
        letter-spacing: -0.03em;
        line-height: 1;
    }
    .desc {
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 13px;
        color: var(--soft);
    }
    .desc strong {
        font-size: 16px;
        font-weight: 600;
        color: var(--text);
    }
    .parts {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
    }
    .part {
        background: var(--tonal);
        border-radius: 20px;
        padding: 12px 6px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
    }
    .label {
        font-size: 13px;
        font-weight: 600;
        color: var(--soft);
    }
    .t {
        font-size: 18px;
        font-weight: 600;
    }
    .prob {
        font-size: 12px;
        color: var(--soft);
    }
    .days {
        margin: 0;
        padding: 0;
        list-style: none;
        border-top: 1px solid var(--divider);
    }
    .days li {
        display: flex;
        align-items: center;
        gap: 12px;
        height: 52px;
        border-bottom: 1px solid var(--divider);
    }
    .days li:last-child {
        border-bottom: none;
    }
    .day {
        width: 76px;
        font-size: 15px;
        font-weight: 600;
    }
    .ddesc {
        flex: 1;
        min-width: 0;
        font-size: 14px;
        color: var(--soft);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .max {
        font-size: 15px;
        font-weight: 600;
    }
    .min {
        font-size: 15px;
        color: var(--soft);
        width: 28px;
        text-align: right;
    }
    .foot {
        margin: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-size: 13px;
        color: var(--soft);
    }
</style>
