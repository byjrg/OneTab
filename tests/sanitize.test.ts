import { describe, expect, it } from 'vitest'
import { parseSettingsFile } from '../src/lib/importer'
import { sanitizeData, sanitizeSettings } from '../src/lib/sanitize'

describe('saneamiento de ajustes', () => {
    it('descarta valores fuera de rango o de otro tipo', () => {
        const s = sanitizeSettings({
            theme: 'neon', wallpaper: 'arcoiris', accent: 'rojo', iconShape: 'triangulo', iconFill: 'mitad',
            perRow: 99, pages: 'sí', groups: 1, showNames: false, newTab: true,
            font: { id: 'inter', weight: 900 },
        })
        expect(s.theme).toBe('system')
        expect(s.wallpaper).toBe('clasico')
        expect(s.accent).toBe('#2F6BEA')
        expect(s.iconShape).toBe('oneui')
        expect(s.iconFill).toBe('center')
        expect(s.perRow).toBe(6)
        expect(s.pages).toBe(false)
        expect(s.groups).toBe(false)
        expect(s.showNames).toBe(false)
        expect(s.newTab).toBe(true)
        expect(s.font).toEqual({ id: 'inter', weight: 400 })
    })

    it('conserva el fondo válido; sin él, Clásico; y migra el de CrystalOS', () => {
        expect(sanitizeSettings({ wallpaper: 'aurora' }).wallpaper).toBe('aurora')
        expect(sanitizeSettings({}).wallpaper).toBe('clasico')
        // Hasta la 5.0: quien usaba CrystalOS conserva su degradado como fondo; quien estaba en Clásico, el fondo Clásico.
        expect(sanitizeSettings({ style: 'crystal', palette: 'bosque' }).wallpaper).toBe('bosque')
        expect(sanitizeSettings({ style: 'clasico', palette: 'bosque' }).wallpaper).toBe('clasico')
        expect(sanitizeSettings({ style: 'crystal', palette: 'arcoiris' }).wallpaper).toBe('clasico')
        expect(sanitizeSettings({ wallpaper: 'sakura' }).wallpaper).toBe('sakura')
        expect(sanitizeSettings({ wallpaper: 'arena' }).wallpaper).toBe('arena')
        // El acento es automático salvo que se haya elegido uno a mano.
        expect(sanitizeSettings({}).accentAuto).toBe(true)
        expect(sanitizeSettings({ accentAuto: false, accent: '#C2410C' }).accentAuto).toBe(false)
        expect(sanitizeSettings({ accentAuto: 'si' }).accentAuto).toBe(true)
        expect(sanitizeSettings({ noGoogleIcons: true }).noGoogleIcons).toBe(true)
        expect(sanitizeSettings({ noGoogleIcons: 'si' }).noGoogleIcons).toBe(false)
    })

    it('conserva una fuente personalizada válida y descarta una corrupta', () => {
        const ok = sanitizeSettings({ font: { id: 'google:Prueba', weight: 500, custom: { family: 'Prueba', files: { 500: 'aGVsbG8=' } } } })
        expect(ok.font.custom?.family).toBe('Prueba')
        const bad = sanitizeSettings({ font: { id: 'google:Prueba', weight: 500, custom: { family: 'Prueba', files: { 500: 'no es base64!!' } } } })
        expect(bad.font.custom).toBeUndefined()
    })
})

describe('saneamiento de datos', () => {
    it('repara ids duplicados, padres huérfanos y carpetas sin sentido', () => {
        const d = sanitizeData({
            welcomed: true,
            groups: [{ id: 'g1', title: 'Uno' }, { id: 'g1', title: 'Duplicado' }, { id: '', title: 'Sin id' }],
            items: [
                { id: 'a', type: 'link', title: 'A', url: 'a.com', icon: { type: 'web' }, group: 'g1', order: 0 },
                { id: 'a', type: 'link', title: 'A2', url: 'a2.com', icon: { type: 'web' }, group: 'g1', order: 1 },
                { id: 'b', type: 'link', title: 'B', url: 'b.com', icon: { type: 'web' }, group: 'no-existe', parent: 'fantasma', order: 2 },
                { id: 'f', type: 'folder', title: 'Carpeta', group: 'g1', order: 3 },
                { id: 'c', type: 'link', title: 'C', url: 'c.com', icon: { type: 'web' }, group: 'g1', parent: 'f', order: 0 },
                { id: 'x', type: 'link', title: 'X', url: 'javascript:alert(1)', icon: { type: 'web' }, group: 'g1', order: 4 },
            ],
        })
        expect(d.groups).toHaveLength(1)
        expect(d.items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
        expect(d.items.every((i) => i.group === 'g1' && !i.parent)).toBe(true)
        expect(d.items.map((i) => i.order)).toEqual([0, 1, 2])
    })

    it('descarta iconos de imagen desproporcionados o peligrosos', () => {
        const d = sanitizeData({
            groups: [{ id: 'g1', title: 'Uno' }],
            items: [
                { id: 'a', type: 'link', title: 'A', url: 'a.com', group: 'g1', order: 0, icon: { type: 'image', value: 'data:text/html;base64,PHNjcmlwdD4=' } },
                { id: 'b', type: 'link', title: 'B', url: 'b.com', group: 'g1', order: 1, icon: { type: 'image', value: `data:image/png;base64,${'A'.repeat(400_000)}` } },
                { id: 'c', type: 'link', title: 'C', url: 'c.com', group: 'g1', order: 2, icon: { type: 'image', value: 'data:image/webp;base64,aGVsbG8=' } },
            ],
        })
        const icons = d.items.map((i) => (i.type === 'link' ? i.icon.type : 'folder'))
        expect(icons).toEqual(['web', 'web', 'image'])
    })
})

describe('dock de imprescindibles', () => {
    it('posiciones únicas, compactas y como mucho cinco; dentro de carpeta no', () => {
        const items = Array.from({ length: 7 }, (_, i) => ({
            id: `l${i}`, type: 'link', title: `L${i}`, url: `l${i}.com`, group: 'g1', order: i, dock: i % 5,
        }))
        const d = sanitizeData({ settings: { dock: true }, groups: [{ id: 'g1', title: 'Uno' }], items })
        expect(d.settings.dock).toBe(true)
        expect(d.items.filter((i) => i.dock !== undefined).map((i) => i.dock).sort()).toEqual([0, 1, 2, 3, 4])
    })

    it('apagado de serie si no consta', () => {
        expect(sanitizeData({}).settings.dock).toBe(false)
    })
})

describe('importar con saneamiento', () => {
    it('un archivo tocado no rompe la rejilla', () => {
        const file = {
            onetab: 2,
            data: {
                settings: { perRow: 'cuatro', theme: 'neon' },
                groups: [{ id: 'g1', title: 'Uno' }],
                items: [
                    { id: 'a', type: 'link', title: 'A', url: 'a.com', icon: { type: 'web' }, group: 'g1', order: 'primero' },
                    { id: 'a', type: 'link', title: 'Duplicado', url: 'a.com', icon: { type: 'web' }, group: 'g1', order: 1 },
                ],
            },
        }
        const r = parseSettingsFile(JSON.stringify(file))
        expect(r.counts.links).toBe(1)
        expect(r.settings?.perRow).toBe(4)
        expect(r.settings?.theme).toBe('system')
        expect(r.items[0]?.order).toBe(0)
    })
})
