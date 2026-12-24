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
            <template v-if="detailedLoaded">
                <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a>,
                <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>,
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
                    >© OpenStreetMap contributors</a
                >.
            </template>
            Natural Earth public domain.
            {{
                english ? 'Great-circle connections, not actual tracks.' : '대권 연결선이며 실제 비행 궤적이 아닙니다.'
            }}
        </p>
        <div class="atlas__controls">
            <button :disabled="failed || !loaded" :aria-label="english ? 'Zoom in' : '확대'" @click="map?.zoomIn()">
                <Plus aria-hidden="true" /></button
            ><button :disabled="failed || !loaded" :aria-label="english ? 'Zoom out' : '축소'" @click="map?.zoomOut()">
                <Minus aria-hidden="true" /></button
            ><button :disabled="failed || !loaded" @click="reset">{{ t('reset') }}</button
            ><button :disabled="failed || !loaded" @click="fit()">{{ english ? 'Fit' : '영역 맞춤' }}</button
            ><button :disabled="failed || !loaded" @click="toggleGlobe">{{ globe ? '2D' : 'Globe' }}</button
            ><button v-if="canFullscreen" @click="fullscreen">{{ english ? 'Full screen' : '전체 화면' }}</button>
        </div>
        <div v-if="connectPlaces && routePoints.length > 1" class="atlas__replay">
            <button
                :disabled="failed || !loaded"
                :aria-pressed="routeMode === 'journal' && follow"
                @click="followJournal"
            >
                {{ english ? 'Follow journal' : '본문 따라가기' }}
            </button>
            <button :disabled="failed || !loaded" :aria-pressed="routeMode === 'replay'" @click="replayRoute">
                {{
                    routeMode === 'journal'
                        ? english
                            ? 'Play route animation'
                            : '경로 애니메이션 실행'
                        : routePlaying
                          ? english
                              ? 'Pause route'
                              : '경로 일시정지'
                          : routeProgress >= 1
                            ? english
                                ? 'Replay route animation'
                                : '경로 애니메이션 다시 실행'
                            : english
                              ? 'Resume route'
                              : '경로 계속 재생'
                }}
            </button>
            <progress
                :value="routeProgress"
                :max="1"
                :aria-label="english ? 'Visit route progress' : '방문 경로 진행률'"
            />
        </div>
        <p class="atlas__legend">
            <template v-if="connectPlaces">
                <span
                    ><i class="atlas__legend-dot atlas__legend-dot--past" aria-hidden="true" />{{
                        english ? 'Passed stops' : '지나간 지점'
                    }}</span
                >
                <span
                    ><i class="atlas__legend-dot atlas__legend-dot--current" aria-hidden="true" />{{
                        english ? 'Current location' : '현재 위치'
                    }}</span
                >
                <span
                    ><i class="atlas__legend-dot" aria-hidden="true" />{{
                        english ? 'Remaining stops' : '남은 지점'
                    }}</span
                >
            </template>
            <template v-else>
                <span><Minus aria-hidden="true" /> {{ english ? 'Flight' : '항공편' }}</span>
                <span><MapPin aria-hidden="true" /> {{ english ? 'Public place' : '공개 장소' }}</span>
            </template>
        </p>
    </div>
</template>
<script setup lang="ts">
import { MapPin, Minus, Plane, Plus } from '@lucide/vue'
import { h, render } from 'vue'
import type { Map as LibreMap, GeoJSONSource, LngLatLike, StyleSpecification } from 'maplibre-gl'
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
        detailed?: boolean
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
    mode: [value: 'journal' | 'replay']
}>()
const { airports } = useArchive(),
    { t, english } = useLanguage()
const shell = ref<HTMLElement>(),
    container = ref<HTMLElement>(),
    failed = ref(false),
    canFullscreen = ref(false),
    globe = ref(false),
    loaded = ref(false),
    detailedLoaded = ref(false),
    routeProgress = ref(0),
    routePlaying = ref(false),
    routeMode = ref<'journal' | 'replay'>('journal')
