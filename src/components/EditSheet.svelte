<script lang="ts">
    // El toque que abre el panel no debe cerrarlo al caer sobre el fondo recién aparecido.
    const openedAt = Date.now()
    const closeFromScrim = (close: () => void) => {
        if (Date.now() - openedAt > 400) close()
    }
    import { untrack } from 'svelte'
    import { childrenOf, colorFor, domainOf, EMOJI_COLORS, firstGrapheme, initials, LETTER_COLORS, normalizeUrl, removeItem, takeOut, titleFromUrl, topLevel, uid } from '../lib/data'
    import { forgetSource } from '../lib/favicons.svelte'
    import { db, itemById, showRemovedToast, ui } from '../lib/store.svelte'
    import type { IconType, LinkItem } from '../lib/types'
    import Icon from './Icon.svelte'
    import LinkIcon from './LinkIcon.svelte'
    import { modal } from '../lib/modal'
    import { radioGroup } from '../lib/radio'

    const key = ui.edit ?? ''
    const isNew = key.startsWith('new')
    const presetGroup = key.startsWith('new:') ? key.slice(4) : undefined
    const existing = isNew ? undefined : itemById(key)
    const isFolder = existing?.type === 'folder'

    let title = $state(existing?.title ?? '')
    let url = $state(existing?.type === 'link' ? existing.url : '')
    let group = $state(existing?.group ?? presetGroup ?? db.groups[0]?.id ?? '')
    let iconType = $state<IconType>(existing?.type === 'link' ? existing.icon.type : 'web')
    let letters = $state(existing?.type === 'link' && existing.icon.type === 'letters' ? (existing.icon.value ?? '') : '')
    let color = $state(existing?.type === 'link' && existing.icon.type === 'letters' ? existing.icon.color : undefined)
    let emoji = $state(existing?.type === 'link' && existing.icon.type === 'emoji' ? (existing.icon.value ?? '') : '')
    let emojiColor = $state(existing?.type === 'link' && existing.icon.type === 'emoji' ? existing.icon.color : undefined)
    let emojiInput: HTMLInputElement | undefined = $state()
    let image = $state(existing?.type === 'link' && existing.icon.type === 'image' ? existing.icon.value : undefined)
    let error = $state('')
    let confirmDiscard = $state(false)
    let keepButton: HTMLButtonElement | undefined = $state()
    const initial = untrack(() => JSON.stringify({ title, url, group, iconType, letters, color, emoji, emojiColor, image }))
    const dirty = $derived(JSON.stringify({ title, url, group, iconType, letters, color, emoji, emojiColor, image }) !== initial)
    let fileInput: HTMLInputElement | undefined = $state()

    const normalized = $derived(normalizeUrl(url))
    const shownTitle = $derived(title.trim() || (normalized ? titleFromUrl(normalized) : ''))
    const preview = $derived<LinkItem>({
        id: 'preview',
        type: 'link',
        title: shownTitle || 'Enlace',
        url: normalized ?? 'https://ejemplo.com',
        icon: iconValue(),
        group,
        order: 0,
    })
    const kids = $derived(isFolder && existing ? childrenOf(db.items, existing.id) : [])
    const heading = $derived(isFolder ? 'Editar carpeta' : isNew ? 'Añadir enlace' : 'Editar enlace')
    const subtitle = $derived(isFolder ? `${kids.length} enlaces` : normalized ? domainOf(normalized) : 'Escribe la dirección')

    /** El icono tal y como está elegido en el panel. */
    function iconValue(): LinkItem['icon'] {
        if (iconType === 'letters') return { type: 'letters', value: letters.trim().slice(0, 3) || undefined, color }
        if (iconType === 'emoji') return { type: 'emoji', value: firstGrapheme(emoji) || '🙂', color: emojiColor }
        if (iconType === 'image') return { type: 'image', value: image }
        return { type: 'web' }
    }

    /** Pega la dirección que hayas copiado. */
    async function paste() {
        try {
            const text = (await navigator.clipboard.readText()).trim()
            const found = text.match(/https?:\/\/\S+/)?.[0] ?? text.split(/\s+/)[0] ?? ''
            if (!normalizeUrl(found)) {
                error = 'Lo que has copiado no es una dirección web.'
                return
            }
            url = found
            error = ''
        } catch {
            error = 'No se ha podido leer lo copiado. Mantén pulsado el campo y elige Pegar.'
        }
    }

    function close() {
        ui.edit = null
    }

    /** Cerrar con cambios sin guardar pide confirmación, como una hoja de iOS. */
    function requestClose() {
        if (dirty) confirmDiscard = true
        else close()
    }

    $effect(() => {
        if (confirmDiscard) keepButton?.focus()
    })

    // Arrastrar la hoja desde el asa para cerrarla, con velocidad y rebote.
    let sheetEl: HTMLFormElement | undefined = $state()
    let dragY = $state(0)
    let dragging = $state(false)
    let settling = $state(false)
    let dragStart = 0
    let lastY = 0
    let lastT = 0
    let velocity = 0

    function dragDown(e: PointerEvent) {
        dragging = true
        settling = false
        dragStart = e.clientY - dragY
        lastY = e.clientY
        lastT = performance.now()
        velocity = 0
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    function dragMove(e: PointerEvent) {
        if (!dragging) return
        const now = performance.now()
        if (now > lastT) velocity = (e.clientY - lastY) / (now - lastT)
        lastY = e.clientY
        lastT = now
        const dy = e.clientY - dragStart
        dragY = dy >= 0 ? dy : dy * 0.25
    }
    function dragUp() {
        if (!dragging) return
        dragging = false
        settling = true
        if (dragY > 96 || velocity > 0.55) {
            if (dirty) {
                dragY = 0
                confirmDiscard = true
            } else {
                dragY = sheetEl?.clientHeight ?? innerHeight
                setTimeout(close, 180)
            }
        } else dragY = 0
    }

    function pickImage(e: Event) {
        const file = (e.currentTarget as HTMLInputElement).files?.[0]
        if (!file) return
        const img = new Image()
        const src = URL.createObjectURL(file)
        img.onload = () => {
            // Se guarda pequeña (128 px) para no ocupar espacio.
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = 128
            const ctx = canvas.getContext('2d')!
            const side = Math.min(img.width, img.height)
            ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128)
            image = canvas.toDataURL('image/webp', 0.85)
            iconType = 'image'
            URL.revokeObjectURL(src)
        }
        img.onerror = () => (error = 'No se ha podido leer la imagen.')
        img.src = src
    }

    function saveItem(e: SubmitEvent) {
        e.preventDefault()
        if (isFolder && existing) {
            existing.title = title.trim() || 'Carpeta'
            if (existing.group !== group) {
                existing.group = group
                for (const kid of kids) kid.group = group
                existing.order = topLevel(db.items, group).length
            }
            close()
            return
        }
        if (!normalized) {
            error = 'Escribe una dirección válida, por ejemplo marca.com'
            return
        }
        if (iconType === 'image' && !image) {
            error = 'Elige una imagen o cambia el tipo de icono.'
            return
        }
        // Al guardar se vuelve a buscar el icono de la web, por si ha cambiado.
        if (iconType === 'web') forgetSource(domainOf(normalized))
        const icon = iconValue()
        if (existing && existing.type === 'link') {
            existing.title = shownTitle
            existing.url = normalized
            existing.icon = icon
            if (existing.group !== group && !existing.parent) {
                existing.group = group
                existing.order = topLevel(db.items, group).length
            }
        } else {
            db.items.push({ id: uid('i'), type: 'link', title: shownTitle, url: normalized, icon, group, order: topLevel(db.items).length })
        }
        db.welcomed = true
        close()
    }

    function remove() {
        if (!existing) return
        const snapshot = $state.snapshot(db.items)
        removeItem(db.items, existing.id)
        showRemovedToast(existing.title, snapshot)
        close()
    }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (confirmDiscard ? (confirmDiscard = false) : requestClose())} />

