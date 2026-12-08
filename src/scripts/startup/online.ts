import { BROWSER, IS_MOBILE, PLATFORM, SYSTEM_OS } from '../defaults.ts'
import { onSettingsLoad } from '../utils/onsettingsload.ts'

export function onlineAndMobile(): void {
    const dominterface = document.getElementById('interface') as HTMLDivElement
    const onlineFirefoxMobile = PLATFORM === 'online' && BROWSER === 'firefox' && IS_MOBILE
    const onlineSafariIos = PLATFORM === 'online' && BROWSER === 'safari' && SYSTEM_OS === 'ios'
    let firefoxRafTimeout: number

    if (onlineFirefoxMobile) {
        // Firefox cannot -moz-fill-available with height
        // On desktop, uses fallback 100vh
        // On mobile, sets height dynamically because vh is bad on mobile

        updateAppHeight()

        // Fix for opening tabs Firefox iOS
        if (SYSTEM_OS === 'ios') {
            globalThis.requestAnimationFrame(triggerAnimationFrame)
            setTimeout(() => cancelAnimationFrame(firefoxRafTimeout), 500)
        }
    }

    if (onlineSafariIos) {
        onSettingsLoad(() => {
            const inputs = document.querySelectorAll('input[type="text"], input[type="url"], textarea')

            for (const input of inputs) {
                input.addEventListener('focus', disableTouchAction)
                input.addEventListener('blur', enableTouchAction)
            }
        })
    }

    function triggerAnimationFrame(): void {
        updateAppHeight()
        firefoxRafTimeout = requestAnimationFrame(triggerAnimationFrame)
    }

    function updateAppHeight(): void {
        document.documentElement.style.setProperty('--app-height', `${globalThis.innerHeight}px`)
    }

    function disableTouchAction(): void {
        const settingsDom = document.getElementById('settings') as HTMLElement
        if (dominterface && settingsDom) {
            dominterface.style.touchAction = 'none'
            settingsDom.style.touchAction = 'none'
        }
    }

    function enableTouchAction(): void {
        const settingsDom = document.getElementById('settings') as HTMLElement
        if (dominterface && settingsDom) {
            dominterface.style.removeProperty('touch-action')
            settingsDom.style.removeProperty('touch-action')
        }
    }
}
