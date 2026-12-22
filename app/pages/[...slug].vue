<template>
    <div>
        <template v-if="section === 'home'">
            <section class="hero">
                <div class="hero__eyebrow"><span>INTERACTIVE TRAVEL ARCHIVE</span><span>BY YOUNGHWAN EUN</span></div>
                <h1>
                    {{ english ? "Places I've been," : '지나온 도시,' }}<br />{{
                        english ? "moments I've kept." : '머물렀던 순간들.'
                    }}<span class="dot">.</span>
                </h1>
                <div class="hero__bottom">
                    <p>
                        {{
                            english
                                ? 'A personal archive of journeys, flights, and the moments collected along the way.'
                                : '여행하며 마주한 풍경과 사람, 그리고 그곳으로 향했던 비행의 기록을 담았습니다.'
                        }}
                    </p>
                    <NuxtLink :to="link('/atlas/')">{{ t('viewAtlas') }} ↗</NuxtLink>
                </div>
                <div class="hero__map">
                    <NuxtLink :to="link('/atlas/')" :aria-label="t('viewAtlas')"
                        ><img
                            class="hero__preview"
                            :src="'/triplog/maps/preview.svg'"
                            :alt="
                                english
                                    ? 'World map with recorded airports'
                                    : '공개 항공 기록의 이용 공항을 표시한 세계지도'
                            "
                            width="1200"
                            height="600"
                            fetchpriority="high" /></NuxtLink
                    ><span class="hero__map-label">THE WORLD, CONNECTED BY MEMORIES</span>
                </div>
            </section>
            <section class="section stats">
                <div v-for="item in statItems" :key="item.label">
                    <strong>{{ item.value }}</strong><span>{{ item.label }}</span>
                </div>
            </section>
            <section class="section">
                <div class="section__heading">
                    <span>01 / {{ t('journeys') }}</span
                    ><NuxtLink :to="link('/journeys/')">{{ t('all') }} ↗</NuxtLink>
                </div>
                <h2>{{ english ? 'Collected along the way.' : '여행의 장면을 모아.' }}</h2>
                <AppEmpty v-if="!trips.length" />
                <div v-else class="journey-grid">
                    <NuxtLink v-for="journey in trips" :key="journey.id" :to="link(`/journeys/${journey.id}/`)">{{
                        journey.title
                    }}</NuxtLink>
                </div>
            </section>
            <section class="section">
                <div class="section__heading">
                    <span>02 / {{ t('flights') }}</span
                    ><NuxtLink :to="link('/flights/')">{{ t('all') }} ↗</NuxtLink>
                </div>
                <h2>{{ english ? 'Every flight, a new chapter.' : '또 하나의 여행을 향해.' }}</h2>
                <AppFlightList :flights="[...flights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)" />
            </section>
        </template>
        <AppJourneyDetail v-else-if="trip" :trip="trip" />
        <template v-else-if="flight">
            <section class="section flight-detail">
                <NuxtLink :to="link('/flights/')">← {{ t('flights') }}</NuxtLink>
                <div class="section__heading">
                    <span>{{ flight.airline }}{{ flight.number }}</span
                    ><time>{{ flight.date }}</time>
                </div>
                <h1 class="flight-detail__route">
                    {{ flight.departure.airport }}<span>→</span>{{ flight.arrival.airport }}
                </h1>
                <p>
                    {{ airports[flight.departure.airport]?.fullName }} →
                    {{ airports[flight.arrival.airport]?.fullName }}
                </p>
                <AppAtlas :flights="[flight]" />
                <dl class="details">
                    <div v-for="endpoint in ['departure', 'arrival'] as const" :key="endpoint">
                        <dt>{{ t(endpoint) }}</dt>
                        <dd>{{ flight[endpoint].airport }}</dd>
                        <dt>{{ t('actual') }} / {{ t('local') }}</dt>
                        <dd>
                            {{ formatTime(flight[endpoint].actualAt, airports[flight[endpoint].airport]?.timeZone) }}
                        </dd>
                        <dt>{{ t('korea') }}</dt>
                        <dd>{{ formatTime(flight[endpoint].actualAt, 'Asia/Seoul') }}</dd>
                        <dt>{{ t('scheduled') }}</dt>
                        <dd>
                            {{ formatTime(flight[endpoint].scheduledAt, airports[flight[endpoint].airport]?.timeZone) }}
                        </dd>
                    </div>
                    <div>
                        <dt>{{ t('aircraft') }}</dt>
                        <dd>{{ flight.aircraft.type || t('missing') }}</dd>
                        <dd>{{ flight.aircraft.registration || t('missing') }}</dd>
                        <dt>{{ t('duration') }}</dt>
                        <dd>{{ duration(flight) === null ? t('missing') : `${duration(flight)} min` }}</dd>
                        <dt>{{ t('distance') }}</dt>
                        <dd>{{ flightDistance(flight).toLocaleString() }} km</dd>
                    </div>
                </dl>
                <button class="text-button" @click="share">{{ t('share') }}</button>
                <p role="status">{{ message }}</p>
                <AppFlightList
                    :flights="
                        flights.filter(
                            (f) =>
                                f.id !== flight?.id &&
                                f.aircraft.registration &&
                                f.aircraft.registration === flight?.aircraft.registration
                        )
                    "
                />
            </section>
        </template>
        <template v-else>
            <section class="page-heading">
                <div class="section__heading">
                    <span>{{ sectionNumber }} / PERSONAL ARCHIVE</span><span>TRIPLOG.</span>
                </div>
                <h1>{{ sectionTitle }}<span class="dot">.</span></h1>
                <p>{{ descriptions[section] }}</p>
            </section>
            <section v-if="section === 'flights' || section === 'atlas'" class="section section--compact">
                <div class="filters">
                    <label
                        >{{ t('search')
                        }}<input
                            v-model="query"
                            :disabled="!ready"
                            type="search"
                            :placeholder="english ? 'Flight, airport, aircraft…' : '편명, 공항, 기체 검색'" /></label
                    ><label
                        >{{ t('year')
                        }}<select v-model="year" :disabled="!ready">
                            <option value="">{{ t('all') }}</option>
                            <option v-for="y in years" :key="y">{{ y }}</option>
                        </select></label
                    ><label
                        >{{ t('airline')
                        }}<select v-model="airline" :disabled="!ready">
                            <option value="">{{ t('all') }}</option>
                            <option v-for="a in airlines" :key="a">{{ a }}</option>
                        </select></label
                    ><button @click="reset">{{ t('reset') }}</button>
                </div>
                <div v-if="section !== 'atlas'" class="stats">
                    <div>
                        <strong>{{ filteredStats.flights }}</strong><span>{{ t('flightsCount') }}</span>
                    </div>
                    <div>
                        <strong>{{ Math.round(filteredStats.km).toLocaleString() }}</strong><span
                            >{{ t('distance') }} / km</span
                        >
                    </div>
                    <div>
                        <strong>{{ Math.round(filteredStats.minutes / 60).toLocaleString() }}</strong><span
                            >{{ t('duration') }} / h</span
                        >
                    </div>
                    <div>
                        <strong>{{ filteredStats.aircraft }}</strong><span>{{ t('aircraftCount') }}</span>
                    </div>
                </div>
                <AppAtlas v-if="section === 'atlas'" :flights="filtered" @select="openFlight" />
                <p class="caption" aria-live="polite">{{ filtered.length }} {{ t('record') }}</p>
                <AppFlightList :flights="filtered" /><AppEmpty v-if="!filtered.length" />
                <template v-if="section === 'flights'"
                    ><h2 class="collection-title">{{ t('collection') }}</h2>
                    <div class="aircraft-grid">
                        <article v-for="a in collection" :key="a.registration">
                            <span>{{ a.type }}</span>
                            <h3>{{ a.registration }}</h3>
                            <p>{{ a.first }} → {{ a.last }}</p>
                            <strong>{{ a.count }} {{ t('flightsCount') }}</strong>
                        </article>
                    </div>
                    <p class="caption">
                        {{ t('source') }}: <a href="https://github.com/yheun03/clone-flighty">Clone Flighty</a> /
                        2026-10-22
                    </p></template
                >
            </section>
            <section v-else-if="section === 'wrapped'" class="section">
                <AppWrapped :selected-year="parts[1]" />
            </section>
            <section v-else-if="section === 'passport'" class="section"><AppPassport /></section>
            <section v-else class="section section--compact">
                <div v-if="section === 'journeys'" class="filters">
                    <label>{{ t('search') }}<input v-model="query" :disabled="!ready" type="search" /></label
                    ><button v-for="v in views" :key="v" :aria-pressed="view === v" @click="view = v">
                        {{ t(v) }}
                    </button>
                </div>
                <AppGallery v-if="section === 'gallery' && photos.length" :photos="photos" /><AppEmpty
                    v-else-if="section !== 'journeys' || !trips.length"
                />
                <div v-else :class="`journey-${view}`">
                    <NuxtLink
                        v-for="journey in trips.filter((t) => t.title.includes(query))"
                        :key="journey.id"
                        :to="link(`/journeys/${journey.id}/`)"
                        >{{ journey.title }} / {{ journey.startDate }}</NuxtLink
                    >
                </div>
            </section>
        </template>
    </div>
