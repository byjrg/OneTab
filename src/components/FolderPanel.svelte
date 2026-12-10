<script lang="ts">
    // El toque que abre el panel no debe cerrarlo al caer sobre el fondo recién aparecido.
    const openedAt = Date.now()
    const closeFromScrim = (close: () => void) => {
        if (Date.now() - openedAt > 400) close()
    }
    import { childrenOf } from '../lib/data'
    import { db, itemById, ui } from '../lib/store.svelte'
    import Tile from './Tile.svelte'

    const folder = $derived(itemById(ui.folder))
    const kids = $derived(folder ? childrenOf(db.items, folder.id) : [])
    const close = () => (ui.folder = null)

    $effect(() => {
        if (!folder) close()
    })
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

{#if folder}
    <button class="scrim" type="button" aria-label="Cerrar carpeta" onclick={() => closeFromScrim(close)}></button>
    <div class="panel" role="dialog" aria-modal="true" aria-labelledby="folder-title">
        <h2 id="folder-title" class="panel-title">{folder.title}</h2>
        <div class="grid">
            {#each kids as item (item.id)}
                <Tile {item} size={58} />
            {/each}
        </div>
    </div>
{/if}

<style>
    .panel {
        padding: 22px 8px 24px;
    }
    .panel-title {
        margin-bottom: 20px;
    }
    .grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        row-gap: 18px;
        justify-items: center;
    }
</style>
