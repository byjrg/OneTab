<script lang="ts">
    import { onMount } from 'svelte'
    import Arrange from './components/Arrange.svelte'
    import EditSheet from './components/EditSheet.svelte'
    import FolderPanel from './components/FolderPanel.svelte'
    import GroupDialog from './components/GroupDialog.svelte'
    import Home from './components/Home.svelte'
    import ImportDialog from './components/ImportDialog.svelte'
    import ImportPicker from './components/ImportPicker.svelte'
    import Toast from './components/Toast.svelte'
    import Welcome from './components/Welcome.svelte'
    import { useAppearance } from './lib/appearance.svelte'
    import { autosave, db, load, ui } from './lib/store.svelte'

    useAppearance()
    autosave()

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
    // Con un panel abierto, la pantalla de detrás se difumina.
    const covered = $derived(!!(ui.folder || ui.edit || ui.groupDialog || ui.importPick || ui.importText !== null))
</script>

{#if ui.ready}
    <div class="stage" class:covered>
        {#key showWelcome ? 'welcome' : ui.screen}
            {#if showWelcome && ui.screen === 'home'}
                <Welcome />
            {:else if ui.screen === 'arrange'}
                <Arrange />
            {:else}
                <Home />
            {/if}
        {/key}
    </div>

    {#if ui.folder}<FolderPanel />{/if}
    {#if ui.edit}<EditSheet />{/if}
    {#if ui.groupDialog}<GroupDialog />{/if}
    {#if ui.importPick}<ImportPicker />{/if}
    {#if ui.importText !== null}<ImportDialog />{/if}
    {#if ui.toast}<Toast />{/if}
{/if}

<style>
    .stage {
        height: 100%;
        transition:
            filter 0.25s ease,
            transform 0.25s ease;
    }
    .stage.covered {
        filter: blur(6px);
        transform: scale(0.985);
    }
</style>
