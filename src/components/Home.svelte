<script lang="ts">
    import { topLevel } from '../lib/data'
    import { chunk, iconSize, rowHeight } from '../lib/layout'
    import { db, ui } from '../lib/store.svelte'
    import Icon from './Icon.svelte'
    import BottomBar from './BottomBar.svelte'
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
</script>

{#snippet dots()}
    <!-- Sin barra inferior, Opciones se abre desde aquí. -->
    <button type="button" class="dots" aria-label="Opciones" onclick={() => (ui.screen = 'settings')}><Icon name="dots" size={22} /></button>
{/snippet}

<main class="home" class:bare={s.hideBar} style:--cols={s.perRow}>
    <h1 class="sr-only">Enlaces rápidos</h1>

    {#if grouped}
        <div class="groups" bind:clientWidth={gridWidth}>
            {#each groups as group, gi (group.id)}
                <section class="card group" aria-labelledby="g-{group.id}">
                    <div class="ghead">
                        <h2 id="g-{group.id}">{group.title}</h2>
                        {#if s.hideBar && gi === 0}{@render dots()}{/if}
                    </div>
                    <div class="grid">
                        {#each group.items as item (item.id)}
                            <Tile {item} size={icon} />
                        {/each}
                    </div>
                </section>
            {/each}
        </div>
    {:else}
        <section class="card main" class:withdots={s.hideBar} aria-label="Enlaces">
            {#if s.hideBar}{@render dots()}{/if}
            <div class="pager" class:paged={pages.length > 1} bind:this={pager} onscroll={onPagerScroll} bind:clientWidth={gridWidth} bind:clientHeight={gridHeight}>
                {#each pages as list, i (i)}
                    <div class="grid page" class:fill={!s.pages}>
                        {#each list as item (item.id)}
                            <Tile {item} size={icon} />
                        {/each}
                    </div>
                {/each}
            </div>
            {#if pages.length > 1}
                <div class="dots" aria-hidden="true">
                    {#each pages as _, i (i)}<span class:on={i === page}></span>{/each}
                </div>
            {/if}
        </section>
    {/if}

    {#if !s.hideBar}<BottomBar />{/if}
</main>

<style>
    .home {
        position: relative;
        height: 100%;
        max-width: 640px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        padding: 0 16px calc(20px + env(safe-area-inset-bottom));
    }
    /* Sin barra inferior: tres puntos de Opciones dentro del recuadro, arriba a la derecha. */
    .dots {
        flex: none;
        width: 44px;
        height: 32px;
        border: none;
        border-radius: 16px;
        background: transparent;
        color: var(--soft);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .main .dots {
        position: absolute;
        top: 8px;
        right: 10px;
        z-index: 1;
    }
    /* Sin barra, el recuadro queda simétrico: mismo margen arriba y abajo, y mismo relleno. */
    .main.withdots {
        position: relative;
        padding: 40px 8px;
    }
    .bare {
        padding-bottom: 0;
    }
    .bare .main {
        margin-bottom: calc(24px + env(safe-area-inset-bottom));
    }
    .bare .groups {
        padding-bottom: 24px;
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 28px), transparent 100%);
        mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 28px), transparent 100%);
    }
    .ghead {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin: -6px 0 8px;
        min-height: 32px;
    }
    .ghead .dots {
        margin-right: 2px;
    }
    .card {
        background: var(--surface);
        border-radius: 28px;
        box-shadow: var(--shadow);
    }
    .main {
        flex: 1;
        min-height: 0;
        margin: calc(24px + env(safe-area-inset-top)) 0 16px;
        padding: 20px 8px;
        display: flex;
        flex-direction: column;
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
    }
    .grid {
        display: grid;
        grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
        row-gap: 14px;
        justify-items: center;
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
    .dots {
        display: flex;
        justify-content: center;
        gap: 6px;
        padding-top: 10px;
    }
    .dots span {
        width: 6px;
        height: 6px;
        border-radius: 3px;
        background: var(--muted);
        opacity: 0.5;
        transition: width 0.2s;
    }
    .dots span.on {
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
        padding: calc(24px + env(safe-area-inset-top)) 16px 76px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 84px), transparent calc(100% - 14px));
        mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 84px), transparent calc(100% - 14px));
    }
    .groups::-webkit-scrollbar,
    .pager::-webkit-scrollbar {
        display: none;
    }
    .group {
        flex: none;
        padding: 14px 8px 18px;
    }
    .group h2 {
        margin: 0 12px;
        font-size: 15px;
        font-weight: 600;
    }
</style>
