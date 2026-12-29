import { defineConfig } from 'wxt'

// OneTab — página de nueva pestaña estilo One UI para navegadores Chromium en Android.
export default defineConfig({
    modules: ['@wxt-dev/module-svelte'],
    srcDir: '.',
    outDir: 'output',
    manifestVersion: 3,
    manifest: {
        name: 'OneTab',
        short_name: 'OneTab',
        description: 'Tus enlaces favoritos en cada pestaña nueva, con estilo One UI. Para navegadores Chromium en Android, como Brave.',
        permissions: ['storage', 'tabs'],
        offline_enabled: true,
        action: { default_title: 'OneTab' },
        update_url: 'https://raw.githubusercontent.com/byjrg/OneTab/main/updates.xml',
        homepage_url: 'https://github.com/byjrg/OneTab',
    },
    hooks: {
        // Versiones con un solo decimal (2.0, 2.1...), como en la 1.x.
        'build:manifestGenerated': (_wxt, manifest) => {
            manifest.version = '5.0'
            ;(manifest as { author?: string }).author = 'Muse'
            delete (manifest as { version_name?: string }).version_name
        },
    },
})
