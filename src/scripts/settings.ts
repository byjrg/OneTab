import { darkmode, tabTitle } from './features/others.ts'
import { customFont, fontIsAvailable, systemfont } from './features/fonts.ts'
import { hideElements } from './features/hide.ts'
import { changeGroupTitle, initGroups } from './features/links/groups.ts'
import { synchronization } from './features/synchronization/index.ts'
import { linksImport } from './features/links/bookmarks.ts'
import { quickLinks } from './features/links/index.ts'
import { openSettingsButtonEvent } from './features/contextmenu.ts'

import { fadeOut, webkitRangeTrackColor } from './shared/dom.ts'
import { BROWSER, FORK_VERSION, IS_MOBILE, PLATFORM, SYNC_DEFAULT } from './defaults.ts'
import { toggleTraduction, tradThis, traduction, translateAriaLabels } from './utils/translations.ts'
import { settingsNotifications } from './utils/notifications.ts'
import { getPermissions } from './utils/permissions.ts'
import { loadCallbacks } from './utils/onsettingsload.ts'
import { getLangForSite } from './utils/translations.ts'
import { onclickdown } from 'clickdown/mod'
import { filterData } from './compatibility/apply.ts'
import { stringify } from './utils/stringify.ts'
import { debounce } from './utils/debounce.ts'
import { langList } from './langs.ts'
import { storage } from './storage.ts'
import { parse } from './utils/parse.ts'

import type { Langs } from '../types/shared.ts'
import type { Sync } from '../types/sync.ts'
import type { Local } from '../types/local.ts'

// Initialization

let settingsInitSync: Sync
let settingsInitLocal: Local

export function settingsInit(sync: Sync, local: Local): void {
    settingsInitSync = sync
    settingsInitLocal = local

    document.addEventListener('updateSettingsBeforeInit', (e) => {
        const { key, value } = (e as CustomEvent).detail

        // replaces the incoming key (backgrounds, searchbar...) with up to date data
        settingsInitSync = {
            ...settingsInitSync,
            [key]: value,
        }
    })

    document.addEventListener('toggle-settings', settingsInitEvent)

    const openSettingsButtonsFromContextMenu = document.body.querySelectorAll<HTMLButtonElement>(
        `[data-action="openTheseSettings"]`,
    )

    openSettingsButtonsFromContextMenu.forEach((btn) => {
        btn?.addEventListener('pointerdown', settingsInitEvent)
    })
}

function settingsInitEvent(event: Event): void {
    const settings = document.getElementById('settings')

    // 1. When to load settings

    const settingsAreHidden = settings?.classList.contains('hidden')
    const isLeftClick = (event as PointerEvent)?.button === 0
    const isToggle = event.type === 'toggle-settings'
    const canOpenSettings = settingsAreHidden && (isToggle || isLeftClick)

    if (!canOpenSettings) {
        return
    }

    // 2. To apply now

    const local = settingsInitLocal
    const sync = settingsInitSync

    settings?.removeAttribute('style')
    settings?.classList.remove('hidden')
    document.dispatchEvent(new Event('settings'))

    document.addEventListener(
        'toggle-settings',
        ((e: CustomEvent) => {
            settingsToggle(e)
        }) as EventListener,
    )

    // if init by touch, opens settings right away
    if ((event as PointerEvent).pointerType === 'touch') {
        // tricks the browser into thinking it's not the same event that inits and opens
        setTimeout(() => {
            // when requesting specific settings section
            if ((event.target as HTMLElement).getAttribute('data-attribute')) {
                openSettingsButtonEvent(event)
            } else {
                document.dispatchEvent(new CustomEvent('toggle-settings'))
            }
        }, 0)
    }

    document.removeEventListener('toggle-settings', settingsInitEvent)

    showall(sync.showall, false)
    traduction(settings, sync.lang)
    translatePlaceholders()
    localiseSiteLinks()
    initOptionsValues(sync, local)
    initOptionsEvents()
    settingsFooter()

    if (isToggle) {
        // gives time for settings panel to init before toggling on (for toggle-settings event)
        requestAnimationFrame(() => {
            requestAnimationFrame(() => settingsToggle(event as CustomEvent))
        })
    }

    // 3. Can be deferred

    setTimeout(() => {
        updateSettingsJson(sync)
        updateSettingsEvent()
        translateAriaLabels('settings')
        settingsDrawerBar()
        loadCallbacks()

        settings?.classList.remove('init')
    }, 500)
}

