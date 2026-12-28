import { describe, expect, it } from 'vitest'
import { chunk, iconSize, rowHeight } from '../src/lib/layout'

describe('rejilla', () => {
    it('el icono nunca baja del objetivo táctil de 44', () => {
        expect(iconSize(320, 6)).toBe(44)
        expect(iconSize(390, 4)).toBe(64)
        expect(iconSize(0, 4)).toBe(58)
    })
    it('la fila reserva nombre y separación de 16', () => {
        expect(rowHeight(58, true)).toBe(98)
        expect(rowHeight(58, false)).toBe(74)
    })
    it('parte en páginas', () => {
        expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
        expect(chunk([], 4)).toEqual([[]])
    })
})
