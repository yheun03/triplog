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
                    <NuxtLink :to="link('/atlas/')">{{ t('viewAtlas') }} <ArrowUpRight aria-hidden="true" /></NuxtLink>
                </div>
                <AppHomeCover v-if="featuredCovers.length" :photos="featuredCovers" />
                <div v-else class="hero__map">
                    <NuxtLink :to="link('/atlas/')" :aria-label="t('viewAtlas')"
                        ><img
                            class="hero__preview"
                            :src="'/triplog/maps/preview-1440.webp'"
                            :srcset="'/triplog/maps/preview-768.webp 768w, /triplog/maps/preview-1440.webp 1440w'"
                            sizes="90vw"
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
                    ><NuxtLink :to="link('/journeys/')">{{ t('all') }} <ArrowUpRight aria-hidden="true" /></NuxtLink>
                </div>
                <h2>{{ english ? 'Collected along the way.' : '여행의 장면을 모아.' }}</h2>
                <AppEmpty v-if="!trips.length" />
                <div v-else class="journey-grid">
                    <NuxtLink
                        v-for="journey in recentTrips"
                        :key="journey.id"
                        :to="link(`/journeys/${journey.id}/`)"
                        class="journey-entry"
                    >
                        <AppPhoto
                            v-if="tripCover(journey)"
                            :image="tripCover(journey)!"
                            sizes="(max-width:767px) 90vw,50vw"
                        />
                        <h3>{{ journey.title }}</h3>
                        <p>{{ journey.cities.join(', ') }}</p>
                        <time>{{ journey.startDate }} — {{ journey.endDate }}</time>
                    </NuxtLink>
                </div>
            </section>
            <section class="section">
                <div class="section__heading">
                    <span>02 / {{ t('flights') }}</span
                    ><NuxtLink :to="link('/flights/')">{{ t('all') }} <ArrowUpRight aria-hidden="true" /></NuxtLink>
                </div>
                <h2>{{ english ? 'Every flight, a new chapter.' : '또 하나의 여행을 향해.' }}</h2>
                <AppFlightList :flights="[...flights].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)" />
            </section>
            <section v-if="photos.length" class="section">
                <h2>{{ t('gallery') }}</h2>
                <div class="home-photos">
                    <NuxtLink v-for="photo in photos.slice(0, 3)" :key="photo.id" :to="link('/gallery/')"
                        ><AppPhoto :image="photo"
                    /></NuxtLink>
                </div>
            </section>
            <section v-if="stories.length" class="section">
                <h2>{{ t('stories') }}</h2>
                <NuxtLink v-for="item in stories" :key="item.id" :to="link(`/stories/${item.id}/`)"
                    >{{ item.title }} <ArrowUpRight aria-hidden="true"
                /></NuxtLink>
            </section>
        </template>
        <AppJourneyDetail v-else-if="trip" :trip="detail || trip" />
        <section v-else-if="story" class="section"><AppStories :story="story" /></section>
        <AppFlightDetail v-else-if="flight" :flight="flight" />
        <template v-else>
            <section class="page-heading">
                <div class="section__heading">
                    <span>{{ sectionNumber }} / PERSONAL ARCHIVE</span><span>TRIPLOG.</span>
                </div>
                <h1>{{ sectionTitle }}<span class="dot">.</span></h1>
                <p>{{ descriptions[section] }}</p>
            </section>
            <section v-if="section === 'flights'" class="section section--compact">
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
                <div class="stats">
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
                <p class="caption">
                    {{ english ? 'Recorded actual time subtotal' : '실제 시각이 확인된 구간의 부분 합계' }}:
                    {{ filteredStats.timedFlights }} / {{ filteredStats.flights }}
                </p>
                <p class="caption" aria-live="polite">{{ filtered.length }} {{ t('record') }}</p>
                <AppFlightList :flights="filtered" /><AppEmpty v-if="!filtered.length" />
                <AppFlightDashboard :flights="filtered" />
            </section>
            <section v-else-if="section === 'wrapped'" class="section">
                <AppWrapped :selected-year="parts[1]" />
            </section>
            <section v-else-if="section === 'passport'" class="section"><AppPassport /></section>
            <section v-else class="section section--compact">
                <AppAtlasExplorer v-if="section === 'atlas'" />
                <AppJourneys v-else-if="section === 'journeys'" />
                <AppGallery v-else-if="section === 'gallery'" :photos="galleryPhotos || []" />
                <AppStories v-else-if="section === 'stories'" />
            </section>
        </template>
    </div>
</template>
<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import type { Trip, Photo } from '~/types/archive'
import { statistics } from '~/utils/statistics'
const { t, english, link } = useLanguage()
const ready = ref(false)
onMounted(() => {
    ready.value = true
})
const route = useRoute(),
    router = useRouter()
