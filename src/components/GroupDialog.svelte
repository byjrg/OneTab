<script lang="ts">
    // El toque que abre el panel no debe cerrarlo al caer sobre el fondo recién aparecido.
    const openedAt = Date.now()
    const closeFromScrim = (close: () => void) => {
        if (Date.now() - openedAt > 400) close()
    }
    import { renumber, topLevel, uid } from '../lib/data'
    import { db, ui } from '../lib/store.svelte'
    import { modal } from '../lib/modal'

    const isNew = ui.groupDialog === 'new'
    const group = isNew ? undefined : db.groups.find((g) => g.id === ui.groupDialog)
    let title = $state(group?.title ?? '')
    let input: HTMLInputElement | undefined = $state()

    $effect(() => input?.focus())

    const close = () => (ui.groupDialog = null)

    function save(e: SubmitEvent) {
        e.preventDefault()
        const name = title.trim() || 'Grupo nuevo'
        if (group) group.title = name
        else db.groups.push({ id: uid('g'), title: name })
        close()
    }

    function remove() {
        if (!group || db.groups.length < 2) return
        const index = db.groups.indexOf(group)
        const target = db.groups[index === 0 ? 1 : 0]
        if (!target) return
        // Los enlaces del grupo pasan al final de otro grupo; no se pierde nada.
        const moved = topLevel(db.items, group.id)
        for (const item of db.items) if (item.group === group.id) item.group = target.id
        renumber([...topLevel(db.items, target.id).filter((i) => !moved.includes(i)), ...moved])
        db.groups.splice(index, 1)
        close()
    }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

<button class="scrim" type="button" aria-label="Cerrar" onclick={() => closeFromScrim(close)}></button>
<div class="panel" role="dialog" tabindex="-1" aria-modal="true" use:modal aria-labelledby="gd-title">
<form class="inner" onsubmit={save}>
    <h2 id="gd-title" class="panel-title">{isNew ? 'Nuevo grupo' : 'Renombrar grupo'}</h2>
    <input bind:this={input} class="input" bind:value={title} placeholder="Nombre del grupo" aria-label="Nombre del grupo" autocomplete="off" />
    {#if group && db.groups.length > 1}
        <p class="hint">Si lo eliminas, sus enlaces pasan a «{db.groups[db.groups.indexOf(group) === 0 ? 1 : 0]?.title}».</p>
    {/if}
    <div class="actions">
        {#if group && db.groups.length > 1}
            <button type="button" class="btn btn-danger" onclick={remove}>Eliminar</button>
        {:else}
            <button type="button" class="btn btn-text" onclick={close}>Cancelar</button>
        {/if}
        <button type="submit" class="btn btn-primary grow">Guardar</button>
    </div>
</form>
</div>

<style>
    .panel {
        padding: 22px 20px 16px;
    }
    .inner {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .hint {
        margin: -6px 4px 0;
        font-size: var(--text-footnote);
        color: var(--soft);
    }
    .actions {
        display: flex;
        gap: var(--space-3);
    }
    .grow {
        flex: 1;
    }
</style>
