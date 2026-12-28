<script lang="ts">
    import { onMount } from 'svelte'
    import { domainOf, normalizeUrl, titleFromUrl, topLevel, uid } from '../lib/data'
    import { db } from '../lib/store.svelte'
    import type { LinkItem } from '../lib/types'
    import Icon from './Icon.svelte'
    import LinkIcon from './LinkIcon.svelte'

    // La web que estás viendo al pulsar el botón de la extensión: se añade con un toque.
    let page = $state<{ url: string; title: string } | null>(null)
    let title = $state('')
    let group = $state(db.groups[0]?.id ?? '')
    let added = $state<string | null>(null)

    onMount(async () => {
        try {
            const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
            const url = tab?.url ? normalizeUrl(tab.url) : null
            if (!url || tab?.url?.startsWith(browser.runtime.getURL('/'))) return
            page = { url, title: cleanTitle(tab?.title ?? '', url) }
            title = page.title
        } catch {
            /* sin acceso a la pestaña: no se muestra la tarjeta */
        }
    })

    /** Quita del título lo que suele sobrar («Inicio - », « | Nombre de la web»…) y lo acorta. */
    function cleanTitle(raw: string, url: string): string {
        const text = raw.trim()
        if (!text || text === url) return titleFromUrl(url)
        const parts = text
            .split(/\s+[|·•–—-]\s+/)
            .map((p) => p.trim())
            .filter(Boolean)
        const short = parts.length > 1 ? (parts.find((p) => p.length <= 24 && !/^(inicio|home|portada)$/i.test(p)) ?? parts[0]!) : text
        return short.length > 32 ? `${short.slice(0, 30).trim()}…` : short
    }

    const withGroups = $derived(db.settings.groups && db.groups.length > 1)
    const existing = $derived(page ? db.items.find((i) => i.type === 'link' && sameUrl(i.url, page!.url)) : undefined)
    const preview = $derived<LinkItem | null>(
        page ? { id: 'add-current', type: 'link', title: title || page.title, url: page.url, icon: { type: 'web' }, group, order: 0 } : null,
    )

    function sameUrl(a: string, b: string) {
        const strip = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
        return strip(a) === strip(b)
    }

    function add() {
        if (!page) return
        const name = title.trim() || page.title
        db.items.push({ id: uid('i'), type: 'link', title: name, url: page.url, icon: { type: 'web' }, group, order: topLevel(db.items, group).length })
        db.welcomed = true
        added = name
    }
</script>

{#if page && preview}
    <section class="card add" aria-label="Añadir esta web">
        <div class="top">
            <LinkIcon item={preview} size={48} />
            <div class="info">
                {#if added || existing}
                    <span class="name">{added ?? existing?.title}</span>
                    <span class="done"><Icon name="check" size={16} stroke={2.4} />{added ? 'Añadida a tus enlaces' : 'Ya está en tus enlaces'}</span>
                {:else}
                    <input class="input name-in" bind:value={title} aria-label="Nombre del enlace" placeholder={page.title} autocomplete="off" />
                    <span class="host">{domainOf(page.url)}</span>
                {/if}
            </div>
        </div>
        {#if !added && !existing}
            <div class="bottom">
                {#if withGroups}
                    <span class="select-wrap grow">
                        <select class="input" bind:value={group} aria-label="Grupo">
                            {#each db.groups as g (g.id)}<option value={g.id}>{g.title}</option>{/each}
                        </select>
                        <Icon name="down" size={20} stroke={2} />
                    </span>
                {/if}
                <button type="button" class="btn btn-primary" class:grow={!withGroups} aria-label="Añadir esta web" onclick={add}>
                    <Icon name="plus" size={20} stroke={2} />{withGroups ? 'Añadir' : 'Añadir esta web'}
                </button>
            </div>
        {/if}
    </section>
{/if}

<style>
    .card {
        background: var(--card);
        border-radius: var(--radius-card);
    }
    .add {
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
        animation: ot-card-in var(--motion) var(--ease-out) both;
    }
    .top {
        display: flex;
        align-items: center;
        gap: var(--space-4);
    }
    .info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }
    .name-in {
        margin: 0;
        height: var(--hit);
        font-size: var(--text-callout);
        font-weight: 600;
    }
    .name {
        font-size: var(--text-callout);
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .host {
        font-size: var(--text-footnote);
        color: var(--soft);
        padding-left: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .done {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: var(--text-footnote);
        font-weight: 600;
        color: var(--accent-text);
        animation: ot-fade-in 0.2s ease both;
    }
    .bottom {
        display: flex;
        gap: var(--space-3);
    }
    .bottom .input {
        margin: 0;
    }
    .grow {
        flex: 1;
        min-width: 0;
    }
    .btn {
        gap: 6px;
        flex: none;
        padding: 0 20px;
    }
    .btn.grow {
        flex: 1;
    }
</style>
