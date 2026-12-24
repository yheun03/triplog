<template>
    <div class="flight-list">
        <NuxtLink v-for="f in flights" :key="f.id" :to="link(`/flights/${f.id}/`)" class="flight-row">
            <time :datetime="f.date">{{ f.date }}</time><span>{{ f.airline }}{{ f.number }}</span
            ><strong
                >{{ f.departure.airport }} <span><ArrowRight aria-hidden="true" /><span class="sr-only">→</span></span>
                {{ f.arrival.airport }}</strong
            ><span>{{ f.aircraft.type || t('missing') }}</span
            ><span>{{ f.aircraft.registration || '—' }}</span
            ><span aria-hidden="true"><ArrowUpRight aria-hidden="true" /></span>
        </NuxtLink>
    </div>
</template>
<script setup lang="ts">
import { ArrowRight, ArrowUpRight } from '@lucide/vue'
import type { Flight } from '~/types/archive'
defineProps<{ flights: Flight[] }>()
const { t, link } = useLanguage()
</script>