function settingsToggle(event?: CustomEvent): void {
    const domshowsettings = document.getElementById('show-settings')
    const dominterface = document.getElementById('interface')
    const domsettings = document.getElementById('settings')
    const domedit = document.getElementById('editlink')
    const isClosed = domsettings?.classList.contains('shown') === false

    const scrollTo = event?.detail?.scrollTo ?? false
    const target = domsettings?.querySelector(scrollTo)

    // scrolls requested section into view
    if (target && domsettings) {
        // starts scrolling only once the settings have been rendered (otherwise starts full animation again even if unnecessary)
        requestAnimationFrame(() => {
            setTimeout(() => {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }, 0)
        })
    }

    // prevents closing if a scrollTo has been requested
    if (!isClosed && scrollTo) return

    domsettings?.classList.toggle('shown', isClosed)
    domedit?.classList.toggle('pushed', isClosed)
    dominterface?.classList.toggle('pushed', isClosed)
    domshowsettings?.classList.toggle('shown', isClosed)

    domsettings?.style.removeProperty('transform')
    domsettings?.style.removeProperty('transition')
    document.dispatchEvent(new Event('close-edit'))
}

function initOptionsValues(data: Sync, local: Local): void {
    const domsettings = document.getElementById('settings') as HTMLElement

    setInput('i_row', data.linksrow || 8)
    setInput('i_icon_radius', data.linkiconradius || 1.1)
    setInput('i_linkstyle', data.linkstyle || 'default')
    setInput('i_dark', data.dark || 'system')
    setInput('i_weight', data.font?.weight || '300')
    setInput('i_size', data.font?.size || (IS_MOBILE ? '11' : '14'))

    setInput('i_synctype', local.syncType ?? (PLATFORM === 'online' ? 'off' : 'browser'))

    setFormInput('i_customfont', systemfont.placeholder, data.font?.family)
    setFormInput('i_gistsync', 'github_pat_XX000X00X', local?.gistToken)
    setFormInput('i_urlsync', 'https://pastebin.com/raw/y7XhhiDs', local?.distantUrl)

    setCheckbox('i_showall', data.showall)
    setCheckbox('i_settingshide', data.hide?.settingsicon ?? false)
    setCheckbox('i_quicklinks', data.quicklinks)
    setCheckbox('i_linknewtab', data.linknewtab)


    // Change edit tips on mobile
    if (IS_MOBILE) {
        const tooltiptext = domsettings.querySelector('.tooltiptext .instructions')
        const text = tradThis('Edit your Quick Links by long-pressing the icon.')

        if (tooltiptext) {
            tooltiptext.textContent = text
        }
    }

    // inserts languages in select
    const langInput = paramId('i_lang')

    for (const [code, title] of Object.entries(langList)) {
        const option = document.createElement('option')
        option.value = code
        option.text = title
        langInput.appendChild(option)
    }

    // must be init after children appening
    setInput('i_lang', data.lang || 'en')

    // Activate feature options
    toggleSettingsDropdown('quicklinks_options', data.quicklinks)

    // Link show title
    paramId('b_showtitles').classList.toggle('on', data?.linktitles ?? true)
    paramId('b_showbackgrounds').classList.toggle('on', data?.linkbackgrounds ?? true)

    const settingsForms = document.querySelectorAll<HTMLFormElement>('#settings form')

    for (const form of settingsForms) {
        const inputs = form.querySelectorAll<HTMLInputElement>('input')

        for (const input of inputs) {
            input.addEventListener('input', () => {
                form.classList.toggle('valid', form.checkValidity())
            })
        }
    }

    // Change Sync name based on browser
    const browserSyncOption = document.querySelector<HTMLElement>("#i_synctype option[value='browser']")

    if (browserSyncOption) {
        if (PLATFORM === 'firefox') {
            browserSyncOption.textContent = 'Firefox Sync'
        } else if (PLATFORM === 'chrome' && BROWSER === 'edge') {
            browserSyncOption.textContent = 'Edge Sync'
        } else if (PLATFORM === 'chrome') {
            browserSyncOption.textContent = 'Chrome Sync'
        } else if (PLATFORM === 'safari') {
            browserSyncOption.textContent = 'Safari'
        } else {
            browserSyncOption.textContent = tradThis('Automatic')
        }
    }


    // required for the range input's track color separation to work in webkit browsers
    // yes, it blows.
    for (const input of document.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
        webkitRangeTrackColor(input)

        input.addEventListener('input', () => {
            input.style.setProperty('--value', input.value)
        })
    }
}

