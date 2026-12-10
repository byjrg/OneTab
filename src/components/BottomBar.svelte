<script lang="ts">
    import { db, ui } from '../lib/store.svelte'
    import { describe } from '../lib/weather'
    import { refreshWeather, wx } from '../lib/weatherState.svelte'
    import Icon from './Icon.svelte'

    let now = $state(new Date())
    let query = $state('')

    const s = $derived(db.settings)
    const mode = $derived(s.hideButtons ? s.replaceWith : 'buttons')

    $effect(() => {
        if (mode !== 'weather') return
        let timer: ReturnType<typeof setTimeout>
        const tick = () => {
            now = new Date()
            timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50)
        }
        tick()
        return () => clearTimeout(timer)
    })

    $effect(() => {
        if (mode === 'weather') {
            void s.weather.lat
            void s.weather.lon
            refreshWeather()
        }
    })

    const time = $derived(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }))
    const date = $derived.by(() => {
        const text = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '')
        return text.charAt(0).toUpperCase() + text.slice(1)
    })
    const weather = $derived(wx.data ? describe(wx.data.now.code, wx.data.now.isDay) : null)

    function search(e: SubmitEvent) {
        e.preventDefault()
        const q = query.trim()
        if (q) location.href = `https://www.google.com/search?q=${encodeURIComponent(q)}`
    }
</script>

<nav class="bar" aria-label="Acciones">
    <button class="pill round gear" type="button" onclick={() => (ui.screen = 'settings')} aria-label="Opciones">
        <Icon name="gear" size={24} stroke={1.6} />
    </button>
    {#if mode === 'search'}
        <form class="pill search" role="search" onsubmit={search}>
            <Icon name="search" size={20} stroke={2} />
            <input type="search" bind:value={query} placeholder="Buscar en Google" aria-label="Buscar en Google" enterkeyhint="search" />
        </form>
    {:else if mode === 'weather'}
        <button class="pill weather" type="button" onclick={() => (ui.weather = true)} aria-label="Fecha, hora y tiempo">
            <span class="time">{time}</span>
            <span class="sep"></span>
            <span class="date">
                <span class="d1">{date}</span>
                <span class="d2">{weather ? weather.text : s.weather.lat === undefined ? 'Elige tu ciudad' : ' '}</span>
            </span>
            {#if wx.data && weather}
                <span class="temp"><Icon name={weather.icon} size={24} />{wx.data.now.temp}°</span>
            {/if}
        </button>
    {:else}
        <button class="pill round" type="button" onclick={() => (ui.screen = 'arrange')} aria-label="Editar enlaces">
            <Icon name="pencil" size={22} />
        </button>
        <button class="pill add" type="button" onclick={() => (ui.edit = 'new')}>
            <Icon name="plus" size={20} stroke={2} />
            Añadir enlace
        </button>
    {/if}
</nav>

<style>
    .bar {
        flex: none;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    .add {
        flex: 1;
        min-width: 0;
        gap: 10px;
        padding: 0 20px;
        font-size: 16px;
        font-weight: 600;
    }
    .gear {
        background: var(--accent);
        color: #fff;
        box-shadow: none;
    }
    .search {
        flex: 1;
        min-width: 0;
        margin: 0;
        gap: 12px;
        padding: 0 20px;
        color: var(--soft);
    }
    .search input {
        flex: 1;
        min-width: 0;
        border: none;
        background: transparent;
        font-size: 16px;
        font-weight: 500;
        color: var(--text);
        outline: none;
    }
    .search input::-webkit-search-cancel-button {
        display: none;
    }
    .weather {
        flex: 1;
        min-width: 0;
        gap: 12px;
        padding: 0 20px 0 22px;
        text-align: left;
    }
    .time {
        font-size: 22px;
        font-weight: 600;
        letter-spacing: -0.02em;
        font-variant-numeric: tabular-nums;
    }
    .sep {
        width: 1px;
        height: 26px;
        background: var(--divider);
    }
    .date {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
        font-size: 13px;
    }
    .d1 {
        font-weight: 600;
    }
    .d1,
    .d2 {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .d2 {
        color: var(--soft);
    }
    .temp {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 20px;
        font-weight: 600;
    }
</style>
