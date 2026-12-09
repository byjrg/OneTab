<script lang="ts">
    let { checked = $bindable(false), label, disabled = false }: { checked?: boolean; label: string; disabled?: boolean } = $props()
</script>

<button type="button" role="switch" aria-checked={checked} aria-label={label} {disabled} onclick={() => (checked = !checked)}>
    <span></span>
</button>

<style>
    button {
        flex: none;
        position: relative;
        width: 48px;
        height: 28px;
        border-radius: 14px;
        border: none;
        padding: 0;
        background: var(--muted);
        transition: background 0.2s;
    }
    button[aria-checked='true'] {
        background: var(--accent);
    }
    button:disabled {
        opacity: 0.45;
    }
    span {
        position: absolute;
        left: 3px;
        top: 3px;
        width: 22px;
        height: 22px;
        border-radius: 11px;
        background: #fff;
        transition: transform 0.2s;
    }
    button[aria-checked='true'] span {
        transform: translateX(20px);
    }
</style>
