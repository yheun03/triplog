<template>
    <article class="journal">
        <header class="journal-cover">
            <AppPhoto v-if="cover" :image="cover" priority sizes="100vw" />
            <div class="journal-cover__text">
                <NuxtLink :to="link('/journeys/')">← {{ t('journeys') }}</NuxtLink>
                <p>{{ trip.countries.join(' / ') }}</p>
                <h1>{{ trip.englishName || trip.title }}</h1>
                <p v-if="trip.nativeName">{{ trip.nativeName }}</p>
                <h2 v-if="trip.englishName">{{ trip.title }}</h2>
                <p>{{ trip.startDate }} — {{ trip.endDate }}</p>
                <p v-if="trip.places?.[0]">
                    {{ trip.places[0].lat.toFixed(2) }}°, {{ trip.places[0].lng.toFixed(2) }}°
                </p>
            </div>
        </header>
        <div class="section">
            <p class="journal__intro">{{ trip.description }}</p>
            <p v-if="english" class="caption">{{ english ? 'Journal text is shown in its original language.' : '' }}</p>
            <dl class="details">
                <div v-for="item in overview" :key="item.label">
                    <dt>{{ item.label }}</dt>
                    <dd>{{ item.value }}</dd>
                </div>
            </dl>
            <nav class="journal__days" :aria-label="english ? 'Journey days' : '여행 일자'">
                <a
                    v-for="(day, i) in trip.days"
                    :key="day.id"
                    :href="`#${day.id}`"
                    :aria-current="currentDay === day.id ? 'step' : undefined"
                    >Day {{ i + 1 }}</a
                >
            </nav>
            <button class="journal__map-toggle" :aria-expanded="mobileMap" @click="mobileMap = !mobileMap">
                {{ english ? 'Toggle map' : '지도 보기 전환' }}
            </button>
            <div class="journal__layout">
                <aside :class="{ 'journal__map--open': mobileMap }">
                    <AppAtlas
                        :flights="relatedFlights"
                        :places="orderedPlaces"
                        :show-routes="false"
                        detailed
                        :focus="focus"
                        :follow="follow"
                        connect-places
                        @manual="follow = false"
                        @place="jumpToPlace"
                    />
                    <p aria-live="polite">{{ currentPlace?.name || currentDay }}</p>
                    <button v-if="!follow" @click="follow = true">
                        {{ english ? 'Follow journal again' : '여행기 따라가기' }}
                    </button>
                    <p class="caption">
                        {{
                            english
                                ? 'Verified public places and city reference points, connected in journal order. These are not road routes.'
                                : '좌표를 확인한 공개 장소와 도시 기준점을 여행기 순서로 연결합니다. 실제 도로 경로는 아닙니다.'
                        }}
                    </p>
                </aside>
                <div>
                    <section
                        v-for="day in trip.days"
                        :id="day.id"
                        :key="day.id"
                        :ref="
                            (el) => {
                                if (el) elements.set(day.id, el as Element)
                            }
                        "
                        class="journal__day"
                    >
                        <time v-if="day.date">{{ day.date }}</time><!-- eslint-disable-next-line vue/no-v-html -->
                        <div class="prose" v-html="day.html" />
                        <AppContentBlocks
                            v-if="day.blocks?.length"
                            :blocks="day.blocks"
                            :photo-records="tripPhotos"
                            :places="trip.places || []"
                        />
                        <ol v-if="trip.places?.some((p) => p.day === day.id)" class="journal__places">
                            <li v-for="p in trip.places.filter((p) => p.day === day.id)" :key="p.id">
                                <button @click="selectPlace(p.id)">
                                    {{ p.name }}
                                </button>
                            </li>
                        </ol>
                    </section>
                </div>
            </div>
            <AppGallery v-if="tripPhotos.length" :photos="tripPhotos" /><AppFlightList :flights="relatedFlights" />
            <section v-if="trip.epilogue" class="journal__epilogue">
                <h2>{{ english ? 'After the journey' : '여행을 마치며' }}</h2>
                <p>{{ trip.epilogue }}</p>
            </section>
            <a v-if="trip.blog" :href="trip.blog" rel="noopener noreferrer"
                >{{ english ? 'Original journal' : '여행기 원문' }} ↗</a
            >
            <nav class="journal__adjacent" :aria-label="english ? 'More journeys' : '다른 여행'">
                <NuxtLink v-if="previous" :to="link(`/journeys/${previous.id}/`)">← {{ previous.title }}</NuxtLink
                ><NuxtLink v-if="next" :to="link(`/journeys/${next.id}/`)">{{ next.title }} →</NuxtLink>
            </nav>
            <section v-if="related.length">
                <h2>{{ english ? 'Related journeys' : '함께 볼 여행' }}</h2>
                <NuxtLink v-for="item in related" :key="item.id" :to="link(`/journeys/${item.id}/`)"
                    >{{ item.title }} ↗</NuxtLink
                >
            </section>
        </div>
    </article>
