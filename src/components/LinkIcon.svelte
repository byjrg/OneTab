<script lang="ts" module>
    // Iconos ya cargados en esta sesión: al volver a inicio se muestran sin esperar.
    const loadedUrls = new Set<string>()
</script>

<script lang="ts">
    import { untrack } from 'svelte'
    import { childrenOf, colorFor, domainOf, initials } from '../lib/data'
    import { faviconSources, keepCopy, knownSource, rememberSource, storedIcon } from '../lib/favicons.svelte'
    import { db } from '../lib/store.svelte'
    import type { Item, LinkItem } from '../lib/types'
    import LinkIcon from './LinkIcon.svelte'

    let { item, size = 58 }: { item: Item; size?: number } = $props()

    // Se empieza por la fuente que ya funcionó otras veces con esta web.
    const first = untrack(() => item)
    const startKnown = first.type === 'link' && first.icon.type === 'web' ? knownSource(domainOf(first.url)) : undefined
    const startCopy = first.type === 'link' && first.icon.type === 'web' && !!storedIcon(domainOf(first.url))
    let failed = $state(!startCopy && startKnown === -1)
    let attempt = $state(startCopy ? 0 : startKnown !== undefined && startKnown >= 0 ? startKnown : 0)
    let ready = $state(false)
    let lastUrl = first.type === 'link' ? first.url : ''

    const shape = $derived(`shape shape-${db.settings.iconShape}`)
    const link = $derived(item.type === 'link' ? (item as LinkItem) : null)
    const letters = $derived(link?.icon.type === 'letters' && link.icon.value ? link.icon.value : initials(item.title))
    const bg = $derived(link?.icon.color ?? colorFor(link ? domainOf(link.url) : item.title))
    const host = $derived(link ? domainOf(link.url) : '')
    // Si hay una copia guardada del icono, se usa primero: sale al instante y sin conexión.
    const sources = $derived.by(() => {
        if (link?.icon.type !== 'web') return []
        const copy = storedIcon(host)
        const list = faviconSources(link.url)
        return copy ? [{ src: copy, minSize: 1 }, ...list] : list
    })
    const hasCopy = $derived(link?.icon.type === 'web' && !!storedIcon(host))
    const current = $derived(sources[attempt])
    // Una fuente que ya funcionó otras veces se muestra en cuanto empieza a pintar, sin esperar
    // al aviso de carga: así, si está en la caché del navegador, aparece en el primer fotograma.
    const trusted = $derived(
        !!current && (current.src.startsWith('data:') || untrack(() => knownSource(host)) === (hasCopy ? attempt - 1 : attempt)),
    )
    const kids = $derived(item.type === 'folder' ? childrenOf(db.items, item.id).slice(0, 4) : [])

    // Si cambia la dirección del enlace, se vuelve a buscar su icono.
    $effect(() => {
        if (!link || link.icon.type !== 'web' || link.url === lastUrl) return
        lastUrl = link.url
        const h = host
        // untrack: al guardar la fuente que funcionó no hay que volver a empezar.
        const known = untrack(() => knownSource(h))
        const copy = untrack(() => hasCopy)
        failed = !copy && known === -1
        attempt = copy ? 0 : known !== undefined && known >= 0 ? known : 0
        ready = false
    })

    // Si una fuente no responde (red lenta o sin conexión), se prueba la siguiente.
    $effect(() => {
        if (!current || ready || failed) return
        if (loadedUrls.has(current.src)) return
        const src = current.src
        const timer = setTimeout(() => next(src, false), 5000)
        return () => clearTimeout(timer)
    })

    /** Pasa a la siguiente fuente; se ignoran avisos de imágenes que ya no se muestran. */
    function next(src: string, remember = true) {
        if (src !== current?.src) return
        if (attempt + 1 < sources.length) attempt += 1
        else {
            failed = true
            // Solo se recuerda que no hay icono si había conexión; si no, se vuelve a intentar la próxima vez.
            if (remember && navigator.onLine) rememberSource(host, -1)
        }
    }

    function onLoad(e: Event) {
        const img = e.currentTarget as HTMLImageElement
        const src = img.getAttribute('src') ?? ''
        if (!current || src !== current.src) return
        // Google devuelve un globo de 16 px cuando no conoce la web: ese se descarta.
        if (img.naturalWidth < current.minSize) return next(src)
        loadedUrls.add(current.src)
        ready = true
        if (current.src.startsWith('data:')) return
        rememberSource(host, hasCopy ? attempt - 1 : attempt)
        keepCopy(host, current.src)
    }

    const fontSize = (text: string) => Math.round(size * (text.length > 2 ? 0.29 : text.length === 2 ? 0.34 : 0.4))
