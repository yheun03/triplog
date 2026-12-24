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
                :key="item.section"
                :to="link(`/${item.section}/`)"
                :class="{ 'is-active': item.sections.includes(section) }"
                :aria-current="item.sections.includes(section) ? 'location' : undefined"
                @click="menu = false"
                ><span>{{ String(i + 1).padStart(2, '0') }}</span
                >{{ t(item.label) }}</NuxtLink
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
    <nav v-if="activeItem?.children" class="section-nav" :aria-label="t(activeItem.label)">
        <NuxtLink
            v-for="child in activeItem.children"
            :key="child"
            :to="link(`/${child}/`)"
            :class="{ 'is-active': section === child }"
            :aria-current="
                section === child
                    ? route.path.replace(/\/$/, '') === link(`/${child}`)
                        ? 'page'
                        : 'location'
                    : undefined
            "
            >{{ t(child) }}</NuxtLink
        >
    </nav>
    <main id="main" tabindex="-1">
        <NuxtPage :page-key="(pageRoute) => pageRoute.path" />
    </main>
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
const items = [
    { section: 'atlas', label: 'atlas', sections: ['atlas'] },
    {
        section: 'journeys',
        label: 'journeys',
        sections: ['journeys', 'stories'],
        children: ['journeys', 'stories']
    },
    { section: 'flights', label: 'flights', sections: ['flights'] },
    {
        section: 'gallery',
        label: 'memories',
        sections: ['gallery', 'passport', 'wrapped'],
        children: ['gallery', 'passport', 'wrapped']
    }
] satisfies {
    section: string
    label: Parameters<typeof t>[0]
    sections: string[]
    children?: Parameters<typeof t>[0][]
}[]
const section = computed(() => route.path.replace(/^\/en(?=\/|$)/, '').split('/')[1] || 'home')
const activeItem = computed(() => items.find((item) => item.sections.includes(section.value)))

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
