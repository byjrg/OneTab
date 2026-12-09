import { mount } from 'svelte'
import '../../src/app.css'
import App from '../../src/App.svelte'

// Se pinta ya con el último tema usado, antes de leer los datos, para que no haya un destello claro en modo oscuro.
try {
    const theme = localStorage.getItem('onetab-theme')
    const accent = localStorage.getItem('onetab-accent')
    if (theme) document.documentElement.dataset.theme = theme
    if (accent) document.documentElement.style.setProperty('--accent', accent)
} catch {
    // sin almacenamiento local: se usa el tema por defecto
}

mount(App, { target: document.getElementById('app')! })
