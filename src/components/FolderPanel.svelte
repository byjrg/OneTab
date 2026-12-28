<script lang="ts">
    // El toque que abre el panel no debe cerrarlo al caer sobre el fondo recién aparecido.
    const openedAt = Date.now()
    const closeFromScrim = (close: () => void) => {
        if (Date.now() - openedAt > 400) close()
    }
    import { childrenOf } from '../lib/data'
    import { db, itemById, ui } from '../lib/store.svelte'
    import Tile from './Tile.svelte'
    import { modal } from '../lib/modal'

    const folder = $derived(itemById(ui.folder))
    const kids = $derived(folder ? childrenOf(db.items, folder.id) : [])
    const close = () => (ui.folder = null)
    const origin = $derived(
        ui.folderOrigin
            ? `calc(${ui.folderOrigin.x}px - (100vw - min(440px, calc(100vw - 40px))) / 2) calc(${ui.folderOrigin.y}px - 50vh + 50%)`
            : '50% 50%',
    )

    $effect(() => {
        if (!folder) close()
    })
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

{#if folder}
    <button class="scrim" type="button" aria-label="Cerrar carpeta" onclick={() => closeFromScrim(close)}></button>
    <div class="panel" role="dialog" tabindex="-1" aria-modal="true" aria-labelledby="folder-title" style:transform-origin={origin} use:modal>
        <h2 id="folder-title" class="panel-title">{folder.title}</h2>
        <div class="grid">
            {#each kids as item, i (item.id)}
                <div class="cell" style:--d="{Math.min(24 + i * 14, 140)}ms"><Tile {item} size={58} /></div>
            {/each}
        </div>
    </div>
{/if}

<style>
    .panel {
        padding: var(--space-5) var(--space-2) var(--space-6);
    }
    .cell {
        display: flex;
        justify-content: center;
        width: 100%;
        min-width: 0;
        animation: ot-tile-in var(--motion) var(--ease-out) both;
        animation-delay: var(--d);
    }
    .panel-title {
        margin-bottom: 20px;
    }
    .grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        row-gap: var(--space-4);
        justify-items: center;
    }
</style>
