<script lang="ts">
    import { onMount } from 'svelte'
    import { db, listVersions, restoreVersion, ui, type Version } from '../lib/store.svelte'
    import Icon from './Icon.svelte'
    import LinkIcon from './LinkIcon.svelte'

    let versions = $state<Version[] | null>(null)
    /** Versión que se está a punto de restaurar (pide un segundo toque). */
    let asking = $state<number | null>(null)
    let restored = $state<number | null>(null)

    onMount(async () => {
        versions = await listVersions()
    })

    const DAY = 24 * 60 * 60 * 1000
    function when(at: number) {
        const date = new Date(at)
        const time = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
        const today = new Date().setHours(0, 0, 0, 0)
        if (at >= today) return `Hoy, ${time}`
        if (at >= today - DAY) return `Ayer, ${time}`
        const day = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })
        return `${day}, ${time}`
    }

    function summary(v: Version) {
        const links = v.data.items.filter((i) => i.type === 'link').length
        const folders = v.data.items.filter((i) => i.type === 'folder').length
        const parts = [`${links} ${links === 1 ? 'enlace' : 'enlaces'}`]
        if (folders) parts.push(`${folders} ${folders === 1 ? 'carpeta' : 'carpetas'}`)
        if (v.data.groups.length > 1) parts.push(`${v.data.groups.length} grupos`)
        return parts.join(' · ')
    }

    /** Diferencia con lo que tienes ahora, para saber qué versión buscas. */
    function diff(v: Version) {
        const now = new Set(db.items.filter((i) => i.type === 'link').map((i) => (i.type === 'link' ? i.url : '')))
        const then = v.data.items.filter((i) => i.type === 'link')
        const missing = then.filter((i) => i.type === 'link' && !now.has(i.url)).length
        const thenUrls = new Set(then.map((i) => (i.type === 'link' ? i.url : '')))
        const extra = [...now].filter((u) => !thenUrls.has(u)).length
        if (!missing && !extra) return 'Mismos enlaces que ahora'
        const out = []
        if (missing) out.push(`Recupera ${missing} ${missing === 1 ? 'enlace' : 'enlaces'}`)
        if (extra) out.push(extra === 1 ? '1 de los actuales no estaba' : `${extra} de los actuales no estaban`)
        const text = out.join(' · ')
        return text.charAt(0).toUpperCase() + text.slice(1)
    }

    async function restore(v: Version) {
        if (asking !== v.at) {
            asking = v.at
            return
        }
        await restoreVersion(v)
        asking = null
        restored = v.at
        versions = await listVersions()
    }
</script>

<main class="versions">
    <header>
        <button type="button" class="back" aria-label="Volver" onclick={() => (ui.screen = 'settings')}><Icon name="back" size={22} stroke={2} /></button>
        <h1>Versiones anteriores</h1>
    </header>

    <p class="intro">
        OneTab guarda tus enlaces antes de cada cambio, como mucho una vez cada 10 minutos, y conserva las 3 últimas versiones. Se guardan en el navegador: para
        no perderlas si borras sus datos, exporta también una copia.
    </p>

    {#if restored}
        <p class="ok" role="status"><Icon name="check" size={18} stroke={2.4} />Versión restaurada. Lo que tenías antes está ahora arriba del todo.</p>
    {/if}

    {#if versions && !versions.length}
        <div class="card empty">Todavía no hay versiones. Aparecerán cuando cambies algo en tus enlaces.</div>
    {:else if versions}
        <ul>
            {#each versions as v, i (v.at)}
                {@const preview = v.data.items.filter((x) => !x.parent).slice(0, 4)}
                <li class="card" style:--d="{i * 30}ms">
                    <div class="minis" aria-hidden="true">
                        {#each preview as item (item.id)}<LinkIcon {item} size={22} />{/each}
                    </div>
                    <div class="text">
                        <span class="when">{when(v.at)}</span>
                        <span class="sum">{summary(v)}</span>
                        <span class="diff">{diff(v)}</span>
                    </div>
                    <button type="button" class="btn" class:btn-primary={asking === v.at} class:btn-tonal={asking !== v.at} onclick={() => restore(v)}>
                        {asking === v.at ? '¿Seguro?' : 'Restaurar'}
                    </button>
                </li>
            {/each}
        </ul>
    {/if}
</main>

<style>
    .versions {
        min-height: 100%;
        max-width: 640px;
        margin: 0 auto;
        padding: 0 16px calc(24px + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        gap: 14px;
    }
    :global(html:has(.versions)),
    :global(body:has(.versions)) {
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
        line-height: 1.1;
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
    .intro {
        margin: 0 12px;
        font-size: 14px;
        line-height: 1.45;
        color: var(--soft);
    }
    .ok {
        margin: 0 4px;
        padding: 12px 16px;
        border-radius: 18px;
        background: color-mix(in srgb, var(--accent) 14%, var(--card));
        color: var(--text);
        font-size: 14px;
        display: flex;
        gap: 8px;
        align-items: flex-start;
        animation: ot-fade-in 0.2s ease both;
    }
    .ok :global(svg) {
        flex: none;
        color: var(--accent-text);
        margin-top: 1px;
    }
    .card {
        background: var(--card);
        border-radius: 28px;
    }
    .empty {
        padding: 18px;
        font-size: 14px;
        color: var(--soft);
    }
    ul {
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    li {
        border-radius: 24px;
        padding: 14px 14px 14px 16px;
        display: flex;
        align-items: center;
        gap: 14px;
        animation: ot-card-in 0.26s cubic-bezier(0.2, 0.8, 0.2, 1) both;
        animation-delay: var(--d);
    }
    .minis {
        flex: none;
        width: 48px;
        display: grid;
        grid-template-columns: repeat(2, 22px);
        gap: 4px;
    }
    .text {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }
    .when {
        font-size: 15px;
        font-weight: 600;
        color: var(--text);
    }
    .sum,
    .diff {
        font-size: 13px;
        color: var(--soft);
    }
    .diff {
        color: var(--accent-text);
    }
    .btn {
        flex: none;
        height: 40px;
        padding: 0 16px;
        font-size: 14px;
    }
</style>