function initOptionsEvents(): void {
    onclickdown(paramId('b_accept-permissions'), async () => {
        await getPermissions('topSites', 'bookmarks')

        const sync = await storage.sync.get()
        const local = await storage.local.get()
        quickLinks({ sync, local })
        setTimeout(() => initGroups(sync), 10)

        settingsNotifications({ 'accept-permissions': false })
    })

    // General

    onclickdown(paramId('i_showall'), (_, target) => {
        showall(target.checked, true)
    })

    paramId('i_lang').addEventListener('change', function (): void {
        switchLangs(this.value as Langs)
    })

    paramId('i_dark').addEventListener('change', function (): void {
        darkmode(this.value as 'auto' | 'system' | 'enable' | 'disable', true)
    })

    onclickdown(paramId('i_settingshide'), (_, target) => {
        hideElements({ settingsicon: target.checked }, { isEvent: true })
    })

    // Quick links

    onclickdown(paramId('i_quicklinks'), (_, target) => {
        // Fork: no layout module, toggle the links block directly
        document.getElementById('linkblocks')?.classList.toggle('hidden', !target.checked)
        toggleSettingsDropdown('quicklinks_options', target.checked)
        storage.sync.set({ quicklinks: target.checked })
    })

    paramId('f_addlink').addEventListener('submit', function (this, event: SubmitEvent): void {
        event.preventDefault()

        quickLinks(undefined, {
            addLinks: [
                {
                    title: paramId('i_addlink-title').value,
                    url: paramId('i_addlink-url').value,
                },
            ],
        })

        paramId('i_addlink-url').value = ''
        paramId('i_addlink-title').value = ''
        this.classList.remove('valid')
    })

    onclickdown(paramId('i_linknewtab'), (_, target) => {
        quickLinks(undefined, { newtab: target.checked })
    })

    paramId('i_linkstyle').addEventListener('change', function (this): void {
        quickLinks(undefined, { styles: { style: this.value } })
    })

    onclickdown(paramId('b_showtitles'), (_, target) => {
        quickLinks(undefined, {
            styles: { titles: !target.classList.contains('on') },
        })
    })

    onclickdown(paramId('b_showbackgrounds'), (_, target) => {
        quickLinks(undefined, {
            styles: { backgrounds: !target.classList.contains('on') },
        })
    })

    paramId('i_row').addEventListener('input', function (this): void {
        quickLinks(undefined, { row: this.value })
    })

    paramId('i_icon_radius').addEventListener('input', function (this): void {
        quickLinks(undefined, { iconradius: this.value })
    })

    onclickdown(paramId('b_importbookmarks'), async () => {
        await getPermissions('topSites', 'bookmarks')
        linksImport()
    })

    // Custom fonts

    paramId('i_customfont').addEventListener('pointerenter', () => {
        customFont(undefined, { autocomplete: true })
    })

    paramId('f_customfont').addEventListener('submit', (event) => {
        customFont(undefined, { family: paramId('i_customfont').value })
        event.preventDefault()
    })

    paramId('i_weight').addEventListener('input', function (): void {
        customFont(undefined, { weight: this.value })
    })

    paramId('i_size').addEventListener('input', function (): void {
        customFont(undefined, { size: this.value })
    })

    // Sync

    paramId('i_synctype').addEventListener('change', function (this): void {
        synchronization(undefined, { type: this.value })
    })

    paramId('f_gistsync').addEventListener('submit', function (this, event): void {
        event.preventDefault()
        synchronization(undefined, { gistToken: paramId('i_gistsync').value })
    })

    paramId('f_urlsync').addEventListener('submit', function (this, event): void {
        event.preventDefault()
        synchronization(undefined, { url: paramId('i_urlsync').value })
    })

    onclickdown(paramId('b_storage-persist'), async () => {
        const persists = await navigator.storage.persist()
        synchronization(undefined, { firefoxPersist: persists })
    })

    onclickdown(paramId('b_gistup'), () => {
        synchronization(undefined, { up: true })
    })

    onclickdown(paramId('b_gistdown'), () => {
        synchronization(undefined, { down: true })
    })

    onclickdown(paramId('b_urldown'), () => {
        synchronization(undefined, { down: true })
    })

    // Settings management

    paramId('settings-management').addEventListener('dragenter', () => {
        paramId('settings-management').classList.add('dragging-file')
    })

    paramId('file-import').addEventListener('dragleave', () => {
        paramId('settings-management').classList.remove('dragging-file')
    })

    paramId('b_file-load').addEventListener('click', function (this): void {
        paramId('file-import')?.click()
    })

    paramId('b_file-save').addEventListener('click', () => {
        saveImportFile()
    })

    paramId('file-import').addEventListener('change', function (this): void {
        loadImportFile(this)
    })

    paramId('b_settings-copy').addEventListener('click', () => {
        copySettings()
    })

    paramId('settings-data').addEventListener('input', (event) => {
        toggleSettingsChangesButtons(event.type)
    })

    paramId('settings-data').addEventListener('focus', (event) => {
        toggleSettingsChangesButtons(event.type)
    })

    paramId('settings-data').addEventListener('blur', (event) => {
        toggleSettingsChangesButtons(event.type)
    })

    onclickdown(paramId('b_settings-cancel'), () => {
        toggleSettingsChangesButtons('cancel')
    })

    onclickdown(paramId('b_settings-apply'), () => {
        const val = paramId('settings-data').value
        importSettings(parse<Partial<Sync>>(val) ?? {})
    })

    // applies settings-data when cmd/ctrl + enter
    paramId('settings-data').addEventListener('keydown', (event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault()
            paramId('b_settings-apply').click()
        }
    })

    onclickdown(paramId('b_reset-first'), () => {
        resetSettings('first')
    })

    onclickdown(paramId('b_reset-apply'), () => {
        resetSettings('yes')
    })

    onclickdown(paramId('b_reset-cancel'), () => {
        resetSettings('no')
    })

    // Other

    if (IS_MOBILE) {
        const rangeInputs = document.querySelectorAll<HTMLInputElement>("input[type='range']")

        const reduceSettingsOpacity = (event: TouchEvent) => {
            document.getElementById('settings')?.classList.toggle('see-through', event.type === 'touchstart')
        }

        for (const input of rangeInputs) {
            input.addEventListener('touchstart', reduceSettingsOpacity, { passive: true })
            input.addEventListener('touchend', reduceSettingsOpacity, { passive: true })
        }
    }

    // TODO: drag event not working ?
    const fileInputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]')

    for (const input of fileInputs) {
        const toggleDrag = (_: DragEvent) => {
            input.classList.toggle('dragover')
        }

        input?.addEventListener('dragenter', toggleDrag)
        input?.addEventListener('dragleave', toggleDrag)
        input?.addEventListener('drop', toggleDrag)
    }

    const tooltips = document.querySelectorAll<HTMLElement>('.tooltip')

    for (const tooltip of tooltips) {
        onclickdown(tooltip, () => {
            const classes = [...tooltip.classList]
            const ttclass = classes.filter((cl) => cl.startsWith('tt'))[0]
            const tttext = document.querySelector(`.tooltiptext.${ttclass}`)

            tttext?.classList.toggle('shown')
        })
    }

    const splitRangeButtons = document.querySelectorAll<HTMLButtonElement>('.split-range button')

    for (const button of splitRangeButtons) {
        onclickdown(button, () => {
            button.classList.toggle('on')
        })
    }
}

