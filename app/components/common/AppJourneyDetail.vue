<template>
    <article class="section journal">
        <NuxtLink :to="link('/journeys/')">← {{ t('journeys') }}</NuxtLink>
        <h1>{{ trip.title }}</h1>
        <p>{{ trip.startDate }} — {{ trip.endDate }} / {{ days(trip.startDate, trip.endDate) }} days</p>
        <p>{{ trip.description }}</p>
        <nav class="journal__days" aria-label="Days">
            <a v-for="(day, i) in trip.days" :key="day.id" :href="`#${day.id}`">Day {{ i + 1 }}</a>
        </nav>
        <div class="journal__layout">
            <aside>
                <AppAtlas :flights="relatedFlights" />
                <p>{{ currentDay }}</p>
            </aside>
            <div>
                <section
                    v-for="day in trip.days"
                    :id="day.id"
                    :key="day.id"
                    :ref="
                        (el) => {
                            if (el) elements.push(el as Element)
                        }
                    "
                    class="journal__day"
                >
                    <!-- MarkdownIt disables raw HTML and unsafe links during compilation. -->
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <div class="prose" v-html="day.html" />
                </section>
            </div>
        </div>
        <AppFlightList :flights="relatedFlights" />
        <a v-if="trip.blog" :href="trip.blog" rel="noopener noreferrer"
            >{{ english ? 'Original journal' : '여행기 원문' }} ↗</a
        >
    </article>
</template>
<script setup lang="ts">
import type { Trip } from '~/types/archive'
import { days } from '~/utils/statistics'
const props = defineProps<{ trip: Trip & { days: { id: string; html: string }[]; blog?: string } }>()
const { flights } = useArchive()
const { t, link, english } = useLanguage()
const relatedFlights = computed(() => flights.filter((f) => props.trip.flights.includes(f.id)))
const elements: Element[] = []
const currentDay = ref('')
let observer: IntersectionObserver | undefined
onMounted(() => {
    observer = new IntersectionObserver(
        (entries) => {
            for (const entry of entries) if (entry.isIntersecting) currentDay.value = entry.target.id
        },
        { rootMargin: '-15% 0px -55% 0px' }
    )
    elements.forEach((el) => observer?.observe(el))
})
onBeforeUnmount(() => observer?.disconnect())
</script>