</template>
<script setup lang="ts">
import { distance, duration, statistics } from '~/utils/statistics'
import type { Flight } from '~/types/archive'
const { t, english, link } = useLanguage()
const ready = ref(false)
onMounted(() => {
    ready.value = true
})
const route = useRoute(),
    router = useRouter()
const { flights, trips, photos, airports, stats } = useArchive()
const parts = computed(() =>
    route.path
        .replace(/^\/en(?=\/|$)/, '')
        .split('/')
        .filter(Boolean)
)
const section = computed(() => parts.value[0] || 'home')
const sections = ['home', 'atlas', 'journeys', 'flights', 'gallery', 'passport', 'wrapped', 'stories'] as const
const flight = computed(() =>
    section.value === 'flights' && parts.value[1] ? flights.find((f) => f.id === parts.value[1]) : undefined
)
const trip = computed(() => (section.value === 'journeys' ? trips.find((t) => t.id === parts.value[1]) : undefined))
if (
    !sections.includes(section.value as (typeof sections)[number]) ||
    (parts.value.length > 1 &&
        !flight.value &&
        !trip.value &&
        !(section.value === 'wrapped' && /^\d{4}$/.test(parts.value[1] || '')))
)
    throw createError({ statusCode: 404, statusMessage: 'Record not found' })
