import { mount } from 'svelte'
import '../../src/app.css'
import App from '../../src/App.svelte'
import { earlyTheme } from '../../src/lib/appearance.svelte'

earlyTheme()
mount(App, { target: document.getElementById('app')! })
