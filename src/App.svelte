<script lang="ts">
    import { onMount } from 'svelte'
    import FolderPanel from './components/FolderPanel.svelte'
    import Home from './components/Home.svelte'
    import Toast from './components/Toast.svelte'
    import { lazyComponent } from './lib/lazy.svelte'
    import { useAppearance } from './lib/appearance.svelte'
    import { autosave, db, load, ui } from './lib/store.svelte'

    useAppearance()
    autosave()

    // Solo Inicio (y la carpeta, que se abre a menudo) va en el arranque.
    // El resto se carga bajo demanda la primera vez que se abre.
    const arrange = lazyComponent(() => import('./components/Arrange.svelte'))
    const contextMenu = lazyComponent(() => import('./components/ContextMenu.svelte'))
    const editSheet = lazyComponent(() => import('./components/EditSheet.svelte'))
    const groupDialog = lazyComponent(() => import('./components/GroupDialog.svelte'))
    const importPicker = lazyComponent(() => import('./components/ImportPicker.svelte'))
    const importDialog = lazyComponent(() => import('./components/ImportDialog.svelte'))
    const welcome = lazyComponent(() => import('./components/Welcome.svelte'))

    $effect(() => {
        if (ui.screen === 'arrange') arrange.load()
        if (ui.contextMenu) contextMenu.load()
        if (ui.edit) editSheet.load()
        if (ui.groupDialog) groupDialog.load()
        if (ui.importPick) importPicker.load()
        if (ui.importText !== null) importDialog.load()
    })

    /** Órdenes que llegan desde el menú de la extensión: #add, #arrange o #import. */
    function runHash() {
        const action = location.hash.slice(1)
        if (!action) return
        history.replaceState(null, '', location.pathname)
        ui.folder = null
        if (action === 'add') {
            ui.screen = 'home'
            ui.edit = 'new'
        } else if (action === 'arrange') {
            ui.edit = null
            ui.screen = 'arrange'
        } else if (action === 'import') {
            ui.edit = null
            ui.importPick = true
        }
    }

    onMount(() => {
        load().then(runHash)
        window.addEventListener('hashchange', runHash)
        return () => window.removeEventListener('hashchange', runHash)
    })

    // En la pestaña solo hay inicio y organizar.
    $effect(() => {
        if (ui.screen === 'settings' || ui.screen === 'fonts') ui.screen = 'home'
    })

    const showWelcome = $derived(ui.ready && !db.welcomed && db.items.length === 0)
    $effect(() => {
        if (showWelcome) welcome.load()
    })
    const Arrange = $derived(arrange.comp)
    const ContextMenu = $derived(contextMenu.comp)
    const EditSheet = $derived(editSheet.comp)
    const GroupDialog = $derived(groupDialog.comp)
    const ImportPicker = $derived(importPicker.comp)
    const ImportDialog = $derived(importDialog.comp)
    const Welcome = $derived(welcome.comp)
    // Con un panel abierto, la pantalla de detrás se difumina.
    const covered = $derived(!!(ui.folder || ui.edit || ui.groupDialog || ui.importPick || ui.importText !== null || ui.contextMenu))
</script>

{#if ui.ready}
    <div class="stage" class:covered inert={covered}>
        {#key showWelcome ? 'welcome' : ui.screen}
            {#if showWelcome && ui.screen === 'home'}
                {#if Welcome}<Welcome />{/if}
            {:else if ui.screen === 'arrange'}
                {#if Arrange}<Arrange />{/if}
            {:else}
                <Home />
            {/if}
        {/key}
    </div>

    {#if ui.folder}<FolderPanel />{/if}
    {#if ui.contextMenu && ContextMenu}<ContextMenu />{/if}
    {#if ui.edit && EditSheet}<EditSheet />{/if}
    {#if ui.groupDialog && GroupDialog}<GroupDialog />{/if}
    {#if ui.importPick && ImportPicker}<ImportPicker />{/if}
    {#if ui.importText !== null && ImportDialog}<ImportDialog />{/if}
    {#if ui.toast}<Toast />{/if}
{/if}

<style>
    .stage {
        height: 100%;
        /* Sin transición: si se congela en el móvil, la pantalla se queda difuminada. */
    }
    .stage.covered {
        filter: blur(6px);
        transform: scale(0.99);
    }
</style>
