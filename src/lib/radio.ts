/**
 * Grupo de opciones excluyentes (segmentado, colores, formas):
 * flechas para moverse y elegir, como un radiogroup del sistema.
 */
export function radioGroup(node: HTMLElement) {
    function onKeydown(e: KeyboardEvent) {
        if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
        const items = Array.from(node.querySelectorAll<HTMLElement>('[role="radio"]:not([disabled])'))
        const index = items.indexOf(document.activeElement as HTMLElement)
        if (index < 0 || !items.length) return
        e.preventDefault()
        const next =
            e.key === 'Home'
                ? 0
                : e.key === 'End'
                  ? items.length - 1
                  : (index + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        items[next]!.focus()
        items[next]!.click()
    }
    node.addEventListener('keydown', onKeydown)
    return { destroy: () => node.removeEventListener('keydown', onKeydown) }
}
