<template>
    <section class="replay" :aria-label="english ? 'Replay my trips' : '여행 다시 보기'">
        <h2>Replay My Trips</h2>
        <AppEmpty v-if="!records.length" /><template v-else
            ><div class="replay__controls">
                <button @click="playing = !playing">
                    <Pause v-if="playing" aria-hidden="true" /><Play v-else aria-hidden="true" />
                    {{ playing ? (english ? 'Pause' : '일시정지') : english ? 'Play' : '재생' }}</button
                ><button @click="restart">
                    {{ t('reset') }}</button
                ><button
                    :disabled="index === 0"
                    :aria-label="english ? 'Previous journey' : '이전 여행'"
                    @click="index--"
                >
                    <ArrowLeft aria-hidden="true" /></button
                ><button
                    :disabled="index === records.length - 1"
                    :aria-label="english ? 'Next journey' : '다음 여행'"
                    @click="index++"
                >
                    <ArrowRight aria-hidden="true" /></button
                ><label
                    >{{ english ? 'Speed' : '속도'
                    }}<select v-model="speed">
                        <option :value="0.5">0.5×</option>
                        <option :value="1">1×</option>
                        <option :value="2">2×</option>
                    </select></label
                >
            </div>
            <progress
                :value="index + progress"
                :max="records.length"
                :aria-label="english ? 'Replay progress' : '재생 진행률'" />
            <p aria-live="polite">{{ records[index]?.startDate }} / {{ records[index]?.title }}</p>
            <AppPhoto v-if="photo" :image="photo" /><NuxtLink
                v-if="records[index]"
                :to="link(`/journeys/${records[index]!.id}/`)"
                >{{ t('journeys') }} <ArrowUpRight aria-hidden="true" /></NuxtLink
        ></template>
    </section>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from '@lucide/vue'
import type { Trip } from '~/types/archive'
import { greatCircle, bearing } from '~/utils/geo'
const props = defineProps<{ trips: Trip[] }>(),
    emit = defineEmits<{
        frame: [
            value: { tripId: string; flightId?: string; point?: [number, number]; bearing?: number; progress: number }
        ]
    }>()
const { flights, airports, photos } = useArchive(),
    { t, english, link } = useLanguage()
const records = computed(() => [...props.trips].sort((a, b) => a.startDate.localeCompare(b.startDate)))
const index = ref(0),
    progress = ref(0),
    speed = ref(1),
    playing = ref(false)
const photo = computed(() => photos.find((p) => p.id === records.value[index.value]?.cover))
const shell = ref<HTMLElement>()
let visible = true,
    observer: IntersectionObserver | undefined
let timer: ReturnType<typeof setInterval> | undefined
function frame() {
    const trip = records.value[index.value]
    if (!trip) return
    const segments = trip.flights.map((id) => flights.find((f) => f.id === id)).filter(Boolean)
    const f = segments[Math.min(segments.length - 1, Math.floor(progress.value * segments.length))]
    let direction = 0
    let point: [number, number] | undefined
    if (f) {
        const a = airports[f.departure.airport],
            b = airports[f.arrival.airport]
        if (a && b) {
            const path = greatCircle([a.lng, a.lat], [b.lng, b.lat], 100)
            const at = Math.min(99, Math.floor(((progress.value * segments.length) % 1) * 100))
            point = path[at]
            direction = bearing(path[at]!, path[at + 1]!)
        }
    }
    emit('frame', { tripId: trip.id, flightId: f?.id, point, bearing: direction, progress: progress.value })
}
function restart() {
    playing.value = false
    index.value = 0
    progress.value = 0
    frame()
}
watch(index, () => {
    progress.value = 0
    frame()
})
watch(() => props.trips, restart)
onMounted(() => {
    frame()
    observer = new IntersectionObserver((entries) => (visible = !!entries[0]?.isIntersecting))
    if (shell.value) observer.observe(shell.value)
    timer = setInterval(() => {
        if (!playing.value || document.hidden || !visible) return
        progress.value += 0.025 * speed.value
        if (progress.value >= 1) {
            if (index.value < records.value.length - 1) index.value++
            else {
                progress.value = 1
                playing.value = false
            }
        }
        frame()
    }, 100)
})
onBeforeUnmount(() => {
    clearInterval(timer)
    observer?.disconnect()
})
</script>
