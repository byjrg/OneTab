import { mount } from 'svelte'
import '../../src/app.css'
import Popup from '../../src/Popup.svelte'
import { earlyTheme } from '../../src/lib/appearance.svelte'

earlyTheme()
mount(Popup, { target: document.getElementById('app')! })
