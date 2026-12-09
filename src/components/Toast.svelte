<script lang="ts">
    import { fly } from 'svelte/transition'
    import { db, ui } from '../lib/store.svelte'

    const SECONDS = 5
    const CIRC = 87.96

    let secs = $state(SECONDS)
    const toast = $derived(ui.toast)

    $effect(() => {
        if (!toast) return
        void toast.id
        secs = SECONDS
        const timer = setInterval(() => {
            secs -= 1
            if (secs <= 0) {
                clearInterval(timer)
                ui.toast = null
            }
        }, 1000)
        return () => clearInterval(timer)
    })

    function undo() {
        if (!toast) return
        db.items = toast.undo
        ui.toast = null
    }
</script>

{#if toast}
    <div class="toast" role="status" transition:fly={{ y: 40, duration: 200 }}>
        <span class="text">{toast.text}</span>
        <button type="button" onclick={undo}>Deshacer</button>
        <span class="ring" aria-label="{secs} segundos">
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="14" fill="none" stroke="var(--toast-track)" stroke-width="3" />
                <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="var(--toast-action)"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-dasharray={CIRC}
                    stroke-dashoffset={CIRC * (1 - secs / SECONDS)}
                />
            </svg>
            <span>{secs}</span>
        </span>
    </div>
{/if}

<style>
    .toast {
        position: fixed;
        left: 16px;
        right: 16px;
        bottom: calc(92px + env(safe-area-inset-bottom));
        max-width: 520px;
        margin: 0 auto;
        z-index: 30;
        height: 60px;
        border-radius: 20px;
        background: var(--toast-bg);
        color: var(--toast-text);
        box-shadow: var(--toast-shadow);
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 0 8px 0 20px;
    }
    .text {
        flex: 1;
        min-width: 0;
        font-size: 15px;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    button {
        height: 44px;
        padding: 0 10px;
        border: none;
        border-radius: 22px;
        background: transparent;
        color: var(--toast-action);
        font-size: 15px;
        font-weight: 600;
    }
    .ring {
        position: relative;
        width: 36px;
        height: 36px;
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 600;
    }
    .ring svg {
        position: absolute;
        inset: 0;
        transform: rotate(-90deg);
    }
    .ring circle:last-child {
        transition: stroke-dashoffset 1s linear;
    }
</style>