const { flights, trips, photos, stories, airports, stats } = useArchive()
const recentTrips = computed(() => [...trips].sort((a, b) => b.startDate.localeCompare(a.startDate)).slice(0, 4))
const tripCover = (trip: Trip) => photos.find((photo) => photo.id === trip.cover || photo.src === trip.cover)
const featuredCovers = computed(() => {
    const candidates = [...trips]
        .filter((t) => t.cover)
        .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || b.startDate.localeCompare(a.startDate))
    return candidates
        .slice(0, 4)
        .map((t) => photos.find((p) => p.id === t.cover || p.src === t.cover))
        .filter((p): p is Photo => !!p)
})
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
const detailLoaders = import.meta.glob<{ default: Trip }>('../../data/details/*.json')
const { data: detail } = await useAsyncData(
    () => `trip-detail-${trip.value?.id || 'none'}`,
    async () =>
        trip.value ? (await detailLoaders[`../../data/details/${trip.value.id}.json`]?.())?.default || null : null,
    { watch: [trip] }
)
const { data: galleryPhotos } = await useAsyncData(
    () => `gallery-photo-list-${section.value}`,
    async () => (section.value === 'gallery' ? ((await import('../../data/photos.json')).default as Photo[]) : []),
    { watch: [section] }
)
const story = computed(() => (section.value === 'stories' ? stories.find((s) => s.id === parts.value[1]) : undefined))
if (
    !sections.includes(section.value as (typeof sections)[number]) ||
    (parts.value.length > 1 &&
        !flight.value &&
        !trip.value &&
        !story.value &&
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
const canonical = computed(() => `https://yheun03.github.io/triplog${route.path}`)
useSeoMeta({
    title: () =>
        `${flight.value ? `${flight.value.airline}${flight.value.number}` : trip.value?.title || story.value?.title || sectionTitle.value} | Triplog.`,
    description: () =>
        trip.value?.description ||
        story.value?.description ||
        descriptions.value[section.value] ||
        (english.value
            ? 'A personal archive of journeys and flights.'
            : '여행과 비행의 순간을 기록하는 개인 아카이브.'),
    ogTitle: () => trip.value?.title || story.value?.title || `${sectionTitle.value} | Triplog.`,
    ogDescription: () =>
        trip.value?.description ||
        story.value?.description ||
        descriptions.value[section.value] ||
        'Interactive Travel Archive',
    ogUrl: () => canonical.value,
    ogLocale: () => (english.value ? 'en_US' : 'ko_KR'),
    ogType: () => (trip.value || story.value ? 'article' : 'website'),
    ogImage: () =>
        trip.value || story.value
            ? `https://yheun03.github.io/triplog/images/og/${trip.value?.id || story.value?.id}.png`
            : 'https://yheun03.github.io/triplog/icons/og.png',
    twitterCard: 'summary_large_image'
})
const schema = computed(() => {
    const base = 'https://yheun03.github.io/triplog/'
    const author = { '@type': 'Person', '@id': base + '#author', name: 'Younghwan Eun', alternateName: '은영환' }
    const title = trip.value?.title || story.value?.title || sectionTitle.value
    const picture = photos.find(
        (p) => p.id === (trip.value?.cover || story.value?.cover) || p.src === (trip.value?.cover || story.value?.cover)
    )
    const image = picture
        ? {
              '@type': 'ImageObject',
              '@id': base + picture.src,
              contentUrl: base + picture.src,
              caption: picture.alt,
              width: picture.width,
              height: picture.height
          }
        : undefined
    const page = {
        '@type': trip.value ? 'BlogPosting' : story.value ? 'Article' : flight.value ? 'WebPage' : 'CollectionPage',
        '@id': canonical.value,
        image: image ? { '@id': image['@id'] } : undefined,
        name: title,
        headline: title,
        url: canonical.value,
        inLanguage: trip.value || story.value ? 'ko' : english.value ? 'en' : 'ko',
        description: trip.value?.description || story.value?.description || descriptions.value[section.value],
        author: trip.value || story.value ? { '@id': base + '#author' } : undefined
    }
    const crumbs = {
        '@type': 'BreadcrumbList',
        itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Triplog.', item: base },
            {
                '@type': 'ListItem',
                position: 2,
                name: sectionTitle.value,
                item: base + (english.value ? 'en/' : '') + (section.value === 'home' ? '' : section.value + '/')
            },
            ...(trip.value || story.value || flight.value
                ? [{ '@type': 'ListItem', position: 3, name: title, item: canonical.value }]
                : [])
        ]
    }
    return {
        '@context': 'https://schema.org',
        '@graph': [
            author,
            ...(section.value === 'home' ? [{ '@type': 'WebSite', name: 'Triplog.', url: base }] : []),
            ...(image ? [image] : []),
            page,
            crumbs
        ]
    }
})
useHead(() => ({
    script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(schema.value).replace(/</g, '\\u003c') }],
    link: [
        { rel: 'canonical', href: canonical.value },
        {
            rel: 'alternate',
            hreflang: 'x-default',
            href: `https://yheun03.github.io/triplog${route.path.replace(/^\/en/, '')}`
        },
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
