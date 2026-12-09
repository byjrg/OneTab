<script lang="ts" module>
    // Recordados durante la sesión: así, al volver a inicio, no se repite la carga ni el cambio a letras.
    const loadedUrls = new Set<string>()
    const failedUrls = new Set<string>()
</script>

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

    let loadedFavicon = $state('')

    $effect(() => {
        if (favicon === lastUrl) return
        lastUrl = favicon
        failed = failedUrls.has(favicon)
        loadedFavicon = loadedUrls.has(favicon) ? favicon : ''
        if (link?.icon.type !== 'web' || failed || loadedFavicon) return
        // Sin conexión la imagen puede tardar mucho en fallar: a los 4 s se pasa a letras.
        const url = favicon
        const timer = setTimeout(() => {
            if (loadedFavicon !== url) failed = true
        }, 4000)
        return () => clearTimeout(timer)
    })

    function checkFavicon(e: Event) {
        // Google devuelve un globo de 16 px cuando no conoce la web: mejor usar letras.
        const img = e.currentTarget as HTMLImageElement
        const url = img.getAttribute('src') ?? ''
        if (img.naturalWidth <= 16) {
            failedUrls.add(url)
            failed = true
        } else {
            loadedUrls.add(url)
            loadedFavicon = url
        }
    }

    function faviconError() {
        failedUrls.add(favicon)
        failed = true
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
    <span class="{shape} web" class:ready={loadedFavicon === favicon} style:width="{size}px" style:height="{size}px" aria-hidden="true">
        <img
            src={favicon}
            alt=""
            draggable="false"
            style:width="{Math.round(size * 0.62)}px"
            style:height="{Math.round(size * 0.62)}px"
            onload={checkFavicon}
            onerror={faviconError}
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
    /* Mientras carga el favicon se ve el fondo blanco liso, sin colores ni letras. */
    .web {
        background: #fff;
    }
    .web img {
        object-fit: contain;
        visibility: hidden;
    }
    .web.ready img {
        visibility: visible;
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
