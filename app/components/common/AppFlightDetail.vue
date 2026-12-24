<template>
    <section class="section flight-detail">
        <NuxtLink :to="link('/flights/')"><ArrowLeft aria-hidden="true" /> {{ t('flights') }}</NuxtLink>
        <div class="section__heading">
            <span>{{ flight.airline }}{{ flight.number }}</span
            ><time :datetime="flight.date">{{ date(flight.date) }}</time>
        </div>
        <h1 class="flight-detail__route">
            {{ flight.departure.airport }}<span><ArrowRight aria-hidden="true" /><span class="sr-only">→</span></span
            >{{ flight.arrival.airport }}
        </h1>
        <p>
            {{ airportName(flight.departure.airport) }} <ArrowRight aria-hidden="true" /><span class="sr-only">→</span>
            {{ airportName(flight.arrival.airport) }}
        </p>
        <AppAtlas :flights="[flight]" />
        <dl class="details">
            <div v-for="endpoint in ['departure', 'arrival'] as const" :key="endpoint">
                <dt>{{ t(endpoint) }}</dt>
                <dd>{{ flight[endpoint].airport }}</dd>
                <dt>{{ t('actual') }} / {{ t('local') }}</dt>
                <dd>{{ formatTime(flight[endpoint].actualAt, airports[flight[endpoint].airport]?.timeZone) }}</dd>
                <dt>{{ t('korea') }}</dt>
                <dd>{{ formatTime(flight[endpoint].actualAt, 'Asia/Seoul') }}</dd>
                <dt>{{ t('scheduled') }}</dt>
                <dd>{{ formatTime(flight[endpoint].scheduledAt, airports[flight[endpoint].airport]?.timeZone) }}</dd>
            </div>
            <div>
                <dt>{{ t('aircraft') }}</dt>
                <dd>{{ flight.aircraft.type || t('missing') }}</dd>
                <dd>{{ flight.aircraft.registration || t('missing') }}</dd>
                <dt>{{ english ? 'Seat / cabin' : '좌석과 등급' }}</dt>
                <dd>{{ flight.seat || t('missing') }} / {{ flight.cabin ? cabinName(flight.cabin) : t('missing') }}</dd>
                <dt>{{ t('duration') }}</dt>
                <dd>{{ duration(flight) === null ? t('missing') : `${duration(flight)} min` }}</dd>
                <dt>
                    {{
                        flight.distanceSource === 'actual' ? (english ? 'Actual distance' : '실제 거리') : t('distance')
                    }}
                </dt>
                <dd>{{ Math.round(flightKm(flight, airports) || 0).toLocaleString() }} km</dd>
            </div>
        </dl>
        <button @click="share">{{ t('share') }}</button>
        <p role="status">{{ message }}</p>
        <section v-if="linkedTrips.length">
            <h2>{{ t('journeys') }}</h2>
            <NuxtLink v-for="trip in linkedTrips" :key="trip.id" :to="link(`/journeys/${trip.id}/`)"
                >{{ trip.title }} <ArrowUpRight aria-hidden="true"
            /></NuxtLink>
        </section>
        <section v-if="sameAircraft.length">
            <h2>{{ english ? 'The same aircraft' : '같은 기체의 기록' }}</h2>
            <AppFlightList :flights="sameAircraft" />
        </section>
        <section v-if="sameRoute.length">
            <h2>{{ english ? 'The same route' : '같은 노선의 기록' }}</h2>
            <AppFlightList :flights="sameRoute" />
        </section>
    </section>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@lucide/vue'
import type { Flight } from '~/types/archive'
import { duration, flightKm } from '~/utils/statistics'
const props = defineProps<{ flight: Flight }>(),
    { flights, trips, airports } = useArchive(),
    { t, english, link, airportName, cabinName } = useLanguage()
const linkedTrips = computed(() => trips.filter((t) => t.flights.includes(props.flight.id)))
const sameAircraft = computed(() =>
    flights.filter(
        (f) =>
            f.id !== props.flight.id &&
            f.aircraft.registration &&
            f.aircraft.registration === props.flight.aircraft.registration
    )
)
const sameRoute = computed(() =>
    flights.filter(
        (f) =>
            f.id !== props.flight.id &&
            f.departure.airport === props.flight.departure.airport &&
            f.arrival.airport === props.flight.arrival.airport
    )
)
const date = (value: string) =>
    new Intl.DateTimeFormat(english.value ? 'en-GB' : 'ko-KR', { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(value + 'T00:00:00Z')
    )
const formatTime = (value: string | null, zone?: string) =>
    value
        ? new Intl.DateTimeFormat(english.value ? 'en-GB' : 'ko-KR', {
              timeZone: zone || 'UTC',
              dateStyle: 'medium',
              timeStyle: 'short'
          }).format(new Date(value))
        : t('missing')
const message = ref('')
async function share() {
    try {
        await navigator.clipboard.writeText(location.href)
        message.value = t('copied')
    } catch {
        message.value = location.href
    }
}
</script>
