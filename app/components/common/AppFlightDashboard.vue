<template>
    <section class="flight-dashboard">
        <h2>{{ english ? 'Flights in numbers' : '숫자로 보는 비행 기록' }}</h2>
        <dl class="details">
            <div v-for="item in metrics" :key="item.label">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
            </div>
        </dl>
        <p class="caption">
            {{
                english
                    ? 'Actual duration is a partial sum of verified timestamps.'
                    : '실제 비행시간은 실제 시각이 확인된 구간의 부분 합계입니다.'
            }}
            {{ stats.timedFlights }} / {{ records.length }}
        </p>
        <div class="ranking-grid">
            <section v-for="group in rankings" :key="group.title">
                <h3>{{ group.title }}</h3>
                <ol>
                    <li v-for="item in group.items.slice(0, 5)" :key="item.name">
                        <span>{{ group.airlines ? airlineName(item.name) : item.name }}</span><strong>{{
                            item.count
                        }}</strong>
                    </li>
                </ol>
            </section>
        </div>
        <div class="view-switch">
            <button :aria-pressed="tab === 'aircraft'" @click="tab = 'aircraft'">{{ t('collection') }}</button><button
                :aria-pressed="tab === 'airlines'"
                @click="tab = 'airlines'"
            >
                {{ english ? 'Airline collection' : '항공사 컬렉션' }}
            </button>
        </div>
        <div class="aircraft-grid">
            <article v-for="item in collection.slice(0, collectionLimit)" :key="item.name">
                <span>{{ tab === 'aircraft' ? item.records[0]?.aircraft.type : item.name }}</span>
                <h3>{{ tab === 'airlines' ? airlineName(item.name) : item.name }}</h3>
                <p>{{ dates(item.records)[0] }} → {{ dates(item.records).at(-1) }}</p>
                <p>
                    {{ item.count }} {{ t('flightsCount') }} / {{ Math.round(km(item.records)).toLocaleString() }} km
                    {{ english ? 'estimated' : '추정' }}
                </p>
                <p>{{ time(item.records) }} min / {{ english ? 'Actual time subtotal' : '실제 시간 부분 합계' }}</p>
                <p v-if="tab === 'aircraft' && item.count > 1">
                    {{ english ? 'An aircraft we met again' : '다시 만난 항공기' }}
                </p>
                <details>
                    <summary>{{ english ? 'Flight and journey records' : '항공편과 여행 기록' }}</summary>
                    <NuxtLink v-for="f in item.records" :key="f.id" :to="link(`/flights/${f.id}/`)"
                        >{{ f.date }} / {{ f.departure.airport }} <ArrowRight aria-hidden="true" /><span class="sr-only"
                            >→</span
                        >
                        {{ f.arrival.airport }}</NuxtLink
                    ><NuxtLink
                        v-for="trip in trips.filter((t) =>
                            t.flights.some((id) => item.records.some((f) => f.id === id))
                        )"
                        :key="trip.id"
                        :to="link(`/journeys/${trip.id}/`)"
                        >{{ trip.title }}</NuxtLink
                    >
                </details>
            </article>
        </div>
        <button v-if="collectionLimit < collection.length" @click="collectionLimit += 12">
            {{ english ? 'Load more' : '더 보기' }} ({{ collectionLimit }} / {{ collection.length }})
        </button>
    </section>
</template>
<script setup lang="ts">
import { ArrowRight } from '@lucide/vue'
import type { Flight } from '~/types/archive'
import { statistics, ranking, duration, flightKm } from '~/utils/statistics'
const props = defineProps<{ flights: Flight[] }>(),
    { airports, trips } = useArchive(),
    { t, english, link, airlineName } = useLanguage()
const records = computed(() => props.flights.filter((f) => f.status === 'completed')),
    stats = computed(() => statistics(records.value, [], airports)),
    tab = ref('aircraft')
const km = (list: Flight[]) => list.reduce((sum, f) => sum + (flightKm(f, airports) || 0), 0)
const time = (list: Flight[]) => list.reduce((sum, f) => sum + (duration(f) || 0), 0)
const dates = (list: Flight[]) => list.map((f) => f.date).sort()
const durationRecords = computed(() =>
    records.value.filter((f) => duration(f) !== null).sort((a, b) => duration(a)! - duration(b)!)
)
const extremes = computed(() =>
    [
        { label: english.value ? 'Shortest recorded flight' : '가장 짧은 실제 비행', flight: durationRecords.value[0] },
        { label: english.value ? 'Longest recorded flight' : '가장 긴 실제 비행', flight: durationRecords.value.at(-1) }
    ].filter((v) => v.flight)
)
const metrics = computed(() => [
    { label: t('flightsCount'), value: records.value.length },
    { label: t('airline'), value: stats.value.airlines },
    {
        label: english.value ? 'Airports used' : '이용 공항',
        value: new Set(records.value.flatMap((f) => [f.departure.airport, f.arrival.airport])).size
    },
    {
        label: english.value ? 'Aircraft types' : '탑승 기종',
        value: new Set(records.value.map((f) => f.aircraft.type).filter(Boolean)).size
    },
    { label: t('aircraftCount'), value: stats.value.aircraft },
    { label: t('distance'), value: `${Math.round(stats.value.km).toLocaleString()} km` },
    {
        label: english.value ? 'Earth circumferences, estimated' : '지구 둘레 대비 추정',
        value: `${(stats.value.km / 40030.2).toFixed(2)}×`
    },
    { label: t('duration'), value: `${Math.floor(stats.value.minutes / 60)}h ${stats.value.minutes % 60}m` },
    ...extremes.value.map((v) => ({
        label: v.label,
        value: `${v.flight!.airline}${v.flight!.number} / ${duration(v.flight!)} min`
    }))
])
const rankings = computed(() => [
    { title: t('airline'), items: ranking(records.value, (f) => f.airline), airlines: true },
    {
        title: english.value ? 'Routes' : '노선',
        items: ranking(records.value, (f) => `${f.departure.airport} → ${f.arrival.airport}`)
    },
    { title: t('aircraft'), items: ranking(records.value, (f) => f.aircraft.type) },
    {
        title: english.value ? 'Registrations' : '등록번호',
        items: ranking(records.value, (f) => f.aircraft.registration)
    },
    {
        title: english.value ? 'Cabin classes' : '좌석 등급',
        items: ranking(records.value, (f) => f.cabin || t('missing'))
    },
    {
        title: english.value ? 'Verified seat positions' : '검증된 좌석 위치',
        items: ranking(records.value, (f) => (f.seatPositionSource ? f.seatPosition || t('missing') : t('missing')))
    }
])
const collectionLimit = ref(12)
watch([records, tab], () => (collectionLimit.value = 12))
const collection = computed(() =>
    ranking(records.value, (f) => (tab.value === 'aircraft' ? f.aircraft.registration : f.airline))
)
</script>