const routeSteps = 40
const focusIndex = computed(() => props.places.findIndex((place) => place.id === props.focus?.id))
const placeOffsets = computed(() => {
    let offset = 0
    return props.places.map((place, index) => {
        const previous = props.places[index - 1]
        if (previous && (previous.lng !== place.lng || previous.lat !== place.lat)) offset += routeSteps
        return offset
    })
})
const routePoints = computed(() => {
    if (!props.connectPlaces) return []
    const path: [number, number][] = []
    for (let i = 1; i < props.places.length; i++) {
        const a = props.places[i - 1]!,
            b = props.places[i]!
        if (a.lng === b.lng && a.lat === b.lat) continue
        const segment = greatCircle([a.lng, a.lat], [b.lng, b.lat], routeSteps)
        path.push(...(path.length ? segment.slice(1) : segment))
    }
    return path
})
let animation = 0,
    previousTime = 0,
    lastCameraFit = 0,
    visible = false,
    visibilityObserver: IntersectionObserver | undefined,
    motion: MediaQueryList | undefined
const routeDuration = computed(() => Math.min(4800, Math.max(1600, (props.places.length - 1) * 600)))
const currentRoute = computed(() => {
    const path = routePoints.value
    const at = routeProgress.value * (path.length - 1)
    const index = Math.floor(at)
    const a = path[index],
        b = path[index + 1]
    const head: [number, number] | undefined =
        a && b ? [a[0] + (b[0] - a[0]) * (at - index), a[1] + (b[1] - a[1]) * (at - index)] : a
    const line = path.slice(0, index + 1)
    if (head && b) line.push(head)
    return { head, line, remaining: head ? [head, ...path.slice(index + 1)] : [] }
})
function drawRoute(fitCamera = false) {
    const { head, line, remaining } = currentRoute.value
    const at = placeOffsets.value[Math.max(0, focusIndex.value)] || 0
    const past = routeMode.value === 'replay' ? line : routePoints.value.slice(0, at + 1)
    const upcoming = routeMode.value === 'replay' ? remaining : routePoints.value.slice(at)
    source('place-route', {
        type: 'FeatureCollection',
        features: [
            { state: 'past', path: past },
            { state: 'remaining', path: upcoming }
        ]
            .filter(({ path }) => path.length > 1)
            .map(({ state, path }) => ({
                type: 'Feature',
                properties: { state },
                geometry: { type: 'MultiLineString', coordinates: splitDateline(path) }
            }))
    })
    if (fitCamera && head && props.follow) fitRemainingRoute(remaining, 180)
    source('place-head', {
        type: 'FeatureCollection',
        features:
            head && routeMode.value === 'replay'
                ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: head } }]
                : []
    })
}
function animateRoute(time: number) {
    if (!routePlaying.value || disposed) return
    if (previousTime && visible && !document.hidden)
        routeProgress.value = Math.min(1, routeProgress.value + (time - previousTime) / routeDuration.value)
    previousTime = time
    if (visible && !document.hidden) {
        const fitCamera = time - lastCameraFit >= 180 || routeProgress.value >= 1
        drawRoute(fitCamera)
        if (fitCamera) lastCameraFit = time
    }
    if (routeProgress.value < 1) animation = requestAnimationFrame(animateRoute)
    else routePlaying.value = false
}
function followJournal() {
    cancelAnimationFrame(animation)
    routeMode.value = 'journal'
    routePlaying.value = false
    routeProgress.value = 1
    emit('mode', 'journal')
    drawRoute()
    focusPlace()
}
function startRoute() {
    cancelAnimationFrame(animation)
    routeMode.value = 'replay'
    emit('mode', 'replay')
    lastCameraFit = 0
    fit()
    routeProgress.value = reduced() ? 1 : 0
    routePlaying.value = !reduced() && routePoints.value.length > 1
    update()
    previousTime = 0
    drawRoute()
    if (routePlaying.value) animation = requestAnimationFrame(animateRoute)
}
function replayRoute() {
    if (routePlaying.value) {
        routePlaying.value = false
        cancelAnimationFrame(animation)
    } else if (routeMode.value === 'journal' || routeProgress.value >= 1 || reduced()) startRoute()
    else {
        routePlaying.value = true
        previousTime = 0
        animation = requestAnimationFrame(animateRoute)
    }
}
function resetAnimationClock() {
    previousTime = 0
}
function motionChanged() {
    if (!motion?.matches) return
    cancelAnimationFrame(animation)
    routePlaying.value = false
    routeProgress.value = 1
    drawRoute()
}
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
function pointState(index: number) {
    if (!props.connectPlaces) return 'remaining'
    if (routeMode.value === 'journal') {
        if (index === focusIndex.value) return 'current'
        return index < focusIndex.value ? 'past' : 'remaining'
    }
    const at = routeProgress.value * (routePoints.value.length - 1)
    const offset = placeOffsets.value[index] || 0
    if (Math.abs(offset - at) < 0.000001) return 'current'
    return offset < at ? 'past' : 'remaining'
}

