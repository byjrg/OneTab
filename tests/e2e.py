import json, sys, time, pathlib
from playwright.sync_api import sync_playwright

# Prueba en Chromium con pantalla de móvil: python3 tests/e2e.py (tras npm run build).
ROOT = pathlib.Path(__file__).resolve().parents[1]
EXT = str(ROOT / 'output' / 'chrome-mv3')
OUT = ROOT / 'output' / 'shots'; OUT.mkdir(parents=True, exist_ok=True)
steps = sys.argv[1:] or ['all']

def seed(groups=False, theme='light', hide=False, replace='weather'):
    G = [{'id': 'g1', 'title': 'Deportes'}, {'id': 'g2', 'title': 'España'}, {'id': 'g3', 'title': 'Clase'}, {'id': 'g4', 'title': 'Herramientas'}]
    names = [('Forocoches','forocoches.com','g4'),('Educastur','educastur.es','g3'),('E-vocación','evocacion.es','g3'),('Valores','valores.es','g3'),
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
                'groups': groups, 'showNames': True, 'newTab': False, 'hideButtons': hide, 'replaceWith': replace,
                'weather': {'label': 'Oviedo', 'lat': 43.36, 'lon': -5.85}}
    return {'version': 2, 'welcomed': True, 'settings': settings, 'groups': G, 'items': items}

WEATHER = {'at': int(time.time()*1000) - 3*3600*1000, 'key': '43.360,-5.850',
  'now': {'temp': 9, 'code': 61, 'max': 12, 'min': 5, 'isDay': True},
  'parts': [{'label':'Mañana','temp':7,'prob':60,'code':61},{'label':'Tarde','temp':12,'prob':30,'code':3},{'label':'Noche','temp':6,'prob':10,'code':0}],
  'days': [{'date':'2026-12-10','max':13,'min':5,'code':2},{'date':'2026-12-11','max':15,'min':6,'code':0},{'date':'2026-12-12','max':16,'min':7,'code':1},{'date':'2026-12-13','max':11,'min':6,'code':80}]}

with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context('/tmp/ot-profile-%d' % time.time(), headless=True, channel='chromium',
        args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}'],
        viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=False)
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker', timeout=10000)
    ext = sw.url.split('/')[2]
    url = f'chrome-extension://{ext}/newtab.html'
    errors = []
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: m.type == 'error' and errors.append(m.text[:200]))
    page.goto(url); page.wait_for_timeout(800)
    shot = lambda n: page.screenshot(path=str(OUT / f'{n}.png'))

    def load(data, extra=None):
        page.evaluate('(d) => chrome.storage.local.clear().then(() => chrome.storage.local.set(d))', {'onetab': data, **(extra or {})})
        page.reload(); page.wait_for_timeout(900)

    shot('01-welcome')
    load(seed()); shot('02-home')
    page.get_by_role('button', name='Carpeta Prensa').click(); page.wait_for_timeout(400); shot('03-folder')
    page.keyboard.press('Escape'); page.wait_for_timeout(300)
    page.get_by_role('button', name='Añadir enlace').click(); page.wait_for_timeout(400)
    page.get_by_label('Dirección').fill('lne.es'); page.wait_for_timeout(200); shot('04-add')
    page.get_by_role('button', name='Guardar').click(); page.wait_for_timeout(400)
    page.get_by_role('button', name='Editar enlaces').click(); page.wait_for_timeout(500); shot('05-arrange')
    # drag Marca onto As's left half (reorder) then drag YouTube onto GitHub center (merge)
    def center(name):
        b = page.locator(f'[aria-label="Editar {name}"] .icon').bounding_box(); return b['x']+b['width']/2, b['y']+b['height']/2
    x,y = center('Marca'); tx,ty = center('Forocoches')
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x+10,y+5, steps=3); page.mouse.move(tx-22,ty, steps=12); page.wait_for_timeout(250); shot('06-dragging'); page.mouse.up(); page.wait_for_timeout(400)
    x,y = center('YouTube'); tx,ty = center('GitHub')
    page.mouse.move(x,y); page.mouse.down(); page.mouse.move(x-10,y, steps=3); page.mouse.move(tx,ty, steps=12); page.wait_for_timeout(250); shot('07-merge'); page.mouse.up(); page.wait_for_timeout(400)
    shot('08-after-merge')
    page.get_by_role('button', name='Quitar Reddit').click(); page.wait_for_timeout(400); shot('09-toast')
    page.get_by_role('button', name='Deshacer').click(); page.wait_for_timeout(300)
    page.locator('[aria-label="Editar Carpeta"]').click(); page.wait_for_timeout(400); shot('10-edit-folder')
    page.keyboard.press('Escape'); page.wait_for_timeout(300)
    page.get_by_role('button', name='Listo').click(); page.wait_for_timeout(300); shot('11-home-after')
    page.get_by_role('button', name='Opciones').click(); page.wait_for_timeout(400); page.screenshot(path=str(OUT/'12-settings.png'), full_page=True)
    page.get_by_role('button', name='Fuente').click(); page.wait_for_timeout(600); shot('13-fonts')
    page.get_by_role('radio', name='Outfit').click(); page.wait_for_timeout(300)
    print('font', page.evaluate('() => [getComputedStyle(document.body).fontFamily, document.fonts.check("12px Outfit")]'))
    page.get_by_role('button', name='Volver').click(); page.get_by_role('button', name='Volver').click(); page.wait_for_timeout(500); shot('14-home-outfit')
    # groups
    load(seed(groups=True)); shot('15-groups')
    page.get_by_role('button', name='Editar enlaces').click(); page.wait_for_timeout(500); shot('16-arrange-groups')
    page.get_by_role('button', name='Renombrar España').click(); page.wait_for_timeout(300); shot('17-group-dialog')
    page.keyboard.press('Escape')
    # dark + weather bar
    load(seed(theme='dark', hide=True), {'weatherCache': WEATHER}); shot('18-dark-weather')
    page.get_by_role('button', name='Fecha, hora y tiempo').click(); page.wait_for_timeout(1500); shot('19-weather')
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    page.get_by_role('button', name='Opciones').click(); page.wait_for_timeout(400); shot('20-settings-dark')
    load(seed(theme='dark', hide=True, replace='search')); shot('21-search-dark')
    load(seed(groups=True, theme='dark')); shot('22-groups-dark')
    page.get_by_role('button', name='Carpeta Prensa').click(); page.wait_for_timeout(400); shot('23-folder-dark')
    page.keyboard.press('Escape')
    # import dialog
    page.goto('about:blank'); sw.evaluate('chrome.storage.local.clear()'); page.goto(url); page.wait_for_timeout(800)
    bon = {'linkgroups': {'on': False, 'groups': ['default']}, 'links1': {'_id':'links1','title':'Marca','url':'marca.com','order':0,'parent':'default'}}
    p_ = str(OUT / 'bonjourr.json'); open(p_,'w').write(json.dumps(bon))
    with page.expect_file_chooser() as fc: page.get_by_role('button', name='Importar ajustes desde un archivo').click()
    fc.value.set_files(p_); page.wait_for_timeout(500); shot('24-import')
    page.get_by_role('button', name='Añadir a mis enlaces').click(); page.wait_for_timeout(500); shot('25-imported')
    stored = page.evaluate('() => chrome.storage.local.get("onetab")')
    print('items after import', len(stored['onetab']['items']))
    print('errors', errors[:10])
    ctx.close()
