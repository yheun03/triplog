export default defineNuxtPlugin((nuxtApp) => {
    let cleanup: (() => void) | undefined
    let version = 0
    nuxtApp.hook('page:start', () => {
        version++
        cleanup?.()
        cleanup = undefined
    })
    nuxtApp.hook('page:finish', async () => {
        const current = ++version
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
        if (current !== version) return
        gsap.registerPlugin(ScrollTrigger)
        const context = gsap.context(() => {
            document.querySelectorAll('.section h2, .journey-entry, .stamp-grid button').forEach((element) => {
                gsap.from(element, {
                    y: matchMedia('(max-width:767px)').matches ? 8 : 12,
                    opacity: 0.85,
                    duration: 0.45,
                    ease: 'power2.out',
                    scrollTrigger: { trigger: element, start: 'top 90%', once: true }
                })
            })
        })
        cleanup = () => context.revert()
    })
})
