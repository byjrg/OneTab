<script lang="ts">
    import { dockItems, topLevel } from '../lib/data'
    import { chunk, iconSize, rowHeight } from '../lib/layout'
    import { db, ui } from '../lib/store.svelte'
    import Tile from './Tile.svelte'

    let gridWidth = $state(0)
    let gridHeight = $state(0)
    let page = $state(0)
    let pager: HTMLDivElement | undefined = $state()

    const s = $derived(db.settings)
    const dock = $derived(s.dock ? dockItems(db.items) : [])
    const inGrid = (list: ReturnType<typeof topLevel>) => (s.dock ? list.filter((i) => i.dock === undefined) : list)
    const items = $derived(inGrid(topLevel(db.items)))
    const groups = $derived(
        db.groups.map((g) => ({ ...g, items: inGrid(topLevel(db.items, g.id)) })).filter((g) => g.items.length > 0),
    )
    const grouped = $derived(s.groups && groups.length > 0)
    const icon = $derived(iconSize(gridWidth, s.perRow))
    const dockIcon = $derived(Math.min(icon, 54))
    const rows = $derived(Math.max(1, Math.floor((gridHeight + 14) / rowHeight(icon, s.showNames))))
    const pages = $derived(s.pages ? chunk(items, rows * s.perRow) : [items])

    function onPagerScroll() {
        if (pager) page = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth))
    }

    // Al fijar o quitar del dock, el icono vuela de su sitio antiguo al nuevo.
    $effect(() => {
        const flight = ui.dockFlight
        if (!flight) return
        ui.dockFlight = null
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        requestAnimationFrame(() => {
            const el = document.querySelector<HTMLElement>(`[data-item-id="${flight.id}"] .icon`)
            if (!el) return
            const r = el.getBoundingClientRect()
            const dx = flight.x + flight.w / 2 - (r.left + r.width / 2)
            const dy = flight.y - r.top
            el.animate(
                [
                    { transform: `translate(${dx}px, ${dy}px) scale(${flight.w / Math.max(1, r.width)})`, opacity: 0.6 },
                    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                ],
                { duration: 420, easing: 'cubic-bezier(0.3, 0.9, 0.25, 1.15)' },
            )
        })
    })

    function goToPage(i: number) {
        pager?.scrollTo({ left: i * pager.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
</script>

<!-- La pantalla solo muestra los enlaces: las opciones están en el botón de la extensión
     y el modo organizar se abre manteniendo pulsado un icono. -->
<main class="home screen-in" style:--cols={s.perRow}>
    <h1 class="sr-only">Enlaces rápidos</h1>

    {#if grouped}
        <section class="card main" class:with-dock={dock.length > 0} aria-label="Enlaces por grupos">
            <div class="groups" class:anchor={s.anchorBottom} bind:clientWidth={gridWidth}>
                {#each groups as group (group.id)}
                    <section class="group" aria-labelledby="g-{group.id}">
                        <h2 id="g-{group.id}" class="title-{s.groupTitle}">{group.title}</h2>
                        <div class="grid">
                            {#each group.items as item (item.id)}
                                <div class="cell"><Tile {item} size={icon} /></div>
                            {/each}
                        </div>
                    </section>
                {/each}
            </div>
        </section>
    {:else}
        <section class="card main" class:with-dock={dock.length > 0} aria-label="Enlaces">
            <div class="pager" class:paged={pages.length > 1} bind:this={pager} onscroll={onPagerScroll} bind:clientWidth={gridWidth} bind:clientHeight={gridHeight}>
                {#each pages as list, p (p)}
                    <div class="grid page" class:fill={!s.pages} class:anchor={s.anchorBottom}>
                        {#each list as item (item.id)}
                            <div class="cell"><Tile {item} size={icon} /></div>
                        {/each}
                    </div>
                {/each}
            </div>
            {#if pages.length > 1}
                <div class="pagedots" role="group" aria-label="Página {page + 1} de {pages.length}">
                    {#each pages as _, i (i)}
                        <button type="button" aria-label="Ir a la página {i + 1}" aria-current={i === page ? 'page' : undefined} onclick={() => goToPage(i)}>
                            <span class:on={i === page}></span>
                        </button>
                    {/each}
                </div>
            {/if}
        </section>
    {/if}

    {#if dock.length > 0}
        <nav class="dock glass" aria-label="Imprescindibles">
            {#each dock as item (item.id)}
                <div class="cell"><Tile {item} size={dockIcon} /></div>
            {/each}
        </nav>
    {/if}
</main>

<style>
    .home {
        height: 100%;
        max-width: 640px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        padding: 0 16px;
    }
    .card {
        background: var(--surface);
        border-radius: var(--radius-card);
        box-shadow: var(--shadow);
        backdrop-filter: blur(18px) saturate(1.3);
        -webkit-backdrop-filter: blur(18px) saturate(1.3);
    }
    /* Recuadro simétrico: el mismo margen arriba y abajo y el mismo relleno. */
    .main {
        flex: 1;
        min-height: 0;
        margin: calc(24px + env(safe-area-inset-top)) 0 calc(24px + env(safe-area-inset-bottom));
        padding: 28px 8px;
        display: flex;
        flex-direction: column;
        animation: ot-fade-in var(--motion-fast) ease-out both;
    }
    .main.with-dock {
        margin-bottom: var(--space-3);
    }
    /* Dock de imprescindibles: cristal flotante, siempre en zona de pulgar. */
    .dock {
        flex: none;
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        justify-items: center;
        border-radius: var(--radius-card);
        padding: var(--space-3) var(--space-2) var(--space-2);
        margin-bottom: calc(14px + env(safe-area-inset-bottom));
        animation: ot-fade-in var(--motion-fast) ease-out both;
    }
    .pager {
        flex: 1;
        min-height: 0;
        display: flex;
        overflow-y: auto;
        scrollbar-width: none;
    }
    .pager.paged {
        overflow-x: auto;
        overflow-y: hidden;
        scroll-snap-type: x mandatory;
        scroll-behavior: smooth;
    }
    .grid {
        display: grid;
        grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
        row-gap: var(--space-4);
        justify-items: center;
    }
    .cell {
        display: flex;
        justify-content: center;
        width: 100%;
        min-width: 0;
    }
    .page {
        flex: none;
        width: 100%;
        align-content: start;
        scroll-snap-align: start;
    }
    .page.fill {
        flex: 1;
        min-height: min-content;
        align-content: space-evenly;
    }
    .page.anchor {
        align-content: end;
    }
    .groups.anchor .group:first-child {
        margin-top: auto;
    }
    .pagedots {
        display: flex;
        justify-content: center;
        margin-bottom: -12px;
    }
    .pagedots button {
        width: var(--hit);
        height: var(--hit);
        border: none;
        background: transparent;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .pagedots span {
        width: 7px;
        height: 7px;
        border-radius: var(--radius-pill);
        background: var(--muted);
        opacity: 0.45;
        transition:
            background var(--motion-fast) ease,
            opacity var(--motion-fast) ease;
    }
    .pagedots span.on {
        opacity: 1;
        background: var(--accent);
    }
    /* Grupos en una sola tarjeta: cabeceras como referencia, sin tarjeta por grupo. */
    .groups {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        scrollbar-width: none;
        margin: -8px 0;
        padding: 8px 0;
        display: flex;
        flex-direction: column;
        gap: var(--space-5, 20px);
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 12px, #000 calc(100% - 12px), transparent 100%);
        mask-image: linear-gradient(to bottom, transparent 0, #000 12px, #000 calc(100% - 12px), transparent 100%);
    }
    .groups::-webkit-scrollbar,
    .pager::-webkit-scrollbar {
        display: none;
    }
    .group {
        flex: none;
        animation: ot-fade-in var(--motion-fast) ease-out both;
        animation-delay: var(--d, 0ms);
    }
    .group h2 {
        margin: 0 12px var(--space-3);
        font-size: var(--text-subhead);
        line-height: var(--leading-subhead);
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: var(--space-2);
    }
    .group h2::before {
        content: '';
        width: 4px;
        height: 1em;
        border-radius: var(--radius-pill);
        background: var(--accent);
    }
    .group h2.title-band {
        margin: 0 4px var(--space-3);
        padding: 9px 12px;
        border-radius: var(--radius-control);
        background: linear-gradient(90deg, color-mix(in srgb, var(--accent) 16%, transparent), color-mix(in srgb, var(--accent) 5%, transparent));
        color: color-mix(in srgb, var(--accent) 55%, var(--text));
    }
    .group h2.title-band::before {
        display: none;
    }
    .group h2.title-line::before {
        display: none;
    }
    .group h2.title-line::after {
        content: '';
        flex: 1;
        height: 2px;
        border-radius: var(--radius-pill);
        background: linear-gradient(90deg, var(--accent), transparent);
    }
</style>
