// Fork: OneTab is Spanish only.
// Texts are written in Spanish directly in the HTML and the code, so there are no
// translation files to download and nothing to translate at runtime.

type TranslationScope = 'interface' | 'settings' | 'all'

const translationScopes: Record<TranslationScope, string> = {
    interface: ':is(#show-settings, #contextmenu, #interface)',
    settings: '#settings',
    all: ':is(#show-settings, #contextmenu, #interface, #settings)',
}

export const LANG = 'es'

export function getLang(): string {
    return LANG
}

// copies titles to aria-labels, for screen readers
export function translateAriaLabels(scope: TranslationScope): void {
    for (const element of document.querySelectorAll<HTMLElement>(`${translationScopes[scope]} [title]`)) {
        element.setAttribute('aria-label', element.getAttribute('title') ?? '')
    }
}
