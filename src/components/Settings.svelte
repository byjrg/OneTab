<script lang="ts">
    import { ACCENTS } from '../lib/data'
    import { fontLabel } from '../lib/fonts'
    import { exportData } from '../lib/importer'
    import { backupReminder, db, markExported, ui } from '../lib/store.svelte'
    import { openOneTab } from '../lib/open'
    import type { IconShape, Theme } from '../lib/types'
    import logo from '../assets/onetab.svg?raw'
    import AddCurrent from './AddCurrent.svelte'
    import Icon from './Icon.svelte'
    import Switch from './Switch.svelte'

    const s = $derived(db.settings)
    const reminder = $derived(backupReminder())
    let exported = $state(false)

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

    function exportFile() {
        const blob = new Blob([exportData($state.snapshot(db))], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'ajustes-onetab.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 5000)
        exported = true
        markExported()
        setTimeout(() => (exported = false), 2500)
    }

</script>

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
    <p class="tip">También puedes organizar manteniendo pulsado un enlace 1 segundo.</p>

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
            <div class="col8">
                <span class="label">Iconos de las webs</span>
                <div class="seg" role="group" aria-label="Iconos de las webs">
                    <button type="button" aria-pressed={s.iconFill === 'center'} onclick={() => (s.iconFill = 'center')}>Centrados</button>
                    <button type="button" aria-pressed={s.iconFill === 'fill'} onclick={() => (s.iconFill = 'fill')}>Rellenar</button>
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
        <div class="card pad col">
            {#if reminder}
                <p class="remind"><span class="bullet" aria-hidden="true"></span>{reminder} Exporta una por si borras los datos del navegador.</p>
            {/if}
            <div class="two-btn">
                <button type="button" class="btn btn-tonal" onclick={exportFile}>{exported ? 'Exportado ✓' : 'Exportar'}</button>
                <button type="button" class="btn btn-tonal" onclick={() => openOneTab('import')}>Importar</button>
            </div>
        </div>
        <button type="button" class="card list nav versions" onclick={() => (ui.screen = 'versions')}>
            <Icon name="history" size={22} />
            <span class="two">
                <span class="label">Versiones anteriores</span>
                <span class="hint">Recupera tus enlaces si borras algo por error</span>
            </span>
            <Icon name="chevron" size={20} stroke={2} />
        </button>
    </section>

    <p class="foot">
        OneTab 4.0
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
        gap: 14px;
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
        font-size: 26px;
        font-weight: 600;
        letter-spacing: -0.02em;
    }
    .tip {
        margin: -4px 12px 0;
        font-size: 13px;
        color: var(--soft);
    }
    .quick {
        display: flex;
        gap: 10px;
    }
    .quick button {
        flex: 1;
        height: 76px;
        border: none;
        border-radius: 24px;
        background: var(--card);
        font-size: 14px;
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
        transform: scale(0.95);
        background: var(--opt-sel);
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
    .two-btn {
        display: flex;
        gap: 8px;
    }
    .two-btn .btn {
        flex: 1;
    }
    .remind {
        margin: 0;
        display: flex;
        gap: 10px;
        font-size: 14px;
        line-height: 1.4;
        color: var(--text);
    }
    .bullet {
        flex: none;
        width: 8px;
        height: 8px;
        margin-top: 6px;
        border-radius: 4px;
        background: var(--accent);
    }
    .versions {
        margin-top: 10px;
        gap: 14px;
    }
    .versions .two {
        flex: 1;
    }
    .versions > :global(svg:first-child) {
        color: var(--accent-text);
        flex: none;
    }
    .foot {
        margin: 2px 0 0;
        text-align: center;
        font-size: 12px;
        color: var(--soft);
    }
</style>
