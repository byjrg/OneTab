import { altMode, darkmode, tabTitle } from './features/others.ts'
import { synchronization } from './features/synchronization/index.ts'
import { customFont } from './features/fonts.ts'
import { hideElements } from './features/hide.ts'
import { quickLinks } from './features/links/index.ts'
import './features/contextmenu.ts'

import { displayInterface, onInterfaceDisplay } from './shared/display.ts'
import { setTranslationCache, traduction, translateAriaLabels } from './utils/translations.ts'
import { operaExtensionExplainer } from './startup/opera.ts'
import { setPotatoComputerMode } from './startup/potato.ts'
import { suntime, userDate } from './shared/time.ts'
import { onlineAndMobile } from './startup/online.ts'
import { serviceWorker } from './startup/serviceworker.ts'
import { tabsTracking } from './startup/tabstracking.ts'
import { settingsInit } from './settings.ts'
import { userActions } from './events.ts'
import { filterData } from './compatibility/apply.ts'
import { storage } from './storage.ts'

import { BROWSER, CURRENT_VERSION, LOCAL_DEFAULT, PLATFORM, SYNC_DEFAULT, SYSTEM_OS } from './defaults.ts'

try {
    startup()
    serviceWorker()
    onlineAndMobile()
} catch (_) {
    console.warn('Startup failed')
}

async function startup(): Promise<void> {
    let { sync, local } = await storage.init()
    const oldVersion = sync?.about?.version

    if (!sync || !local) {
        console.warn('Storage failed, loading OneTab with default settings')
        sync = structuredClone(SYNC_DEFAULT)
        local = structuredClone(LOCAL_DEFAULT)
    }

    if (oldVersion !== CURRENT_VERSION) {
        console.info(`Updated Bonjourr, ${oldVersion} => ${CURRENT_VERSION}`)

        localStorage.setItem('update-archive', JSON.stringify(sync))

        sync = filterData('update', sync)

        local.translations = undefined
        storage.local.remove('translations')
        local = { ...LOCAL_DEFAULT, ...local }

        // <!> do not move
        // <!> must delete old keys before upgrading storage
        await storage.sync.clear()
        await storage.sync.set(sync)
    }

    await setTranslationCache(sync.lang, local)

    displayInterface(undefined, sync)
    traduction(null, sync.lang)
    translateAriaLabels('interface')
    userDate(sync.clock.timezone)
    suntime(local.lastWeather?.sunrise, local.lastWeather?.sunset)
    customFont(sync.font)
    tabTitle('')
    darkmode(sync.dark)
    hideElements({ settingsicon: sync.hide?.settingsicon ?? false })

    // Fork: link groups are not part of OneTab
    sync.linkgroups.on = false

    quickLinks({ sync, local })
    synchronization(local)
    settingsInit(sync, local)
    operaExtensionExplainer(local.operaExplained)
    tabsTracking()

    if (sync.advanced.altMode) {
        altMode()
    }

    document.documentElement.dataset.system = SYSTEM_OS as string
    document.documentElement.dataset.browser = BROWSER as string
    document.documentElement.dataset.platform = PLATFORM as string

    onInterfaceDisplay(() => {
        document.body.classList.remove('init')

        setPotatoComputerMode()
        userActions(sync.advanced)
    })
}
