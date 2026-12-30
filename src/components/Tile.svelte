<script lang="ts">
    import { db, ui } from '../lib/store.svelte'
    import type { Item } from '../lib/types'
    import LinkIcon from './LinkIcon.svelte'

    let { item, size }: { item: Item; size: number } = $props()

    // Mantener pulsado un icono abre su menú contextual, como en iOS.
    const HOLD_MS = 550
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
        const el = e.currentTarget as HTMLElement
        timer = setTimeout(() => {
            fired = true
            pressing = false
            navigator.vibrate?.(15)
            swallowNextTap()
            const r = el.getBoundingClientRect()
            ui.contextMenu = { id: item.id, x: r.left, y: r.top, w: r.width, h: r.height }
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
        if (item.type === 'folder') {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
            ui.folderOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
            ui.folder = item.id
        }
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
        data-item-id={item.id}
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
        data-item-id={item.id}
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
        gap: var(--space-2);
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
        transform: scale(0.96);
    }
    /* Durante la pulsación larga el icono se encoge despacio: así se ve que va a pasar algo. */
    .tile.pressing .icon {
        transform: scale(0.9);
        filter: brightness(0.92);
        transition:
            transform 550ms cubic-bezier(0.3, 0, 0.2, 1),
            filter 550ms linear;
    }
    .name {
        font-size: var(--text-caption);
        line-height: var(--leading-caption);
        font-weight: var(--font-weight);
        max-width: 100%;
        padding: 0 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>
