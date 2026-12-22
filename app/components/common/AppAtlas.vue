<template>
    <div ref="shell" class="atlas">
        <div
            v-show="!failed"
            ref="container"
            class="atlas__canvas"
            :aria-label="english ? 'Interactive world map' : '인터랙티브 세계지도'"
        />
        <div v-if="failed" class="atlas__static">
            <img :src="'/triplog/maps/preview.svg'" :alt="t('mapFallback')" width="1200" height="600" />
            <p>{{ t('mapFallback') }}</p>
        </div>
        <p class="atlas__credit">
            Natural Earth public domain.
            {{
                english ? 'Great-circle connections, not actual tracks.' : '대권 연결선이며 실제 비행 궤적이 아닙니다.'
            }}
        </p>
        <div class="atlas__controls">
            <button :disabled="failed || !loaded" :aria-label="english ? 'Zoom in' : '확대'" @click="map?.zoomIn()">
                +</button
            ><button :disabled="failed || !loaded" :aria-label="english ? 'Zoom out' : '축소'" @click="map?.zoomOut()">
                −</button
            ><button :disabled="failed || !loaded" @click="reset">{{ t('reset') }}</button
            ><button :disabled="failed || !loaded" @click="fit">{{ english ? 'Fit' : '영역 맞춤' }}</button
            ><button :disabled="failed || !loaded" @click="toggleGlobe">{{ globe ? '2D' : 'Globe' }}</button
            ><button v-if="canFullscreen" @click="fullscreen">{{ english ? 'Full screen' : '전체 화면' }}</button>
        </div>
        <p class="atlas__legend">
            <span>━ {{ english ? 'Flight' : '항공편' }}</span
            ><span>● {{ english ? 'Public place' : '공개 장소' }}</span>
        </p>
    </div>
</template>
<script setup lang="ts">
import type { Map as LibreMap, GeoJSONSource, LngLatLike } from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import type { Flight, Place } from '~/types/archive'
import { greatCircle, splitDateline } from '~/utils/geo'
const props = withDefaults(
    defineProps<{
        flights: Flight[]
        places?: Place[]
        visitedCountries?: string[]
        focus?: { lat: number; lng: number; id?: string; zoom?: number }
        movingPoint?: [number, number]
        movingBearing?: number
        showRoutes?: boolean
        showPoints?: boolean
        connectPlaces?: boolean
        follow?: boolean
    }>(),
    {
        places: () => [],
        visitedCountries: () => [],
        showRoutes: true,
        showPoints: true,
        follow: true,
        focus: undefined,
        movingPoint: undefined,
        movingBearing: 0
    }
)
const emit = defineEmits<{
    airport: [code: string]
    select: [id: string]
    place: [id: string]
    country: [code: string]
    manual: []
}>()
const { airports } = useArchive(),
    { t, english } = useLanguage()
const shell = ref<HTMLElement>(),
    container = ref<HTMLElement>(),
    failed = ref(false),
    canFullscreen = ref(false),
    globe = ref(false),
    loaded = ref(false)