const sectionTitle = computed(() => t(section.value as (typeof sections)[number]))
const sectionNumber = computed(() =>
    String(sections.indexOf(section.value as (typeof sections)[number]) + 1).padStart(2, '0')
)
const descriptions = computed<Record<string, string>>(() =>
    english.value
        ? {
              atlas: 'An atlas of flights and the places between.',
              journeys: 'Journals from the places I have been.',
              flights: 'A personal history, one flight at a time.',
              gallery: 'Photographs collected along the way.',
              passport: 'Countries and cities from verified travel journals.',
              wrapped: 'A year of travel, in perspective.',
              stories: 'Memories beyond the itinerary.'
          }
        : {
              atlas: '지나온 하늘과 도시를 지도 위에서 탐색합니다.',
              journeys: '직접 걸었던 도시의 이야기를 기록합니다.',
              flights: '여행의 시작과 끝, 하늘에서 쌓아온 기록.',
              gallery: '오래 간직하고 싶은 여행의 장면들.',
              passport: '확인된 여행 기록으로 채워가는 나의 여권.',
              wrapped: '한 해의 여행과 비행을 돌아봅니다.',
              stories: '여정 너머에 남아 있는 이야기.'
          }
)
const statItems = computed(() => [
    { value: stats.trips, label: t('tripsCount') },
    { value: stats.countries, label: t('countriesCount') },
    { value: stats.cities, label: t('citiesCount') },
    { value: stats.flights, label: t('flightsCount') }
])
const query = ref(String(route.query.q || '')),
    year = ref(String(route.query.year || '')),
    airline = ref(String(route.query.airline || ''))