function translatePlaceholders(): void {
    const cases = [
        ['i_title', 'Name'],
        ['i_greeting', 'Name'],
        ['i_greetmorning', 'Hello, $name!'],
        ['i_greetafternoon', 'Good afternoon'],
        ['i_greetevening', 'Good evening'],
        ['i_greetlateevening', 'Good evening'],
        ['i_greetnight', 'Good night'],
        ['i_tabtitle', 'New tab'],
        ['i_sbrequest', 'Search query: %s'],
        ['i_sbplaceholder', 'Search'],
        ['css-editor-textarea', 'Type in your custom CSS'],
        ['i_importtext', 'or paste as text'],
        ['i_addlink-title', 'Title'],
        ['i_addlink-url', 'example.com'],
        ['i_qtlist', 'Author, Your quote.\nAuthor, Your second quote.'],
    ]

    for (const [id, text] of cases) {
        document.getElementById(id)?.setAttribute('placeholder', tradThis(text))
    }
}

function localiseSiteLinks(): void {
    const siteLang = getLangForSite()

    if (siteLang === 'en') return

    for (const link of document.querySelectorAll<HTMLLinkElement>('a.site-link')) {
        const url = new URL(link.href)

        url.pathname = `/${siteLang}${url.pathname}`
        link.href = url.toString()
    }
}

