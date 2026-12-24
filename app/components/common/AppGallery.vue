<template>
    <div v-if="photos.length" class="filters">
        <label v-for="field in fields" :key="field.key"
            >{{ field.label
            }}<select v-model="filters[field.key]">
                <option value="">{{ t('all') }}</option>
                <option v-for="option in options(field.key)" :key="option">{{ option }}</option>
            </select></label
        >
        <label
            >{{ english ? 'Sort' : '정렬'
            }}<select v-model="order">
                <option value="new">{{ english ? 'Newest' : '최신순' }}</option>
                <option value="old">{{ english ? 'Oldest' : '오래된순' }}</option>
            </select></label
        >
        <label><input v-model="featured" type="checkbox" />{{ english ? 'Featured only' : '대표 사진만' }}</label
        ><button @click="reset">{{ t('reset') }}</button>
    </div>
    <p class="caption" aria-live="polite">{{ filtered.length }} {{ t('photosCount') }}</p>
    <AppEmpty v-if="!filtered.length" />
    <div class="gallery-grid">
        <button v-for="(photo, i) in visible" :key="photo.id" :aria-label="photo.alt" @click="open(i)">
            <AppPhoto :image="photo" />
        </button>
    </div>
    <button v-if="visible.length < filtered.length" @click="limit += 30">
        {{ english ? 'Load more' : '더 보기' }}
    </button>
    <dialog
        ref="dialog"
        class="lightbox"
        :aria-label="active?.alt"
        @click="close"
        @close="closed"
        @keydown.left.prevent="move(-1)"
        @keydown.right.prevent="move(1)"
        @touchstart="touch = $event.changedTouches[0]?.clientX || 0"
        @touchend="swipe"
    >
        <div v-if="active && opened" @click.stop>
            <button class="lightbox__close" @click="close">{{ t('close') }} <X aria-hidden="true" /></button>
            <div class="lightbox__image">
                <img
                    :src="`/triplog/${active.fullSrc || active.variants?.at(-1)?.src || active.src}`"
                    :alt="active.alt"
                    :style="{ transform: `scale(${zoom})` }"
                />
            </div>
            <p>{{ active.alt }}</p>
            <p class="caption">
                {{
                    [active.city, active.captureDate || active.capturedAt?.slice(0, 10), active.camera]
                        .filter(Boolean)
                        .join(' / ')
                }}
            </p>
            <div class="lightbox__tools">
                <button
                    :disabled="filtered.length < 2"
                    :aria-label="english ? 'Previous photo' : '이전 사진'"
                    @click="move(-1)"
                >
                    <ArrowLeft aria-hidden="true" /></button
                ><button :aria-label="english ? 'Toggle zoom' : '확대 전환'" @click="zoom = zoom === 1 ? 1.8 : 1">
                    <ZoomIn v-if="zoom === 1" aria-hidden="true" /><ZoomOut v-else aria-hidden="true" /></button
                ><button
                    :disabled="filtered.length < 2"
                    :aria-label="english ? 'Next photo' : '다음 사진'"
                    @click="move(1)"
                >
                    <ArrowRight aria-hidden="true" /></button
                ><NuxtLink :to="link(`/journeys/${active.tripId}/`)" @click="close"
                    >{{ t('journeys') }} <ArrowUpRight aria-hidden="true"
                /></NuxtLink>
            </div>
        </div>
    </dialog>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, ArrowUpRight, X, ZoomIn, ZoomOut } from '@lucide/vue'
import type { Photo } from '~/types/archive'
const props = defineProps<{ photos: Photo[] }>()
const { t, link, english } = useLanguage()
const { trips } = useArchive()
const fields = computed(() =>
    [
        { key: 'year', label: t('year') },
        { key: 'country', label: t('country') },
        { key: 'city', label: english.value ? 'City' : '도시' },
        { key: 'tripId', label: t('journeys') },
        { key: 'category', label: english.value ? 'Category' : '분류' }
    ].filter((f) => options(f.key).length)
)
const value = (p: Photo, key: string) =>
    key === 'year'
        ? (p.captureDate || p.capturedAt)?.slice(0, 4) ||
          trips.find((trip) => trip.id === p.tripId)?.startDate.slice(0, 4) ||
          ''
        : String(p[key as keyof Photo] || '')
const options = (key: string) => [...new Set(props.photos.map((p) => value(p, key)).filter(Boolean))].sort()
const filters = reactive<Record<string, string>>({ year: '', country: '', city: '', tripId: '', category: '' })
const order = ref('new'),
    featured = ref(false),
    limit = ref(30)
const filtered = computed(() =>
    props.photos
        .filter(
            (p) =>
                Object.entries(filters).every(([key, v]) => !v || value(p, key) === v) &&
                (!featured.value || p.featured)
        )
        .sort((a, b) => (order.value === 'old' ? 1 : -1) * (a.capturedAt || '').localeCompare(b.capturedAt || ''))
)
const visible = computed(() => filtered.value.slice(0, limit.value))
watch([filters, order, featured], () => {
    limit.value = 30
})
function reset() {
    Object.keys(filters).forEach((k) => (filters[k] = ''))
    featured.value = false
    order.value = 'new'
}
const dialog = ref<HTMLDialogElement>(),
    index = ref(0),
    zoom = ref(1),
    touch = ref(0)
const opened = ref(false)
const active = computed(() => filtered.value[index.value])
async function open(i: number) {
    opened.value = true
    await nextTick()
    index.value = i
    zoom.value = 1
    dialog.value?.showModal()
    document.body.style.overflow = 'hidden'
}
function closed() {
    opened.value = false
    document.body.style.overflow = ''
}
function close() {
    dialog.value?.close()
    closed()
}
function move(n: number) {
    if (filtered.value.length) {
        index.value = (index.value + n + filtered.value.length) % filtered.value.length
        zoom.value = 1
    }
}
function swipe(e: TouchEvent) {
    const delta = (e.changedTouches[0]?.clientX || 0) - touch.value
    if (zoom.value === 1 && Math.abs(delta) > 50) move(delta > 0 ? -1 : 1)
}
onBeforeUnmount(closed)
</script>
