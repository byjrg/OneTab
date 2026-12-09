<script lang="ts">
    import { ACCENTS } from '../lib/data'
    import { fontLabel } from '../lib/fonts'
    import { exportData } from '../lib/importer'
    import { db, ui } from '../lib/store.svelte'
    import type { IconShape, Theme } from '../lib/types'
    import { currentPosition, geocode } from '../lib/weather'
    import { refreshWeather } from '../lib/weatherState.svelte'
    import Icon from './Icon.svelte'
    import Switch from './Switch.svelte'

    const s = $derived(db.settings)
    let city = $state(db.settings.weather.label ?? '')
    let placeMsg = $state('')
    let busy = $state(false)
    let fileInput: HTMLInputElement | undefined = $state()

    const SQ36 =
        'M36 18 L35.9 21.8 L35.8 24.1 L35.5 25.9 L35.1 27.5 L34.6 28.9 L33.9 30.2 L33.2 31.3 L32.3 32.3 L31.3 33.2 L30.2 33.9 L28.9 34.6 L27.5 35.1 L25.9 35.5 L24.1 35.8 L21.8 35.9 L18 36 L14.2 35.9 L11.9 35.8 L10.1 35.5 L8.5 35.1 L7.1 34.6 L5.8 33.9 L4.7 33.2 L3.7 32.3 L2.8 31.3 L2.1 30.2 L1.4 28.9 L0.9 27.5 L0.5 25.9 L0.2 24.1 L0.1 21.8 L0 18 L0.1 14.2 L0.2 11.9 L0.5 10.1 L0.9 8.5 L1.4 7.1 L2.1 5.8 L2.8 4.7 L3.7 3.7 L4.7 2.8 L5.8 2.1 L7.1 1.4 L8.5 0.9 L10.1 0.5 L11.9 0.2 L14.2 0.1 L18 0 L21.8 0.1 L24.1 0.2 L25.9 0.5 L27.5 0.9 L28.9 1.4 L30.2 2.1 L31.3 2.8 L32.3 3.7 L33.2 4.7 L33.9 5.8 L34.6 7.1 L35.1 8.5 L35.5 10.1 L35.8 11.9 L35.9 14.2 Z'

    const THEMES: [Theme, string][] = [
        ['system', 'Sistema'],
        ['light', 'Claro'],
        ['dark', 'Oscuro'],
    ]
    const SHAPES: [IconShape, string][] = [
        ['oneui', 'One UI'],
        ['ios', 'iOS'],
        ['pixel', 'Pixel'],
    ]

    function back() {
        ui.screen = 'home'
    }

    async function setCity(e: SubmitEvent) {
        e.preventDefault()
        if (!city.trim()) return
        busy = true
        placeMsg = ''
        try {
            const place = await geocode(city)
            s.weather = place
            city = place.label
            placeMsg = `Usando el tiempo de ${place.label}.`
            refreshWeather(true)
        } catch (err) {
            placeMsg = (err as Error).message
        }
        busy = false
    }

    async function useLocation() {
        busy = true
        placeMsg = ''
        try {
            const { lat, lon } = await currentPosition()
            s.weather = { label: 'Tu ubicación', lat, lon }
            city = ''
            placeMsg = 'Usando tu ubicación actual.'
            refreshWeather(true)
        } catch (err) {
            placeMsg = (err as Error).message
        }
        busy = false
    }

    function exportFile() {
        const blob = new Blob([exportData($state.snapshot(db))], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'ajustes-onetab.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 5000)
    }

    async function importFile(e: Event) {
        const input = e.currentTarget as HTMLInputElement
        const file = input.files?.[0]
        input.value = ''
        if (file) ui.importText = await file.text()
    }

    function goHome(then: () => void) {
        ui.screen = 'home'
        then()
    }
</script>

<main class="settings">
    <header>
        <button type="button" class="back" aria-label="Volver" onclick={back}><Icon name="back" size={22} stroke={2} /></button>
        <h1>Opciones</h1>
    </header>

    {#if s.hideButtons || s.hideBar}
        <nav class="quick" aria-label="Enlaces">
            <button type="button" onclick={() => goHome(() => (ui.edit = 'new'))}><Icon name="plus" size={20} stroke={2} />Añadir</button>
            <button type="button" onclick={() => (ui.screen = 'arrange')}><Icon name="pencil" size={20} />Editar</button>
        </nav>
    {/if}

    <section>
        <h2>Apariencia</h2>
        <div class="card pad col">
            <div class="col8">
                <span class="label">Fondo</span>
                <div class="seg" role="group" aria-label="Fondo">
                    {#each THEMES as [value, text] (value)}
                        <button type="button" aria-pressed={s.theme === value} onclick={() => (s.theme = value)}>{text}</button>
                    {/each}
                </div>
            </div>
            <div class="row">
                <span class="label">Color</span>
                <div class="accents" role="group" aria-label="Color de acento">
                    {#each ACCENTS as a (a.value)}
                        <button
                            type="button"
                            aria-label={a.name}
                            aria-pressed={s.accent === a.value}
                            style:background={a.value}
                            style:--c={a.value}
                            onclick={() => (s.accent = a.value)}
                        ></button>
                    {/each}
                </div>
            </div>
            <div class="col8">
                <span class="label">Forma de los iconos</span>
                <div class="shapes" role="group" aria-label="Forma de los iconos">
                    {#each SHAPES as [value, text] (value)}
                        <button type="button" aria-pressed={s.iconShape === value} onclick={() => (s.iconShape = value)}>
                            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                                {#if value === 'oneui'}<path d={SQ36} />{:else if value === 'ios'}<rect width="36" height="36" rx="12.4" />{:else}<circle
                                        cx="18"
                                        cy="18"
                                        r="18"
                                    />{/if}
                            </svg>
                            {text}
                        </button>
                    {/each}
                </div>
            </div>
            <button type="button" class="row link" onclick={() => (ui.screen = 'fonts')}>
                <span class="label">Fuente</span>
                <span class="value">{fontLabel(s.font.id, s.font.custom)} ›</span>
            </button>
        </div>
    </section>

    <section>
        <h2>Enlaces</h2>
        <div class="card list">
            <div class="item">
                <span class="label">Por fila</span>
                <div class="stepper">
                    <button type="button" aria-label="Menos" disabled={s.perRow <= 3} onclick={() => s.perRow--}>−</button>
                    <span aria-live="polite">{s.perRow}</span>
                    <button type="button" aria-label="Más" disabled={s.perRow >= 6} onclick={() => s.perRow++}>+</button>
                </div>
            </div>
            <div class="item">
                <span class="two">
                    <span class="label">Varias páginas</span>
                    <span class="hint">{s.groups ? 'No disponible con grupos' : 'Desliza para pasar de una a otra'}</span>
                </span>
                <Switch bind:checked={s.pages} label="Varias páginas" disabled={s.groups} />
            </div>
            <div class="item">
                <span class="two">
                    <span class="label">Grupos</span>
                    <span class="hint">Organiza los enlaces por temas</span>
                </span>
                <Switch bind:checked={s.groups} label="Grupos" />
            </div>
            <div class="item">
                <span class="label">Mostrar nombres</span>
                <Switch bind:checked={s.showNames} label="Mostrar nombres" />
            </div>
            <div class="item">
                <span class="label">Abrir en pestaña nueva</span>
                <Switch bind:checked={s.newTab} label="Abrir en pestaña nueva" />
            </div>
        </div>
    </section>

    {#if s.groups}
        <section>
            <h2>Grupos</h2>
            <button type="button" class="card list nav" onclick={() => (ui.screen = 'arrange')}>
                <span class="two">
                    <span class="label">Gestionar grupos</span>
                    <span class="hint">Crear, renombrar y ordenar</span>
                </span>
                <Icon name="chevron" size={20} stroke={2} />
            </button>
        </section>
    {/if}

    <section>
        <h2>Barra inferior</h2>
        <div class="card list">
            <div class="item">
                <span class="two">
                    <span class="label">Ocultar la barra</span>
                    <span class="hint">Opciones se abre con los tres puntos de arriba</span>
                </span>
                <Switch bind:checked={s.hideBar} label="Ocultar la barra" />
            </div>
            {#if !s.hideBar}
            <div class="item">
                <span class="two">
                    <span class="label">Ocultar Añadir y Editar</span>
                    <span class="hint">Pasan a la parte superior de Opciones</span>
                </span>
                <Switch bind:checked={s.hideButtons} label="Ocultar Añadir y Editar" />
            </div>
            {/if}
            {#if s.hideButtons && !s.hideBar}
                <div class="item col8 tall">
                    <span class="label">Sustituir por</span>
                    <div class="seg" role="group" aria-label="Sustituir por">
                        <button type="button" aria-pressed={s.replaceWith === 'weather'} onclick={() => (s.replaceWith = 'weather')}>Fecha y tiempo</button>
                        <button type="button" aria-pressed={s.replaceWith === 'search'} onclick={() => (s.replaceWith = 'search')}>Búsqueda de Google</button>
                    </div>
                </div>
                {#if s.replaceWith === 'weather'}
                    <form class="item col8 tall last" onsubmit={setCity}>
                        <label class="col8 label" for="city">Lugar del tiempo</label>
                        <div class="cityrow">
                            <input id="city" class="input" bind:value={city} placeholder="Escribe una ciudad" autocomplete="off" enterkeyhint="search" />
                            <button type="submit" class="btn btn-tonal" disabled={busy || !city.trim()}>Buscar</button>
                        </div>
                        <button type="button" class="btn btn-tonal" disabled={busy} onclick={useLocation}><Icon name="locate" size={18} />Usar mi ubicación</button>
                        <p class="hint">{placeMsg || 'El navegador te pedirá permiso la primera vez.'}</p>
                    </form>
                {/if}
            {/if}
        </div>
    </section>

    <section>
        <h2>Copia de seguridad</h2>
        <div class="card pad">
            <div class="two-btn">
                <button type="button" class="btn btn-tonal" onclick={exportFile}>Exportar</button>
                <button type="button" class="btn btn-tonal" onclick={() => fileInput?.click()}>Importar</button>
            </div>
            <input bind:this={fileInput} type="file" accept="application/json,.json" hidden onchange={importFile} />
        </div>
    </section>

    <p class="foot">
        OneTab 2.5 · inspirado en <a href="https://github.com/victrme/Bonjourr" target="_blank" rel="noreferrer">Bonjourr</a>
    </p>
</main>

<style>
    .settings {
        height: 100%;
        overflow-y: auto;
        max-width: 640px;
        margin: 0 auto;
        padding: 0 16px calc(24px + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        gap: 14px;
        background: var(--page);
    }
    :global(html:has(.settings)),
    :global(body:has(.settings)) {
        background: var(--page);
    }
    header {
        flex: none;
        height: 128px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: calc(14px + env(safe-area-inset-top)) 4px 4px;
    }
    h1 {
        margin: 0 0 0 8px;
        font-size: 32px;
        font-weight: 600;
        letter-spacing: -0.02em;
    }
    .back {
        width: 44px;
        height: 44px;
        border-radius: 22px;
        border: none;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .quick {
        display: flex;
        gap: 10px;
    }
    .quick button {
        flex: 1;
        height: 56px;
        border: none;
        border-radius: 28px;
        background: var(--card);
        font-size: 16px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
    }
    section {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    h2 {
        margin: 0 12px;
        font-size: 13px;
        font-weight: 600;
        color: var(--soft);
    }
    .card {
        background: var(--card);
        border-radius: 28px;
    }
    .pad {
        padding: 14px 18px;
    }
    .col {
        display: flex;
        flex-direction: column;
        gap: 14px;
    }
    .col8 {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .label {
        font-size: 16px;
        font-weight: 500;
        color: var(--text);
    }
    .hint {
        margin: 0;
        font-size: 13px;
        color: var(--soft);
    }
    .two {
        display: flex;
        flex-direction: column;
        gap: 2px;
        text-align: left;
    }
    .link {
        min-height: 32px;
        border: none;
        background: none;
        padding: 0;
    }
    .value {
        font-size: 15px;
        font-weight: 500;
        color: var(--accent-text);
    }
    .accents {
        display: flex;
        gap: 8px;
    }
    .accents button {
        width: 32px;
        height: 32px;
        border-radius: 16px;
        border: none;
        padding: 0;
    }
    .accents button[aria-pressed='true'] {
        border: 3px solid var(--card);
        box-shadow: 0 0 0 2px var(--c);
    }
    .shapes {
        display: flex;
        gap: 8px;
    }
    .shapes button {
        flex: 1;
        height: 84px;
        border: 1px solid var(--opt-border);
        border-radius: 20px;
        background: var(--card);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 500;
        color: var(--soft);
        padding: 0;
    }
    .shapes svg {
        fill: var(--badge);
    }
    .shapes button[aria-pressed='true'] {
        border: 2px solid var(--accent);
        background: var(--opt-sel);
        color: var(--text);
        font-weight: 600;
    }
    .shapes button[aria-pressed='true'] svg {
        fill: var(--accent);
    }
    .list {
        padding: 4px 18px;
    }
    .item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 62px;
        border-bottom: 1px solid var(--divider);
    }
    .item:last-child {
        border-bottom: none;
    }
    .item.tall {
        align-items: stretch;
        padding: 14px 0;
    }
    .stepper {
        display: flex;
        align-items: center;
        gap: 4px;
    }
    .stepper button {
        width: 36px;
        height: 36px;
        border-radius: 18px;
        border: none;
        background: var(--tonal);
        font-size: 18px;
        font-weight: 600;
    }
    .stepper button:disabled {
        opacity: 0.4;
    }
    .stepper span {
        width: 28px;
        text-align: center;
        font-size: 16px;
        font-weight: 600;
    }
    .nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 66px;
        border: none;
        color: var(--soft);
        width: 100%;
    }
    .cityrow {
        display: flex;
        gap: 8px;
    }
    .cityrow .input {
        flex: 1;
        min-width: 0;
        background: var(--input-bg);
    }
    .cityrow .btn {
        flex: none;
        height: 52px;
        border-radius: 26px;
    }
    .two-btn {
        display: flex;
        gap: 8px;
    }
    .two-btn .btn {
        flex: 1;
    }
    .foot {
        margin: 2px 0 0;
        text-align: center;
        font-size: 12px;
        color: var(--soft);
    }
    .foot a {
        text-decoration: underline;
    }
</style>
