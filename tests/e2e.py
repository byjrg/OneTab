import json, sys, time, pathlib
from playwright.sync_api import sync_playwright

# Prueba en Chromium con pantalla de móvil: python3 tests/e2e.py (tras npm run build).
ROOT = pathlib.Path(__file__).resolve().parents[1]
EXT = str(ROOT / 'output' / 'chrome-mv3')
OUT = ROOT / 'output' / 'shots'; OUT.mkdir(parents=True, exist_ok=True)
steps = sys.argv[1:] or ['all']

def seed(groups=False, theme='light'):
    G = [{'id': 'g1', 'title': 'Deportes'}, {'id': 'g2', 'title': 'España'}, {'id': 'g3', 'title': 'Clase'}, {'id': 'g4', 'title': 'Herramientas'}]
    names = [('Foro','foro-ejemplo.com','g4'),('Aula','aula-ejemplo.es','g3'),('Cursos','cursos-ejemplo.es','g3'),('Recursos','recursos-ejemplo.es','g3'),
             ('As','as.com','g1'),('Marca','marca.com','g1'),('NewEra','newera.com','g4'),('RBTV777','rbtv.com','g1'),('ViX','vix.com','g1'),
             ('GitHub','github.com','g4'),('YouTube','youtube.com','g4'),('Gmail','gmail.com','g4'),('Wikipedia','wikipedia.org','g4'),
             ('Maps','maps.google.com','g4'),('Drive','drive.google.com','g4'),('Educamos','educamos.com','g3'),('Tidal','tidal.com','g4'),
             ('X','x.com','g4'),('Amazon','amazon.es','g4'),('WordReference','wordreference.com','g3'),('Reddit','reddit.com','g4'),('AEMET','aemet.es','g4')]
    items = []
    for i,(t,u,g) in enumerate(names):
        items.append({'id': f'l{i}', 'type': 'link', 'title': t, 'url': f'https://{u}/', 'icon': {'type': 'web'}, 'group': g, 'order': i})
    items.insert(6, {'id': 'f1', 'type': 'folder', 'title': 'Prensa', 'group': 'g2', 'order': 6})
    for j,(t,u) in enumerate([('La Nueva España','lne.es'),('El Comercio','elcomercio.es'),('El Mundo','elmundo.es'),('El País','elpais.com')]):
        items.append({'id': f'p{j}', 'type': 'link', 'title': t, 'url': f'https://{u}/', 'icon': {'type': 'letters'}, 'group': 'g2', 'parent': 'f1', 'order': j})
    for k,it in enumerate([x for x in items if not x.get('parent')]): it['order'] = k
    settings = {'theme': theme, 'accent': '#2F6BEA', 'iconShape': 'oneui', 'font': {'id': 'system', 'weight': 400}, 'perRow': 4, 'pages': False,
                'groups': groups, 'showNames': True, 'newTab': False}
    return {'version': 2, 'welcomed': True, 'settings': settings, 'groups': G, 'items': items}

