<script lang="ts">
    import { flip } from 'svelte/animate'
    import { dockItems, mergeInto, moveTo, removeItem, topLevel } from '../lib/data'
    import { iconSize } from '../lib/layout'
    import { db, showRemovedToast, ui } from '../lib/store.svelte'
    import type { Item } from '../lib/types'
    import Icon from './Icon.svelte'
    import LinkIcon from './LinkIcon.svelte'

    let width = $state(0)
    let scroller: HTMLElement | undefined = $state()

    const s = $derived(db.settings)
    const grouped = $derived(s.groups)
    const icon = $derived(iconSize(grouped ? width - 48 : width, s.perRow))
    const dock = $derived(s.dock ? dockItems(db.items) : [])
    const inGrid = (list: Item[]) => (s.dock ? list.filter((i) => i.dock === undefined) : list)
    const flat = $derived(inGrid(topLevel(db.items)))
    const groups = $derived(db.groups.map((g) => ({ ...g, items: inGrid(topLevel(db.items, g.id)) })))

    // ---- Arrastrar enlaces ----
    type Drag = { id: string; x: number; y: number; dx: number; dy: number; started: boolean; merge: string | null; pointer: number }
    let drag = $state<Drag | null>(null)
    let startX = 0
    let startY = 0
    let lastMove = ''
    let raf = 0

    /** Momento en que terminó el último arrastre: el click que lo sigue no debe abrir el panel. */
    let draggedAt = 0

    function onTileClick(item: Item) {
        if (Date.now() - draggedAt < 400) return
        ui.edit = item.id
    }

    const dragged = $derived(drag?.started ? db.items.find((i) => i.id === drag!.id) : undefined)

    function onTileDown(e: PointerEvent, item: Item) {
        if (e.button !== 0 || drag) return
        const rect = (e.currentTarget as HTMLElement).querySelector('.icon')!.getBoundingClientRect()
        startX = e.clientX
        startY = e.clientY
        drag = { id: item.id, x: e.clientX, y: e.clientY, dx: e.clientX - rect.left, dy: e.clientY - rect.top, started: false, merge: null, pointer: e.pointerId }
        // Se escucha en la ventana: al reordenar, el elemento se mueve y podría perder el puntero.
        const up = (ev: PointerEvent) => {
            if (ev.pointerId !== e.pointerId) return
            window.removeEventListener('pointermove', onTileMove)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointercancel', cancel)
            onTileUp(ev, item)
        }
        const cancel = (ev: PointerEvent) => {
            if (ev.pointerId !== e.pointerId) return
            window.removeEventListener('pointermove', onTileMove)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointercancel', cancel)
            onTileCancel()
        }
        window.addEventListener('pointermove', onTileMove)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', cancel)
    }

    function onTileMove(e: PointerEvent) {
        if (!drag || e.pointerId !== drag.pointer) return
        drag.x = e.clientX
        drag.y = e.clientY
        if (!drag.started) {
            if (Math.hypot(e.clientX - startX, e.clientY - startY) < 8) return
            drag.started = true
            navigator.vibrate?.(10)
            autoScroll()
        }
        hitTest(e.clientX, e.clientY)
    }

    function onTileUp(e: PointerEvent, item: Item) {
        if (!drag || e.pointerId !== drag.pointer) return
        const d = drag
        drag = null
        clearTimeout(pendingTimer)
        pending = ''
        cancelAnimationFrame(raf)
        lastMove = ''
        // Un toque sin arrastrar se abre en el evento click (más abajo), que llega después de levantar el dedo.
        if (!d.started) return
        draggedAt = Date.now()
        navigator.vibrate?.(d.merge ? 18 : 8)
        if (d.merge) mergeInto(db.items, d.id, d.merge)
    }

    function onTileCancel() {
        clearTimeout(pendingTimer)
        pending = ''
        drag = null
        lastMove = ''
        cancelAnimationFrame(raf)
    }

    // Se espera un momento antes de reordenar: así, al pasar por encima de un icono
    // camino del centro de otro (para crear carpeta), no se mueve todo.
    let pending = ''
    let pendingTimer: ReturnType<typeof setTimeout> | undefined
    function schedule(sig: string, run: () => void) {
        if (sig === lastMove || sig === pending) return
        pending = sig
        clearTimeout(pendingTimer)
        pendingTimer = setTimeout(() => {
            if (!drag?.started || pending !== sig) return
            lastMove = sig
            pending = ''
            run()
        }, 160)
    }

    function hitTest(x: number, y: number) {
        if (!drag) return
        const el = document.elementFromPoint(x, y) as HTMLElement | null
        const tile = el?.closest<HTMLElement>('[data-id]')
        const draggedItem = db.items.find((i) => i.id === drag!.id)
        if (!draggedItem) return

        if (tile && tile.dataset.id !== drag.id) {
            const target = db.items.find((i) => i.id === tile.dataset.id)
            if (!target) return
            const r = tile.querySelector('.icon')!.getBoundingClientRect()
            const cx = r.left + r.width / 2
            const cy = r.top + r.height / 2
            const inCenter = Math.abs(x - cx) < r.width * 0.3 && Math.abs(y - cy) < r.height * 0.3
            if (inCenter && draggedItem.type === 'link') {
                drag.merge = target.id
                pending = ''
                clearTimeout(pendingTimer)
                return
            }
            drag.merge = null
            const group = grouped ? target.group : undefined
            const list = topLevel(db.items, group).filter((i) => i.id !== drag!.id)
            const index = list.findIndex((i) => i.id === target.id) + (x > cx ? 1 : 0)
            schedule(`${group}|${index}`, () => moveTo(db.items, drag!.id, index, group))
            return
        }
        drag.merge = null
        if (grouped && !tile) {
            const section = el?.closest<HTMLElement>('[data-group]')
            const gid = section?.dataset.group
            if (gid && gid !== draggedItem.group) {
                schedule(`${gid}|end`, () => moveTo(db.items, drag!.id, Infinity, gid))
            }
        }
    }

    // Desplaza la lista al arrastrar cerca de los bordes.
    function autoScroll() {
        cancelAnimationFrame(raf)
        const step = () => {
            if (!drag?.started || !scroller) return
            const r = scroller.getBoundingClientRect()
            const edge = 70
            let v = 0
            if (drag.y < r.top + edge) v = -Math.ceil((r.top + edge - drag.y) / 6)
            else if (drag.y > r.bottom - edge) v = Math.ceil((drag.y - (r.bottom - edge)) / 6)
            if (v) {
                scroller.scrollTop += v
                hitTest(drag.x, drag.y)
            }
            raf = requestAnimationFrame(step)
        }
        raf = requestAnimationFrame(step)
    }

    function remove(item: Item) {
        const snapshot = $state.snapshot(db.items)
        removeItem(db.items, item.id)
        showRemovedToast(item.title, snapshot)
    }

    // ---- Reordenar el dock arrastrando en horizontal ----
    let dockDrag = $state<{ id: string; pointer: number } | null>(null)

    function onDockDown(e: PointerEvent, id: string) {
        if (e.button !== 0 || dockDrag) return
        dockDrag = { id, pointer: e.pointerId }
        const move = (ev: PointerEvent) => {
            if (!dockDrag || ev.pointerId !== e.pointerId) return
            const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null
            const targetId = el?.closest<HTMLElement>('[data-dock-id]')?.dataset.dockId
            if (!targetId || targetId === dockDrag.id) return
            const list = dockItems(db.items)
            const from = list.findIndex((i) => i.id === dockDrag!.id)
            const to = list.findIndex((i) => i.id === targetId)
            if (from < 0 || to < 0) return
            const [moved] = list.splice(from, 1)
            if (moved) list.splice(to, 0, moved)
            list.forEach((i, index) => (i.dock = index))
        }
        const up = (ev: PointerEvent) => {
            if (ev.pointerId !== e.pointerId) return
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointercancel', up)
            dockDrag = null
            draggedAt = Date.now()
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
    }

    // ---- Ordenar grupos con los puntos ----
    let groupDrag = $state<{ id: string; pointer: number } | null>(null)

    function onGripDown(e: PointerEvent, id: string) {
        groupDrag = { id, pointer: e.pointerId }
        const up = (ev: PointerEvent) => {
            if (ev.pointerId !== e.pointerId) return
            window.removeEventListener('pointermove', onGripMove)
            window.removeEventListener('pointerup', up)
            window.removeEventListener('pointercancel', up)
            onGripUp()
        }
        window.addEventListener('pointermove', onGripMove)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
    }

    function onGripMove(e: PointerEvent) {
        if (!groupDrag || e.pointerId !== groupDrag.pointer) return
        const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
        const target = el?.closest<HTMLElement>('[data-group]')?.dataset.group
        if (!target || target === groupDrag.id) return
        const from = db.groups.findIndex((g) => g.id === groupDrag!.id)
        const to = db.groups.findIndex((g) => g.id === target)
        const [g] = db.groups.splice(from, 1)
        if (g) db.groups.splice(to, 0, g)
    }

    function onGripUp() {
        groupDrag = null
    }
</script>

{#snippet tile(item: Item)}
    <!-- El icono es un botón de verdad: en pantallas táctiles el navegador acerca cada toque al botón
         más próximo, y si el icono no lo era, el toque acababa en el «−» de quitar. -->
    <div class="tile" class:ghosted={drag?.started && drag.id === item.id} class:target={drag?.merge === item.id} data-id={item.id}>
        <button
            type="button"
            class="pick"
            aria-label="Editar {item.title}"
            onpointerdown={(e) => onTileDown(e, item)}
            onclick={() => onTileClick(item)}
        >
            <span class="icon"><LinkIcon {item} size={icon} /></span>
            {#if s.showNames}<span class="name">{item.title}</span>{/if}
        </button>
        <button
            type="button"
            class="remove"
            aria-label="Quitar {item.title}"
            onpointerdown={(e) => e.stopPropagation()}
            onclick={() => remove(item)}><Icon name="minus" size={12} stroke={3} /></button
        >
    </div>
{/snippet}

{#snippet addTile(group?: string)}
    <button type="button" class="tile add" onclick={() => (ui.edit = group ? `new:${group}` : 'new')} aria-label="Añadir enlace">
        <span class="icon dashed" style:width="{icon}px" style:height="{icon}px"><Icon name="plus" size={22} stroke={2} /></span>
        <span class="name">Añadir</span>
    </button>
{/snippet}

<main class="arrange screen-in" style:--cols={s.perRow} class:dragging={drag?.started}>
    <h1 class="sr-only">Organizar enlaces</h1>

    {#if dock.length > 0}
        <section class="card dockrow" aria-label="Dock de imprescindibles">
            <h2>Dock</h2>
            <div class="dockgrid">
                {#each dock as item (item.id)}
                    <div class="cell" animate:flip={{ duration: 180 }}>
                        <div class="tile" class:ghosted={dockDrag?.id === item.id} data-dock-id={item.id}>
                            <button
                                type="button"
                                class="pick"
                                aria-label="Mover {item.title} en el dock"
                                onpointerdown={(e) => onDockDown(e, item.id)}
                                onclick={() => onTileClick(item)}
                            >
                                <span class="icon"><LinkIcon {item} size={Math.min(icon, 54)} /></span>
                                {#if s.showNames}<span class="name">{item.title}</span>{/if}
                            </button>
                        </div>
                    </div>
                {/each}
            </div>
        </section>
    {/if}

    {#if grouped}
        <div class="groups" class:with-dock={dock.length > 0} bind:this={scroller} bind:clientWidth={width}>
            {#each groups as group (group.id)}
                <section class="card group" class:lifted={groupDrag?.id === group.id} data-group={group.id} aria-label={group.title} animate:flip={{ duration: 180 }}>
                    <div class="ghead">
                        <button
                            type="button"
                            class="grip"
                            aria-label="Mover el grupo {group.title}"
                            onpointerdown={(e) => onGripDown(e, group.id)}><Icon name="grip" size={18} /></button
                        >
                        <h2>{group.title}</h2>
                        <button type="button" class="rename" aria-label="Renombrar {group.title}" onclick={() => (ui.groupDialog = group.id)}
                            ><Icon name="pencil" size={18} /></button
                        >
                    </div>
                    <div class="grid">
                        {#each group.items as item (item.id)}
                            <div class="cell" animate:flip={{ duration: 180 }}>{@render tile(item)}</div>
                        {/each}
                        <div class="cell">{@render addTile(group.id)}</div>
                    </div>
                </section>
            {/each}
            <button type="button" class="newgroup" onclick={() => (ui.groupDialog = 'new')}>
                <Icon name="plus" size={18} stroke={2} />Nuevo grupo
            </button>
        </div>
    {:else}
        <section class="card main" class:with-dock={dock.length > 0} aria-label="Enlaces">
            <div class="grid scroll" bind:this={scroller} bind:clientWidth={width}>
                {#each flat as item (item.id)}
                    <div class="cell" animate:flip={{ duration: 180 }}>{@render tile(item)}</div>
                {/each}
                <div class="cell">{@render addTile()}</div>
            </div>
        </section>
    {/if}

    <nav class="bar glass" aria-label="Acciones">
        <p>
            {grouped
                ? 'Arrastra un enlace a otro grupo para moverlo. Usa los puntos para ordenar los grupos.'
                : 'Arrastra para mover. Suelta uno sobre otro para crear una carpeta.'}
        </p>
        <button type="button" class="btn btn-primary done" onclick={() => (ui.screen = 'home')}>Listo</button>
    </nav>
</main>

{#if dragged && drag}
    <div class="ghost" style:left="{drag.x - drag.dx}px" style:top="{drag.y - drag.dy}px" aria-hidden="true">
        <LinkIcon item={dragged} size={icon} />
    </div>
{/if}

<style>
    .arrange {
        height: 100%;
        max-width: 640px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        padding: 0 16px calc(20px + env(safe-area-inset-bottom));
    }
    .dragging {
        cursor: grabbing;
    }
    .card {
        background: var(--surface);
        border-radius: var(--radius-card);
        box-shadow: var(--shadow);
    }
    .main {
        flex: 1;
        min-height: 0;
        margin: calc(24px + env(safe-area-inset-top)) 0 16px;
        padding: 20px 8px;
        display: flex;
    }
    .grid {
        display: grid;
        grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
        row-gap: var(--space-4);
    }
    .scroll {
        flex: 1;
        align-content: start;
        overflow-y: auto;
        scrollbar-width: none;
        padding-top: 10px;
    }
    .cell {
        display: flex;
        justify-content: center;
        min-width: 0;
    }
    .tile {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-2);
        min-width: 0;
        max-width: 100%;
        padding: 0;
        border: none;
        background: none;
        color: inherit;
        touch-action: none;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
        cursor: grab;
    }
    .pick {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-2);
        min-width: 0;
        max-width: 100%;
        padding: 0;
        border: none;
        background: none;
        color: inherit;
        font: inherit;
        touch-action: none;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
        cursor: grab;
    }
    .tile.ghosted {
        opacity: 0.25;
    }
    @keyframes ot-jiggle {
        from {
            transform: rotate(-0.7deg);
        }
        to {
            transform: rotate(0.7deg);
        }
    }
    /* Solo tiembla el icono: la casilla y el «−» quedan quietos para poder tocarlos. */
    .cell:nth-child(odd) .pick .icon {
        animation: ot-jiggle 0.28s ease-in-out infinite alternate;
    }
    .cell:nth-child(even) .pick .icon {
        animation: ot-jiggle 0.28s ease-in-out -0.14s infinite alternate-reverse;
    }
    .dragging .pick .icon {
        animation: none;
    }
    .tile.target .icon {
        transform: scale(1.12);
        filter: drop-shadow(0 0 0 var(--accent)) drop-shadow(0 6px 14px rgba(30, 70, 150, 0.35));
    }
    .icon {
        display: flex;
        transition: transform 0.15s;
    }
    .name {
        font-size: var(--text-caption);
        font-weight: var(--font-weight);
        max-width: 100%;
        padding: 0 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    /* Los «−» aparecen con un pequeño salto al entrar en el modo organizar. */
    .remove {
        animation: ot-pop 0.32s cubic-bezier(0.2, 0.8, 0.2, 1) 0.12s both;
        position: absolute;
        top: -8px;
        right: -6px;
        width: 24px;
        height: 24px;
        border-radius: 12px;
        border: 2px solid var(--ring);
        background: var(--badge);
        color: #fff;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .remove::after {
        content: '';
        position: absolute;
        inset: -10px;
    }
    .add {
        cursor: pointer;
        touch-action: manipulation;
        color: var(--accent-text);
    }
    .dashed {
        border: 2px dashed var(--dashed);
        border-radius: 30%;
        align-items: center;
        justify-content: center;
    }
    .dockrow {
        flex: none;
        margin-top: calc(24px + env(safe-area-inset-top));
        padding: 12px 8px 14px;
    }
    .dockrow h2 {
        margin: 0 12px 10px;
        font-size: var(--text-subhead);
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: var(--space-2);
    }
    .dockrow h2::before {
        content: '';
        width: 4px;
        height: 1em;
        border-radius: var(--radius-pill);
        background: var(--accent);
    }
    .main.with-dock {
        margin-top: 16px;
    }
    .groups.with-dock {
        padding-top: 16px;
    }
    .dockgrid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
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
        gap: var(--space-4);
        -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 84px), transparent calc(100% - 14px));
        mask-image: linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 84px), transparent calc(100% - 14px));
    }
    .groups::-webkit-scrollbar,
    .scroll::-webkit-scrollbar {
        display: none;
    }
    .group {
        flex: none;
        padding: 10px 8px 18px;
    }
    .group.lifted {
        box-shadow:
            0 0 0 2px var(--accent),
            0 12px 30px rgba(30, 70, 150, 0.25);
    }
    .ghead {
        display: flex;
        align-items: center;
        gap: 4px;
        margin: 0 4px 12px;
    }
    .ghead h2 {
        flex: 1;
        margin: 0;
        font-size: var(--text-subhead);
        font-weight: 600;
    }
    .grip {
        width: var(--hit);
        height: var(--hit);
        border: none;
        background: transparent;
        padding: 0;
        color: var(--muted);
        display: flex;
        align-items: center;
        justify-content: center;
        touch-action: none;
        cursor: grab;
    }
    .rename {
        width: var(--hit);
        height: var(--hit);
        border: none;
        border-radius: var(--radius-inner);
        background: transparent;
        color: var(--soft);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .newgroup {
        flex: none;
        height: 64px;
        border: 2px dashed var(--on-bg-dashed);
        border-radius: var(--radius-card);
        background: transparent;
        font-size: var(--text-subhead);
        font-weight: 600;
        color: var(--on-bg-action);
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }
    .bar {
        flex: none;
        display: flex;
        align-items: center;
        gap: var(--space-3);
        border-radius: var(--radius-card);
        padding: var(--space-2);
    }
    .bar p {
        flex: 1;
        margin: 0 0 0 var(--space-3);
        font-size: var(--text-footnote);
        line-height: 1.35;
        color: var(--soft);
    }
    .done {
        flex: none;
        height: 56px;
        border-radius: var(--radius-card);
        padding: 0 28px;
    }
    .ghost {
        position: fixed;
        z-index: 40;
        pointer-events: none;
        transform: scale(1.08);
        filter: drop-shadow(0 10px 20px rgba(7, 17, 31, 0.3));
    }
</style>
