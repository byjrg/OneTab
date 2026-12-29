<script lang="ts">
    import { defaultSettings, renumber, topLevel, uid } from '../lib/data'
    import { parseSettingsFile, type ImportResult } from '../lib/importer'
    import { db, ui } from '../lib/store.svelte'
    import Icon from './Icon.svelte'
    import { modal } from '../lib/modal'

    let result: ImportResult | null = null
    let error = ''
    try {
        result = parseSettingsFile(ui.importText ?? '')
    } catch (err) {
        error = (err as Error).message
    }

    const close = () => (ui.importText = null)

    function applySettings() {
        if (!result?.settings) return
        // Solo se aplican los ajustes que existen en esta versión (los de la barra inferior ya no).
        const { font, ...rest } = result.settings
        const known = Object.keys(db.settings) as (keyof typeof db.settings)[]
        for (const key of known) if (key !== 'font' && key in rest) (db.settings as unknown as Record<string, unknown>)[key] = (rest as Record<string, unknown>)[key]
        if (font) db.settings.font = { ...db.settings.font, ...font }
    }

    function add() {
        if (!result) return
        // Los grupos con el mismo nombre se juntan.
        const map = new Map<string, string>()
        for (const g of result.groups) {
            const same = db.groups.find((x) => x.title.toLowerCase() === g.title.toLowerCase())
            if (same) map.set(g.id, same.id)
            else {
                // Id nuevo: el del archivo puede chocar con un grupo que ya exista.
                const fresh = { ...g, id: uid('g') }
                db.groups.push(fresh)
                map.set(g.id, fresh.id)
            }
        }
        const offset = topLevel(db.items).length
        const idMap = new Map<string, string>()
        for (const item of result.items) idMap.set(item.id, uid(item.type === 'folder' ? 'f' : 'i'))
        for (const item of result.items) {
            item.id = idMap.get(item.id) ?? item.id
            if (item.type === 'link' && item.parent) item.parent = idMap.get(item.parent)
            item.group = map.get(item.group) ?? db.groups[0]?.id ?? item.group
            if (!item.parent) item.order += offset
            db.items.push(item)
        }
        for (const g of db.groups) renumber(topLevel(db.items, g.id))
        db.welcomed = true
        close()
    }

    function replace() {
        if (!result) return
        db.groups = result.groups
        db.items = result.items
        db.settings = { ...defaultSettings(), ...db.settings }
        applySettings()
        db.welcomed = true
        close()
    }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && close()} />

<div class="scrim" aria-hidden="true"></div>
<div class="panel" role="dialog" tabindex="-1" aria-modal="true" use:modal aria-labelledby="imp-title">
    <div class="top">
        <span class="badge"><Icon name="import" size={24} /></span>
        <h2 id="imp-title" class="panel-title">{error ? 'No se puede importar' : '¿Importar estos ajustes?'}</h2>
    </div>

    {#if error || !result}
        <p class="msg">{error}</p>
        <button type="button" class="btn btn-primary" onclick={close}>Entendido</button>
    {:else}
        <ul>
            <li><span>Enlaces</span><strong>{result.counts.links}</strong></li>
            <li><span>Carpetas</span><strong>{result.counts.folders}</strong></li>
            <li><span>Grupos</span><strong>{result.counts.groups}</strong></li>
            <li><span>Apariencia y fuente</span><strong>{result.counts.appearance ? 'Sí' : 'No'}</strong></li>
        </ul>
        <div class="actions">
            <button type="button" class="btn btn-primary" onclick={add}>Añadir a mis enlaces</button>
            <button type="button" class="btn btn-tonal" onclick={replace}>Reemplazar todo</button>
            <button type="button" class="btn btn-text" onclick={close}>Cancelar</button>
        </div>
    {/if}
</div>

<style>
    .panel {
        padding: 24px 20px 16px;
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .top {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-3);
    }
    .badge {
        width: 48px;
        height: 48px;
        border-radius: var(--radius-card);
        background: var(--tonal);
        color: var(--accent-text);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .msg {
        margin: 0;
        text-align: center;
        color: var(--soft);
        font-size: var(--text-subhead);
        line-height: 1.45;
    }
    ul {
        margin: 0;
        padding: 4px 16px;
        list-style: none;
        background: var(--tonal);
        border-radius: var(--radius-inner);
    }
    li {
        display: flex;
        justify-content: space-between;
        align-items: center;
        height: 44px;
        font-size: var(--text-subhead);
        border-bottom: 1px solid var(--divider);
    }
    li:last-child {
        border-bottom: none;
    }
    .actions {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
</style>
