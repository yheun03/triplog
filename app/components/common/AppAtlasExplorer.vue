<template>
    <div class="view-switch">
        <button v-for="item in modes" :key="item.key" :aria-pressed="mode === item.key" @click="mode = item.key">
            {{ item.label }}
        </button>
    </div>
    <div class="filters">
        <label v-for="field in fields" :key="field.key"
            >{{ field.label
            }}<select v-model="filters[field.key]">
                <option value="">{{ t('all') }}</option>
                <option v-for="value in options(field.key)" :key="value">{{ value }}</option>
            </select></label
        ><button @click="reset">{{ t('reset') }}</button>
    </div>
    <AppAtlas
        :flights="displayFlights"
        :focus="replayFocus"
        :places="points"
        :visited-countries="visited"
        :moving-point="frame?.point"
        :moving-bearing="frame?.bearing"
        @airport="selectedAirport = $event"
        @select="openFlight"
        @place="selectedPlace = $event"
        @country="selectedCountry = $event"
    />
    <aside v-if="selectedAirport" class="atlas-panel">
        <button @click="selectedAirport = ''">{{ t('close') }}</button>
        <h2>{{ selectedAirport }}</h2>
        <AppFlightList
            :flights="
                filteredFlights.filter(
                    (f) => f.departure.airport === selectedAirport || f.arrival.airport === selectedAirport
                )
            "
        />
    </aside>
    <div class="atlas-summary" aria-live="polite">
        <span>{{ matchedTrips.length }} {{ t('tripsCount') }}</span
        ><span>{{ filteredFlights.length }} {{ t('flightsCount') }}</span>
    </div>
    <aside v-if="selectedCountry || selectedPlace" class="atlas-panel">
        <button @click="closePanel">
            {{ t('close') }}
        </button>
        <h2>{{ place?.name || countryName(selectedCountry) }}</h2>
        <p>{{ selectedTrips.length }} {{ t('tripsCount') }}</p>
        <p v-if="selectedTrips.length">{{ selectedTrips[0]?.startDate }} → {{ selectedTrips.at(-1)?.endDate }}</p>
        <NuxtLink v-for="trip in selectedTrips" :key="trip.id" :to="link(`/journeys/${trip.id}/`)"
            >{{ trip.title }} <ArrowUpRight aria-hidden="true" /></NuxtLink
        ><AppPhoto v-if="selectedPhoto" :image="selectedPhoto" />
    </aside>
    <AppReplay v-if="mode === 'timeline'" :trips="matchedTrips" @frame="frame = $event" />
    <template v-else-if="mode === 'flights'"
        ><p class="caption">{{ t('noVisits') }}</p>
        <AppFlightList :flights="filteredFlights" /><AppEmpty v-if="!filteredFlights.length"
    /></template>
    <AppGallery v-else-if="mode === 'photos'" :photos="matchedPhotos" />
    <div v-else class="atlas-results">
        <AppEmpty v-if="!matchedTrips.length" /><NuxtLink
            v-for="trip in matchedTrips"
            :key="trip.id"
            :to="link(`/journeys/${trip.id}/`)"
            >{{ trip.title }} / {{ trip.startDate }} <ArrowUpRight aria-hidden="true"
        /></NuxtLink>
    </div>
</template>
<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import type { Photo } from '~/types/archive'
const { flights, trips, photos, airports } = useArchive(),
    { t, english, link } = useLanguage(),
    route = useRoute(),
    router = useRouter()
const modes = computed(() => [
    { key: 'countries', label: english.value ? 'Countries' : '국가' },
    { key: 'cities', label: english.value ? 'Cities' : '도시' },
    { key: 'flights', label: t('flights') },
    { key: 'photos', label: t('gallery') },
    { key: 'timeline', label: t('timeline') }
])
const mode = ref(String(route.query.mode || 'flights')),
    selectedCountry = ref(''),
    selectedPlace = ref('')