</script>

{#if item.type === 'folder'}
    <!-- Carpeta al estilo One UI: miniaturas de los iconos reales sobre un fondo teñido del color de acento. -->
    <span class="{shape} folder" style:width="{size}px" style:height="{size}px" style:--gap="{Math.max(3, Math.round(size * 0.07))}px" aria-hidden="true">
        {#each kids as kid (kid.id)}
            <LinkIcon item={kid} size={Math.round(size * 0.33)} />
        {/each}
    </span>
{:else if link?.icon.type === 'image' && link.icon.value && !failed}
    <span class="{shape} image" style:width="{size}px" style:height="{size}px" aria-hidden="true">
        <img src={link.icon.value} alt="" draggable="false" onerror={() => (failed = true)} />
    </span>
{:else if link?.icon.type === 'web' && !failed && current}
    <span
        class="{shape} web"
        class:fill={db.settings.iconFill === 'fill'}
        class:ready={ready || trusted || loadedUrls.has(current.src)}
        style:width="{size}px"
        style:height="{size}px"
        aria-hidden="true"
    >
        {#key current.src}
            <img
                src={current.src}
                alt=""
                draggable="false"
                referrerpolicy="no-referrer"
                style:width={db.settings.iconFill === 'fill' ? '100%' : `${Math.round(size * 0.62)}px`}
                style:height={db.settings.iconFill === 'fill' ? '100%' : `${Math.round(size * 0.62)}px`}
                onload={onLoad}
                onerror={(e) => next((e.currentTarget as HTMLImageElement).getAttribute('src') ?? '')}
            />
        {/key}
    </span>
{:else if link?.icon.type === 'web'}
    <!-- La web no tiene icono (o no se ha podido cargar): icono propio de OneTab. -->
    <span class="{shape} noicon" style:width="{size}px" style:height="{size}px" aria-hidden="true">
        <svg width={Math.round(size * 0.5)} height={Math.round(size * 0.5)} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" />
            <path d="M12 17.6h.01" stroke-width="2.6" />
        </svg>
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
    /* «Rellenar»: el favicon ocupa todo el icono; la forma se mantiene porque la recorta el contenedor. */
    .web.fill img {
        object-fit: cover;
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
    .noicon {
        background: var(--tonal);
        color: var(--accent-text);
    }
    .folder {
        /* Sin borde: con la forma One UI se recortaba de forma desigual. El tinte ya la separa del fondo. */
        background: color-mix(in srgb, var(--accent) 20%, var(--card));
        display: grid;
        grid-template-columns: repeat(2, auto);
        gap: var(--gap);
        place-content: center;
    }
    :global([data-theme='dark']) .folder {
        background: color-mix(in srgb, var(--accent) 30%, var(--card));
    }
    /* Las miniaturas llevan una sombra suave para separarse del fondo de la carpeta. */
    .folder > :global(.shape) {
        box-shadow: 0 1px 2px rgba(11, 23, 48, 0.12);
    }
    img {
        -webkit-user-drag: none;
        pointer-events: none;
    }
</style>