function points() {
    return {
        type: 'FeatureCollection' as const,
        features: [
            ...props.places,
            ...(props.connectPlaces
                ? []
                : [...new Set(props.flights.flatMap((f) => [f.departure.airport, f.arrival.airport]))].flatMap(
                      (code) => {
                          const a = airports[code]
                          return a ? [{ id: `airport-${code}`, name: code, lat: a.lat, lng: a.lng }] : []
                      }
                  ))
        ].map((p, index) => ({
            type: 'Feature' as const,
            properties: { id: p.id, name: p.name, order: index + 1, state: pointState(index) },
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
    source('place-focus', {
        type: 'FeatureCollection',
        features:
            props.focus && (!props.connectPlaces || routeMode.value === 'journal')
                ? [
                      {
                          type: 'Feature',
                          properties: {},
                          geometry: { type: 'Point', coordinates: [props.focus.lng, props.focus.lat] }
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
    if (props.connectPlaces && props.places.length) {
        fit()
        return
    }
    map?.flyTo({
        center: [20, 20],
        zoom: Math.max(-1, Math.log2((container.value?.clientWidth || 800) / 512)),
        duration: reduced() ? 0 : 700
    })
}
function fit(coordinates?: number[][], duration = 700) {
    if (!map || (props.connectPlaces && !container.value?.clientWidth)) return
    const coords = coordinates || [
        ...props.places.map((p) => [p.lng, p.lat]),
        ...(props.connectPlaces && props.places.length
            ? []
            : props.flights.flatMap((f) =>
                  [airports[f.departure.airport], airports[f.arrival.airport]]
                      .filter(Boolean)
                      .map((a) => [a!.lng, a!.lat])
              ))
    ]
    if (!coords.length) {
        reset()
        return
    }
    const longs = coords.map((p) => p[0]!),
        lats = coords.map((p) => p[1]!)
    const canvasRect = container.value?.getBoundingClientRect()
    const controlsRect = shell.value?.querySelector('.atlas__controls')?.getBoundingClientRect()
    const controlsHeight = canvasRect && controlsRect ? controlsRect.bottom - canvasRect.top : 60
    const multiplePoints = new Set(coords.map((point) => `${point[0]},${point[1]}`)).size > 1
    map.fitBounds(
        [
            [Math.min(...longs), Math.min(...lats)],
            [Math.max(...longs), Math.max(...lats)]
        ],
        {
            padding: props.connectPlaces
                ? {
                      top: Math.max(40, controlsHeight + 44),
                      bottom: 32,
                      left: 32,
                      right: 32
                  }
                : 50,
            maxZoom: props.connectPlaces ? (multiplePoints ? 20 : Math.max(15, Math.min(map.getZoom(), 19))) : 9,
            linear: props.connectPlaces,
            duration: reduced() || !loaded.value ? 0 : duration
        }
    )
}
function fitRemainingRoute(coordinates?: number[][], duration = 350) {
    if (!props.connectPlaces || !props.follow) return
    const current = Math.max(0, focusIndex.value)
    fit(
        coordinates ||
            (routeMode.value === 'replay'
                ? currentRoute.value.remaining
                : props.places.slice(current).map((place) => [place.lng, place.lat])),
        duration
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
    if (props.connectPlaces) {
        if (props.follow && routeMode.value === 'replay') {
            followJournal()
            return
        }
        update()
        drawRoute()
        if (loaded.value) fitRemainingRoute()
        return
    }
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
        let style: StyleSpecification = {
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
        if (props.detailed) {
            try {
                const response = await fetch('https://tiles.openfreemap.org/styles/liberty', {
                    signal: AbortSignal.timeout(4000)
                })
                if (!response.ok) throw new Error('Detailed map unavailable')
                const detailed = (await response.json()) as StyleSpecification
                style = {
                    ...detailed,
                    sources: { ...detailed.sources, ...style.sources },
                    layers: [
                        ...detailed.layers,
                        ...style.layers
                            .filter((layer) => layer.id !== 'water')
                            .map((layer) =>
                                layer.id === 'land' && layer.type === 'fill'
                                    ? { ...layer, paint: { 'fill-color': '#5e5540', 'fill-opacity': 0.12 } }
                                    : layer
                            )
                    ]
                }
                detailedLoaded.value = true
            } catch {
                // 상세 지도에 연결할 수 없으면 자체 호스팅 지도를 사용합니다.
            }
        }
        if (disposed || !container.value) return
        map = new Map({
            container: container.value,
            center: [20, 20],
            zoom: Math.max(-1, Math.log2(container.value.clientWidth / 512)),
            minZoom: -2,
            attributionControl: false,
            scrollZoom: false,
            cooperativeGestures: true,
            style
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
                paint: {
                    'line-color': ['case', ['==', ['get', 'state'], 'past'], '#859096', '#e04d22'],
                    'line-width': ['case', ['==', ['get', 'state'], 'past'], 2, 3],
                    'line-opacity': ['case', ['==', ['get', 'state'], 'past'], 0.28, 0.9]
                }
            })
            map.addSource('places', {
                type: 'geojson',
                data: points(),
                cluster: !props.connectPlaces,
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
                    'circle-radius': props.connectPlaces ? ['case', ['==', ['get', 'state'], 'past'], 4, 6] : 6,
                    'circle-color': props.connectPlaces
                        ? ['case', ['==', ['get', 'state'], 'past'], '#859096', '#f3f3ef']
                        : '#f3f3ef',
                    'circle-opacity': props.connectPlaces ? ['case', ['==', ['get', 'state'], 'past'], 0.4, 1] : 1,
                    'circle-stroke-width': 2,
                    'circle-stroke-color': props.connectPlaces
                        ? ['case', ['==', ['get', 'state'], 'past'], '#859096', '#ff784e']
                        : '#ff784e',
                    'circle-stroke-opacity': props.connectPlaces
                        ? ['case', ['==', ['get', 'state'], 'past'], 0.45, 1]
                        : 1
                }
            })
            if (props.connectPlaces && detailedLoaded.value)
                map.addLayer({
                    id: 'place-order',
                    type: 'symbol',
                    source: 'places',
                    layout: {
                        'text-field': ['to-string', ['get', 'order']],
                        'text-font': ['Noto Sans Regular'],
                        'text-size': ['case', ['==', ['get', 'state'], 'current'], 15, 12],
                        'text-offset': [
                            'case',
                            ['==', ['get', 'state'], 'current'],
                            ['literal', [0, -2]],
                            ['literal', [0, -1.5]]
                        ],
                        'symbol-sort-key': [
                            'case',
                            ['==', ['get', 'state'], 'current'],
                            0,
                            ['==', ['get', 'state'], 'remaining'],
                            1,
                            2
                        ],
                        'text-allow-overlap': false
                    },
                    paint: {
                        'text-color': ['case', ['==', ['get', 'state'], 'current'], '#9d2d10', '#191919'],
                        'text-opacity': ['case', ['==', ['get', 'state'], 'past'], 0.45, 1],
                        'text-halo-color': '#ffffff',
                        'text-halo-width': 2
                    }
                })
            for (const id of ['place-focus', 'place-head']) {
                map.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
                map.addLayer({
                    id: `${id}-halo`,
                    type: 'circle',
                    source: id,
                    paint: {
                        'circle-radius': 23,
                        'circle-color': '#e04d22',
                        'circle-opacity': 0.18,
                        'circle-blur': 0.15
                    }
                })
                map.addLayer({
                    id,
                    type: 'circle',
                    source: id,
                    paint: {
                        'circle-radius': 13,
                        'circle-color': '#e04d22',
                        'circle-opacity': 1,
                        'circle-stroke-color': '#ffffff',
                        'circle-stroke-width': 3
                    }
                })
            }
            map.addSource('moving', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
            const marker = document.createElement('div')
            render(h(Plane, { size: 32, color: '#ff784e', strokeWidth: 1.75 }), marker)
            const icon = new Image(32, 32)
            icon.src = 'data:image/svg+xml,' + encodeURIComponent(marker.innerHTML)
            render(null, marker)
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
                    'icon-rotate': ['-', ['get', 'bearing'], 45],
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
                if (props.connectPlaces) return
                map?.setFilter('hover-country', ['==', 'ISO_A2', e.features?.[0]?.properties?.ISO_A2 || ''])
            })
            map.on('click', 'land', (e) => {
                if (props.connectPlaces) return
                const code = e.features?.[0]?.properties?.ISO_A2
                if (code && code !== '-99') emit('country', String(code))
                map?.easeTo({ center: e.lngLat as LngLatLike, zoom: 3, duration: reduced() ? 0 : 700 })
            })
            if (props.connectPlaces || props.flights.length === 1) fit()
            loaded.value = true
            update()
            routeProgress.value = 1
            drawRoute()
            focusPlace()
            moving()
        })
        map.on('dragstart', () => emit('manual'))
        map.on('zoomstart', (e) => {
            if (e.originalEvent) emit('manual')
        })
        map.on('error', (event) => {
            if (
                'sourceId' in event &&
                typeof event.sourceId === 'string' &&
                event.sourceId !== 'land' &&
                detailedLoaded.value
            ) {
                for (const layer of style.layers)
                    if (!['water', 'land', 'hover-country'].includes(layer.id))
                        map?.setLayoutProperty(layer.id, 'visibility', 'none')
                map?.setPaintProperty('land', 'fill-opacity', 1)
                detailedLoaded.value = false
            }
        })
        observer = new ResizeObserver(() => {
            map?.resize()
            if (loaded.value && props.connectPlaces && props.follow && container.value?.clientWidth) fitRemainingRoute()
        })
        observer.observe(container.value)
        visibilityObserver = new IntersectionObserver((entries) => {
            visible = !!entries[0]?.isIntersecting
            previousTime = 0
        })
        visibilityObserver.observe(container.value)
        motion = matchMedia('(prefers-reduced-motion: reduce)')
        motion.addEventListener('change', motionChanged)
        document.addEventListener('visibilitychange', resetAnimationClock)
    } catch {
        failed.value = true
    }
})
watch(() => [props.flights, props.places, props.visitedCountries, props.showRoutes, props.showPoints], update, {
    deep: true
})
watch(() => props.focus, focusPlace, { deep: true })
watch(
    () => props.follow,
    (follow) => {
        update()
        if (follow && routeMode.value === 'journal') focusPlace()
    }
)
watch(routePoints, () => {
    if (!loaded.value) return
    if (props.follow) fit()
    followJournal()
})
watch(
    () => (props.connectPlaces ? props.places.map((_, index) => pointState(index)).join('|') : ''),
    () => source('places', points())
)
watch(() => props.movingPoint, moving, { deep: true })
onBeforeUnmount(() => {
    disposed = true
    cancelAnimationFrame(animation)
    visibilityObserver?.disconnect()
    motion?.removeEventListener('change', motionChanged)
    document.removeEventListener('visibilitychange', resetAnimationClock)
    observer?.disconnect()
    map?.remove()
})
defineExpose({ fit, reset })
</script>