const filters = reactive<Record<string, string>>({
    year: String(route.query.year || ''),
    country: String(route.query.country || ''),
    city: String(route.query.city || ''),
    continent: String(route.query.continent || ''),
    airline: String(route.query.airline || ''),
    aircraft: String(route.query.aircraft || ''),
    type: String(route.query.type || '')
})
function options(key: string): string[] {
    const values =
        key === 'year'
            ? [...trips.map((t) => t.startDate.slice(0, 4)), ...flights.map((f) => f.date.slice(0, 4))]
            : key === 'airline'
              ? flights.map((f) => f.airline)
              : key === 'aircraft'
                ? flights.map((f) => f.aircraft.type || '')
                : key === 'country'
                  ? trips.flatMap((t) => t.countries)
                  : key === 'city'
                    ? trips.flatMap((t) => t.cities)
                    : trips.map((t) => String(t[key as 'continent' | 'type'] || ''))
    return [...new Set(values.filter(Boolean))].sort()
}
const fields = computed(() =>
    [
        { key: 'year', label: t('year') },
        { key: 'country', label: t('country') },
        { key: 'city', label: english.value ? 'City' : '도시' },
        { key: 'continent', label: english.value ? 'Continent' : '대륙' },
        { key: 'airline', label: t('airline') },
        { key: 'aircraft', label: t('aircraft') },
        { key: 'type', label: english.value ? 'Travel type' : '여행 유형' }
    ].filter((f) => options(f.key).length)
)
const tripMatches = computed(() =>
    trips.filter(
        (t) =>
            (!filters.year || t.startDate.startsWith(filters.year)) &&
            (!filters.country || t.countries.includes(filters.country)) &&
            (!filters.city || t.cities.includes(filters.city)) &&
            (!filters.continent || t.continent === filters.continent) &&
            (!filters.type || t.type === filters.type)
    )
)
const filteredFlights = computed(() =>
    flights.filter(
        (f) =>
            (!filters.year || f.date.startsWith(filters.year)) &&
            (!filters.airline || f.airline === filters.airline) &&
            (!filters.aircraft || f.aircraft.type === filters.aircraft) &&
            ((!filters.country && !filters.city && !filters.continent && !filters.type) ||
                tripMatches.value.some((t) => t.flights.includes(f.id)))
    )
)
const matchedTrips = computed(() =>
    tripMatches.value.filter(
        (t) =>
            (!filters.airline && !filters.aircraft) ||
            t.flights.some((id) => filteredFlights.value.some((f) => f.id === id))
    )
)
const visited = computed(() => [...new Set(matchedTrips.value.flatMap((t) => t.countries))])
const selectedAirport = ref('')
const allPhotos = ref<Photo[]>(photos)
watch(
    mode,
    async (value) => {
        if (value === 'photos') allPhotos.value = (await import('../../../data/photos.json')).default as Photo[]
    },
    { immediate: true }
)
const matchedPhotos = computed(() => allPhotos.value.filter((p) => matchedTrips.value.some((t) => t.id === p.tripId)))
const points = computed(() => {
    const values = matchedTrips.value.flatMap((t) => t.places || [])
    return mode.value === 'photos'
        ? values.filter((p) => matchedPhotos.value.some((photo) => photo.city === p.city))
        : values.filter((p, i, all) => i === all.findIndex((other) => other.city === p.city))
})
const place = computed(() => points.value.find((p) => p.id === selectedPlace.value))
const selectedTrips = computed(() =>
    matchedTrips.value
        .filter((t) =>
            place.value ? t.cities.includes(place.value.city) : t.countries.includes(selectedCountry.value)
        )
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
)
const selectedPhoto = computed(() => photos.find((p) => selectedTrips.value.some((t) => t.id === p.tripId)))
const frame = ref<{ tripId: string; flightId?: string; point?: [number, number]; bearing?: number; progress: number }>()
const replayFocus = ref<{ lat: number; lng: number; zoom: number; id: string }>()
const displayFlights = computed(() => {
    if (mode.value === 'flights') return filteredFlights.value
    if (mode.value !== 'timeline' || !frame.value) return []
    const sorted = [...matchedTrips.value].sort((a, b) => a.startDate.localeCompare(b.startDate))
    const at = sorted.findIndex((t) => t.id === frame.value?.tripId)
    const ids = new Set(sorted.slice(0, at + 1).flatMap((t) => t.flights))
    return filteredFlights.value.filter((f) => ids.has(f.id))
})
watch([() => frame.value?.tripId, () => frame.value?.flightId, () => (frame.value?.progress || 0) > 0.85], () => {
    const value = frame.value
    if (!value) return
    const flight = flights.find((f) => f.id === value.flightId)
    const airport = flight
        ? airports[value.progress > 0.85 ? flight.arrival.airport : flight.departure.airport]
        : undefined
    const place = matchedTrips.value.find((t) => t.id === value.tripId)?.places?.[0]
    if (airport)
        replayFocus.value = { lat: airport.lat, lng: airport.lng, zoom: value.progress > 0.85 ? 5 : 2, id: flight!.id }
    else if (place) replayFocus.value = { lat: place.lat, lng: place.lng, zoom: 8, id: place.id }
})
function countryName(code: string) {
    return code ? new Intl.DisplayNames([english.value ? 'en' : 'ko'], { type: 'region' }).of(code) : ''
}
function openFlight(id: string) {
    router.push(link(`/flights/${id}/`))
}
function closePanel() {
    selectedCountry.value = ''
    selectedPlace.value = ''
}
watch(
    () => route.query,
    (query) => {
        const requested = String(query.mode || 'flights')
        if (modes.value.some((m) => m.key === requested)) mode.value = requested
        for (const key of Object.keys(filters)) filters[key] = String(query[key] || '')
    },
    { immediate: true }
)
watch(matchedTrips, (list) => {
    if (!list.length) {
        frame.value = undefined
        replayFocus.value = undefined
    }
})
function reset() {
    selectedAirport.value = ''
    Object.keys(filters).forEach((k) => (filters[k] = ''))
    selectedCountry.value = ''
    selectedPlace.value = ''
}
watch([filters, mode], () =>
    router.replace({ query: { mode: mode.value, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) } })
)
</script>
