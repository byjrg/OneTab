if (globalThis.chrome) {
    if (chrome.storage) {
        chrome.action.onClicked.addListener(createNewTab)
        chrome.runtime.onInstalled.addListener(handleInstalled)
    }

    if (chrome.tabs) {
        chrome.tabs.onCreated.addListener(handleNewTabCreated)
        chrome.tabs.onUpdated.addListener(handleNewTabUpdated)
    }
} else {
    self.addEventListener('activate', updateCache)
    self.addEventListener('fetch', retrieveCache)
}

const CACHE_KEY = '22.4.0'
const API_URLS = ['unsplash.com', 'jsdelivr.net', 'api.bonjourr']

// Web Extension

function createNewTab() {
    const url = chrome.runtime.getURL('index.html')
    chrome.tabs.create({ url })
}

// New tab redirect (fork): Brave for Android ignores chrome_url_overrides
// for new tabs, so send its native new tab page to Bonjourr instead.

const NEWTAB_URLS = new Set([
    'chrome://newtab/',
    'brave://newtab/',
    'chrome-native://newtab/',
])

function redirectIfNewTab(tabId, url) {
    if (NEWTAB_URLS.has(url)) {
        chrome.tabs.update(tabId, { url: chrome.runtime.getURL('index.html') })
    }
}

function handleNewTabCreated(tab) {
    const url = tab.pendingUrl || tab.url
    if (url) redirectIfNewTab(tab.id, url)
}

function handleNewTabUpdated(tabId, changeInfo) {
    if (changeInfo.url) redirectIfNewTab(tabId, changeInfo.url)
}

function handleInstalled(details) {
    if (details.reason === 'install') {
        createNewTab()
    }
}

// Progressive Web App

async function updateCache() {
    const keys = await caches.keys()

    for (const key of keys) {
        if (CACHE_KEY !== key) {
            await caches.delete(key)
        }
    }
}

function retrieveCache(event) {
    const url = event.request.url
    const isApi = API_URLS.some((api) => url.includes(api))

    event.respondWith(
        (async () => {
            if (isApi) {
                return fetch(event.request)
            }

            const cachedResponse = await caches.match(event.request)

            if (cachedResponse) {
                return cachedResponse
            }

            const cache = await caches.open(CACHE_KEY)
            cache.add(event.request.url)

            return fetch(event.request)
        })(),
    )
}
