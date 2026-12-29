<script lang="ts">
    import { ui } from '../lib/store.svelte'
    import Icon from './Icon.svelte'
    import { modal } from '../lib/modal'

    // Se abre desde el menú de la extensión: allí no se puede elegir un archivo
    // (el menú se cierra al abrir el selector), así que se hace en la pestaña.
    const openedAt = Date.now()
    const close = () => (ui.importPick = false)
    let fileInput: HTMLInputElement | undefined = $state()

    async function pick(e: Event) {
        const input = e.currentTarget as HTMLInputElement
        const file = input.files?.[0]
        input.value = ''
        if (!file) return
        ui.importText = await file.text()
        close()
    }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

<button class="scrim" type="button" aria-label="Cerrar" onclick={() => Date.now() - openedAt > 400 && close()}></button>
<div class="panel" role="dialog" tabindex="-1" aria-modal="true" use:modal aria-labelledby="ip-title">
    <span class="badge"><Icon name="import" size={24} /></span>
    <h2 id="ip-title" class="panel-title">Importar ajustes</h2>
    <p>Elige un archivo de copia de OneTab. Antes de aplicar nada verás lo que contiene.</p>
    <button type="button" class="btn btn-primary" onclick={() => fileInput?.click()}>Elegir archivo</button>
    <button type="button" class="btn btn-text" onclick={close}>Cancelar</button>
    <input bind:this={fileInput} type="file" accept="application/json,.json" hidden onchange={pick} />
</div>

<style>
    .panel {
        padding: 24px 20px 12px;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
    }
    .badge {
        align-self: center;
        width: 48px;
        height: 48px;
        border-radius: var(--radius-card);
        background: var(--tonal);
        color: var(--accent-text);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    p {
        margin: 0 0 4px;
        text-align: center;
        font-size: var(--text-subhead);
        line-height: 1.45;
        color: var(--soft);
    }
</style>
