<template>
    <a class="skip-link" href="#main">{{ t('skip') }}</a>
    <header class="header">
        <AppLogo />
        <button class="header__toggle" :aria-expanded="menu" aria-controls="navigation" @click="menu = !menu">
            {{ menu ? t('close') : t('menu') }}
        </button>
        <nav id="navigation" :class="{ 'is-open': menu }" :aria-label="t('menu')">
            <NuxtLink
                v-for="(item, i) in items"
                :key="item"
                :to="link(item === 'home' ? '/' : `/${item}/`)"
                @click="menu = false"
                ><span>{{ String(i + 1).padStart(2, '0') }}</span
                >{{ t(item) }}</NuxtLink
            >
        </nav>
        <div class="header__tools">
            <NuxtLink
                :to="english ? route.fullPath.replace(/^\/en/, '') || '/' : `/en${route.fullPath}`"
                :aria-label="english ? '한국어로 전환' : 'Switch to English'"
                >{{ english ? 'KO' : 'EN' }}</NuxtLink
            >
            <label
                ><span class="sr-only">{{ t('theme') }}</span
                ><select v-model="theme" @change="applyTheme">
                    <option v-for="v in themes" :key="v" :value="v">{{ t(v) }}</option>
                </select></label
            >
        </div>
    </header>
    <main id="main" tabindex="-1"><NuxtPage :page-key="(pageRoute) => pageRoute.path" /></main>
    <footer class="footer">
        <AppLogo />
        <p>Places I've been, moments I've kept.</p>
        <span>© {{ new Date().getFullYear() }} Younghwan Eun</span
        ><a href="https://github.com/yheun03/triplog">GitHub ↗</a
        ><a href="https://github.com/yheun03/triplog/blob/main/docs/sources.md">{{
            english ? 'Data and licenses' : '데이터와 라이선스'
        }}</a>
    </footer>
</template>
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useUiStore } from '~/store/ui'
const { english, t, link } = useLanguage()
const route = useRoute()
const { menu, theme } = storeToRefs(useUiStore())
const themes = ['light', 'dark', 'system'] as const
const items = ['home', 'atlas', 'journeys', 'flights', 'gallery', 'passport', 'wrapped', 'stories'] as const

let media: MediaQueryList | undefined
function applyTheme() {
    document.documentElement.dataset.theme =
        theme.value === 'system' ? (media?.matches ? 'dark' : 'light') : theme.value
    try {
        localStorage.setItem('ui:theme', theme.value)
    } catch {
        /* 저장소 없이도 테마 적용 */
    }
}
onMounted(() => {
    media = matchMedia('(prefers-color-scheme: dark)')
    try {
        const saved = localStorage.getItem('ui:theme')
        theme.value = themes.includes(saved as (typeof themes)[number]) ? saved! : 'system'
    } catch {
        /* 시스템 설정 유지 */
    }
    applyTheme()
    media.addEventListener('change', applyTheme)
})
onBeforeUnmount(() => media?.removeEventListener('change', applyTheme))
watch(
    () => route.path,
    () => {
        menu.value = false
    }
)
useHead(() => ({ htmlAttrs: { lang: english.value ? 'en' : 'ko' } }))
</script>