let map: LibreMap | undefined,
    disposed = false,
    observer: ResizeObserver | undefined
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function routes() {
    return {
        type: 'FeatureCollection' as const,
        features: props.flights.flatMap((f) => {
            const a = airports[f.departure.airport],
                b = airports[f.arrival.airport]
            if (!a || !b) return []
            return [
                {
                    type: 'Feature' as const,
                    properties: { id: f.id },
                    geometry: {
                        type: 'MultiLineString' as const,
                        coordinates: splitDateline(greatCircle([a.lng, a.lat], [b.lng, b.lat]))
                    }
                }
            ]
        })
    }
}
function points() {
    return {
        type: 'FeatureCollection' as const,
        features: [
            ...props.places,
            ...[...new Set(props.flights.flatMap((f) => [f.departure.airport, f.arrival.airport]))].flatMap((code) => {
                const a = airports[code]
                return a ? [{ id: `airport-${code}`, name: code, lat: a.lat, lng: a.lng }] : []
            })
        ].map((p) => ({
            type: 'Feature' as const,
            properties: { id: p.id, name: p.name },
            geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] }
        }))
    }
}
function source(id: string, data: FeatureCollection) {
    const s = map?.getSource(id)
    if (s?.type === 'geojson') (s as GeoJSONSource).setData(data)
}
function update() {
    if (!map?.getSource('routes')) return
    source('routes', routes())
    source('places', points())
    source('place-route', {
        type: 'FeatureCollection',
        features:
            props.connectPlaces && props.places.length > 1
                ? [
                      {
                          type: 'Feature',
                          properties: {},
                          geometry: { type: 'LineString', coordinates: props.places.map((p) => [p.lng, p.lat]) }
                      }
                  ]
                : []
    })
    map.setLayoutProperty('routes', 'visibility', props.showRoutes ? 'visible' : 'none')
    for (const id of ['places', 'clusters'])
        map.setLayoutProperty(id, 'visibility', props.showPoints ? 'visible' : 'none')
    map.setPaintProperty('land', 'fill-color', [
        'case',
        ['in', ['get', 'ISO_A2'], ['literal', props.visitedCountries]],
        '#5e5540',
        '#343d40'
    ])
}
function reset() {
    map?.flyTo({
        center: [20, 20],
        zoom: Math.max(-1, Math.log2((container.value?.clientWidth || 800) / 512)),
        duration: reduced() ? 0 : 700
    })
}
function fit() {
    if (!map) return
    const coords = [
        ...props.places.map((p) => [p.lng, p.lat]),
        ...props.flights.flatMap((f) =>
            [airports[f.departure.airport], airports[f.arrival.airport]].filter(Boolean).map((a) => [a!.lng, a!.lat])
        )
    ]
    if (!coords.length) {
        reset()
        return
    }
    const longs = coords.map((p) => p[0]!),
        lats = coords.map((p) => p[1]!)
    map.fitBounds(
        [
            [Math.min(...longs), Math.min(...lats)],
            [Math.max(...longs), Math.max(...lats)]
        ],
        { padding: 50, maxZoom: 9, duration: reduced() ? 0 : 700 }
    )
}
function toggleGlobe() {
    globe.value = !globe.value
    map?.setProjection({ type: globe.value ? 'globe' : 'mercator' })
}
async function fullscreen() {
    try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await shell.value?.requestFullscreen()
    } catch {
        /* 전체 화면 미지원 환경에서는 일반 지도를 유지 */
    }
}
function focusPlace() {
    if (props.focus && props.follow)
        map?.easeTo({
            center: [props.focus.lng, props.focus.lat],
            zoom: props.focus.zoom || 8,
            duration: reduced() ? 0 : 900
        })
}
function moving() {
    if (!map?.getSource('moving')) return
    const coordinates = props.movingPoint
    source('moving', {
        type: 'FeatureCollection',
        features: coordinates
            ? [
                  {
                      type: 'Feature',
                      properties: { bearing: props.movingBearing },
                      geometry: { type: 'Point', coordinates }
                  }
              ]
            : []
    })
}
onMounted(async () => {
    canFullscreen.value = typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled
    try {
        const { Map } = await import('maplibre-gl')
        await import('maplibre-gl/dist/maplibre-gl.css')
        if (disposed || !container.value) return
        map = new Map({
            container: container.value,
            center: [20, 20],
            zoom: Math.max(-1, Math.log2(container.value.clientWidth / 512)),
            minZoom: -2,
            attributionControl: false,
            scrollZoom: false,
            cooperativeGestures: true,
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
                    },
                    {
                        id: 'hover-country',
                        type: 'fill',
                        source: 'land',
                        filter: ['==', 'ISO_A2', ''],
                        paint: { 'fill-color': '#ad8157', 'fill-opacity': 0.6 }
                    }
                ]
            }
        })
        map.on('load', async () => {
            if (!map) return
            map.addSource('routes', { type: 'geojson', data: routes() })
            map.addLayer({
                id: 'routes',
                type: 'line',
                source: 'routes',
                paint: { 'line-color': '#ff784e', 'line-width': 1.8, 'line-opacity': 0.85 }
            })
            map.addSource('place-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
            map.addLayer({
                id: 'place-route',
                type: 'line',
                source: 'place-route',
                paint: { 'line-color': '#d0b480', 'line-width': 2, 'line-dasharray': [2, 2] }
            })
            map.addSource('places', {
                type: 'geojson',
                data: points(),
                cluster: true,
                clusterMaxZoom: 9,
                clusterRadius: 42
            })
            map.addLayer({
                id: 'clusters',
                type: 'circle',
                source: 'places',
                filter: ['has', 'point_count'],
                paint: {
                    'circle-radius': 14,
                    'circle-color': '#ff784e',
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#151a1d'
                }
            })
            map.addLayer({
                id: 'places',
                type: 'circle',
                source: 'places',
                filter: ['!', ['has', 'point_count']],
                paint: {
                    'circle-radius': 6,
                    'circle-color': '#f3f3ef',
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#ff784e'
                }
            })
            map.addSource('moving', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
            const icon = new Image(32, 32)
            icon.src =
                'data:image/svg+xml,' +
                encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><path d="M16 2l3 11 11 6v3l-11-3v8l4 3H9l4-3v-8L2 22v-3l11-6z" fill="#ff784e" stroke="#fff" stroke-width="1"/></svg>'
                )
            await icon.decode()
            if (disposed || !map) return
            map.addImage('replay-plane', icon)
            map.addLayer({
                id: 'moving',
                type: 'symbol',
                source: 'moving',
                layout: {
                    'icon-image': 'replay-plane',
                    'icon-size': 1,
                    'icon-rotate': ['get', 'bearing'],
                    'icon-rotation-alignment': 'map',
                    'icon-allow-overlap': true
                }
            })
            map.on('click', 'routes', (e) => {
                const id = e.features?.[0]?.properties?.id
                if (id) emit('select', String(id))
            })
            map.on('click', 'places', (e) => {
                const id = String(e.features?.[0]?.properties?.id || '')
                if (id.startsWith('airport-')) emit('airport', id.slice(8))
                else if (id) emit('place', id)
            })
            map.on('click', 'clusters', async (e) => {
                const feature = e.features?.[0]
                if (!feature || feature.geometry.type !== 'Point') return
                const s = map?.getSource('places') as GeoJSONSource
                const zoom = await s.getClusterExpansionZoom(Number(feature.properties?.cluster_id))
                map?.easeTo({
                    center: feature.geometry.coordinates as [number, number],
                    zoom,
                    duration: reduced() ? 0 : 500
                })
            })
            map.on('mousemove', 'land', (e) => {
                map?.setFilter('hover-country', ['==', 'ISO_A2', e.features?.[0]?.properties?.ISO_A2 || ''])
            })
            map.on('click', 'land', (e) => {
                const code = e.features?.[0]?.properties?.ISO_A2
                if (code && code !== '-99') emit('country', String(code))
                map?.easeTo({ center: e.lngLat as LngLatLike, zoom: 3, duration: reduced() ? 0 : 700 })
            })
            loaded.value = true
            update()
            if (props.flights.length === 1) fit()
            focusPlace()
            moving()
        })
        map.on('dragstart', () => emit('manual'))
        map.on('zoomstart', (e) => {
            if (e.originalEvent) emit('manual')
        })
        map.on('error', () => {
            failed.value = true
        })
        observer = new ResizeObserver(() => map?.resize())
        observer.observe(container.value)
    } catch {
        failed.value = true
    }
})
watch(() => [props.flights, props.places, props.visitedCountries, props.showRoutes, props.showPoints], update, {
    deep: true
})
watch(() => [props.focus, props.follow], focusPlace, { deep: true })
watch(() => props.movingPoint, moving, { deep: true })
onBeforeUnmount(() => {
    disposed = true
    observer?.disconnect()
    map?.remove()
})
defineExpose({ fit, reset })
</script>
