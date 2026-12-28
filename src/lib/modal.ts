/**
 * Panel modal como manda HIG: el foco entra al abrir, no se escapa con Tab
 * y vuelve al elemento que lo abrió al cerrar. El fondo se marca inerte en App.
 */
export function modal(node: HTMLElement) {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusables = () =>
        Array.from(
            node.querySelectorAll<HTMLElement>(
                'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
            ),
        ).filter((el) => el.offsetParent !== null || el === document.activeElement)

    // Si un campo ya pidió el foco (p. ej. el nombre del grupo), se respeta.
    queueMicrotask(() => {
        if (node.contains(document.activeElement)) return
        const preferred = node.querySelector<HTMLElement>('[data-autofocus]')
        // Con ratón/teclado se entra en el primer campo; con el dedo no se abre el teclado.
        if (preferred && matchMedia('(pointer: fine)').matches) preferred.focus()
        else if (node.hasAttribute('tabindex')) node.focus()
        else (focusables()[0] ?? node).focus()
    })

    function onKeydown(e: KeyboardEvent) {
        if (e.key !== 'Tab') return
        const items = focusables()
        if (!items.length) return
        const first = items[0]!
        const last = items[items.length - 1]!
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
        }
    }

    node.addEventListener('keydown', onKeydown)
    return {
        destroy() {
            node.removeEventListener('keydown', onKeydown)
            if (previous?.isConnected) previous.focus()
        },
    }
}
