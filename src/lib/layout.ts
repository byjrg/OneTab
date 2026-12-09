/** Tamaño del icono según el ancho disponible y los enlaces por fila. */
export function iconSize(width: number, perRow: number): number {
    if (!width) return 58
    return Math.max(40, Math.min(64, Math.floor(width / perRow) - 20))
}

/** Alto aproximado de una fila (icono + nombre + separación). */
export function rowHeight(icon: number, names: boolean): number {
    return icon + (names ? 22 : 0) + 14
}

export function chunk<T>(list: T[], size: number): T[][] {
    const out: T[][] = []
    for (let i = 0; i < list.length; i += Math.max(1, size)) out.push(list.slice(i, i + Math.max(1, size)))
    return out.length ? out : [[]]
}
