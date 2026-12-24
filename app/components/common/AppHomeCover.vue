<template>
    <section ref="shell" class="home-cover" :aria-label="english ? 'Featured journeys' : '대표 여행'">
        <Transition name="cover"
            ><AppPhoto v-if="active" :key="active.id" :image="active" :priority="index === 0" sizes="90vw"
        /></Transition>
        <div class="home-cover__caption">
            <span>{{ String(index + 1).padStart(2, '0') }} / {{ String(photos.length).padStart(2, '0') }}</span
            ><NuxtLink v-if="active" :to="link(`/journeys/${active.tripId}/`)"
                ><h2>{{ title }}</h2>
                <p>{{ active.alt }} <ArrowUpRight aria-hidden="true" /></p
            ></NuxtLink>
        </div>
        <div v-if="photos.length > 1" class="home-cover__controls">
            <button :aria-label="english ? 'Previous cover' : '이전 대표 사진'" @click="change(-1)">
                <ArrowLeft aria-hidden="true" /></button
            ><button @click="playing = !playing">
                <Pause v-if="playing" aria-hidden="true" /><Play v-else aria-hidden="true" />
                {{ playing ? (english ? 'Pause' : '일시정지') : english ? 'Play' : '재생' }}</button
            ><button :aria-label="english ? 'Next cover' : '다음 대표 사진'" @click="change(1)">
                <ArrowRight aria-hidden="true" />
            </button>
        </div>
    </section>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from '@lucide/vue'
import type { Photo } from '~/types/archive'
const props = defineProps<{ photos: Photo[] }>(),
    { trips } = useArchive(),
    { english, link } = useLanguage()
const index = ref(0),
    active = computed(() => props.photos[index.value]),
    playing = ref(false),
    shell = ref<HTMLElement>()
const title = computed(() => trips.find((t) => t.id === active.value?.tripId)?.title)
let timer: ReturnType<typeof setInterval> | undefined,
    observer: IntersectionObserver | undefined,
    visible = true,
    version = 0
async function change(direction: number) {
    if (!props.photos.length) return
    const next = (index.value + direction + props.photos.length) % props.photos.length,
        photo = props.photos[next]!
    const current = ++version
    const image = new Image()
    image.src = `/triplog/${photo.variants?.find((v) => v.width >= 1024)?.src || photo.src}`
    try {
        await image.decode()
        if (current === version) index.value = next
    } catch {
        /* 현재 사진 유지 */
    }
}
onMounted(() => {
    playing.value = !matchMedia('(prefers-reduced-motion: reduce)').matches
    timer = setInterval(() => {
        if (playing.value && visible && !document.hidden) change(1)
    }, 6500)
    observer = new IntersectionObserver((entries) => {
        visible = !!entries[0]?.isIntersecting
    })
    if (shell.value) observer.observe(shell.value)
})
onBeforeUnmount(() => {
    version++
    clearInterval(timer)
    observer?.disconnect()
})
</script>
