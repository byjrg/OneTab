import time
# Prueba de toques en pantalla táctil (organizar → tocar un enlace abre el panel de editar).
# python3 tests/touch.py, tras npm run build.
import pathlib
exec((pathlib.Path(__file__).resolve().parent / 'e2e.py').read_text().split("with sync_playwright() as p:")[0])
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(str(OUT / ('perfil-%d' % time.time())), headless=True, channel='chromium', args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'], viewport={'width':390,'height':844}, has_touch=True, device_scale_factor=2)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker')
    ctx.route('https://**/*', lambda r: r.fulfill(status=404, body=''))
    for extra in ctx.pages: extra.close()
    page = ctx.new_page(); page.bring_to_front(); page.goto(f'chrome-extension://{sw.url.split("/")[2]}/newtab.html'); page.wait_for_timeout(400)
    page.evaluate('(d) => chrome.storage.local.set(d)', {'onetab': seed()}); page.reload(); page.wait_for_timeout(900)
    top = lambda: page.evaluate("() => { const s = document.querySelector('.sheet'); return s ? s.getBoundingClientRect().top|0 : null }")
    # pulsación larga con el dedo → menú contextual → Organizar, sin que salga el menú del navegador ni se abra el enlace
    b = page.get_by_role('link', name='Marca').bounding_box()
    cdp = ctx.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': b['x'] + b['width'] / 2, 'y': b['y'] + 20}]})
    page.wait_for_timeout(900)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); page.wait_for_timeout(600)
    print('pulsación larga con el dedo abre el menú:', page.get_by_role('menuitem', name='Organizar').count() == 1, '| sigue en OneTab:', page.url.startswith('chrome-extension'))
    page.get_by_role('menuitem', name='Organizar').tap(); page.wait_for_timeout(600)
    print('el menú abre organizar:', page.locator('main.arrange').count() == 1)
    page.get_by_role('button', name='Añadir enlace').tap(); page.wait_for_timeout(600); print('añadir, arriba del panel:', top())
    page.touchscreen.tap(195, 40); page.wait_for_timeout(400); print('tocar fuera cierra:', top() is None)
    fails=0
    for name in ['Marca', 'Prensa', 'Aula', 'AEMET', 'Foro']:
        b = page.get_by_role('button', name=f'Editar {name}', exact=True).bounding_box()
        for dx,dy in [(0.5,0.35),(0.8,0.5),(0.15,0.15),(0.5,0.92)]:
            page.touchscreen.tap(b['x']+b['width']*dx, b['y']+b['height']*dy); page.wait_for_timeout(500)
            t = top()
            if t is None or t > 500: fails+=1; print('FALLO', name, dx, dy, t)
            page.touchscreen.tap(195, 40); page.wait_for_timeout(400)
            if top() is not None: fails+=1; print('NO CIERRA', name)
    print('ciclos abrir-cerrar correctos: %d/20' % (20-fails))
    page.get_by_role('button', name='Editar Marca', exact=True).tap(); page.wait_for_timeout(500)
    page.keyboard.press('Escape'); page.wait_for_timeout(300)
    page.get_by_role('button', name='Quitar Marca').tap(); page.wait_for_timeout(400)
    print('«−» quita y avisa:', page.locator('.toast').count() == 1)
    page.get_by_role('button', name='Listo').tap(); page.wait_for_timeout(400)
    ctx.close()
