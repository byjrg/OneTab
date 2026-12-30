<script lang="ts" module>
    // Iconos ya cargados en esta sesión: al volver a inicio se muestran sin esperar.
    const loadedUrls = new Set<string>()
</script>

<script lang="ts">
    import { untrack } from 'svelte'
    import { childrenOf, colorFor, domainOf, initials } from '../lib/data'
    import { faviconSources, findBigger, keepCopy, knownSource, plateFor, rememberSource, SHARP_SIZE, storedIcon } from '../lib/favicons.svelte'
    import { db } from '../lib/store.svelte'
    import type { Item, LinkItem } from '../lib/types'
    import LinkIcon from './LinkIcon.svelte'

    let { item, size = 58 }: { item: Item; size?: number } = $props()

    // Se empieza por la fuente que ya funcionó otras veces con esta web.
    const first = untrack(() => item)
    const startKnown = first.type === 'link' && first.icon.type === 'web' ? knownSource(domainOf(first.url)) : undefined
    const startCopy = first.type === 'link' && first.icon.type === 'web' && !!storedIcon(domainOf(first.url))
    let failed = $state(!startCopy && startKnown === -1)
    let attempt = $state(startCopy ? 0 : startKnown !== undefined && startKnown >= 0 ? Math.max(0, startKnown - (untrack(() => db.settings.noGoogleIcons) ? 1 : 0)) : 0)
    let ready = $state(false)
    /** Tamaño real del icono mostrado: si es pequeño, al rellenar se usa el relleno inteligente. */
    let natural = $state(0)
    /** Versión más grande encontrada después de mostrar el icono. */
    let bigger = $state<string | null>(null)
    /** Fondo del relleno inteligente, sacado de los colores del icono (si se pueden leer). */
    let plate = $state<string | null>(null)
    /** El icono es transparente o blanco: lleva placa aunque sea grande. */
    let sparse = $state(false)
    let lastUrl = first.type === 'link' ? first.url : ''

    const offset = $derived(db.settings.noGoogleIcons ? 1 : 0)
    const shape = $derived(`shape shape-${db.settings.iconShape}`)
    const link = $derived(item.type === 'link' ? (item as LinkItem) : null)
    const letters = $derived(link?.icon.type === 'letters' && link.icon.value ? link.icon.value : initials(item.title))
    const bg = $derived(link?.icon.color ?? colorFor(link ? domainOf(link.url) : item.title))
    const host = $derived(link ? domainOf(link.url) : '')
    // Si hay una copia guardada del icono, se usa primero: sale al instante y sin conexión.
    const sources = $derived.by(() => {
        if (link?.icon.type !== 'web') return []
        const copy = storedIcon(host)
        const list = faviconSources(link.url, db.settings.noGoogleIcons)
        return copy ? [{ src: copy, minSize: 1 }, ...list] : list
    })
    const hasCopy = $derived(link?.icon.type === 'web' && !!storedIcon(host))
    const current = $derived(sources[attempt])
    // Una fuente que ya funcionó otras veces se muestra en cuanto empieza a pintar, sin esperar
    // al aviso de carga: así, si está en la caché del navegador, aparece en el primer fotograma.
    const trusted = $derived(
        !!current && (current.src.startsWith('data:') || untrack(() => knownSource(host)) === attempt + offset - (hasCopy ? 1 : 0)),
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
        attempt = copy ? 0 : known !== undefined && known >= 0 ? Math.max(0, known - offset) : 0
        ready = false
        natural = 0
        bigger = null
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
        if (bigger && src === bigger) {
            natural = img.naturalWidth
            const p = plateFor(img, host)
            plate = p?.color ?? null
            sparse = !!p?.sparse
            return
        }
        if (!current || src !== current.src) return
        // Google devuelve un globo de 16 px cuando no conoce la web: ese se descarta.
        if (img.naturalWidth < current.minSize) return next(src)
        loadedUrls.add(current.src)
        ready = true
        natural = img.naturalWidth
        const p = plateFor(img, host)
        plate = p?.color ?? null
        sparse = !!p?.sparse
        // Icono pequeño: se busca (una sola vez por web) si otra fuente lo tiene más grande.
        if (natural < SHARP_SIZE && link) {
            findBigger(host, link.url, natural, db.settings.noGoogleIcons).then((src) => {
                if (src) bigger = src
            })
        }
        if (current.src.startsWith('data:')) {
            // Copia guardada: si ya cumplió una semana, keepCopy la renueva por detrás
            // desde la misma fuente que funcionó, no desde la primera de la lista.
            const known = knownSource(host)
            const remote = known !== undefined && known >= 0 ? sources[1 + Math.max(0, known - offset)] : undefined
            if (remote) keepCopy(host, remote.src)
            return
        }
        rememberSource(host, attempt + offset - (hasCopy ? 1 : 0))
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
{:else if link?.icon.type === 'emoji' && link.icon.value}
    <span
        class="{shape} emoji"
        style:width="{size}px"
        style:height="{size}px"
        style:background={link.icon.color ?? 'var(--tonal)'}
        style:font-size="{Math.round(size * 0.52)}px"
        aria-hidden="true">{link.icon.value}</span
    >
{:else if link?.icon.type === 'web' && !failed && current}
    {@const src = bigger ?? current.src}
    {@const fill = db.settings.iconFill === 'fill'}
    <!-- «Rellenar» con un icono pequeño: detrás, el propio icono ampliado y difuminado; delante, nítido y a un tamaño que no se emborrona. -->
    {@const smart = fill && natural > 0 && (natural < SHARP_SIZE || sparse)}
    {@const front = smart ? Math.round(Math.min(size * 0.62, Math.max(size * 0.42, natural * 1.25))) : Math.round(size * 0.62)}
    <span
        class="{shape} web"
        class:fill={fill && !smart}
        class:smart
        class:plated={smart && !!plate}
        class:ready={ready || trusted || loadedUrls.has(current.src)}
        style:width="{size}px"
        style:height="{size}px"
        style:--plate={plate}
        style:--blur="{Math.max(5, Math.round(size * 0.2))}px"
        aria-hidden="true"
    >
        {#key src}
            {#if smart}<img class="glow" {src} alt="" draggable="false" referrerpolicy="no-referrer" />{/if}
            <img
                {src}
                alt=""
                draggable="false"
                referrerpolicy="no-referrer"
                style:width={fill && !smart ? '100%' : `${front}px`}
                style:height={fill && !smart ? '100%' : `${front}px`}
                onload={onLoad}
                onerror={(e) => {
                    if (bigger) return (bigger = null)
                    next((e.currentTarget as HTMLImageElement).getAttribute('src') ?? '')
                }}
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
    .emoji {
        line-height: 1;
        font-family: 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif;
    }
    /* Mientras carga el favicon se ve el fondo blanco liso, sin colores ni letras. */
    .web {
        background: #fff;
    }
    /* «Rellenar»: el favicon ocupa todo el icono; la forma se mantiene porque la recorta el contenedor. */
    .web.fill img {
        object-fit: cover;
    }
    /* Relleno inteligente: fondo con los colores del propio icono, difuminados. */
    /* Base algo más oscura que el recuadro (o del tono del icono, si se ha podido medir):
       así los iconos claros no se funden con el fondo. */
    .web.smart {
        position: relative;
        background: var(--plate, var(--tonal));
    }
    .web.smart .glow {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        filter: blur(var(--blur)) saturate(1.15);
        transform: scale(1.8);
        opacity: 0.42;
    }
    .web.smart.plated .glow {
        opacity: 0.25;
    }
    .web.smart img:not(.glow) {
        position: relative;
        border-radius: 22%;
        filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.22));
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
