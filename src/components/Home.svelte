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

    function goToPage(i: number) {
        pager?.scrollTo({ left: i * pager.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
</script>

<!-- La pantalla solo muestra los enlaces: las opciones están en el botón de la extensión
     y el modo organizar se abre manteniendo pulsado un icono. -->
<main class="home screen-in" style:--cols={s.perRow}>
    <h1 class="sr-only">Enlaces rápidos</h1>

    {#if grouped}
        <div class="groups" bind:clientWidth={gridWidth}>
            {#each groups as group (group.id)}
                <section class="card group" aria-labelledby="g-{group.id}" >
                    <h2 id="g-{group.id}">{group.title}</h2>
                    <div class="grid">
                        {#each group.items as item (item.id)}
                            <div class="cell"><Tile {item} size={icon} /></div>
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
    .groups {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        scrollbar-width: none;
        margin: 0 -16px;
        padding: calc(24px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        gap: var(--space-4);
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
        animation: ot-fade-in var(--motion-fast) ease-out both;
        animation-delay: var(--d, 0ms);
    }
    .group h2 {
        margin: 0 12px var(--space-4);
        font-size: var(--text-subhead);
        line-height: var(--leading-subhead);
        font-weight: 600;
    }
</style>
