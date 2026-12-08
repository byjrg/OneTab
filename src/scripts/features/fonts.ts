import { tradThis } from '../utils/translations.ts'
import { displayInterface } from '../shared/display.ts'
import { onSettingsLoad } from '../utils/onsettingsload.ts'
import { eventDebounce } from '../utils/debounce.ts'
import { networkForm } from '../shared/form.ts'
import { SYSTEM_OS } from '../defaults.ts'
import { storage } from '../storage.ts'

import type { Font, Sync } from '../../types/sync.ts'

//
//	Fork: fonts come from Google Fonts (fonts.googleapis.com).
//	Any Google Fonts family can be typed; the list below only feeds the suggestions.
//	Google serves every subset (latin, cyrillic, greek…) itself, so no subset checks are needed.
//

type CustomFontUpdate = {
    autocomplete?: true
    lang?: true
    size?: string
    family?: string
    weight?: string
}

const GOOGLE_CSS = 'https://fonts.googleapis.com/css2'
const ALL_WEIGHTS = ['100', '200', '300', '400', '500', '600', '700', '800', '900']

const SUGGESTED_FONTS = [
    'Inter', 'Roboto', 'Roboto Flex', 'Open Sans', 'Lato', 'Montserrat', 'Poppins', 'Nunito', 'Nunito Sans',
    'Raleway', 'Work Sans', 'Rubik', 'Manrope', 'DM Sans', 'Outfit', 'Plus Jakarta Sans', 'Figtree', 'Lexend',
    'Urbanist', 'Sora', 'Space Grotesk', 'Quicksand', 'Comfortaa', 'Mulish', 'Karla', 'Barlow', 'Cabin',
    'Fira Sans', 'Source Sans 3', 'PT Sans', 'Noto Sans', 'Ubuntu', 'Josefin Sans', 'Kanit', 'Heebo', 'Archivo',
    'IBM Plex Sans', 'Red Hat Display', 'Be Vietnam Pro', 'Onest', 'Geologica', 'Golos Text',
    'Playfair Display', 'Merriweather', 'Lora', 'Libre Baskerville', 'EB Garamond', 'Cormorant Garamond',
    'Fraunces', 'DM Serif Display', 'Bitter', 'Roboto Slab', 'Zilla Slab',
    'Bebas Neue', 'Oswald', 'Anton', 'Righteous', 'Fredoka', 'Baloo 2', 'Pacifico', 'Lobster', 'Caveat',
    'Dancing Script', 'Comic Neue', 'JetBrains Mono', 'Fira Code', 'Space Mono', 'Roboto Mono',
]

const familyForm = networkForm('f_customfont')

export const systemfont = (() => {
    const fonts = {
        fallback: { placeholder: 'Arial', weights: ['500', '600', '800'] },
        windows: { placeholder: 'Segoe UI', weights: ['300', '400', '600', '700', '800'] },
        android: { placeholder: 'Roboto', weights: ['100', '300', '400', '500', '700', '900'] },
        linux: { placeholder: 'Fira Sans', weights: ALL_WEIGHTS },
        apple: { placeholder: 'SF Pro Display', weights: ALL_WEIGHTS },
    }

    if (SYSTEM_OS === 'windows') {
        return fonts.windows
    }
    if (SYSTEM_OS === 'android') {
        return fonts.android
    }
    if (SYSTEM_OS === 'mac' || SYSTEM_OS === 'ios') {
        return fonts.apple
    }

    return fonts.linux
})()

export function customFont(init?: Font, event?: CustomFontUpdate): void {
    if (event) {
        updateCustomFont(event)
        return
    }

    if (init) {
        try {
            const font = migrateToNewFormat(init)
            displayFont(font)
            displayInterface('fonts')

            onSettingsLoad(() => {
                setWeightSettings(font.weightlist.length > 0 ? font.weightlist : systemfont.weights)
            })
        } catch (_) {
            // ...
        }
    }
}

//
//	Updates
//

async function updateCustomFont({ family, weight, size, lang, autocomplete }: CustomFontUpdate): Promise<void> {
    if (autocomplete) {
        setAutocompleteSettings()
        return
    }

    // Google Fonts covers every language: nothing to change on language switch
    if (lang) {
        return
    }

    const data = await storage.sync.get('font')

    if (family !== undefined) {
        data.font = await updateFontFamily(data, family)
    }

    if (weight) {
        data.font.weight = weight || '400'
        displayFont(data.font)
    }

    if (size) {
        data.font.size = size
        setFontSize(size)
    }

    eventDebounce({ font: data.font })
}

