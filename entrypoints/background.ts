// Los navegadores Chromium para Android (Brave y otros) no respetan chrome_url_overrides en las pestañas nuevas,
// así que redirigimos su página nativa de nueva pestaña a OneTab.

const NEWTAB_URLS = new Set(['chrome://newtab/', 'brave://newtab/', 'chrome-native://newtab/'])

export default defineBackground(() => {
    const page = () => browser.runtime.getURL('/newtab.html')

    // El navegador avisa varias veces de la misma pestaña nueva (al crearla y al actualizarla).
    // Si redirigimos en cada aviso, OneTab se carga dos o tres veces seguidas y parpadea.
    const redirected = new Map<number, number>()

    const redirect = (tabId: number | undefined, url: string | undefined) => {
        if (tabId === undefined || !url || !NEWTAB_URLS.has(url)) return
        const last = redirected.get(tabId)
        if (last && Date.now() - last < 3000) return
        redirected.set(tabId, Date.now())
        browser.tabs.update(tabId, { url: page() })
    }

    browser.tabs.onCreated.addListener((tab) => redirect(tab.id, tab.pendingUrl || tab.url))
    browser.tabs.onUpdated.addListener((tabId, info) => redirect(tabId, info.url))
    browser.tabs.onRemoved.addListener((tabId) => redirected.delete(tabId))

    browser.action.onClicked.addListener(() => {
        browser.tabs.create({ url: page() })
    })

    browser.runtime.onInstalled.addListener(({ reason }) => {
        if (reason === 'install') browser.tabs.create({ url: page() })
    })
})
