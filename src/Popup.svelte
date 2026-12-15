<script lang="ts">
    import { onMount } from 'svelte'
    import Fonts from './components/Fonts.svelte'
    import Settings from './components/Settings.svelte'
    import Versions from './components/Versions.svelte'
    import { useAppearance } from './lib/appearance.svelte'
    import { autosave, load, ui } from './lib/store.svelte'

    // Menú de la extensión: aquí están todas las opciones. Los cambios se guardan al momento
    // y las pestañas de OneTab abiertas se actualizan solas.
    ui.screen = 'settings'
    useAppearance(true)
    autosave()
    onMount(() => {
        load()
    })
</script>

{#if ui.ready}
    {#key ui.screen}
        <div class="screen-in" style="height: 100%">
            {#if ui.screen === 'fonts'}
                <Fonts />
            {:else if ui.screen === 'versions'}
                <Versions />
            {:else}
                <Settings />
            {/if}
        </div>
    {/key}
{/if}