</template>
<script setup lang="ts">
import type { Trip } from '~/types/archive'
import { days, offsetAt, flightKm } from '~/utils/statistics'
const props = defineProps<{ trip: Trip }>(),
    { flights, photos, trips, airports } = useArchive(),
    { t, link, english } = useLanguage()
const tripPhotos = computed(() => props.trip.photos || photos.filter((p) => p.tripId === props.trip.id)),
    cover = computed(
        () =>
            tripPhotos.value.find((p) => p.id === props.trip.cover || p.src === props.trip.cover) ||
            tripPhotos.value.find((p) => p.featured)
    )
const relatedFlights = computed(() => flights.filter((f) => props.trip.flights.includes(f.id)))
const overview = computed(() =>
    [
        {
            label: english.value ? 'Duration' : '여행 기간',
            value: `${days(props.trip.startDate, props.trip.endDate)} ${english.value ? 'days' : '일'}`
        },
        { label: english.value ? 'Cities' : '방문 도시', value: props.trip.cities.join(', ') },
        { label: english.value ? 'Companion' : '동행', value: props.trip.companion },
        { label: english.value ? 'Currency' : '통화', value: props.trip.currency },
        {
            label: english.value ? 'Time zone at travel date' : '여행일 시간대',
            value: props.trip.timeZone
                ? `${props.trip.timeZone} ${offsetAt(props.trip.timeZone, props.trip.startDate)} / KST GMT+09:00`
                : undefined
        },
        { label: t('flightsCount'), value: String(relatedFlights.value.length) },
        { label: t('photosCount'), value: String(tripPhotos.value.length) },
        {
            label: t('distance'),
            value: `${Math.round(relatedFlights.value.reduce((sum, f) => sum + (flightKm(f, airports) || 0), 0)).toLocaleString()} km`
        }
    ].filter((v) => v.value)
)
const elements = new Map<string, Element>(),
    currentDay = ref(props.trip.days[0]?.id || ''),
    selectedPlace = ref(''),
    follow = ref(true),
    mobileMap = ref(false)
const currentPlace = computed(
    () =>
        props.trip.places?.find((p) => p.id === selectedPlace.value) ||
        props.trip.places?.find((p) => p.day === currentDay.value)
)
const focus = computed(() =>
    currentPlace.value
        ? { lat: currentPlace.value.lat, lng: currentPlace.value.lng, id: currentPlace.value.id }
        : undefined
)
const orderedPlaces = computed(() =>
    [...(props.trip.places || [])].sort(
        (a, b) =>
            props.trip.days.findIndex((d) => d.id === a.day) - props.trip.days.findIndex((d) => d.id === b.day) ||
            a.order - b.order
    )
)
const sorted = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    position = sorted.findIndex((t) => t.id === props.trip.id),
    previous = sorted[position - 1],
    next = sorted[position + 1]
const related = trips
    .filter(
        (t) =>
            t.id !== props.trip.id &&
            (t.countries.some((c) => props.trip.countries.includes(c)) || (t.season && t.season === props.trip.season))
    )
    .slice(0, 3)
let observer: IntersectionObserver | undefined
function selectPlace(id: string) {
    selectedPlace.value = id
    follow.value = true
    mobileMap.value = true
}
function jumpToPlace(id: string) {
    const p = props.trip.places?.find((p) => p.id === id)
    if (p)
        elements
            .get(p.day)
            ?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' })
}
onMounted(() => {
    observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries)
                if (entry.isIntersecting) {
                    currentDay.value = entry.target.id
                    selectedPlace.value = ''
                }
        },
        { rootMargin: '-15% 0px -55% 0px' }
    )
    elements.forEach((el) => observer?.observe(el))
})
onBeforeUnmount(() => observer?.disconnect())
</script>
