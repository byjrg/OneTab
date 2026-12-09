<script lang="ts">
    import { childrenOf, colorFor, domainOf, initials } from '../lib/data'
    import { db } from '../lib/store.svelte'
    import type { Item, LinkItem } from '../lib/types'

    let { item, size = 58 }: { item: Item; size?: number } = $props()

    let failed = $state(false)
    let lastUrl = ''

    const shape = $derived(`shape shape-${db.settings.iconShape}`)
    const link = $derived(item.type === 'link' ? (item as LinkItem) : null)
    const letters = $derived(link?.icon.type === 'letters' && link.icon.value ? link.icon.value : initials(item.title))
    const bg = $derived(link?.icon.color ?? colorFor(link ? domainOf(link.url) : item.title))
    const favicon = $derived(link ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domainOf(link.url))}&sz=128` : '')
    const kids = $derived(item.type === 'folder' ? childrenOf(db.items, item.id).slice(0, 4) : [])

    $effect(() => {
        if (favicon !== lastUrl) {
            lastUrl = favicon
            failed = false
        }
    })

    let loadedFavicon = $state('')

    function checkFavicon(e: Event) {
        // Google devuelve un globo de 16 px cuando no conoce la web: mejor usar letras.
        const img = e.currentTarget as HTMLImageElement
        if (img.naturalWidth <= 16) failed = true
        else loadedFavicon = img.getAttribute('src') ?? ''
    }

    const fontSize = (text: string) => Math.round(size * (text.length > 2 ? 0.29 : text.length === 2 ? 0.34 : 0.4))
</script>

{#if item.type === 'folder'}
    <span class="{shape} folder" style:width="{size}px" style:height="{size}px" style:--mini="{Math.round(size * 0.31)}px" aria-hidden="true">
        {#each kids as kid (kid.id)}
            <span class="mini" style:background={kid.icon.type === 'letters' && kid.icon.color ? kid.icon.color : colorFor(domainOf(kid.url))}></span>
        {/each}
    </span>
{:else if link?.icon.type === 'image' && link.icon.value && !failed}
    <span class="{shape} image" style:width="{size}px" style:height="{size}px" aria-hidden="true">
        <img src={link.icon.value} alt="" draggable="false" onerror={() => (failed = true)} />
    </span>
{:else if link?.icon.type === 'web' && !failed}
    <span class="{shape} web" class:ready={loadedFavicon === favicon} style:width="{size}px" style:height="{size}px" style:--tile-bg={bg} style:font-size="{fontSize(letters)}px" aria-hidden="true">
        <span class="fallback">{letters}</span>
        <img
            src={favicon}
            alt=""
            draggable="false"
            style:width="{Math.round(size * 0.62)}px"
            style:height="{Math.round(size * 0.62)}px"
            onload={checkFavicon}
            onerror={() => (failed = true)}
        />
    </span>
{:else}
    <span class="{shape} letters" style:width="{size}px" style:height="{size}px" style:background={bg} style:font-size="{fontSize(letters)}px" aria-hidden="true"
        >{letters}</span
    >
{/if}

<style>
    span {
        flex: none;
    }
    .letters {
        color: #fff;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1;
    }
    /* Mientras carga el favicon (o sin conexión) se ven las letras. */
    .web {
        position: relative;
        background: var(--tile-bg);
        color: #fff;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1;
        transition: background 0.2s;
    }
    .web img {
        position: absolute;
        object-fit: contain;
        opacity: 0;
    }
    .web.ready {
        background: #fff;
    }
    .web.ready img {
        opacity: 1;
    }
    .web.ready .fallback {
        visibility: hidden;
    }
    .image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    .folder {
        background: var(--tonal);
        display: grid;
        grid-template-columns: repeat(2, var(--mini));
        grid-auto-rows: var(--mini);
        gap: calc(var(--mini) / 3);
        place-content: center;
    }
    .mini {
        width: var(--mini);
        height: var(--mini);
        border-radius: 30%;
    }
    img {
        -webkit-user-drag: none;
        pointer-events: none;
    }
</style>
