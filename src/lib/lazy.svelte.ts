import type { Component } from 'svelte'

/**
 * Componente que solo se descarga y se analiza cuando se abre por primera vez.
 * La página de nueva pestaña se abre decenas de veces al día: organizar, editar
 * e importar no deben pagar su coste en el arranque.
 */
export function lazyComponent(loader: () => Promise<{ default: Component }>) {
    let comp = $state<Component | null>(null)
    let started = false
    return {
        get comp() {
            return comp
        },
        load() {
            if (started) return
            started = true
            loader()
                .then((m) => (comp = m.default))
                .catch(() => (started = false))
        },
    }
}