<button class="scrim" type="button" aria-label="Cerrar" onclick={() => closeFromScrim(requestClose)}></button>
<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<form
    bind:this={sheetEl}
    class="sheet"
    class:dragging
    class:settling
    role="dialog"
    aria-modal="true"
    tabindex="-1"
    aria-label={heading}
    style:transform={dragY ? `translateY(${dragY}px)` : undefined}
    onsubmit={saveItem}
    use:modal
>
    <div class="grab-zone" aria-hidden="true" onpointerdown={dragDown} onpointermove={dragMove} onpointerup={dragUp} onpointercancel={dragUp}>
        <div class="grab"></div>
    </div>

    <div class="head">
        {#if isFolder && existing}
            <LinkIcon item={existing} size={64} />
        {:else}
            <LinkIcon item={preview} size={64} />
        {/if}
        <div class="head-text">
            <h1>{heading}</h1>
            <p>{subtitle}</p>
        </div>
        <button type="button" class="btn btn-text cancel" onclick={requestClose}>Cancelar</button>
    </div>

    <label class="field">
        Nombre
        <input class="input" data-autofocus bind:value={title} placeholder={isFolder ? 'Carpeta' : shownTitle || 'Nombre del enlace'} autocomplete="off" />
    </label>

    {#if !isFolder}
        <div class="field">
            <label for="edit-url">Dirección</label>
            <div class="url-row">
                <input
                    id="edit-url"
                    class="input"
                    bind:value={url}
                    oninput={() => (error = '')}
                    placeholder="marca.com"
                    inputmode="url"
                    autocapitalize="off"
                    autocomplete="off"
                    spellcheck="false"
                />
                {#if !url.trim()}
                    <button type="button" class="btn btn-tonal paste" onclick={paste}><Icon name="paste" size={20} />Pegar</button>
                {/if}
            </div>
        </div>
    {/if}

    {#if db.settings.groups && db.groups.length > 1 && !(existing?.type === 'link' && existing.parent)}
        <label class="field">
            Grupo
            <span class="select-wrap">
                <select class="input" bind:value={group}>
                    {#each db.groups as g (g.id)}<option value={g.id}>{g.title}</option>{/each}
                </select>
                <Icon name="down" size={20} stroke={2} />
            </span>
        </label>
    {/if}

    {#if !isFolder}
        <div class="field">
            <span>Icono</span>
            <div class="seg" role="radiogroup" aria-label="Tipo de icono" use:radioGroup>
                <button type="button" role="radio" aria-checked={iconType === 'web'} onclick={() => (iconType = 'web')}>De la web</button>
                <button type="button" role="radio" aria-checked={iconType === 'letters'} onclick={() => (iconType = 'letters')}>Letras</button>
                <button
                    type="button"
                    role="radio"
                    aria-checked={iconType === 'emoji'}
                    onclick={() => {
                        iconType = 'emoji'
                        setTimeout(() => emojiInput?.focus(), 50)
                    }}>Emoji</button
                >
                <button
                    type="button"
                    role="radio"
                    aria-checked={iconType === 'image'}
                    onclick={() => {
                        iconType = 'image'
                        if (!image) fileInput?.click()
                    }}>Imagen</button
                >
            </div>
            {#if iconType === 'letters'}
                <div class="letters">
                    <input class="input short" bind:value={letters} maxlength="3" placeholder={initials(shownTitle || 'A')} aria-label="Letras del icono" />
                    <div class="colors" role="radiogroup" aria-label="Color del icono" use:radioGroup>
                        {#each LETTER_COLORS as c (c)}
                            <button
                                type="button"
                                role="radio"
                                class="dot"
                                aria-label="Color {c}"
                                aria-checked={(color ?? colorFor(normalized ? domainOf(normalized) : '')) === c}
                                onclick={() => (color = c)}
                            ><span style:background={c}></span></button>
                        {/each}
                    </div>
                </div>
            {:else if iconType === 'emoji'}
                <div class="letters">
                    <input
                        bind:this={emojiInput}
                        class="input short emoji-in"
                        value={emoji}
                        oninput={(e) => (emoji = firstGrapheme((e.currentTarget as HTMLInputElement).value.slice(-8)))}
                        placeholder="🙂"
                        aria-label="Emoji del icono"
                    />
                    <div class="colors" role="radiogroup" aria-label="Fondo del emoji" use:radioGroup>
                        <button type="button" role="radio" class="dot tonal" aria-label="Fondo suave" aria-checked={!emojiColor} onclick={() => (emojiColor = undefined)}><span></span></button>
                        {#each EMOJI_COLORS as c (c)}
                            <button type="button" role="radio" class="dot" aria-label="Fondo {c}" aria-checked={emojiColor === c} onclick={() => (emojiColor = c)}
                            ><span style:background={c}></span></button>
                        {/each}
                    </div>
                </div>
            {:else if iconType === 'image'}
                <button type="button" class="btn btn-tonal" onclick={() => fileInput?.click()}>{image ? 'Cambiar imagen' : 'Elegir imagen'}</button>
            {/if}
            <input bind:this={fileInput} type="file" accept="image/*" hidden onchange={pickImage} />
        </div>
    {/if}

    {#if isFolder && kids.length}
        <div class="field">
            <span>Contenido</span>
            <ul class="kids">
                {#each kids as kid (kid.id)}
                    <li>
                        <LinkIcon item={kid} size={36} />
                        <span class="kname">{kid.title}</span>
                        <button type="button" class="out" onclick={() => takeOut(db.items, kid.id)}>
                            <Icon name="out" size={18} />Sacar
                        </button>
                    </li>
                {/each}
            </ul>
        </div>
    {/if}

    {#if error}<p class="error" role="alert">{error}</p>{/if}

    <div class="actions">
        {#if existing}
            <button type="button" class="btn btn-danger" onclick={remove}><Icon name="trash" size={20} />Eliminar</button>
        {/if}
        <button type="submit" class="btn btn-primary grow">Guardar</button>
    </div>
    {#if confirmDiscard}
        <div class="discard glass" role="alertdialog" aria-modal="true" aria-labelledby="discard-title">
            <p id="discard-title">¿Descartar los cambios?</p>
            <button bind:this={keepButton} type="button" class="btn btn-tonal" onclick={() => (confirmDiscard = false)}>Seguir editando</button>
            <button type="button" class="btn btn-danger-solid" onclick={close}>Descartar</button>
        </div>
    {/if}
</form>

<style>
    .sheet {
        position: fixed;
        left: 12px;
        right: 12px;
        bottom: calc(12px + env(safe-area-inset-bottom));
        z-index: 21;
        max-width: 560px;
        margin: 0 auto;
        max-height: calc(100dvh - 48px);
        overflow-y: auto;
        background: var(--glass);
        backdrop-filter: blur(20px) saturate(1.6);
        -webkit-backdrop-filter: blur(20px) saturate(1.6);
        border: 1px solid var(--glass-border);
        box-shadow: var(--glass-shadow);
        color: var(--text);
        border-radius: var(--radius-card);
        padding: 10px 24px 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
        animation: ot-sheet-in var(--motion) var(--ease-out);
    }
    /* La transición solo al soltar: si está siempre, puede congelar la entrada en el móvil. */
    .sheet.settling {
        transition: transform 260ms var(--ease-spring);
    }
    .grab-zone {
        height: var(--hit);
        margin: -10px -24px -18px;
        display: flex;
        align-items: center;
        justify-content: center;
        touch-action: none;
        cursor: grab;
        flex: none;
    }
    .grab-zone:active {
        cursor: grabbing;
    }
    .grab {
        width: 40px;
        height: 5px;
        border-radius: 3px;
        background: var(--grab);
        align-self: center;
        flex: none;
    }
    .head {
        display: flex;
        align-items: center;
        gap: 16px;
    }
    .head-text {
        flex: 1;
        min-width: 0;
    }
    .cancel {
        flex: none;
        padding: 0 var(--space-2);
    }
    .head h1 {
        margin: 0;
        font-size: var(--text-title3);
        font-weight: 600;
    }
    .head p {
        margin: 2px 0 0;
        font-size: 0.875rem;
        color: var(--soft);
    }
    .field > span:first-child {
        display: block;
    }
    .letters {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-top: 4px;
    }
    .url-row {
        display: flex;
        gap: 8px;
    }
    .url-row .input {
        flex: 1;
        min-width: 0;
        margin-top: 0;
    }
    .paste {
        flex: none;
        gap: 6px;
        padding: 0 14px;
    }
    .emoji-in {
        font-size: 26px;
        padding: 0;
    }
    .dot.tonal span {
        background: var(--tonal);
        box-shadow: inset 0 0 0 1.5px var(--divider);
    }
    .short {
        width: 84px;
        text-align: center;
    }
    .colors {
        flex: 1;
        display: flex;
        flex-wrap: wrap;
        gap: 0;
    }
    .dot {
        width: var(--hit);
        height: var(--hit);
        border: none;
        border-radius: var(--radius-pill);
        background: transparent;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .dot span {
        width: 28px;
        height: 28px;
        border-radius: var(--radius-pill);
    }
    .dot[aria-checked='true'] span {
        box-shadow:
            0 0 0 3px var(--sheet),
            0 0 0 5px var(--text);
    }
    .kids {
        margin: 0;
        padding: 0;
        list-style: none;
        background: var(--tonal);
        border-radius: var(--radius-inner);
    }
    .kids li {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 8px 8px 12px;
        border-bottom: 1px solid var(--divider);
        font-size: var(--text-subhead);
        font-weight: 500;
        color: var(--text);
    }
    .kids li:last-child {
        border-bottom: none;
    }
    .kname {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .out {
        min-height: var(--hit);
        padding: 0 12px;
        border: none;
        border-radius: var(--radius-inner);
        background: transparent;
        color: var(--accent-text);
        font-size: 0.875rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 6px;
    }
    .error {
        margin: -6px 4px 0;
        font-size: 0.875rem;
        color: var(--danger);
    }
    .actions {
        display: flex;
        gap: var(--space-3);
        margin-top: 6px;
    }
    .grow {
        flex: 1;
    }
    .discard {
        position: fixed;
        left: 16px;
        right: 16px;
        bottom: calc(16px + env(safe-area-inset-bottom));
        max-width: 520px;
        margin: 0 auto;
        z-index: 25;
        border-radius: var(--radius-card);
        padding: var(--space-4);
        display: flex;
        flex-direction: column;
        gap: var(--space-2);
        animation: ot-toast-in var(--motion) var(--ease-out) both;
    }
    .discard p {
        margin: 0 0 var(--space-2);
        text-align: center;
        font-size: var(--text-body);
        line-height: var(--leading-body);
        font-weight: 600;
    }
    .btn-danger-solid {
        background: var(--danger);
        color: #fff;
    }
</style>
