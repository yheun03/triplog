<template>
    <div class="atlas">
        <div
            ref="container"
            class="atlas__canvas"
            :aria-label="english ? 'Interactive world map' : '인터랙티브 세계지도'"
        />
        <p v-if="failed" class="atlas__fallback">{{ t('mapFallback') }}</p>
        <p class="atlas__credit">
            Natural Earth public domain.
            {{
                english ? 'Great-circle connections, not actual tracks.' : '대권 연결선이며 실제 비행 궤적이 아닙니다.'
            }}
        </p>
        <div class="atlas__controls">
            <button aria-label="Zoom in" @click="map?.zoomIn()">+</button
            ><button aria-label="Zoom out" @click="map?.zoomOut()">−</button
            ><button @click="map?.flyTo({ center: [70, 25], zoom: 1.3, essential: false })">{{ t('reset') }}</button
            ><button @click="toggleGlobe">{{ globe ? '2D' : 'Globe' }}</button>
        </div>
    </div>
</template>
<script setup lang="ts">
import type { Map as LibreMap, GeoJSONSource } from 'maplibre-gl'
import type { Flight } from '~/types/archive'
const props = defineProps<{ flights: Flight[] }>()
const emit = defineEmits<{ select: [id: string] }>()
const { airports } = useArchive()
const { t, english } = useLanguage()
const container = ref<HTMLElement>()
const failed = ref(false)
const globe = ref(false)
let map: LibreMap | undefined
let disposed = false
function routes() {
    return {
        type: 'FeatureCollection' as const,
        features: props.flights.flatMap((f) => {
            const a = airports[f.departure.airport],
                b = airports[f.arrival.airport]
            if (!a || !b) return []
            const rad = Math.PI / 180
            const vector = (lat: number, lon: number) => [
                Math.cos(lat * rad) * Math.cos(lon * rad),
                Math.cos(lat * rad) * Math.sin(lon * rad),
                Math.sin(lat * rad)
            ]
            const u = vector(a.lat, a.lng),
                v = vector(b.lat, b.lng)
            const angle = Math.acos(
                Math.min(
                    1,
                    Math.max(
                        -1,
                        u.reduce((s, n, i) => s + n * v[i]!, 0)
                    )
                )
            )
            const segments: number[][][] = [[]]
            for (let i = 0; i <= 80; i++) {
                const t = i / 80,
                    sin = Math.sin(angle)
                const w = u.map((n, j) =>
                    Math.abs(sin) < 1e-8 ? n : (Math.sin((1 - t) * angle) * n + Math.sin(t * angle) * v[j]!) / sin
                )
                const point = [Math.atan2(w[1]!, w[0]!) / rad, Math.atan2(w[2]!, Math.hypot(w[0]!, w[1]!)) / rad]
                const current = segments[segments.length - 1]!
                if (current.length && Math.abs(point[0]! - current[current.length - 1]![0]!) > 180) segments.push([])
                segments[segments.length - 1]!.push(point)
            }
            return [
                {
                    type: 'Feature' as const,
                    properties: { id: f.id },
                    geometry: { type: 'MultiLineString' as const, coordinates: segments.filter((s) => s.length > 1) }
                }
            ]
        })
    }
}
function update() {
    const source = map?.getSource('routes')
    if (source && source.type === 'geojson') (source as GeoJSONSource).setData(routes())
}
function toggleGlobe() {
    globe.value = !globe.value
    map?.setProjection({ type: globe.value ? 'globe' : 'mercator' })
}
onMounted(async () => {
    try {
        const { Map } = await import('maplibre-gl')
        await import('maplibre-gl/dist/maplibre-gl.css')
        if (disposed || !container.value) return
        map = new Map({
            container: container.value,
            center: [70, 25],
            zoom: 1.3,
            attributionControl: false,
            scrollZoom: false,
            style: {
                version: 8,
                sources: { land: { type: 'geojson', data: '/triplog/maps/countries.geojson' } },
                layers: [
                    { id: 'water', type: 'background', paint: { 'background-color': '#151a1d' } },
                    {
                        id: 'land',
                        type: 'fill',
                        source: 'land',
                        paint: { 'fill-color': '#343d40', 'fill-outline-color': '#687170' }
                    }
                ]
            }
        })
        map.on('load', () => {
            if (!map) return
            map.addSource('routes', { type: 'geojson', data: routes() })
            map.addLayer({
                id: 'routes',
                type: 'line',
                source: 'routes',
                paint: { 'line-color': '#ff784e', 'line-width': 1.5, 'line-opacity': 0.8 }
            })
            map.on('click', 'routes', (e) => {
                const id = e.features?.[0]?.properties?.id
                if (id) emit('select', String(id))
            })
            map.on('click', 'land', (e) => {
                if (e.lngLat) map?.flyTo({ center: e.lngLat, zoom: 3, essential: false })
            })
        })
        map.on('error', () => {
            failed.value = true
        })
    } catch {
        failed.value = true
    }
})
watch(() => props.flights, update)
onBeforeUnmount(() => {
    disposed = true
    map?.remove()
})
</script>
