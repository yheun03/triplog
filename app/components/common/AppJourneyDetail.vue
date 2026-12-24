<template>
    <article class="journal">
        <header class="journal-cover">
            <AppPhoto v-if="cover" :image="cover" priority sizes="100vw" />
            <div class="journal-cover__text">
                <NuxtLink :to="link('/journeys/')"><ArrowLeft aria-hidden="true" /> {{ t('journeys') }}</NuxtLink>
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
                        @mode="changeMapMode"
                        @place="jumpToPlace"
                    />
                    <p class="journal__location" aria-live="polite">
                        <span>{{
                            mapMode === 'replay'
                                ? english
                                    ? 'Full journey route'
                                    : '전체 여행 경로'
                                : english
                                  ? 'Reading now'
                                  : '현재 읽는 장소'
                        }}</span>
                        <strong v-if="mapMode === 'journal'">{{
                            currentPlace?.name.replace(/\s+(도착|출발)$/, '') || currentDay
                        }}</strong>
                    </p>
                    <p class="caption">
                        {{
                            english
                                ? 'Places marked in the blog and verified reference points, connected in source order. The line may differ from the actual journey.'
                                : '블로그에 표시된 장소와 확인된 지점을 원문 순서로 연결합니다. 실제 이동 경로와 다를 수 있습니다.'
                        }}
                    </p>
                </aside>
                <div ref="journalContent" class="journal__content">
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
                        <details v-if="trip.places?.some((p) => p.day === day.id)" class="journal__place-list">
                            <summary>
                                {{ english ? 'Places on the map' : '지도에 표시된 장소' }}
                                ({{ trip.places.filter((p) => p.day === day.id).length }})
                            </summary>
                            <ol class="journal__places">
                                <li v-for="p in trip.places.filter((p) => p.day === day.id)" :key="p.id">
                                    <button :data-place-id="p.id" @click="selectPlace(p.id)">
                                        {{ p.name }}
                                    </button>
                                </li>
                            </ol>
                        </details>
                    </section>
                </div>
            </div>
            <AppGallery v-if="tripPhotos.length" :photos="tripPhotos" /><AppFlightList :flights="relatedFlights" />
            <section v-if="trip.epilogue" class="journal__epilogue">
                <h2>{{ english ? 'After the journey' : '여행을 마치며' }}</h2>
                <p>{{ trip.epilogue }}</p>
            </section>
            <a v-if="trip.blog" :href="trip.blog" rel="noopener noreferrer"
                >{{ english ? 'Read the full story on the blog' : '자세한 여행기는 블로그에서 읽기' }}
                <ArrowUpRight aria-hidden="true"
            /></a>
            <nav class="journal__adjacent" :aria-label="english ? 'More journeys' : '다른 여행'">
                <NuxtLink v-if="previous" :to="link(`/journeys/${previous.id}/`)"
                    ><ArrowLeft aria-hidden="true" /> {{ previous.title }}</NuxtLink
                ><NuxtLink v-if="next" :to="link(`/journeys/${next.id}/`)"
                    >{{ next.title }} <ArrowRight aria-hidden="true"
                /></NuxtLink>
            </nav>
            <section v-if="related.length">
                <h2>{{ english ? 'Related journeys' : '함께 볼 여행' }}</h2>
                <NuxtLink v-for="item in related" :key="item.id" :to="link(`/journeys/${item.id}/`)"
                    >{{ item.title }} <ArrowUpRight aria-hidden="true"
                /></NuxtLink>
            </section>
        </div>
    </article>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@lucide/vue'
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
    mobileMap = ref(false),
    mapMode = ref<'journal' | 'replay'>('journal'),
    journalContent = ref<HTMLElement>()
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
let resizeObserver: ResizeObserver | undefined
let scrollFrame = 0
const placeAnchors: { element: HTMLElement; placeId: string; dayId: string }[] = []
function changeMapMode(mode: 'journal' | 'replay') {
    mapMode.value = mode
    follow.value = true
}
function selectPlace(id: string) {
    selectedPlace.value = id
    follow.value = true
    mobileMap.value = true
}
function jumpToPlace(id: string) {
    const place = props.trip.places?.find((p) => p.id === id)
    const target = placeAnchors.find((anchor) => anchor.placeId === id)?.element || elements.get(place?.day || '')
    selectPlace(id)
    if (target) {
        const list = target.closest('details')
        if (list) list.open = true
        window.scrollTo({
            top: scrollY + target.getBoundingClientRect().top - innerHeight * 0.35 + 2,
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        })
    }
}
function markPlaceAnchors() {
    // 요약 본문에 등장하는 장소명을 지도 지점과 연결합니다.
    for (const [dayId, section] of elements) {
        const prose = section.querySelector('.prose')
        const places = orderedPlaces.value.filter((place) => place.day === dayId)
        if (!prose || !places.length) continue
        const labels = places
            .map((place) => ({
                id: place.id,
                name: place.name
                    .replace(/\s*\(.*$/, '')
                    .replace(/\s+(도착|출발)$/, '')
                    .replace(/\s/g, '')
            }))
            .sort((a, b) => b.name.length - a.name.length)
        const pattern = labels
            .map(({ name }) =>
                Array.from(name)
                    .map((character) => character.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
                    .join('\\s*')
            )
            .join('|')
        const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT)
        const nodes: Text[] = []
        while (walker.nextNode()) nodes.push(walker.currentNode as Text)
        const occurrences = new Map<string, number>()
        for (const node of nodes) {
            if (node.parentElement?.closest('a, button, code, script, style')) continue
            const matches = [...node.data.matchAll(new RegExp(pattern, 'g'))]
            if (!matches.length) continue
            const fragment = document.createDocumentFragment()
            let offset = 0
            for (const match of matches) {
                const name = match[0].replace(/\s/g, '')
                const visits = labels.filter((label) => label.name === name)
                const occurrence = occurrences.get(name) || 0
                const place = visits[Math.min(occurrence, visits.length - 1)]
                if (!place) continue
                occurrences.set(name, occurrence + 1)
                fragment.append(document.createTextNode(node.data.slice(offset, match.index)))
                const anchor = document.createElement('span')
                anchor.className = 'journal__place-anchor'
                anchor.dataset.placeId = place.id
                anchor.textContent = match[0]
                fragment.append(anchor)
                placeAnchors.push({ element: anchor, placeId: place.id, dayId })
                offset = match.index + match[0].length
            }
            fragment.append(document.createTextNode(node.data.slice(offset)))
            node.replaceWith(fragment)
        }
        // 요약에 나오지 않는 지도 장소는 일차별 장소 목록으로 이동합니다.
        for (const button of section.querySelectorAll<HTMLElement>('.journal__places [data-place-id]')) {
            if (button.dataset.placeId) placeAnchors.push({ element: button, placeId: button.dataset.placeId, dayId })
        }
    }
}
function syncReadingPosition() {
    scrollFrame = 0
    const readingLine = innerHeight * 0.35
    let dayId = props.trip.days[0]?.id || ''
    for (const [id, element] of elements) {
        if (element.getBoundingClientRect().top > readingLine) break
        dayId = id
    }
    let active: (typeof placeAnchors)[number] | undefined
    for (const anchor of placeAnchors) {
        if (anchor.dayId !== dayId || !anchor.element.getClientRects().length) continue
        if (anchor.element.getBoundingClientRect().top > readingLine) break
        active = anchor
    }
    const placeId = active?.placeId || ''
    if (currentDay.value !== dayId || selectedPlace.value !== placeId) follow.value = true
    currentDay.value = dayId
    selectedPlace.value = placeId
    for (const anchor of placeAnchors) anchor.element.classList.toggle('is-current', anchor === active)
}
function queueReadingPosition() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(syncReadingPosition)
}
onMounted(() => {
    markPlaceAnchors()
    syncReadingPosition()
    window.addEventListener('scroll', queueReadingPosition, { passive: true })
    window.addEventListener('resize', queueReadingPosition)
    resizeObserver = new ResizeObserver(queueReadingPosition)
    if (journalContent.value) resizeObserver.observe(journalContent.value)
})
onBeforeUnmount(() => {
    cancelAnimationFrame(scrollFrame)
    window.removeEventListener('scroll', queueReadingPosition)
    window.removeEventListener('resize', queueReadingPosition)
    resizeObserver?.disconnect()
})
</script>
