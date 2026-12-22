// Static HTML keeps critical module preloads; optional features load when opened.
export default defineNitroPlugin((nitroApp) => {
    nitroApp.hooks.hook('render:html', (html) => {
        html.head = html.head.map((markup) => markup.replace(/<link\b[^>]*\brel=["']prefetch["'][^>]*>/g, ''))
    })
})
