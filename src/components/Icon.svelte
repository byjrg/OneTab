<script lang="ts" module>
    const GEAR =
        'M9.59 4.79 L10.09 2.59 L13.91 2.59 L14.41 4.79 L15.39 5.20 L17.30 3.99 L20.01 6.70 L18.80 8.61 L19.21 9.59 L21.41 10.09 L21.41 13.91 L19.21 14.41 L18.80 15.39 L20.01 17.30 L17.30 20.01 L15.39 18.80 L14.41 19.21 L13.91 21.41 L10.09 21.41 L9.59 19.21 L8.61 18.80 L6.70 20.01 L3.99 17.30 L5.20 15.39 L4.79 14.41 L2.59 13.91 L2.59 10.09 L4.79 9.59 L5.20 8.61 L3.99 6.70 L6.70 3.99 L8.61 5.20 Z'

    // Iconos de línea propios (sin librerías), dibujados sobre una rejilla de 24.
    const PATHS: Record<string, string> = {
        plus: '<path d="M12 5v14M5 12h14"/>',
        minus: '<path d="M6 12h12"/>',
        dots: '<circle cx="5" cy="12" r="1.9" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.9" fill="currentColor" stroke="none"/>',
        pencil: '<path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
        gear: `<path d="${GEAR}"/><circle cx="12" cy="12" r="3"/>`,
        back: '<path d="M15 5l-7 7 7 7"/>',
        open: '<path d="M14 4h6v6M20 4l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
        chevron: '<path d="M9 5l7 7-7 7"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v4.5h4.5"/><path d="M12 8v4.5l3 2"/>',
        paste: '<rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M9 4.5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v.7M9.5 11h5M9.5 15h3"/>',
        trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
        import: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M12 10v6M9.5 13.5 12 16l2.5-2.5"/>',
        export: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M12 16v-6M9.5 12.5 12 10l2.5 2.5"/>',
        locate: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
        offline: '<path d="M2 8.8a15 15 0 0 1 20 0M5 12.6a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0"/><path d="M3 3l18 18"/>',
        grip: '<circle cx="9" cy="6" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.6" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.6" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.6" fill="currentColor" stroke="none"/>',
        out: '<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
        rain: '<path d="M7 15a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 7.5a3.75 3.75 0 0 1 .5 7.5z"/><path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2"/>',
        cloud: '<path d="M7 18a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 10.5a3.75 3.75 0 0 1 .5 7.5z"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
        moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
        partly: '<path d="M8 4.5v1.2M3.8 8.5H5M4.9 5.4l.9.9M11.1 5.4l-.9.9"/><path d="M5.6 11.2A3.5 3.5 0 0 1 11.4 7.6"/><path d="M8.5 19a3.5 3.5 0 0 1-.5-6.96A4.8 4.8 0 0 1 17.2 12a3.3 3.3 0 0 1 .3 7z"/>',
        fog: '<path d="M4 9h16M3 13h18M6 17h12"/>',
        snow: '<path d="M7 14a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 6.5a3.75 3.75 0 0 1 .5 7.5z"/><path d="M8 18h.01M12 19h.01M16 18h.01M10 21h.01M14 21h.01"/>',
        storm: '<path d="M7 15a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17 7.5a3.75 3.75 0 0 1 .5 7.5z"/><path d="M12.5 13l-2 4h3l-2 4"/>',
    }
</script>

<script lang="ts">
    let { name, size = 20, stroke = 1.8 }: { name: string; size?: number; stroke?: number } = $props()
</script>

<svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width={stroke}
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    style="flex: none">{@html PATHS[name] ?? ''}</svg
>