async function switchLangs(nextLang: Langs): Promise<void> {
    await toggleTraduction(nextLang)

    storage.sync.set({ lang: nextLang })
    document.documentElement.setAttribute('lang', nextLang)

    const data = await storage.sync.get()

    data.lang = nextLang
    changeGroupTitle({ old: '', new: '' }, data)
    tabTitle('')
    customFont(undefined, { lang: true })
    settingsFooter()
    translatePlaceholders()
    translateAriaLabels('all')
}

function showall(val: boolean, event: boolean): void {
    document.getElementById('settings')?.classList.toggle('all', val)

    if (event) {
        storage.sync.set({ showall: val })
    }
}

function settingsFooter(): void {
    const one = document.querySelector<HTMLAnchorElement>('#signature-one')
    const two = document.querySelector<HTMLAnchorElement>('#signature-two')
    const version = document.getElementById('version') as HTMLLinkElement
    const rand = Math.random() > 0.5

    if (one && two) {
        one.href = rand ? 'https://victr.me/' : 'https://tahoe.be/'
        two.href = rand ? 'https://tahoe.be/' : 'https://victr.me/'
        one.textContent = rand ? 'Victor Azevedo' : 'Tahoe Beetschen'
        two.textContent = rand ? 'Tahoe Beetschen' : 'Victor Azevedo'
    }

    if (version) {
        version.textContent = `OneTab ${FORK_VERSION} · Bonjourr ${SYNC_DEFAULT.about.version}`
        version.href = `https://github.com/victrme/Bonjourr/releases/${SYNC_DEFAULT.about.version}`
    }
}

// 	Mobile settings drawer bar

function settingsDrawerBar(): void {
    const drawerDragDebounce = debounce(() => {
        ;(document.getElementById('settings-footer') as HTMLDivElement).style.removeProperty('padding')
        drawerDragEvents()
    }, 600)

    globalThis.addEventListener('resize', () => {
        drawerDragDebounce()

        // removes transition to prevent weird movement when changing to mobile styling
        // /!\ this is dependent on settingsToggle() to remove inline styling /!\
        if (!document.getElementById('settings')?.style.transition) {
            document.getElementById('settings')?.setAttribute('style', 'transition: none')
        }
    })

    drawerDragEvents()
}

