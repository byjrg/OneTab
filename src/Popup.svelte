<script lang="ts">
    import { onMount } from 'svelte'
    import Settings from './components/Settings.svelte'
    import Toast from './components/Toast.svelte'
    import { useAppearance } from './lib/appearance.svelte'
    import { autosave, load, ui } from './lib/store.svelte'
    import { lazyComponent } from './lib/lazy.svelte'

    // Menú de la extensión: aquí están todas las opciones. Los cambios se guardan al momento
    // y las pestañas de OneTab abiertas se actualizan solas.
    ui.screen = 'settings'
    // La pantalla de fuentes solo se carga si se entra en ella.
    const fonts = lazyComponent(() => import('./components/Fonts.svelte'))
    const Fonts = $derived(fonts.comp)
    $effect(() => {
        if (ui.screen === 'fonts') fonts.load()
    })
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
                {#if Fonts}<Fonts />{/if}
            {:else}
                <Settings />
            {/if}
        </div>
    {/key}
    {#if ui.toast}<Toast />{/if}
{/if}
