<template>
    <article v-if="story" class="story">
        <NuxtLink :to="link('/stories/')"><ArrowLeft aria-hidden="true" /> {{ t('stories') }}</NuxtLink>
        <header>
            <time>{{ story.date }}</time>
            <h1>{{ story.title }}</h1>
            <p>{{ story.description }}</p>
            <AppPhoto v-if="cover" :image="cover" priority sizes="90vw" />
        </header>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="prose" v-html="story.html" />
        <section v-if="story.airline && airlineFlights.length">
            <h2>{{ english ? 'Flights in this story' : '이 이야기에 담긴 비행' }}</h2>
            <dl class="details">
                <div>
                    <dt>{{ t('flightsCount') }}</dt>
                    <dd>{{ airlineFlights.length }}</dd>
                </div>
                <div>
                    <dt>{{ english ? 'First recorded flight' : '첫 탑승 기록' }}</dt>
                    <dd>{{ airlineFlights[0]?.date }}</dd>
                </div>
                <div>
                    <dt>{{ english ? 'Last recorded flight' : '최근 탑승 기록' }}</dt>
                    <dd>{{ airlineFlights.at(-1)?.date }}</dd>
                </div>
            </dl>
            <AppAtlas :flights="airlineFlights" /><AppFlightList :flights="airlineFlights" />
        </section>
        <section v-if="related.length">
            <h2>{{ t('journeys') }}</h2>
            <NuxtLink v-for="trip in related" :key="trip.id" :to="link(`/journeys/${trip.id}/`)"
                >{{ trip.title }} <ArrowUpRight aria-hidden="true"
            /></NuxtLink>
        </section>
        <a v-if="story.externalUrl" :href="story.externalUrl" rel="noopener noreferrer"
            >{{ english ? 'Related archive' : '관련 아카이브' }} <ArrowUpRight aria-hidden="true"
        /></a>
    </article>
    <div v-else>
        <AppEmpty v-if="!stories.length" />
        <div v-else class="story-list">
            <NuxtLink v-for="item in stories" :key="item.id" :to="link(`/stories/${item.id}/`)"
                ><time>{{ item.date }}</time>
                <h2>{{ item.title }}</h2>
                <p>{{ item.description }}</p></NuxtLink
            >
        </div>
        <aside class="related-projects">
            <h2>{{ english ? 'From the same travel desk' : '함께 만든 여행 도구' }}</h2>
            <p>
                {{
                    english
                        ? 'Independent projects. Records are not synchronized.'
                        : '각각 독립적으로 운영하는 프로젝트이며 기록을 동기화하지 않습니다.'
                }}
            </p>
            <a v-for="item in projects" :key="item.url" :href="item.url" rel="noopener noreferrer"
                >{{ item.name }} <ArrowUpRight aria-hidden="true"
            /></a>
        </aside>
    </div>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowUpRight } from '@lucide/vue'
import type { Story } from '~/types/archive'
const props = defineProps<{ story?: Story }>(),
    { stories, flights, trips, photos } = useArchive(),
    { t, english, link } = useLanguage()
const airlineFlights = computed(() =>
    flights.filter((f) => f.airline === props.story?.airline).sort((a, b) => a.date.localeCompare(b.date))
)
const related = computed(() =>
    trips.filter(
        (t) =>
            props.story?.trips?.includes(t.id) || t.flights.some((id) => airlineFlights.value.some((f) => f.id === id))
    )
)
const cover = computed(() => photos.find((p) => p.id === props.story?.cover))
const projects = [
    { name: 'Sunseat', url: 'https://yheun03.github.io/sunseat/' },
    { name: 'Airplan', url: 'https://yheun03.github.io/airplan/' },
    { name: 'Airbook', url: 'https://yheun03.github.io/airbook/' },
    { name: 'Packping', url: 'https://yheun03.github.io/packping/' },
    { name: 'Asiana Homepage Archive', url: 'https://yheun03.github.io/clone-asiana/' }
]
</script>
