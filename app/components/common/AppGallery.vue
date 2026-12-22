<template>
    <div class="gallery-grid">
        <button v-for="(photo, i) in photos" :key="photo.id" @click="open(i)">
            <img
                :src="`/triplog/${photo.src}`"
                :alt="photo.alt"
                :width="photo.width"
                :height="photo.height"
                loading="lazy"
                decoding="async"
            />
        </button>
    </div>
    <dialog
        ref="dialog"
        class="lightbox"
        @click="close"
        @keydown.left.prevent="move(-1)"
        @keydown.right.prevent="move(1)"
        @touchstart="touch = $event.changedTouches[0]?.clientX || 0"
        @touchend="swipe($event)"
    >
        <div v-if="active" @click.stop>
            <button class="lightbox__close" @click="close">{{ t('close') }} ×</button
            ><img :src="`/triplog/${active.src}`" :alt="active.alt" :style="{ transform: `scale(${zoom})` }" />
            <p>{{ active.alt }}</p>
            <div class="lightbox__tools">
                <button aria-label="Previous" @click="move(-1)">←</button
                ><button @click="zoom = zoom === 1 ? 1.5 : 1">{{ zoom === 1 ? '+' : '−' }}</button
                ><button aria-label="Next" @click="move(1)">→</button
                ><NuxtLink :to="link(`/journeys/${active.tripId}/`)" @click="close">{{ t('journeys') }} ↗</NuxtLink>
            </div>
        </div>
    </dialog>
</template>
<script setup lang="ts">
import type { Photo } from '~/types/archive'
const props = defineProps<{ photos: Photo[] }>()
const { t, link } = useLanguage()
const dialog = ref<HTMLDialogElement>(),
    index = ref(0),
    zoom = ref(1)
const active = computed(() => props.photos[index.value])
const touch = ref(0)
function open(i: number) {
    index.value = i
    zoom.value = 1
    dialog.value?.showModal()
}
function close() {
    dialog.value?.close()
}
function move(n: number) {
    index.value = (index.value + n + props.photos.length) % props.photos.length
    zoom.value = 1
}
function swipe(e: TouchEvent) {
    const delta = (e.changedTouches[0]?.clientX || 0) - touch.value
    if (Math.abs(delta) > 50) move(delta > 0 ? -1 : 1)
}
</script>
