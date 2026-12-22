<template>
    <figure class="archive-photo" :class="{ 'archive-photo--failed': failed }">
        <img
            v-if="!failed"
            :src="url(image.src)"
            :srcset="srcset || undefined"
            :sizes="sizes"
            :width="image.width"
            :height="image.height"
            :alt="image.alt"
            :loading="priority ? 'eager' : 'lazy'"
            :fetchpriority="priority ? 'high' : 'auto'"
            decoding="async"
            @error="failed = true"
        />
        <span v-else role="img" :aria-label="image.alt">{{ image.alt }}</span>
        <figcaption v-if="caption">{{ image.alt }}</figcaption>
    </figure>
</template>
<script setup lang="ts">
import type { Photo } from '~/types/archive'
const props = withDefaults(defineProps<{ image: Photo; priority?: boolean; caption?: boolean; sizes?: string }>(), {
    sizes: '(max-width: 639px) 90vw, (max-width: 1023px) 45vw, 30vw'
})
const failed = ref(false)
const url = (src: string) => `/triplog/${src.replace(/^\//, '')}`
const srcset = computed(() => props.image.variants?.map((v) => `${url(v.src)} ${v.width}w`).join(', '))
</script>