async function updateFontFamily(data: Sync, family: string): Promise<Font> {
    const iWeight = document.getElementById('i_weight') as HTMLInputElement
    family = family.trim()

    let font: Font = {
        family: '',
        system: true,
        size: data.font.size,
        weight: SYSTEM_OS === 'windows' ? '400' : '300',
        weightlist: systemfont.weights,
    }

    if (family === '') {
        displayFont(font)
        familyForm.accept('i_customfont', systemfont.placeholder)
    } //
    else if (systemFontChecker(family)) {
        font.family = family
        displayFont(font)
        familyForm.accept('i_customfont', family)
    } //
    else {
        familyForm.load()

        const weightlist = navigator.onLine ? await googleFontWeights(family) : undefined

        if (!weightlist) {
            familyForm.warn(tradThis('Cannot load this font'))
            return data.font
        }

        font = {
            ...font,
            family,
            system: false,
            weightlist,
            weight: weightlist.includes('400') ? '400' : weightlist[0],
        }

        displayFont(font)
        await waitForFontLoad(family)
        familyForm.accept('i_customfont', family)
    }

    setWeightSettings(font.weightlist)
    iWeight.value = font.weight

    return font
}

function displayFont({ family, size, weight, system }: Font): void {
    let link = document.getElementById('google-font') as HTMLLinkElement | null

    if (family && !system) {
        if (!link) {
            link = document.createElement('link')
            link.id = 'google-font'
            link.rel = 'stylesheet'
            document.head.appendChild(link)
        }

        link.href = googleCssUrl(`${family}:wght@${weight}`)
    } else {
        link?.remove()
    }

    document.documentElement.style.setProperty('--font-family', family ? `"${family}"` : null)
    document.documentElement.style.setProperty('--font-weight', weight)
    setFontSize(size)
}

function setFontSize(size: string): void {
    document.documentElement.style.setProperty('--font-size', `${Number.parseInt(size) / 16}em`)
}

//
//	Google Fonts
//

function googleCssUrl(familyQuery: string): string {
    const family = familyQuery.replaceAll(' ', '+')
    return `${GOOGLE_CSS}?family=${family}&display=swap`
}

async function googleCssExists(familyQuery: string): Promise<boolean> {
    try {
        const response = await fetch(googleCssUrl(familyQuery))
        return response.ok
    } catch (_) {
        return false
    }
}

/** Weights available for a Google Fonts family, or undefined if the family doesn't exist */
async function googleFontWeights(family: string): Promise<string[] | undefined> {
    // Variable fonts answer a full range in one request
    if (await googleCssExists(`${family}:wght@100..900`)) {
        return ALL_WEIGHTS
    }

    const checks = await Promise.all(ALL_WEIGHTS.map((w) => googleCssExists(`${family}:wght@${w}`)))
    const weights = ALL_WEIGHTS.filter((_, i) => checks[i])

    if (weights.length > 0) {
        return weights
    }

    // Some families only have a single, unnamed weight
    return (await googleCssExists(family)) ? ['400'] : undefined
}

export async function fontIsAvailable(family?: string): Promise<boolean> {
    if (!family) {
        return false
    }

    return (await googleFontWeights(family)) !== undefined
}

//
//	Settings options
//

function setAutocompleteSettings(): void {
    const dlFontfamily = document.querySelector<HTMLDataListElement>('#dl_fontfamily')

    if (!dlFontfamily || dlFontfamily.childElementCount > 0) {
        return
    }

    const fragment = new DocumentFragment()

    for (const family of SUGGESTED_FONTS) {
        const option = document.createElement('option')
        option.value = family
        fragment.appendChild(option)
    }

    dlFontfamily.appendChild(fragment)
}

function setWeightSettings(weights: string[]): void {
    const options = document.querySelectorAll<HTMLOptionElement>('#i_weight option')

    for (const option of options) {
        option.classList.toggle('hidden', weights.includes(option.value) === false)
    }
}

//
//	Helpers
//

function systemFontChecker(family: string): boolean {
    // Needs a special method to detect system fonts.
    // Because of fingerprinting concerns,
    // Firefox and safari made fonts.check() useless

    const p = document.createElement('p')
    p.setAttribute('style', 'position: absolute; opacity: 0; font-family: invalid font;')
    p.textContent = `mqlskdjfhgpaozieurytwnxbcv?./,;:1234567890${tradThis('New tab')}`
    document.getElementById('interface')?.prepend(p)

    const firstW = p.getBoundingClientRect().width
    p.style.fontFamily = `'${family}'`

    const secondW = p.getBoundingClientRect().width
    const hasLoadedFont = firstW !== secondW

    p.remove()

    return hasLoadedFont
}

function waitForFontLoad(family: string): Promise<boolean> {
    return new Promise((resolve) => {
        let limitcounter = 0
        let hasLoadedFont = systemFontChecker(family)

        const interval = setInterval(() => {
            if (hasLoadedFont || limitcounter === 100) {
                clearInterval(interval)
                return resolve(true)
            }

            hasLoadedFont = systemFontChecker(family)
            limitcounter++
        }, 100)
    })
}

// 1.19 migration function
function migrateToNewFormat(font: Font): Font {
    if (font?.weightlist) {
        return font
    }

    if (font.availWeights) {
        font.weightlist = font.availWeights
    }

    font.system = systemFontChecker(font.family)

    font.availWeights = undefined
    font.url = undefined

    storage.local.remove('fontface')
    storage.local.remove('fonts')
    storage.sync.remove('font')
    setTimeout(() => storage.sync.set({ font }))

    return font
}