function drawerDragEvents(): void {
    const mobileDragZone = document.getElementById('mobile-drag-zone') as HTMLElement
    const settingsDom = document.getElementById('settings') as HTMLElement
    let settingsVh = -75
    let firstPos = 0
    let startTouchY = 0

    mobileDragZone?.addEventListener('touchstart', dragStart, {
        passive: false,
    })
    mobileDragZone?.addEventListener('pointerdown', dragStart, {
        passive: false,
    })

    function dragStart(e: Event): void {
        e.preventDefault()

        // prevents touchEvent and pointerEvent from firing at the same time
        if (settingsDom.classList.contains('dragging-mobile-settings')) {
            return
        }

        // Get mouse / touch y position
        if (e.type === 'pointerdown') {
            startTouchY = (e as MouseEvent).clientY
        }
        if (e.type === 'touchstart') {
            startTouchY = (e as TouchEvent).touches[0].clientY
        }

        // First time dragging, sets maximum y pos at which to block
        if (firstPos === 0) {
            firstPos = startTouchY
        }

        // Add mouse / touch moves events
        globalThis.addEventListener('touchmove', dragMove)
        globalThis.addEventListener('pointermove', dragMove)
        document.body.addEventListener('touchend', dragEnd)
        document.body.addEventListener('pointerup', dragEnd)

        document.body.classList.add('dragging-mobile-settings')
    }

    function dragMove(e: Event): void {
        let clientY = 0

        // Get mouse / touch y position
        if (e.type === 'pointermove') {
            clientY = (e as MouseEvent).clientY
        }
        if (e.type === 'touchmove') {
            clientY = (e as TouchEvent).touches[0].clientY
        }

        // element is below max height: move
        if (clientY > 60) {
            const touchPosition = clientY - 25
            const inverseHeight = 100 - (touchPosition / globalThis.innerHeight) * 100

            settingsVh = +inverseHeight.toFixed(2)
            settingsDom.style.transform = `translateY(-${settingsVh}dvh)`
            settingsDom.style.transition = 'transform .0s'
        }
    }

    function dragEnd(e: Event): void {
        let clientY = 0

        // Get mouse / touch y position
        if (e.type === 'pointerup') {
            clientY = (e as MouseEvent).clientY
        }
        if (e.type === 'touchend') {
            clientY = (e as TouchEvent).changedTouches[0].clientY
        }

        globalThis.removeEventListener('touchmove', dragMove)
        globalThis.removeEventListener('pointermove', dragMove)
        document.body.removeEventListener('touchend', dragEnd)
        document.body.removeEventListener('pointerup', dragEnd)

        startTouchY = 0

        const footer = document.getElementById('settings-footer') as HTMLDivElement
        footer.style.paddingBottom = `${100 - Math.abs(settingsVh)}dvh`

        settingsDom.style.removeProperty('padding')
        settingsDom.style.removeProperty('width')
        settingsDom.style.removeProperty('overflow')
        settingsDom.classList.remove('dragging')

        // small enough ? close settings
        if (clientY > globalThis.innerHeight - 100) {
            settingsToggle()
        }
    }
}

//	Settings management

function copySettings(): void {
    const copybtn = document.querySelector('#b_settings-copy span')
    const pre = paramId('settings-data')

    try {
        navigator.clipboard.writeText(pre?.value ?? '{}')

        if (copybtn) {
            copybtn.textContent = tradThis('Copied!')
            setTimeout(() => {
                copybtn.textContent = tradThis('Copy')
            }, 1000)
        }
    } catch (_error) {
        // ...
    }
}

async function saveImportFile(): Promise<void> {
    const a = document.getElementById('file-download')

    if (!a) {
        return
    }

    const date = new Date()
    const data = ((await storage.sync.get()) as Sync) ?? {}
    const zero = (n: number) => (n.toString().length === 1 ? `0${n}` : n.toString())
    const yyyymmdd = date.toISOString().slice(0, 10)
    const hhmmss = `${zero(date.getHours())}_${zero(date.getMinutes())}_${zero(date.getSeconds())}`

    const bytes = new TextEncoder().encode(stringify(data))
    const blob = new Blob([bytes], { type: 'application/json;charset=utf-8' })
    const href = URL.createObjectURL(blob)

    a.setAttribute('href', href)
    a.setAttribute('tabindex', '-1')
    a.setAttribute('download', `bonjourr-${data?.about?.version} ${yyyymmdd} ${hhmmss}.json`)
    a.click()
}

function loadImportFile(target: HTMLInputElement): void {
    function decodeExportFile(str: string): Partial<Sync> {
        let result = {}

        try {
            // Tries to decode base64 from previous versions
            result = parse<Partial<Sync>>(atob(str)) ?? {}
        } catch {
            try {
                // If base64 failed, parse raw string
                result = parse<Partial<Sync>>(str) ?? {}
            } catch (_) {
                // If all failed, return empty object
                result = {}
            }
        }

        return result
    }

    if (!target.files || (target.files && target.files.length === 0)) {
        return
    }

    const file = target.files[0]
    const reader = new FileReader()

    reader.onload = () => {
        if (typeof reader.result !== 'string') {
            return false
        }

        const importData = decodeExportFile(reader.result)

        // data has at least one valid key from default sync storage => import
        if (Object.keys(SYNC_DEFAULT).filter((key) => key in importData).length > 0) {
            importSettings(importData as Sync)
        }
    }
    reader.readAsText(file)
}

