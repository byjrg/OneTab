// Pinta el fondo guardado antes del primer fotograma: sin esto, al abrir la pestaña
// se ve un destello del fondo por defecto hasta que arranca el módulo principal.
;(function () {
    try {
        var solids = {
            clasico: ['#D3E0F7', '#07111F'],
            arena: ['#F1E4D0', '#241A12'],
            rosa: ['#FBE3EC', '#2A1420'],
            salvia: ['#DDEBD9', '#12241A'],
            lavanda: ['#E4DEF7', '#1D1833'],
            humo: ['#E5E7EB', '#15181D'],
            periwinkle: ['#B6C4F6', '#1B2340'],
            ignicion: ['#F3E9E2', '#2A1408'],
            mantequilla: ['#FFEFC0', '#2E2408'],
            oliva: ['#E6E8D5', '#20240F'],
            petroleo: ['#D7E8EA', '#0B2429'],
            ciruela: ['#EFDCE8', '#2B1220'],
            herbes: ['#3A5F49', '#14241B'],
            acuatico: ['#99C1CC', '#16262C'],
            coral: ['#FBE0D8', '#2E1712'],
        }
        var mode = localStorage.getItem('onetab-mode')
        var theme = localStorage.getItem('onetab-theme')
        var dark =
            mode === 'dark' ||
            (mode === 'system'
                ? matchMedia('(prefers-color-scheme: dark)').matches
                : mode === 'light'
                  ? false
                  : theme
                    ? theme === 'dark'
                    : matchMedia('(prefers-color-scheme: dark)').matches)
        var saved = localStorage.getItem('onetab-bg')
        var pair = solids[localStorage.getItem('onetab-wallpaper')] || solids.clasico
        var bg = saved || pair[dark ? 1 : 0]
        var root = document.documentElement
        root.dataset.theme = dark ? 'dark' : 'light'
        root.style.background = bg
        root.style.setProperty('--bg', bg)
        root.style.setProperty('--grad-a', bg)
        root.style.setProperty('--grad-b', bg)
        root.style.setProperty('--grad-c', bg)
        var meta = document.querySelector('meta[name="theme-color"]')
        if (meta) meta.setAttribute('content', bg)
        var accent = localStorage.getItem('onetab-accent')
        if (accent) root.style.setProperty('--accent', accent)
    } catch (e) {
        /* sin acceso a localStorage se pinta el fondo por defecto, como hasta ahora */
    }
})()
