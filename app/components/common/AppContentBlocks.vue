<template>
    <template v-for="(block, i) in blocks" :key="i">
        <hr v-if="block.type === 'divider'" />
        <blockquote v-else-if="block.type === 'quote'">{{ block.text }}</blockquote>
        <AppFlightList v-else-if="block.type === 'flight'" :flights="flights.filter((f) => f.id === block.flightId)" />
        <AppGallery v-else-if="block.type === 'slideshow'" :photos="images(block)" />
        <div
            v-else-if="['photo', 'panorama', 'pair', 'asymmetric'].includes(block.type)"
            :class="`content-photos content-photos--${block.type}`"
        >
            <AppPhoto v-for="photo in images(block)" :key="photo.id" :image="photo" caption />
        </div>
        <section v-else-if="block.type === 'place' && place(block)" class="content-note">
            <h3>{{ place(block)?.name }}</h3>
            <p>{{ place(block)?.city }}</p>
            <p>{{ block.text }}</p>
        </section>
        <a v-else-if="block.type === 'link' && block.url" :href="block.url" rel="noopener noreferrer"
            >{{ block.title || block.url }} <ArrowUpRight aria-hidden="true"
        /></a>
        <aside v-else-if="['tip', 'cost', 'stay', 'food'].includes(block.type)" class="content-note">
            <h3 v-if="block.title">{{ block.title }}</h3>
            <p>{{ block.text }}</p>
            <p v-if="block.type === 'cost' && block.amount !== undefined">
                {{ block.amount.toLocaleString() }} {{ block.currency }}
            </p>
        </aside>
        <div v-else class="content-text">
            <h3 v-if="block.title">{{ block.title }}</h3>
            <p>{{ block.text }}</p>
        </div>
    </template>
</template>
<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import type { ContentBlock, Place, Photo } from '~/types/archive'
const props = defineProps<{ blocks: ContentBlock[]; places: Place[]; photoRecords?: Photo[] }>(),
    { photos, flights } = useArchive()
const images = (block: ContentBlock) => (props.photoRecords || photos).filter((p) => block.photos?.includes(p.id))
const place = (block: ContentBlock) => props.places.find((p) => p.id === block.placeId)
</script>