const views = ['grid', 'list', 'timeline'] as const
const view = ref<(typeof views)[number]>('grid')
const years = [...new Set(flights.map((f) => f.date.slice(0, 4)))].sort().reverse()
const airlines = [...new Set(flights.map((f) => f.airline))].sort()
const filtered = computed(() =>
    flights
        .filter(
            (f) =>
                (!year.value || f.date.startsWith(year.value)) &&
                (!airline.value || f.airline === airline.value) &&
                `${f.airline}${f.number} ${f.departure.airport} ${f.arrival.airport} ${f.aircraft.registration} ${f.aircraft.type}`
                    .toLowerCase()
                    .includes(query.value.toLowerCase())
        )
        .sort((a, b) => b.date.localeCompare(a.date))
)
const filteredStats = computed(() => statistics(filtered.value, trips, airports))
watch([query, year, airline], () =>
    router.replace({
        query: { q: query.value || undefined, year: year.value || undefined, airline: airline.value || undefined }
    })
)
function reset() {
    query.value = ''
    year.value = ''
    airline.value = ''
}
const collection = computed(() =>
    [...new Set(filtered.value.map((f) => f.aircraft.registration).filter(Boolean))].map((registration) => {
        const records = filtered.value
            .filter((f) => f.aircraft.registration === registration)
            .sort((a, b) => a.date.localeCompare(b.date))
        return {
            registration: registration!,
            type: records[0]!.aircraft.type,
            first: records[0]!.date,
            last: records.at(-1)!.date,
            count: records.length
        }
    })
)
function flightDistance(f: Flight) {
    const a = airports[f.departure.airport],
        b = airports[f.arrival.airport]
    return a && b ? Math.round(distance(a, b)) : 0
}
function formatTime(value: string | null, zone?: string) {
    return value
        ? new Intl.DateTimeFormat(english.value ? 'en-GB' : 'ko-KR', {
              timeZone: zone || 'UTC',
              dateStyle: 'medium',
              timeStyle: 'short'
          }).format(new Date(value))
        : t('missing')
}
function openFlight(id: string) {
    router.push(link(`/flights/${id}/`))
}
const message = ref('')
async function share() {
    try {
        await navigator.clipboard.writeText(location.href)
        message.value = t('copied')
    } catch {
        message.value = location.href
    }
}
const canonical = computed(() => `https://yheun03.github.io/triplog${route.path}`)
useSeoMeta({
    title: () => `${flight.value ? `${flight.value.airline}${flight.value.number}` : sectionTitle.value} | Triplog.`,
    description: () =>
        descriptions.value[section.value] ||
        (english.value
            ? 'A personal archive of journeys and flights.'
            : '여행과 비행의 순간을 기록하는 개인 아카이브.'),
    ogImage: 'https://yheun03.github.io/triplog/icons/og.png',
    twitterCard: 'summary_large_image'
})
useHead(() => ({
    link: [
        { rel: 'canonical', href: canonical.value },
        {
            rel: 'alternate',
            hreflang: 'ko',
            href: `https://yheun03.github.io/triplog${route.path.replace(/^\/en/, '')}`
        },
        {
            rel: 'alternate',
            hreflang: 'en',
            href: `https://yheun03.github.io/triplog/en${route.path.replace(/^\/en/, '')}`
        }
    ]
}))
</script>
