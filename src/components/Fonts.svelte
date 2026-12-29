<script lang="ts">
    import { onMount } from 'svelte'
    import { radioGroup } from '../lib/radio'
    import { BUNDLED, downloadGoogleFont, loadBundled, loadCustom, SYSTEM_FONT } from '../lib/fonts'
    import { db, ui } from '../lib/store.svelte'
    import type { FontWeight } from '../lib/types'
    import Icon from './Icon.svelte'

    const font = $derived(db.settings.font)
    let name = $state('')
    let msg = $state('')
    let busy = $state(false)

    const WEIGHTS: [FontWeight, string][] = [
        [400, 'Normal'],
        [500, 'Medio'],
        [700, 'Negrita'],
    ]

    // Las muestras solo se cargan al abrir esta pantalla (son archivos de la propia extensión).
    onMount(() => {
        for (const f of BUNDLED) loadBundled(f.id, 700)
        if (font.custom) loadCustom(font.custom, 700)
    })

    const options = $derived([
        { id: 'system', name: 'Fuente del sistema', family: SYSTEM_FONT },
        ...BUNDLED.map((f) => ({ id: f.id, name: f.name, family: `"${f.family}"` })),
        ...(font.custom ? [{ id: `google:${font.custom.family}`, name: font.custom.family, family: `"${font.custom.family}"` }] : []),
    ])

    function pick(id: string) {
        // Se conserva la fuente descargada para poder volver a ella sin descargarla otra vez.
        db.settings.font = { ...font, id }
    }

    async function tryFont(e: SubmitEvent) {
        e.preventDefault()
        busy = true
        msg = 'Descargando…'
        try {
            const custom = await downloadGoogleFont(name)
            await loadCustom(custom, 700)
            db.settings.font = { id: `google:${custom.family}`, weight: font.weight, custom }
            msg = `«${custom.family}» se ha guardado y ya funciona sin conexión.`
            name = ''
        } catch (err) {
            msg = navigator.onLine ? (err as Error).message : 'Necesitas conexión para descargar la fuente.'
        }
        busy = false
    }
</script>

<main class="fonts">
    <header>
        <button type="button" class="back" aria-label="Volver" onclick={() => (ui.screen = 'settings')}><Icon name="back" size={22} stroke={2} /></button>
        <h1>Fuente</h1>
    </header>

    <section>
        <h2>Elige una fuente</h2>
        <div class="options" role="radiogroup" aria-label="Fuente">
            {#each options as o (o.id)}
                <button type="button" role="radio" aria-checked={font.id === o.id} onclick={() => pick(o.id)}>
                    <span class="name" style:font-family={o.family}>{o.name}</span>
                    <span class="dot" aria-hidden="true"><span></span></span>
                </button>
            {/each}
        </div>
    </section>

    <section>
        <h2>Grosor</h2>
        <div class="card">
            <div class="seg" role="radiogroup" aria-label="Grosor" use:radioGroup>
                {#each WEIGHTS as [w, label] (w)}
                    <button type="button" role="radio" aria-checked={font.weight === w} onclick={() => (db.settings.font = { ...font, weight: w })}>{label}</button>
                {/each}
            </div>
        </div>
    </section>

    <section>
        <h2>Otra fuente de Google Fonts</h2>
        <form class="card custom" onsubmit={tryFont}>
            <input class="input" bind:value={name} placeholder="Nombre de la fuente" aria-label="Nombre de la fuente" autocomplete="off" />
            <button type="submit" class="btn btn-tonal" disabled={busy || !name.trim()}>Probar</button>
        </form>
        <p class="hint" aria-live="polite">{msg || 'Las fuentes de la lista vienen incluidas y funcionan sin conexión.'}</p>
    </section>
</main>

<style>
    .fonts {
        min-height: 100%;
        max-width: 640px;
        margin: 0 auto;
        padding: 0 16px calc(24px + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
    }
    :global(html:has(.fonts)),
    :global(body:has(.fonts)) {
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
        font-size: 1.75rem;
        line-height: 2.125rem;
        font-weight: 600;
        letter-spacing: -0.02em;
    }
    .back {
        width: 44px;
        height: 44px;
        border-radius: var(--radius-inner);
        border: none;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    section {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    h2 {
        margin: 0 12px;
        font-size: var(--text-footnote);
        font-weight: 600;
        color: var(--soft);
    }
    .options {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .options button {
        min-height: 60px;
        border: 1px solid var(--opt-border);
        border-radius: var(--radius-inner);
        background: var(--card);
        padding: 10px 18px;
        display: flex;
        align-items: center;
        gap: 12px;
        text-align: left;
    }
    .options button[aria-checked='true'] {
        border: 2px solid var(--accent);
        background: var(--opt-sel);
    }
    .name {
        flex: 1;
        min-width: 0;
        font-size: 18px;
        font-weight: 700;
    }
    .dot {
        width: 22px;
        height: 22px;
        border-radius: 11px;
        border: 2px solid var(--muted);
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
    }
    .dot span {
        width: 10px;
        height: 10px;
        border-radius: 5px;
    }
    [aria-checked='true'] .dot {
        border-color: var(--accent);
    }
    [aria-checked='true'] .dot span {
        background: var(--accent);
    }
    .card {
        background: var(--card);
        border-radius: var(--radius-card);
        padding: 14px 18px;
    }
    .custom {
        display: flex;
        gap: 8px;
    }
    .custom .input {
        flex: 1;
        min-width: 0;
        background: var(--input-bg);
    }
    .custom .btn {
        flex: none;
        height: 52px;
        border-radius: var(--radius-card);
    }
    .hint {
        margin: 2px 12px 0;
        font-size: var(--text-footnote);
        color: var(--soft);
    }
</style>
