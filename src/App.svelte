<script lang="ts">
    import { onMount } from 'svelte'
    import Arrange from './components/Arrange.svelte'
    import EditSheet from './components/EditSheet.svelte'
    import FolderPanel from './components/FolderPanel.svelte'
    import Fonts from './components/Fonts.svelte'
    import GroupDialog from './components/GroupDialog.svelte'
    import Home from './components/Home.svelte'
    import ImportDialog from './components/ImportDialog.svelte'
    import Settings from './components/Settings.svelte'
    import Toast from './components/Toast.svelte'
    import WeatherPanel from './components/WeatherPanel.svelte'
    import Welcome from './components/Welcome.svelte'
    import { cssFamily, downloadGoogleFont, loadBundled, loadCustom } from './lib/fonts'
    import { autosave, db, load, ui } from './lib/store.svelte'

    // Mismo color que la barra del navegador en cada modo (como en la 1.x).
    const THEME_COLORS = { light: '#ffffff', dark: '#07111f' }

    let systemDark = $state(matchMedia('(prefers-color-scheme: dark)').matches)
    const dark = $derived(db.settings.theme === 'dark' || (db.settings.theme === 'system' && systemDark))

    onMount(() => {
        const mq = matchMedia('(prefers-color-scheme: dark)')
        const onChange = () => (systemDark = mq.matches)
        mq.addEventListener('change', onChange)
        load()
        return () => mq.removeEventListener('change', onChange)
    })

    autosave()

    $effect(() => {
        const root = document.documentElement
        root.dataset.theme = dark ? 'dark' : 'light'
        root.style.setProperty('--accent', db.settings.accent)
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light)
        if (!ui.ready) return
        try {
            localStorage.setItem('onetab-theme', dark ? 'dark' : 'light')
            localStorage.setItem('onetab-accent', db.settings.accent)
        } catch {
            // no pasa nada si no se puede guardar
        }
    })

    // Fuente: solo se carga la elegida.
    $effect(() => {
        const { id, weight, custom } = db.settings.font
        const root = document.documentElement
        root.style.setProperty('--font', cssFamily(id, custom))
        root.style.setProperty('--font-weight', String(weight))
        if (custom && id.startsWith('google:')) loadCustom(custom, weight)
        else loadBundled(id, weight)
    })

    // Fuente de Google traída de la 1.x sin descargar todavía: se descarga una vez.
    $effect(() => {
        const font = db.settings.font
        if (ui.ready && font.id.startsWith('google:') && !font.custom && navigator.onLine) {
            downloadGoogleFont(font.id.slice(7))
                .then((custom) => (db.settings.font = { ...db.settings.font, custom }))
                .catch(() => {})
        }
    })

    const showWelcome = $derived(ui.ready && !db.welcomed && db.items.length === 0)
</script>

{#if ui.ready}
    {#if showWelcome && ui.screen === 'home'}
        <Welcome />
    {:else if ui.screen === 'settings'}
        <Settings />
    {:else if ui.screen === 'fonts'}
        <Fonts />
    {:else if ui.screen === 'arrange'}
        <Arrange />
    {:else}
        <Home />
    {/if}

    {#if ui.folder}<FolderPanel />{/if}
    {#if ui.weather}<WeatherPanel />{/if}
    {#if ui.edit}<EditSheet />{/if}
    {#if ui.groupDialog}<GroupDialog />{/if}
    {#if ui.importText !== null}<ImportDialog />{/if}
    {#if ui.toast}<Toast />{/if}
{/if}
