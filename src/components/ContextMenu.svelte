<script lang="ts">
    import { domainOf, pinToDock, removeItem, unpinFromDock } from '../lib/data'
    import { modal } from '../lib/modal'
    import { db, itemById, showRemovedToast, showToast, ui } from '../lib/store.svelte'
    import Icon from './Icon.svelte'
    import LinkIcon from './LinkIcon.svelte'

    const menu = $derived(ui.contextMenu)
    const item = $derived(menu ? itemById(menu.id) : undefined)
    const close = () => (ui.contextMenu = null)

    // Anclado al icono, sin salirse de la pantalla; debajo si cabe y encima si no.
    const pos = $derived.by(() => {
        if (!menu) return { left: 12, top: 12, origin: '50% 0%' }
        const width = 252
        const height = item && !item.parent ? 340 : 288
        const left = Math.min(Math.max(12, menu.x + menu.w / 2 - width / 2), Math.max(12, innerWidth - width - 12))
        const below = menu.y + menu.h + 10
        const top = below + height <= innerHeight - 12 ? below : Math.max(12, menu.y - height - 10)
        const originX = Math.min(92, Math.max(8, ((menu.x + menu.w / 2 - left) / width) * 100))
        return { left, top, origin: `${originX}% ${top > menu.y ? '0%' : '100%'}` }
    })

    function open() {
        if (!item) return
        close()
        if (item.type === 'folder') {
            ui.folderOrigin = menu ? { x: menu.x + menu.w / 2, y: menu.y + menu.h / 2 } : null
            ui.folder = item.id
        } else if (db.settings.newTab) window.open(item.url, '_blank', 'noreferrer')
        else location.href = item.url
    }

    function edit() {
        if (!item) return
        if (item.type === 'folder') ui.folder = null
        ui.edit = item.id
        close()
    }

    function toggleDock() {
        if (!item || !menu) return
        const from = { id: item.id, x: menu.x, y: menu.y, w: menu.w }
        if (item.dock !== undefined) {
            unpinFromDock(db.items, item.id)
            ui.dockFlight = from
            showToast(`${item.title} ya no está en el dock`)
        } else if (pinToDock(db.items, item.id)) {
            db.settings.dock = true
            ui.dockFlight = from
            showToast(`${item.title} fijado en el dock`)
        } else {
            showToast('El dock ya tiene cinco imprescindibles')
        }
        close()
    }

    function arrange() {
        ui.folder = null
        ui.screen = 'arrange'
        close()
    }

    function remove() {
        if (!item) return
        const snapshot = $state.snapshot(db.items)
        removeItem(db.items, item.id)
        if (ui.folder === item.id) ui.folder = null
        showRemovedToast(item.title, snapshot)
        close()
    }

    function onKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') return close()
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
        const items = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="menuitem"]'))
        const index = items.indexOf(document.activeElement as HTMLElement)
        if (!items.length) return
        e.preventDefault()
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        items[next]!.focus()
    }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

{#if item && menu}
    <button class="scrim clear" type="button" aria-label="Cerrar menú" onclick={close}></button>
    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <div
        class="menu glass"
        role="menu"
        tabindex="-1"
        aria-label="Acciones para {item.title}"
        style:left="{pos.left}px"
        style:top="{pos.top}px"
        style:transform-origin={pos.origin}
        use:modal
        onkeydown={onKeydown}
    >
        <div class="head">
            <LinkIcon {item} size={44} />
            <span class="titles">
                <strong>{item.title}</strong>
                <small>{item.type === 'folder' ? 'Carpeta' : domainOf(item.url)}</small>
            </span>
        </div>
        <button type="button" role="menuitem" onclick={open}><Icon name="open" size={20} />{item.type === 'folder' ? 'Abrir carpeta' : 'Abrir'}</button>
        <button type="button" role="menuitem" onclick={edit}><Icon name="pencil" size={20} />Editar</button>
        {#if !item.parent}
            <button type="button" role="menuitem" onclick={toggleDock}>
                <Icon name="pin" size={20} />{item.dock !== undefined ? 'Quitar del dock' : 'Fijar en el dock'}
            </button>
        {/if}
        <button type="button" role="menuitem" onclick={arrange}><Icon name="grip" size={20} />Organizar</button>
        <button type="button" role="menuitem" class="danger" onclick={remove}><Icon name="trash" size={20} />Eliminar</button>
    </div>
{/if}

<style>
    .clear {
        background: rgba(7, 17, 31, 0.18);
    }
    .menu {
        position: fixed;
        z-index: 24;
        width: 252px;
        border-radius: var(--radius-card);
        padding: 6px;
        display: flex;
        flex-direction: column;
        animation: ot-menu-in 180ms var(--ease-spring) both;
    }
    @keyframes ot-menu-in {
        from {
            transform: scale(0.92);
        }
    }
    .head {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: var(--space-2) var(--space-3) var(--space-3);
        border-bottom: 1px solid var(--divider);
        margin-bottom: 6px;
    }
    .titles {
        min-width: 0;
        display: flex;
        flex-direction: column;
    }
    .titles strong,
    .titles small {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .titles strong {
        font-size: var(--text-subhead);
        line-height: var(--leading-subhead);
    }
    .titles small {
        font-size: var(--text-footnote);
        line-height: var(--leading-footnote);
        color: var(--soft);
    }
    .menu button {
        min-height: 52px;
        border: none;
        border-radius: var(--radius-inner);
        background: transparent;
        color: var(--text);
        font-size: var(--text-body);
        line-height: var(--leading-body);
        display: flex;
        align-items: center;
        gap: var(--space-3);
        padding: 0 var(--space-3);
        text-align: left;
    }
    .menu button:active {
        background: var(--tonal);
    }
    .menu .danger {
        color: var(--danger);
    }
</style>
