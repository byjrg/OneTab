import time
# Prueba de las funciones de la 4.0: añadir esta web, pegar enlace, emoji, versiones y aviso de copia.
# python3 tests/v4.py, tras npm run build.
import pathlib
exec((pathlib.Path(__file__).resolve().parent / 'e2e.py').read_text().split("with sync_playwright() as p:")[0])
from playwright.sync_api import sync_playwright

FAKE_TAB = """
(() => {
  const real = chrome.tabs.query.bind(chrome.tabs)
  chrome.tabs.query = async (q) => (q && q.active) ? [{ id: 999, url: 'https://www.ejemplo-recetas.com/postres', title: 'Postres caseros | Ejemplo Recetas' }] : real(q)
})()
"""

with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(str(OUT / ('perfil-%d' % time.time())), headless=True, channel='chromium',
        args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'], viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker', timeout=10000)
    ctx.route('https://**/*', lambda r: r.fulfill(status=404, body=''))
    for extra in ctx.pages: extra.close()
    ext = sw.url.split('/')[2]
    errors = []
    store = lambda pg, k: pg.evaluate('(k) => chrome.storage.local.get(k).then(r => r[k])', k)

    page = ctx.new_page(); page.bring_to_front(); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'chrome-extension://{ext}/newtab.html'); page.wait_for_timeout(400)
    page.evaluate('(d) => chrome.storage.local.set(d)', {'onetab': seed(groups=True)}); page.reload(); page.wait_for_timeout(900)
    v = store(page, 'onetabVersions')
    page.wait_for_timeout(300); v = store(page, 'onetabVersions')
    print('primera versión al empezar:', len(v or []) == 1)

    # Menú de la extensión mientras se ve una web
    pop = ctx.new_page(); pop.set_viewport_size({'width': 380, 'height': 760}); pop.on('pageerror', lambda e: errors.append(str(e)))
    pop.add_init_script(FAKE_TAB)
    pop.goto(f'chrome-extension://{ext}/popup.html'); pop.bring_to_front(); pop.wait_for_timeout(900)
    print('tarjeta añadir esta web:', pop.get_by_role('button', name='Añadir esta web').count() == 1)
    print('nombre limpio:', pop.get_by_label('Nombre del enlace').input_value())
    print('aviso de copia (nunca exportado):', pop.locator('.remind').count() == 1)
    pop.screenshot(path=str(OUT / 'v4-popup.png'))
    pop.get_by_label('Grupo', exact=True).select_option(label='Clase')
    pop.get_by_role('button', name='Añadir esta web').click(); pop.wait_for_timeout(600)
    print('añadida:', pop.get_by_text('Añadida a tus enlaces').count() == 1)
    pop.screenshot(path=str(OUT / 'v4-popup-added.png'))
    d = store(pop, 'onetab'); new = [i for i in d['items'] if 'recetas' in i.get('url', '')]
    print('guardada en Clase:', len(new) == 1 and new[0]['group'] == 'g3', new[0]['title'] if new else None)
    pop.reload(); pop.wait_for_timeout(800)
    print('al volver dice que ya está:', pop.get_by_text('Ya está en tus enlaces').count() == 1)

    # La pestaña recibe el enlace
    page.bring_to_front(); page.wait_for_timeout(300)
    print('aparece en la pestaña:', page.get_by_role('link', name='Postres caseros').count() == 1)

    # Pegar enlace y emoji
    # El portapapeles de prueba: así no depende del permiso del navegador de pruebas.
    page.add_init_script("navigator.clipboard.readText = async () => 'Mira esto: https://ejemplo-tienda.com/oferta '")
    page.goto(f'chrome-extension://{ext}/newtab.html?p=1#add'); page.wait_for_timeout(900)
    page.get_by_role('button', name='Pegar').click(); page.wait_for_timeout(200)
    print('pegar rellena la dirección:', page.locator('#edit-url').input_value())
    page.get_by_role('button', name='Emoji', exact=True).click(); page.wait_for_timeout(200)
    page.get_by_label('Emoji del icono').fill('🛒')
    page.get_by_role('button', name='Fondo #FFE4CF').click()
    page.screenshot(path=str(OUT / 'v4-emoji-sheet.png'))
    page.get_by_role('button', name='Guardar').click(); page.wait_for_timeout(500)
    d = store(page, 'onetab'); shop = [i for i in d['items'] if 'tienda' in i.get('url', '')]
    print('icono emoji guardado:', shop[0]['icon'] if shop else None)
    print('se ve el emoji:', page.locator('.emoji', has_text='🛒').count() >= 1)

    # Borrar varias cosas y forzar una versión antigua para ver la lista
    page.evaluate("""async () => {
        const r = await chrome.storage.local.get(['onetabVersions', 'onetabBackup']); const list = r.onetabVersions
        list[0].at = Date.now() - 26 * 3600 * 1000
        await chrome.storage.local.set({ onetabVersions: list, onetabBackup: { ...r.onetabBackup, lastVersionAt: list[0].at } })
    }""")
    page.evaluate("""async () => {
        const r = await chrome.storage.local.get('onetab'); const d = r.onetab
        d.items = d.items.filter(i => !['Marca', 'As', 'GitHub'].includes(i.title)); d.writer = 'test'
        await chrome.storage.local.set({ onetab: d })
    }"""); page.wait_for_timeout(500)
    # un cambio desde la pestaña (pasan > 10 min desde la versión «de ayer»): se guarda la versión anterior
    page.goto(f'chrome-extension://{ext}/newtab.html#add'); page.wait_for_timeout(600)
    page.locator('#edit-url').fill('ejemplo-uno.com'); page.get_by_role('button', name='Guardar').click(); page.wait_for_timeout(700)
    print('versiones guardadas:', len(store(page, 'onetabVersions')))

    pop.reload(); pop.wait_for_timeout(800)
    pop.bring_to_front(); pop.get_by_role('button', name='Versiones anteriores').click(); pop.wait_for_timeout(900)
    pop.screenshot(path=str(OUT / 'v4-versions.png'))
    items = pop.locator('li .when').all_inner_texts(); print('lista:', items)
    print('diferencias:', pop.locator('li .diff').all_inner_texts())
    last = pop.locator('li').last
    last.get_by_role('button', name='Restaurar').click(); pop.wait_for_timeout(200)
    print('pide confirmar:', last.get_by_role('button', name='¿Seguro?').count() == 1)
    last.get_by_role('button', name='¿Seguro?').click(); pop.wait_for_timeout(900)
    pop.screenshot(path=str(OUT / 'v4-restored.png'))
    d = store(pop, 'onetab')
    print('restaurada (vuelve Marca, sin recetas):', any(i['title'] == 'Marca' for i in d['items']), not any('recetas' in i.get('url', '') for i in d['items']))
    print('lo de antes queda como versión:', len(store(pop, 'onetabVersions')))
    page.bring_to_front(); page.goto(f'chrome-extension://{ext}/newtab.html'); page.wait_for_timeout(700)
    print('la pestaña muestra Marca otra vez:', page.get_by_role('link', name='Marca').count() == 1)

    # Exportar quita el aviso
    pop.bring_to_front(); pop.get_by_role('button', name='Volver').click(); pop.wait_for_timeout(500)
    with pop.expect_download() as dl: pop.get_by_role('button', name='Exportar').click()
    pop.wait_for_timeout(500)
    print('aviso tras exportar:', pop.locator('.remind').count(), '| exportado:', store(pop, 'onetabBackup'))
    exported = open(dl.value.path()).read()
    print('exporta sin formato antiguo:', 'linkgroups' not in exported and '"onetab": 2' in exported)

    # Tema oscuro del menú
    pop.evaluate("() => chrome.storage.local.get('onetab').then(r => { r.onetab.settings.theme = 'dark'; r.onetab.writer = 'x'; return chrome.storage.local.set({ onetab: r.onetab }) })")
    pop.reload(); pop.wait_for_timeout(900); pop.screenshot(path=str(OUT / 'v4-popup-dark.png'))
    pop.get_by_role('button', name='Versiones anteriores').click(); pop.wait_for_timeout(900); pop.screenshot(path=str(OUT / 'v4-versions-dark.png'))
    print('errors', errors)
    ctx.close()
