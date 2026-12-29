<script lang="ts">
    import logo from '../../public/icon/onetab.svg?raw'
    import { ui } from '../lib/store.svelte'
    import Icon from './Icon.svelte'

    let fileInput: HTMLInputElement | undefined = $state()

    async function importFile(e: Event) {
        const input = e.currentTarget as HTMLInputElement
        const file = input.files?.[0]
        input.value = ''
        if (file) ui.importText = await file.text()
    }
</script>

<main class="welcome screen-in">
    <div class="hero">
        <span class="logo" role="img" aria-label="Logotipo de OneTab">{@html logo}</span>
        <h1>Bienvenido a OneTab</h1>
        <p>Tus enlaces favoritos, a un toque en cada pestaña nueva.</p>
    </div>
    <div class="actions">
        <button type="button" class="btn btn-primary big" onclick={() => (ui.edit = 'new')}>
            <Icon name="plus" size={20} stroke={2} />Crear mi primer enlace
        </button>
        <button type="button" class="btn big alt" onclick={() => fileInput?.click()}>
            <Icon name="import" size={20} />Importar ajustes desde un archivo
        </button>
        <input bind:this={fileInput} type="file" accept="application/json,.json" hidden onchange={importFile} />
        <p class="note">Las opciones están en el botón de la extensión. Para organizar, mantén pulsado un enlace.</p>
    </div>
</main>

<style>
    .welcome {
        height: 100%;
        max-width: 520px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        padding: env(safe-area-inset-top) 24px calc(28px + env(safe-area-inset-bottom));
    }
    .hero {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 20px;
    }
    .logo {
        display: block;
        width: 104px;
        height: 104px;
    }
    .logo :global(svg) {
        width: 100%;
        height: 100%;
    }
    h1 {
        margin: 8px 0 0;
        color: var(--on-bg);
        font-size: 1.75rem;
        line-height: 2.125rem;
        font-weight: 600;
        letter-spacing: -0.02em;
    }
    p {
        margin: 0;
        max-width: 300px;
        font-size: var(--text-body);
        line-height: var(--leading-body);
        color: var(--on-bg-soft);
    }
    .actions {
        display: flex;
        flex-direction: column;
        gap: var(--space-3);
    }
    .big {
        height: 56px;
        box-shadow: var(--shadow);
        border-radius: var(--radius-card);
        gap: var(--space-3);
    }
    .alt {
        background: var(--surface);
        color: var(--text);
        box-shadow: var(--shadow);
    }
    .note {
        margin: 6px auto 0;
        text-align: center;
        font-size: var(--text-footnote);
    }
</style>
