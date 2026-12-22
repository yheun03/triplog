import ko from '../../i18n/ko.json'
import en from '../../i18n/en.json'
import localized from '../../i18n/entities.ko.json'
import airports from '../../data/airports.json'
import airlines from '../../data/airlines.json'
export function useLanguage() {
    const route = useRoute()
    const english = computed(() => route.path.startsWith('/en'))
    const t = (key: keyof typeof ko) => (english.value ? en : ko)[key]
    const link = (path: string) => `${english.value ? '/en' : ''}${path}`
    const lookup = (group: Record<string, string>, key: string, fallback: string) =>
        english.value ? fallback : group[key] || fallback
    const airportName = (code: string) =>
        lookup(localized.airports, code, (airports as Record<string, { fullName: string }>)[code]?.fullName || code)
    const airlineName = (code: string) =>
        lookup(localized.airlines, code, (airlines as Record<string, { name: string }>)[code]?.name || code)
    const countryName = (code: string) =>
        /^[A-Z]{2}$/.test(code)
            ? new Intl.DisplayNames([english.value ? 'en' : 'ko'], { type: 'region' }).of(code) || code
            : code
    const cabinName = (value: string) => lookup(localized.cabins, value, value)
    const categoryName = (value: string) => lookup(localized.categories, value, value)
    return { english, t, link, airportName, airlineName, countryName, cabinName, categoryName }
}
