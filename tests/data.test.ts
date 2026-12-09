import { describe, expect, it } from 'vitest'
import { childrenOf, initials, mergeInto, moveTo, normalizeUrl, removeItem, takeOut, titleFromUrl, topLevel } from '../src/lib/data'
import { exportData, parseSettingsFile } from '../src/lib/importer'
import { emptyData } from '../src/lib/data'
import type { Item } from '../src/lib/types'

const link = (id: string, order: number, group = 'g1'): Item => ({
    id, type: 'link', title: id, url: `https://${id}.com/`, icon: { type: 'web' }, group, order,
})

describe('direcciones', () => {
    it('añade https y rechaza basura', () => {
        expect(normalizeUrl('marca.com')).toBe('https://marca.com/')
        expect(normalizeUrl('javascript:alert(1)')).toBeNull()
        expect(normalizeUrl('hola')).toBeNull()
        expect(titleFromUrl('https://www.marca.com/')).toBe('Marca')
        expect(initials('El Comercio')).toBe('EC')
        expect(initials('Marca')).toBe('M')
    })
})

describe('ordenar y carpetas', () => {
    it('mueve y crea carpetas', () => {
        const items = [link('a', 0), link('b', 1), link('c', 2)]
        moveTo(items, 'c', 0)
        expect(topLevel(items).map((i) => i.id)).toEqual(['c', 'a', 'b'])
        const folder = mergeInto(items, 'a', 'b')!
        expect(folder.type).toBe('folder')
        expect(childrenOf(items, folder.id).map((i) => i.id)).toEqual(['b', 'a'])
        expect(topLevel(items).map((i) => i.id)).toEqual(['c', folder.id])
        takeOut(items, 'a')
        // la carpeta se deshace al quedarse con un solo enlace
        expect(items.some((i) => i.type === 'folder')).toBe(false)
        expect(topLevel(items)).toHaveLength(3)
    })
    it('elimina carpeta con su contenido', () => {
        const items = [link('a', 0), link('b', 1), link('c', 2)]
        const f = mergeInto(items, 'a', 'b')!
        const removed = removeItem(items, f.id)
        expect(removed).toHaveLength(3)
        expect(items.map((i) => i.id)).toEqual(['c'])
    })
})

describe('importar', () => {
    it('lee un archivo de Bonjourr con grupos y carpetas', () => {
        const file = {
            linkgroups: { on: true, selected: 'default', groups: ['default', 'Deportes'], pinned: [], synced: [] },
            linksrow: 5,
            links1: { _id: 'links1', title: 'Marca', url: 'https://marca.com', order: 0, parent: 'Deportes' },
            links2: { _id: 'links2', title: 'Prensa', folder: true, order: 1, parent: 'default' },
            links3: { _id: 'links3', title: 'El País', url: 'elpais.com', order: 0, parent: 'links2' },
            links4: { _id: 'links4', title: 'El Mundo', url: 'elmundo.es', order: 1, parent: 'links2' },
        }
        const r = parseSettingsFile(JSON.stringify(file))
        expect(r.counts).toEqual({ links: 3, folders: 1, groups: 2, appearance: true })
        expect(r.settings?.perRow).toBe(5)
        const folder = r.items.find((i) => i.type === 'folder')!
        expect(childrenOf(r.items, folder.id)).toHaveLength(2)
    })
    it('exporta y vuelve a importar igual', () => {
        const d = emptyData()
        d.items = [link('a', 0, d.groups[0]!.id), link('b', 1, d.groups[0]!.id)]
        const r = parseSettingsFile(exportData(d))
        expect(r.items.map((i) => i.id)).toEqual(['a', 'b'])
    })
    it('rechaza archivos que no son de ajustes', () => {
        expect(() => parseSettingsFile('{"hola":1}')).toThrow()
        expect(() => parseSettingsFile('no')).toThrow()
    })
})
