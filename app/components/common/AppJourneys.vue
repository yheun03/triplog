<template>
    <div v-if="trips.length" class="filters">
        <label>{{ t('search') }}<input v-model="query" :disabled="!ready" type="search" /></label
        ><label v-for="field in fields" :key="field.key"
            >{{ field.label
            }}<select v-model="filters[field.key]">
                <option value="">{{ t('all') }}</option>
                <option v-for="value in options(field.key)" :key="value">{{ value }}</option>
            </select></label
        ><label
            >{{ english ? 'Sort' : '정렬'
            }}<select v-model="sort">
                <option value="new">{{ english ? 'Newest' : '최신순' }}</option>
                <option value="old">{{ english ? 'Oldest' : '오래된순' }}</option>
                <option value="duration">{{ english ? 'Longest stay' : '여행 기간순' }}</option>
            </select></label
        ><button @click="reset">{{ t('reset') }}</button>
    </div>
    <div v-if="trips.length" class="view-switch">
        <button v-for="v in views" :key="v" :aria-pressed="view === v" @click="view = v">{{ t(v) }}</button><span
            aria-live="polite"
            >{{ filtered.length }} {{ t('tripsCount') }}</span
        >
    </div>
    <AppEmpty v-if="!filtered.length" />
    <nav v-if="view === 'timeline'" class="journal__days" :aria-label="t('year')">
        <a v-for="y in years" :key="y" :href="`#year-${y}`">{{ y }}</a>
    </nav>
    <div :class="`journey-${view}`">
        <template v-for="(journey, i) in visible" :key="journey.id"
            ><h2
                v-if="
                    view === 'timeline' &&
                    (!i || visible[i - 1]?.startDate.slice(0, 4) !== journey.startDate.slice(0, 4))
                "
                :id="`year-${journey.startDate.slice(0, 4)}`"
            >
                {{ journey.startDate.slice(0, 4) }}
            </h2>
            <NuxtLink
                :to="link(`/journeys/${journey.id}/`)"
                class="journey-entry"
                @mouseenter="preview(journey)"
                @focus="preview(journey)"
                ><AppPhoto v-if="cover(journey)" :image="cover(journey)!" />
                <div>
                    <span
                        >{{ String(i + 1).padStart(2, '0') }} /
                        {{ journey.countries.map(countryName).join(', ') }}</span
                    >
                    <component :is="view === 'timeline' ? 'h3' : 'h2'">{{ journey.title }}</component>
                    <p>{{ journey.cities.join(', ') }}</p>
                    <time>{{ journey.startDate }} — {{ journey.endDate }}</time>
                    <p>
                        {{ days(journey.startDate, journey.endDate) }} {{ english ? 'days' : '일' }} /
                        {{ journey.companion }} / {{ journey.season }}
                    </p>
                    <p v-if="journey.tags?.length">{{ journey.tags.join(' / ') }}</p>
                </div></NuxtLink
            ></template
        >
    </div>
    <img v-if="hoverImage && view === 'list'" class="journey-hover" :src="hoverImage" alt="" />
    <button v-if="visible.length < filtered.length" @click="limit += 24">
        {{ english ? 'Load more' : '더 보기' }}
    </button>
</template>
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useUiStore } from '~/store/ui'
import type { Trip } from '~/types/archive'
import { days } from '~/utils/statistics'
const { trips, photos } = useArchive(),
    { t, english, link, countryName } = useLanguage(),
    route = useRoute(),
    router = useRouter()
const ready = ref(false),
    query = ref(String(route.query.q || '')),
    sort = ref('new'),
    limit = ref(24),
    hoverImage = ref('')
const views = ['grid', 'list', 'timeline'] as const
const { journeyView: view } = storeToRefs(useUiStore())
const filters = reactive<Record<string, string>>({
    year: '',
    countries: '',
    cities: '',
    continent: '',
    season: '',
    companion: '',
    type: ''
})
const values = (trip: Trip, key: string): string[] =>
    key === 'year'
        ? [trip.startDate.slice(0, 4)]
        : Array.isArray(trip[key as keyof Trip])
          ? trip[key as 'countries']
          : [String(trip[key as keyof Trip] || '')]
const options = (key: string) => [...new Set(trips.flatMap((trip) => values(trip, key)).filter(Boolean))].sort()
const fields = computed(() =>
    [
        { key: 'year', label: t('year') },
        { key: 'countries', label: t('country') },
        { key: 'cities', label: english.value ? 'City' : '도시' },
        { key: 'continent', label: english.value ? 'Continent' : '대륙' },
        { key: 'season', label: english.value ? 'Season' : '계절' },
        { key: 'companion', label: english.value ? 'Companion' : '동행' },
        { key: 'type', label: english.value ? 'Travel type' : '여행 유형' }
    ].filter((f) => options(f.key).length)
)
const filtered = computed(() =>
    trips
        .filter(
            (trip) =>
                Object.entries(filters).every(([key, value]) => !value || values(trip, key).includes(value)) &&
                `${trip.title} ${trip.description} ${trip.cities.join(' ')} ${(trip.tags || []).join(' ')}`
                    .toLowerCase()
                    .includes(query.value.toLowerCase())
        )
        .sort((a, b) =>
            sort.value === 'duration'
                ? days(b.startDate, b.endDate) - days(a.startDate, a.endDate)
                : (sort.value === 'old' ? 1 : -1) * a.startDate.localeCompare(b.startDate)
        )
)
const years = computed(() => [...new Set(filtered.value.map((t) => t.startDate.slice(0, 4)))])
const visible = computed(() => filtered.value.slice(0, limit.value))
const cover = (trip: Trip) =>
    photos.find((p) => p.id === trip.cover || p.src === trip.cover) ||
    photos.find((p) => p.tripId === trip.id && p.featured)
let previewVersion = 0
async function preview(trip: Trip) {
    const src = cover(trip)?.src
    if (!src) return
    const version = ++previewVersion
    const image = new Image()
    image.src = `/triplog/${src}`
    try {
        await image.decode()
        if (version === previewVersion) hoverImage.value = image.src
    } catch {
        /* 사진 없이도 목록 탐색 유지 */
    }
}
function reset() {
    query.value = ''
    sort.value = 'new'
    Object.keys(filters).forEach((key) => (filters[key] = ''))
}
onMounted(() => {
    ready.value = true
    try {
        const saved = localStorage.getItem('ui:journey-view')
        if (views.includes(saved as (typeof views)[number])) view.value = saved as (typeof views)[number]
    } catch {
        /* 기본 보기 유지 */
    }
    for (const key of Object.keys(filters)) filters[key] = String(route.query[key] || '')
})
watch([filters, query, sort], () => {
    limit.value = 24
    router.replace({
        query: { q: query.value || undefined, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) }
    })
})
watch(view, (v) => {
    try {
        localStorage.setItem('ui:journey-view', v)
    } catch {
        /* 저장 실패 시 현재 보기 유지 */
    }
})
</script>