with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(str(OUT / ('perfil-%d' % time.time())), headless=True, channel='chromium',
        args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'],
        viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=False)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker', timeout=10000)
    ctx.route('https://**/*', lambda r: r.fulfill(status=404, body=''))  # sin internet: iconos de letras o «sin icono»
    for extra in ctx.pages: extra.close()
    ext = sw.url.split('/')[2]
    url = f'chrome-extension://{ext}/newtab.html'
    popup_url = f'chrome-extension://{ext}/popup.html'
    errors = []
    page = ctx.new_page(); page.bring_to_front()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url); page.wait_for_timeout(800)
    shot = lambda n, pg=None: (pg or page).screenshot(path=str(OUT / f'{n}.png'))

    def load(data):
        page.evaluate('(d) => chrome.storage.local.clear().then(() => chrome.storage.local.set(d))', {'onetab': data})
        page.reload(); page.wait_for_timeout(900)

    shot('01-welcome')
    load(seed()); shot('02-home')
    print('sin barra inferior:', page.locator('nav.bar, .dots').count() == 0)
    page.get_by_role('button', name='Carpeta Prensa').click(); page.wait_for_timeout(500); shot('03-folder')
    print('fondo difuminado con la carpeta:', 'blur' in page.evaluate("() => getComputedStyle(document.querySelector('.stage')).filter"))
    page.keyboard.press('Escape'); page.wait_for_timeout(300)

    # pulsación larga sobre un enlace → menú contextual → Organizar (y no se abre el enlace)
    b = page.get_by_role('link', name='Marca').bounding_box()
    page.mouse.move(b['x'] + b['width'] / 2, b['y'] + 20); page.mouse.down(); page.wait_for_timeout(400); shot('04-pressing')
    page.wait_for_timeout(400); page.mouse.up(); page.wait_for_timeout(500)
    print('pulsación larga abre el menú:', page.get_by_role('menuitem', name='Organizar').count() == 1, '| sigue en OneTab:', page.url.startswith('chrome-extension'))
    shot('04b-context-menu')
    page.get_by_role('menuitem', name='Organizar').click(); page.wait_for_timeout(500)
    print('el menú abre organizar:', page.locator('main.arrange').count() == 1)
    shot('05-arrange')
    # una pulsación corta no debe entrar en organizar
    page.get_by_role('button', name='Listo').click(); page.wait_for_timeout(400)
    b = page.get_by_role('button', name='Carpeta Prensa').bounding_box()
    page.mouse.move(b['x'] + b['width'] / 2, b['y'] + 20); page.mouse.down(); page.wait_for_timeout(300); page.mouse.up(); page.wait_for_timeout(400)
    print('pulsación corta abre la carpeta:', page.locator('.panel').count() == 1 and page.locator('main.arrange').count() == 0)
    page.keyboard.press('Escape'); page.wait_for_timeout(300)

    # órdenes del menú de la extensión
    page.goto(url + '#arrange'); page.wait_for_timeout(700)
    def center(name):
        b = page.locator(f'[aria-label="Editar {name}"] .icon').bounding_box(); return b['x']+b['width']/2, b['y']+b['height']/2
    x,y = center('Marca'); tx,ty = center('Foro')
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+10,y+5, steps=3); page.mouse.move(tx-22,ty, steps=12); page.wait_for_timeout(250); page.mouse.up(); page.wait_for_timeout(400)
    x,y = center('YouTube'); tx,ty = center('GitHub')
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x-10,y, steps=3); page.mouse.move(tx,ty, steps=12); page.wait_for_timeout(250); shot('06-merge'); page.mouse.up(); page.wait_for_timeout(400)
    print('carpeta creada al soltar:', page.locator('[aria-label="Editar Carpeta"]').count() == 1)
    page.get_by_role('button', name='Quitar Reddit').click(); page.wait_for_timeout(400); shot('07-toast')
    page.get_by_role('button', name='Deshacer').click(); page.wait_for_timeout(300)
    page.get_by_role('button', name='Añadir enlace').click(); page.wait_for_timeout(500)
    page.get_by_label('Dirección').fill('lne.es'); shot('08-add'); page.get_by_role('button', name='Guardar').click(); page.wait_for_timeout(400)
    page.get_by_role('button', name='Listo').click(); page.wait_for_timeout(600); shot('09-home-after')
    page.goto(url + '#add'); page.wait_for_timeout(700)
    print('#add abre el panel:', page.locator('.sheet').count() == 1)
    page.keyboard.press('Escape'); page.wait_for_timeout(300)
    page.goto(url + '#import'); page.wait_for_timeout(700); shot('10-import-picker')
    bon = {'linkgroups': {'on': False, 'groups': ['default']}, 'links1': {'_id':'links1','title':'Mundo Deportivo','url':'mundodeportivo.com','order':0,'parent':'default'}}
    p_ = str(OUT / 'bonjourr.json'); open(p_,'w').write(json.dumps(bon))
    with page.expect_file_chooser() as fc: page.get_by_role('button', name='Elegir archivo').click()
    fc.value.set_files(p_); page.wait_for_timeout(500); shot('11-import')
    page.get_by_role('button', name='Añadir a mis enlaces').click(); page.wait_for_timeout(500)
    print('importado:', page.get_by_role('link', name='Mundo Deportivo').count() == 1)

    # menú de la extensión (popup)
    pop = ctx.new_page(); pop.set_viewport_size({'width': 380, 'height': 600}); pop.goto(popup_url); pop.wait_for_timeout(700)
    pop.screenshot(path=str(OUT / '12-popup.png'), full_page=True)
    pop.get_by_role('radio', name='Oscuro').click(); pop.wait_for_timeout(300)
    pop.get_by_role('button', name='Fuente').click(); pop.wait_for_timeout(600); shot('13-popup-fonts', pop)
    pop.get_by_role('radio', name='Outfit').click(); pop.wait_for_timeout(300)
    pop.get_by_role('button', name='Volver').click(); pop.wait_for_timeout(300)
    page.bring_to_front(); page.wait_for_timeout(600); shot('14-home-dark-outfit')
    print('la pestaña sigue los cambios del menú:', page.evaluate("() => document.documentElement.dataset.theme"), page.evaluate('() => document.fonts.check("12px Outfit")'))
    pop.close()

    load(seed(groups=True)); shot('15-groups')
    page.goto(url + '#arrange'); page.wait_for_timeout(700); shot('16-arrange-groups')
    load(seed(groups=True, theme='dark')); shot('17-groups-dark')
    page.get_by_role('button', name='Carpeta Prensa').click(); page.wait_for_timeout(500); shot('18-folder-dark')
    page.keyboard.press('Escape')

    # bienvenida e importación desde ella
    page.goto('about:blank'); sw.evaluate('chrome.storage.local.clear()'); page.goto(url); page.wait_for_timeout(800)
    with page.expect_file_chooser() as fc: page.get_by_role('button', name='Importar ajustes desde un archivo').click()
    fc.value.set_files(p_); page.wait_for_timeout(500)
    page.get_by_role('button', name='Añadir a mis enlaces').click(); page.wait_for_timeout(500)
    stored = page.evaluate('() => chrome.storage.local.get("onetab")')
    print('items after import', len(stored['onetab']['items']))
    print('errors', errors[:10])
    ctx.close()
