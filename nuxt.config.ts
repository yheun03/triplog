import archive from './data/archive.json'
const sections = ['', 'atlas', 'journeys', 'flights', 'gallery', 'passport', 'wrapped', 'stories']
const routes = ['', '/en'].flatMap((prefix) => [
    ...[...new Set(archive.flights.map((f) => f.date.slice(0, 4)))].map((y) => `${prefix}/wrapped/${y}/`),
    ...sections.map((s) => `${prefix}/${s}/`.replace(/\/+/g, '/')),
    ...archive.stories.map((story: { id: string }) => `${prefix}/stories/${story.id}/`),
    ...archive.trips.map((t: { id: string }) => `${prefix}/journeys/${t.id}/`),
    ...archive.flights.map((f) => `${prefix}/flights/${f.id}/`)
])
export default defineNuxtConfig({
    compatibilityDate: '2026-12-22',
    devtools: { enabled: false },
    experimental: { defaults: { nuxtLink: { prefetch: false } } },
    modules: ['@pinia/nuxt', '@nuxt/eslint'],
    app: {
        baseURL: '/triplog/',
        head: {
            htmlAttrs: { lang: 'ko' },
            link: [
                { rel: 'stylesheet', href: '/triplog/fonts/pretendard.css' },
                { rel: 'icon', sizes: 'any', href: '/triplog/icons/favicon.ico' },
                { rel: 'icon', type: 'image/svg+xml', href: '/triplog/icons/favicon.svg' },
                { rel: 'apple-touch-icon', href: '/triplog/icons/apple-touch-icon.png' }
            ],
            script: [
                {
                    innerHTML: `(function(){var t='system';try{var s=localStorage.getItem('ui:theme');if(['light','dark','system'].indexOf(s)>=0)t=s}catch(e){}document.documentElement.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):t})()`
                }
            ]
        }
    },
    css: ['~/assets/scss/main.scss'],
    components: [{ path: '~/components', pathPrefix: false }],
    typescript: { strict: true },
    nitro: { prerender: { routes, crawlLinks: true, failOnError: true } },
    hooks: {
        'nitro:config'(config) {
            config.prerender ||= {}
            config.prerender.routes = [...new Set([...(config.prerender.routes || []), ...routes])]
        }
    }
})
