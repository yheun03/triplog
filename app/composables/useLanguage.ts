import ko from '../../i18n/ko.json'
import en from '../../i18n/en.json'
export function useLanguage() {
    const route = useRoute()
    const english = computed(() => route.path.startsWith('/en'))
    const t = (key: keyof typeof ko) => (english.value ? en : ko)[key]
    const link = (path: string) => `${english.value ? '/en' : ''}${path}`
    return { english, t, link }
}
