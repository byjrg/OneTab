<script lang="ts">
    import { db, ui } from '../lib/store.svelte'
    import type { Item } from '../lib/types'
    import LinkIcon from './LinkIcon.svelte'

    let { item, size }: { item: Item; size: number } = $props()
</script>

{#if item.type === 'link'}
    <a class="tile" href={item.url} target={db.settings.newTab ? '_blank' : undefined} rel="noreferrer" draggable="false" title={item.title}>
        <LinkIcon {item} {size} />
        {#if db.settings.showNames}<span class="name">{item.title}</span>{:else}<span class="sr-only">{item.title}</span>{/if}
    </a>
{:else}
    <button class="tile" type="button" onclick={() => (ui.folder = item.id)} aria-label="Carpeta {item.title}">
        <LinkIcon {item} {size} />
        {#if db.settings.showNames}<span class="name" aria-hidden="true">{item.title}</span>{/if}
    </button>
{/if}

<style>
    .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 7px;
        width: 100%;
        min-width: 0;
        min-height: 44px;
        padding: 0;
        border: none;
        background: none;
        color: inherit;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
        transition: transform 0.15s;
    }
    .tile:active {
        transform: scale(0.94);
    }
    .name {
        font-size: 12px;
        font-weight: var(--font-weight);
        max-width: 100%;
        padding: 0 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>
