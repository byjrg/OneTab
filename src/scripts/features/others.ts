import { minutator, suntime } from '../shared/time.ts'
import { stringMaxSize } from '../shared/generic.ts'
import { eventDebounce } from '../utils/debounce.ts'
import { tradThis } from '../utils/translations.ts'
import { storage } from '../storage.ts'
import { isTypingTarget } from './links/helpers.ts'

export function tabTitle(val?: string, isEvent?: true): void {
    val ??= ''

    const tabTitle = stringMaxSize(val, 80) || tradThis('New tab')

    if (tabTitle !== document.title) {
        document.title = tabTitle
    }

    if (isEvent) {
        eventDebounce({ tabtitle: stringMaxSize(val, 80) })
    }
}

let currentThemeMode: string

// Fork: browser toolbar colour matches Brave's bottom bar (white in light mode),
// so the address bar doesn't float over the background.
const THEME_COLORS = { light: '#ffffff', dark: '#07111f' } as const

function applyTheme(theme: 'light' | 'dark'): void {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
}

export function darkmode(value: 'auto' | 'system' | 'enable' | 'disable', isEvent?: boolean): void {
    const mediaQuery = globalThis.matchMedia('(prefers-color-scheme: dark)')
    const settings = document.querySelector<HTMLElement>('aside')
    let theme: 'light' | 'dark' = 'light'
    currentThemeMode = value

    switch (value) {
        case 'disable':
            theme = 'light'
            break

        case 'enable':
            theme = 'dark'
            break

        case 'system':
            theme = mediaQuery.matches ? 'dark' : 'light'
            break

        // auto = "at night"
        default: {
            const now = minutator(new Date())
            const { sunrise, sunset } = suntime()
            theme = now <= sunrise || now > sunset ? 'dark' : 'light'
        }
    }

    applyTheme(theme)

    if (isEvent) {
        storage.sync.set({ dark: value })
        settings?.classList.add('change-theme')

        setTimeout(() => {
            settings?.classList.remove('change-theme')
        }, 333)

        return
    }

    mediaQuery.addEventListener('change', handleThemeChange)
}

function handleThemeChange(event: MediaQueryListEvent): void {
    if (currentThemeMode === 'system') {
        applyTheme(event.matches ? 'dark' : 'light')
    }
}

export function altMode(): void {
    document.addEventListener('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Alt' && !isTypingTarget(event.target)) {
            document.documentElement.dataset.altMode = 'true'
        }
    })

    document.addEventListener('keyup', (event: KeyboardEvent) => {
        if (event.key === 'Alt') {
            document.documentElement.dataset.altMode = 'false'
        }
    })

    self.addEventListener('blur', () => {
        document.documentElement.dataset.altMode = 'false'
    })

    // in case the user clicks on another window whilst alting
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            document.documentElement.dataset.altMode = 'false'
        }
    })

    document.addEventListener('contextmenu', () => {
        document.documentElement.dataset.altMode = 'false'
    })
}

// Unfocus address bar on chromium
// https://stackoverflow.com/q/64868024
// if (window.location.search !== '?r=1') {
// 	window.location.assign('index.html?r=1')
// }