async function importSettings(imported: Partial<Sync>): Promise<void> {
    try {
        let data = await storage.sync.get()

        // Fork: imported fonts must exist on Google Fonts
        if (imported?.font?.system === false && !(await fontIsAvailable(imported.font.family))) {
            imported.font.family = ''
        }

        data = filterData('import', data, imported)

        storage.sync.clear()
        storage.sync.set(data)

        fadeOut()
    } catch (_) {
        // ...
    }
}

function resetSettings(action: 'yes' | 'no' | 'first'): void {
    if (action === 'yes') {
        storage.clearall().then(fadeOut)
        return
    }

    document.getElementById('reset-first')?.classList.toggle('shown', action === 'no')
    document.getElementById('reset-conf')?.classList.toggle('shown', action === 'first')
}

export function updateSettingsJson(data?: Sync): void {
    try {
        data ? updateTextArea(data) : storage.sync.get().then(updateTextArea)
    } catch (err) {
        console.warn(err)
    }

    function updateTextArea(data: Sync): void {
        const pre = paramId('settings-data')

        if (pre && data.about) {
            const orderedJson = stringify(data)
            data.about.browser = PLATFORM
            pre.value = orderedJson
        }
    }
}

function updateSettingsEvent(): void {
    // On settings changes, update export code
    // beforeunload stuff because of this issue: https://github.com/victrme/Bonjourr/issues/194
    const storageUpdate = () => updateSettingsJson()
    const removeListener = () => chrome.storage.onChanged.removeListener(storageUpdate)

    if (PLATFORM === 'online') {
        globalThis.addEventListener('storage', storageUpdate)
    } else {
        chrome.storage.onChanged.addListener(storageUpdate)
        globalThis.addEventListener('beforeunload', removeListener, { once: true })
    }
}

async function toggleSettingsChangesButtons(action: string): Promise<void> {
    const textarea = paramId('settings-data')
    const data = await storage.sync.get()
    let hasChanges = false

    if (action === 'input') {
        const current = stringify(data)
        let user = ''

        try {
            user = stringify(JSON.parse(textarea.value ?? '{}') as Sync)
        } catch (_) {
            //
        }

        hasChanges = user.length > 2 && current !== user

        if (hasChanges) {
            paramId('b_settings-apply')?.removeAttribute('disabled')
        } else {
            paramId('b_settings-apply')?.setAttribute('disabled', '')
        }
    }

    if (action === 'cancel') {
        textarea.value = stringify(data)
        hasChanges = false
    }

    if (action === 'focus') {
        paramId('settings-files-options')?.classList.add('hidden')
        paramId('settings-changes-options')?.classList.remove('hidden')
    }

    if (action === 'blur') {
        paramId('settings-changes-options')?.classList.add('hidden')
        paramId('settings-files-options')?.classList.remove('hidden')
    }
}

// this needs to be implemented little by little to replace the billion "paramId('smth')?.classList.toggle('shown', true)" stuff
// doing it all at once is way too scary
export function toggleSettingsDropdown(dropdownId: string, shown: boolean): void {
    const dropdown = document.getElementById(dropdownId)

    if (!dropdown) {
        console.error(`Couldn't find settings dropdown to toggle: #${dropdownId}`)
        return
    }

    dropdown.classList.toggle('shown', shown)

    // makes inputs and selects non focusable when tabbing
    dropdown.querySelectorAll('input, select').forEach((el) => {
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
            el.disabled = !shown
        }
    })
}

//	Helpers

function paramId(str: string): HTMLInputElement {
    return document.getElementById(str) as HTMLInputElement
}

function setCheckbox(id: string, cat: boolean): void {
    const checkbox = paramId(id) as HTMLInputElement
    checkbox.checked = cat
}

export function setInput(id: string, val: string | number): void {
    const input = paramId(id) as HTMLInputElement
    input.value = typeof val === 'string' ? val : val?.toString()
}

function setFormInput(id: string, defaults: string, value?: string): void {
    const input = paramId(id) as HTMLInputElement

    if (value) {
        input.value = value
        input.setAttribute('placeholder', value)
    } else {
        input.setAttribute('placeholder', defaults)
    }
}
