<script lang="ts">
    import { ACCENTS, WALLPAPERS } from '../lib/data'
    import { fontLabel } from '../lib/fonts'
    import { exportData } from '../lib/importer'
    import { db, ui } from '../lib/store.svelte'
    import { openOneTab } from '../lib/open'
    import type { GroupTitle, IconShape, Theme, WallpaperKind } from '../lib/types'
    import logo from '../../public/icon/onetab.svg?raw'
    import AddCurrent from './AddCurrent.svelte'
    import Icon from './Icon.svelte'
    import Switch from './Switch.svelte'
    import { radioGroup } from '../lib/radio'

    const s = $derived(db.settings)
    const currentWallpaper = $derived(WALLPAPERS.find((w) => w.value === s.wallpaper) ?? WALLPAPERS[0]!)
    // Qué galería de fondos se está mirando; empieza en la del fondo elegido y
    // cambiar de galería no cambia el fondo hasta tocar una miniatura.
    let wallpaperKind = $state<WallpaperKind | null>(null)
    const shownKind = $derived(wallpaperKind ?? currentWallpaper.kind)
    const version = browser.runtime.getManifest().version
    let exported = $state(false)

    const SQ36 =
        'M36 18 L35.9 21.8 L35.8 24.1 L35.5 25.9 L35.1 27.5 L34.6 28.9 L33.9 30.2 L33.2 31.3 L32.3 32.3 L31.3 33.2 L30.2 33.9 L28.9 34.6 L27.5 35.1 L25.9 35.5 L24.1 35.8 L21.8 35.9 L18 36 L14.2 35.9 L11.9 35.8 L10.1 35.5 L8.5 35.1 L7.1 34.6 L5.8 33.9 L4.7 33.2 L3.7 32.3 L2.8 31.3 L2.1 30.2 L1.4 28.9 L0.9 27.5 L0.5 25.9 L0.2 24.1 L0.1 21.8 L0 18 L0.1 14.2 L0.2 11.9 L0.5 10.1 L0.9 8.5 L1.4 7.1 L2.1 5.8 L2.8 4.7 L3.7 3.7 L4.7 2.8 L5.8 2.1 L7.1 1.4 L8.5 0.9 L10.1 0.5 L11.9 0.2 L14.2 0.1 L18 0 L21.8 0.1 L24.1 0.2 L25.9 0.5 L27.5 0.9 L28.9 1.4 L30.2 2.1 L31.3 2.8 L32.3 3.7 L33.2 4.7 L33.9 5.8 L34.6 7.1 L35.1 8.5 L35.5 10.1 L35.8 11.9 L35.9 14.2 Z'

    const THEMES: [Theme, string][] = [
        ['system', 'Sistema'],
        ['light', 'Claro'],
        ['dark', 'Oscuro'],
    ]
    const GROUP_TITLES: [GroupTitle, string][] = [
        ['bar', 'Barra'],
        ['band', 'Banda'],
        ['line', 'Línea'],
    ]
    const SHAPES: [IconShape, string][] = [
        ['oneui', 'One UI'],
        ['ios', 'iOS'],
        ['pixel', 'Pixel'],
    ]

    function exportFile() {
        const blob = new Blob([exportData($state.snapshot(db))], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'ajustes-onetab.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 5000)
        exported = true
        setTimeout(() => (exported = false), 2500)
    }

</script>

{#snippet switchRow(label: string, hint: string, checked: boolean, disabled: boolean, toggle: () => void)}
        <button type="button" class="item switch-row" role="switch" aria-checked={checked} {disabled} onclick={toggle}>
            <span class="two">
                <span class="label">{label}</span>
                {#if hint}<span class="hint">{hint}</span>{/if}
            </span>
            <Switch {checked} {disabled} />
        </button>
{/snippet}

<main class="settings">
    <header>
        <span class="logo" aria-hidden="true">{@html logo}</span>
        <h1>OneTab</h1>
    </header>

    <AddCurrent />

    <nav class="quick" aria-label="Enlaces">
        <button type="button" onclick={() => openOneTab('add')}><Icon name="plus" size={22} stroke={2} />Añadir</button>
        <button type="button" onclick={() => openOneTab('arrange')}><Icon name="pencil" size={22} />Organizar</button>
        <button type="button" onclick={() => openOneTab()}><Icon name="open" size={22} />Abrir</button>
    </nav>
    <p class="tip">Mantén pulsado un enlace para editarlo, organizarlo o eliminarlo.</p>

    <section>
        <h2>Apariencia</h2>
        <div class="card pad col">
            <div class="col8">
                <span class="label">Tema</span>
                <div class="seg" role="radiogroup" aria-label="Tema" use:radioGroup>
                    {#each THEMES as [value, text] (value)}
                        <button type="button" role="radio" aria-checked={s.theme === value} onclick={() => (s.theme = value)}>{text}</button>
                    {/each}
                </div>
            </div>
            <div class="col8">
                <span class="label">Fondo de pantalla</span>
                <div class="seg" role="radiogroup" aria-label="Tipo de fondo" use:radioGroup>
                    <button type="button" role="radio" aria-checked={shownKind === 'solid'} onclick={() => (wallpaperKind = 'solid')}>Sólido</button>
                    <button type="button" role="radio" aria-checked={shownKind === 'gradient'} onclick={() => (wallpaperKind = 'gradient')}>Degradado</button>
                    <button type="button" role="radio" aria-checked={shownKind === 'mesh'} onclick={() => (wallpaperKind = 'mesh')}>Malla</button>
                </div>
                <div class="wallpapers" role="radiogroup" aria-label="Fondo de pantalla" use:radioGroup>
                    {#each WALLPAPERS.filter((w) => w.kind === shownKind) as wp (wp.value)}
                        <button
                            type="button"
                            role="radio"
                            aria-label="Fondo {wp.name}"
                            aria-checked={s.wallpaper === wp.value}
                            onclick={() => (s.wallpaper = wp.value)}
                        >
                            <span
                                class="thumb"
                                style:background="linear-gradient(120deg, {wp.day[0]}, {wp.day[1]} 55%, {wp.night[1]} 55%, {wp.night[2]})"
                            ></span>
                            {wp.name}
                        </button>
                    {/each}
                </div>
            </div>
            <div class="col8">
                <span class="label">Color</span>
                <div class="accents" role="radiogroup" aria-label="Color de acento" use:radioGroup>
                    <button
                        type="button"
                        role="radio"
                        aria-label="Automático, según el fondo"
                        aria-checked={s.accentAuto}
                        style:--c={currentWallpaper.accentDay}
                        onclick={() => (s.accentAuto = true)}
                    >
                        <span style:background="linear-gradient(120deg, {currentWallpaper.accentDay} 50%, {currentWallpaper.accentNight} 50%)"></span>
                        Auto
                    </button>
                    {#each ACCENTS as a (a.value)}
                        <button
                            type="button"
                            role="radio"
                            aria-label={a.name}
                            aria-checked={!s.accentAuto && s.accent === a.value}
                            style:--c={a.value}
                            onclick={() => {
                                s.accent = a.value
                                s.accentAuto = false
                            }}
                        >
                            <span style:background={a.value}></span>
                            {a.short}
                        </button>
                    {/each}
                </div>
            </div>
            <div class="col8">
                <span class="label">Forma de los iconos</span>
                <div class="shapes" role="radiogroup" aria-label="Forma de los iconos" use:radioGroup>
                    {#each SHAPES as [value, text] (value)}
                        <button type="button" role="radio" aria-checked={s.iconShape === value} onclick={() => (s.iconShape = value)}>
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
            <div class="col8">
                <span class="label">Iconos de las webs</span>
                <div class="seg" role="radiogroup" aria-label="Iconos de las webs" use:radioGroup>
                    <button type="button" role="radio" aria-checked={s.iconFill === 'center'} onclick={() => (s.iconFill = 'center')}>Centrados</button>
                    <button type="button" role="radio" aria-checked={s.iconFill === 'fill'} onclick={() => (s.iconFill = 'fill')}>Rellenar</button>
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
            {@render switchRow('Varias páginas', s.groups ? 'No disponible con grupos' : 'Desliza para pasar de una a otra', s.pages, s.groups, () => (s.pages = !s.pages))}
            {@render switchRow('Grupos', 'Organiza los enlaces por temas', s.groups, false, () => (s.groups = !s.groups))}
            {@render switchRow('Dock de imprescindibles', 'Hasta cinco fijados abajo, siempre visibles. Se fijan con pulsación larga', s.dock, false, () => (s.dock = !s.dock))}
            {@render switchRow('Rejilla abajo', 'Ancla los enlaces cerca del pulgar', s.anchorBottom, false, () => (s.anchorBottom = !s.anchorBottom))}
            {@render switchRow('Mostrar nombres', '', s.showNames, false, () => (s.showNames = !s.showNames))}
            {@render switchRow('Abrir en pestaña nueva', '', s.newTab, false, () => (s.newTab = !s.newTab))}
            {@render switchRow('Iconos sin Google', 'Busca el icono en la propia web, sin pasar por Google', s.noGoogleIcons, false, () => (s.noGoogleIcons = !s.noGoogleIcons))}
        </div>
    </section>

    {#if s.groups}
        <section>
            <h2>Grupos</h2>
            <div class="card pad col8">
                <span class="label">Título de grupo</span>
                <div class="seg" role="radiogroup" aria-label="Título de grupo" use:radioGroup>
                    {#each GROUP_TITLES as [value, text] (value)}
                        <button type="button" role="radio" aria-checked={s.groupTitle === value} onclick={() => (s.groupTitle = value)}>{text}</button>
                    {/each}
                </div>
            </div>
            <button type="button" class="card list nav" onclick={() => openOneTab('arrange')}>
                <span class="two">
                    <span class="label">Gestionar grupos</span>
                    <span class="hint">Crear, renombrar y ordenar</span>
                </span>
                <Icon name="chevron" size={20} stroke={2} />
            </button>
        </section>
    {/if}

    <section>
        <h2>Copia de seguridad</h2>
        <div class="card pad">
            <div class="two-btn">
                <button type="button" class="btn btn-tonal" onclick={exportFile}>{exported ? 'Exportado ✓' : 'Exportar'}</button>
                <button type="button" class="btn btn-tonal" onclick={() => openOneTab('import')}>Importar</button>
            </div>
        </div>
    </section>

    <p class="foot">
        OneTab {version}
    </p>
</main>

<style>
    .settings {
        min-height: 100%;
        max-width: 640px;
        margin: 0 auto;
        padding: 0 16px calc(24px + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
        background: var(--page);
    }
    :global(html:has(.settings)),
    :global(body:has(.settings)) {
        background: var(--page);
    }
    header {
        flex: none;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: calc(20px + env(safe-area-inset-top)) 6px 4px;
    }
    .logo {
        display: block;
        width: 40px;
        height: 40px;
    }
    .logo :global(svg) {
        width: 100%;
        height: 100%;
    }
    h1 {
        margin: 0;
        font-size: 1.75rem;
        line-height: 2.125rem;
        font-weight: 600;
        letter-spacing: -0.02em;
    }
    .tip {
        margin: -4px 12px 0;
        font-size: var(--text-footnote);
        line-height: var(--leading-footnote);
        color: var(--soft);
    }
    .quick {
        display: flex;
        gap: var(--space-3);
    }
    .quick button {
        flex: 1;
        height: 76px;
        border: none;
        border-radius: var(--radius-inner);
        background: var(--card);
        font-size: 0.875rem;
        font-weight: 600;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        color: var(--text);
        transition:
            transform 0.15s ease,
            background 0.15s ease;
    }
    .quick button :global(svg) {
        color: var(--accent-text);
    }
    .quick button:active {
        transform: scale(0.97);
        background: var(--opt-sel);
    }
    section {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    h2 {
        margin: 0 12px;
        font-size: var(--text-footnote);
        line-height: var(--leading-footnote);
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--soft);
    }
    .card {
        background: var(--card);
        border-radius: var(--radius-card);
    }
    .pad {
        padding: 14px 18px;
    }
    .col {
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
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
        font-size: var(--text-body);
        line-height: var(--leading-body);
        font-weight: 500;
        color: var(--text);
    }
    .hint {
        margin: 0;
        font-size: var(--text-footnote);
        line-height: var(--leading-footnote);
        color: var(--soft);
    }
    .two {
        display: flex;
        flex-direction: column;
        gap: 2px;
        text-align: left;
    }
    .link {
        min-height: var(--hit);
        border: none;
        background: none;
        padding: 0;
    }
    .value {
        font-size: var(--text-subhead);
        font-weight: 500;
        color: var(--accent-text);
    }
    .accents {
        display: flex;
        gap: 4px;
    }
    .accents button {
        flex: 1;
        min-height: var(--hit);
        border: none;
        background: transparent;
        padding: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        font-size: var(--text-caption);
        color: var(--muted);
    }
    .accents button span {
        width: 36px;
        height: 36px;
        border-radius: var(--radius-pill);
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
    }
    .accents button[aria-checked='true'] {
        color: var(--text);
        font-weight: 600;
    }
    .accents button[aria-checked='true'] span {
        box-shadow:
            0 0 0 2px var(--card),
            0 0 0 4px var(--c);
    }
    .wallpapers {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
    }
    .wallpapers button {
        min-height: var(--hit);
        border: none;
        background: transparent;
        padding: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        font-size: var(--text-caption);
        color: var(--muted);
    }
    .wallpapers .thumb {
        width: 100%;
        height: 46px;
        border-radius: var(--radius-control);
        box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
    }
    .wallpapers button[aria-checked='true'] {
        color: var(--text);
        font-weight: 600;
    }
    .wallpapers button[aria-checked='true'] .thumb {
        box-shadow:
            0 0 0 2px var(--card),
            0 0 0 4px var(--accent);
    }
    .shapes {
        display: flex;
        gap: 8px;
    }
    .shapes button {
        flex: 1;
        height: 84px;
        border: 1px solid var(--opt-border);
        border-radius: var(--radius-inner);
        background: var(--card);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-size: var(--text-footnote);
        font-weight: 500;
        color: var(--soft);
        padding: 0;
    }
    .shapes svg {
        fill: var(--badge);
    }
    .shapes button[aria-checked='true'] {
        border: 2px solid var(--accent);
        background: var(--opt-sel);
        color: var(--text);
        font-weight: 600;
    }
    .shapes button[aria-checked='true'] svg {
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
    .switch-row {
        width: 100%;
        border-top: none;
        border-left: none;
        border-right: none;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        padding: 0;
        cursor: pointer;
    }
    .switch-row:disabled {
        cursor: default;
    }
    .switch-row:disabled .label,
    .switch-row:disabled .hint {
        opacity: 0.55;
    }
    .stepper {
        display: flex;
        align-items: center;
        background: var(--tonal);
        border-radius: var(--radius-pill);
    }
    .stepper button {
        width: var(--hit);
        height: var(--hit);
        border: none;
        border-radius: var(--radius-pill);
        background: transparent;
        font-size: 18px;
        font-weight: 600;
    }
    .stepper button:disabled {
        opacity: 0.4;
    }
    .stepper span {
        width: 28px;
        text-align: center;
        font-size: var(--text-callout);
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
        font-size: var(--text-caption);
        color: var(--soft);
    }
</style>
