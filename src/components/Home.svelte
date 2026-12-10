<script lang="ts">
    import { topLevel } from '../lib/data'
    import { chunk, iconSize, rowHeight } from '../lib/layout'
    import { db } from '../lib/store.svelte'
    import Tile from './Tile.svelte'

    let gridWidth = $state(0)
    let gridHeight = $state(0)
    let page = $state(0)
    let pager: HTMLDivElement | undefined = $state()

    const s = $derived(db.settings)
    const items = $derived(topLevel(db.items))
    const groups = $derived(
        db.groups.map((g) => ({ ...g, items: topLevel(db.items, g.id) })).filter((g) => g.items.length > 0),
    )
    const grouped = $derived(s.groups && groups.length > 0)
    const icon = $derived(iconSize(grouped ? gridWidth - 48 : gridWidth, s.perRow))
    const rows = $derived(Math.max(1, Math.floor((gridHeight + 14) / rowHeight(icon, s.showNames))))
    const pages = $derived(s.pages ? chunk(items, rows * s.perRow) : [items])

    function onPagerScroll() {
        if (pager) page = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth))
    }

    // Retraso escalonado de la aparición de cada icono (solo la primera vez que se pinta la pantalla).
    const delay = (i: number) => `${Math.min(i, 24) * 18}ms`
</script>

<!-- La pantalla solo muestra los enlaces: las opciones están en el botón de la extensión
     y el modo organizar se abre manteniendo pulsado un icono. -->
<main class="home screen-in" style:--cols={s.perRow}>
    <h1 class="sr-only">Enlaces rápidos</h1>

    {#if grouped}
        <div class="groups" bind:clientWidth={gridWidth}>
            {#each groups as group, gi (group.id)}
                <section class="card group" aria-labelledby="g-{group.id}" style:--d={delay(gi * 2)}>
                    <h2 id="g-{group.id}">{group.title}</h2>
                    <div class="grid">
                        {#each group.items as item, i (item.id)}
                            <div class="cell" style:--d={delay(gi * 2 + i)}><Tile {item} size={icon} /></div>
                        {/each}
                    </div>
                </section>
            {/each}
        </div>
    {:else}
        <section class="card main" aria-label="Enlaces">
            <div class="pager" class:paged={pages.length > 1} bind:this={pager} onscroll={onPagerScroll} bind:clientWidth={gridWidth} bind:clientHeight={gridHeight}>
                {#each pages as list, p (p)}
                    <div class="grid page" class:fill={!s.pages}>
                        {#each list as item, i (item.id)}
                            <div class="cell" style:--d={delay(p === 0 ? i : 0)}><Tile {item} size={icon} /></div>
                        {/each}
                    </div>
                {/each}
            </div>
            {#if pages.length > 1}
                <div class="pagedots" aria-hidden="true">
                    {#each pages as _, i (i)}<span class:on={i === page}></span>{/each}
                </div>
            {/if}
        </section>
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
        border-radius: 28px;
        box-shadow: var(--shadow);
    }
    /* Recuadro simétrico: el mismo margen arriba y abajo y el mismo relleno. */
    .main {
        flex: 1;
        min-height: 0;
        margin: calc(24px + env(safe-area-inset-top)) 0 calc(24px + env(safe-area-inset-bottom));
        padding: 28px 8px;
        display: flex;
        flex-direction: column;
        animation: ot-card-in 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both;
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
        row-gap: 14px;
        justify-items: center;
    }
    .cell {
        display: flex;
        justify-content: center;
        width: 100%;
        min-width: 0;
        animation: ot-tile-in 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) both;
        animation-delay: var(--d, 0ms);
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
    .pagedots {
        display: flex;
        justify-content: center;
        gap: 6px;
        padding-top: 10px;
    }
    .pagedots span {
        width: 6px;
        height: 6px;
        border-radius: 3px;
        background: var(--muted);
        opacity: 0.5;
        transition:
            width 0.25s ease,
            background 0.25s ease,
            opacity 0.25s ease;
    }
    .pagedots span.on {
        width: 16px;
        opacity: 1;
        background: var(--accent);
    }
    .groups {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        scrollbar-width: none;
        margin: 0 -16px;
        padding: calc(24px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        gap: 14px;
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 24px), transparent 100%);
        mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 24px), transparent 100%);
    }
    .groups::-webkit-scrollbar,
    .pager::-webkit-scrollbar {
        display: none;
    }
    .group {
        flex: none;
        padding: 14px 8px 18px;
        animation: ot-card-in 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both;
        animation-delay: var(--d, 0ms);
    }
    .group h2 {
        margin: 0 12px 14px;
        font-size: 15px;
        font-weight: 600;
    }
</style>
