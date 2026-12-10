/**
 * Abre OneTab desde el menú de la extensión. Si la pestaña actual ya es OneTab se usa esa
 * (solo cambia el #, sin recargar); si no, se abre una nueva. `action`: add, arrange o import.
 */
export async function openOneTab(action = '') {
    const base = browser.runtime.getURL('/newtab.html')
    const url = action ? `${base}#${action}` : base
    try {
        const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
        if (tab?.id !== undefined && tab.url?.startsWith(base)) await browser.tabs.update(tab.id, { url, active: true })
        else await browser.tabs.create({ url })
    } catch {
        await browser.tabs.create({ url })
    }
    window.close()
}
