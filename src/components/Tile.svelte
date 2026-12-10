<script lang="ts">
    import { db, ui } from '../lib/store.svelte'
    import type { Item } from '../lib/types'
    import LinkIcon from './LinkIcon.svelte'

    let { item, size }: { item: Item; size: number } = $props()

    // Mantener pulsado un icono 2 segundos abre el modo organizar.
    const HOLD_MS = 2000
    let pressing = $state(false)
    let timer: ReturnType<typeof setTimeout> | undefined
    let startX = 0
    let startY = 0
    let fired = false
    let lastPointer = ''

    function down(e: PointerEvent) {
        lastPointer = e.pointerType
        if (e.button !== 0) return
        fired = false
        startX = e.clientX
        startY = e.clientY
        pressing = true
        clearTimeout(timer)
        timer = setTimeout(() => {
            fired = true
            pressing = false
            navigator.vibrate?.(25)
            swallowNextTap()
            ui.folder = null
            ui.screen = 'arrange'
        }, HOLD_MS)
    }

    /**
     * Al levantar el dedo tras la pulsación larga, el navegador envía un toque al elemento que
     * haya debajo, que ya es el modo organizar: se descarta para que no se abra el panel de editar.
     */
    function swallowNextTap() {
        let until = Infinity
        const block = (e: Event) => {
            if (Date.now() > until) return cleanup()
            e.preventDefault()
            e.stopPropagation()
        }
        const released = () => {
            // Solo cuenta el primer levantamiento (el de la pulsación larga).
            window.removeEventListener('pointerup', released, true)
            window.removeEventListener('pointercancel', released, true)
            until = Date.now() + 400
            setTimeout(cleanup, 450)
        }
        const cleanup = () => {
            window.removeEventListener('click', block, true)
            window.removeEventListener('pointerup', released, true)
            window.removeEventListener('pointercancel', released, true)
        }
        window.addEventListener('click', block, true)
        window.addEventListener('pointerup', released, true)
        window.addEventListener('pointercancel', released, true)
    }

    function move(e: PointerEvent) {
        // Si el dedo se desplaza (para hacer scroll), no es una pulsación larga.
        if (pressing && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel()
    }

    function cancel() {
        clearTimeout(timer)
        pressing = false
    }

    function click(e: MouseEvent) {
        // Tras la pulsación larga no se abre el enlace ni la carpeta.
        if (fired) {
            e.preventDefault()
            fired = false
            return
        }
        if (item.type === 'folder') ui.folder = item.id
    }

    function contextmenu(e: Event) {
        // En el móvil, el menú del navegador para enlaces aparecería a mitad de la pulsación.
        if (lastPointer === 'touch' || pressing) e.preventDefault()
    }

    $effect(() => () => clearTimeout(timer))
</script>

{#snippet body()}
    <span class="icon"><LinkIcon {item} {size} /></span>
    {#if db.settings.showNames}<span class="name" aria-hidden={item.type === 'folder'}>{item.title}</span>{:else if item.type === 'link'}<span class="sr-only"
            >{item.title}</span
        >{/if}
{/snippet}

{#if item.type === 'link'}
    <a
        class="tile"
        class:pressing
        href={item.url}
        target={db.settings.newTab ? '_blank' : undefined}
        rel="noreferrer"
        draggable="false"
        title={item.title}
        onpointerdown={down}
        onpointermove={move}
        onpointerup={cancel}
        onpointercancel={cancel}
        onpointerleave={cancel}
        onclick={click}
        oncontextmenu={contextmenu}
    >
        {@render body()}
    </a>
{:else}
    <button
        class="tile"
        class:pressing
        type="button"
        aria-label="Carpeta {item.title}"
        onpointerdown={down}
        onpointermove={move}
        onpointerup={cancel}
        onpointercancel={cancel}
        onpointerleave={cancel}
        onclick={click}
        oncontextmenu={contextmenu}
    >
        {@render body()}
    </button>
{/if}

<style>
    .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 7px;
        width: 100%;
        min-width: 0;
        min-height: 44px;
        padding: 0;
        border: none;
        background: none;
        color: inherit;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
    }
    .icon {
        display: flex;
        transition:
            transform 0.18s ease,
            filter 0.18s ease;
    }
    .tile:active .icon {
        transform: scale(0.92);
    }
    /* Durante la pulsación larga el icono se encoge despacio: así se ve que va a pasar algo. */
    .tile.pressing .icon {
        transform: scale(0.84);
        filter: brightness(0.92);
        transition:
            transform 2s cubic-bezier(0.3, 0, 0.2, 1),
            filter 2s linear;
    }
    .name {
        font-size: 12px;
        font-weight: var(--font-weight);
        max-width: 100%;
        padding: 0 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>
