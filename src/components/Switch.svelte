<script lang="ts">
    // Interruptor visual de 51×31 (HIG); el botón es toda la fila en Ajustes.
    let { checked, disabled = false }: { checked: boolean; disabled?: boolean } = $props()
</script>

<span class="track" class:on={checked} class:disabled aria-hidden="true"><span class="thumb"></span></span>

<style>
    .track {
        flex: none;
        position: relative;
        width: 51px;
        height: 31px;
        border-radius: var(--radius-pill);
        background: var(--muted);
        transition: background var(--motion-fast) ease;
    }
    .track.on {
        background: var(--accent);
    }
    .track.disabled {
        opacity: 0.45;
    }
    .thumb {
        position: absolute;
        left: 2px;
        top: 2px;
        width: 27px;
        height: 27px;
        border-radius: var(--radius-pill);
        background: #fff;
        box-shadow: 0 2px 6px rgba(11, 23, 48, 0.25);
        transition: transform var(--motion-fast) var(--ease-out);
    }
    .track.on .thumb {
        transform: translateX(20px);
    }
</style>
