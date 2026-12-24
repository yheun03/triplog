<template>
    <section class="passport">
        <span>PERSONAL TRAVEL PASSPORT / SOUVENIR</span>
        <h2>Younghwan Eun</h2>
        <p>{{ t('noVisits') }}</p>
        <dl class="details">
            <div v-for="item in summary" :key="item.label">
                <dt>{{ item.label }}</dt>
                <dd>{{ item.value }}</dd>
            </div>
        </dl>
        <div class="filters">
            <label
                >{{ t('year')
                }}<select v-model="year">
                    <option value="">{{ t('all') }}</option>
                    <option v-for="value in years" :key="value">{{ value }}</option>
                </select></label
            ><label
                >{{ t('country')
                }}<select v-model="country">
                    <option value="">{{ t('all') }}</option>
                    <option v-for="value in countries" :key="value" :value="value">{{ countryName(value) }}</option>
                </select></label
            ><button @click="share">{{ t('share') }}</button>
        </div>
        <p role="status">{{ message }}</p>
        <AppEmpty v-if="!stamps.length" />
        <div v-else class="stamp-grid">
            <button
                v-for="(stamp, i) in visible"
                :key="stamp.city"
                :style="{ transform: `rotate(${i % 2 ? -2 : 2}deg)` }"
                @click="openStamp(stamp)"
            >
                <svg viewBox="0 0 300 220" aria-hidden="true">
                    <ellipse
                        v-if="i % 3 === 0"
                        cx="150"
                        cy="110"
                        rx="140"
                        ry="100"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                    />
                    <rect
                        v-else
                        x="10"
                        y="10"
                        width="280"
                        height="200"
                        :rx="i % 3 === 1 ? 8 : 48"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                    />
                    <path d="M35 65h230M35 155h230" stroke="currentColor" />
                    <text x="150" y="46" text-anchor="middle" font-size="13">TRIPLOG / TRAVEL SOUVENIR</text>
                    <text
                        x="150"
                        y="115"
                        text-anchor="middle"
                        font-size="28"
                        textLength="220"
                        lengthAdjust="spacingAndGlyphs"
                    >
                        {{ stamp.city }}
                    </text>
                    <text x="150" y="144" text-anchor="middle" font-size="16">{{ stamp.country }}</text>
                    <text x="150" y="185" text-anchor="middle" font-size="16">{{ stamp.first }}</text></svg
                ><span>{{ stamp.count }} {{ t('tripsCount') }}</span>
            </button>
        </div>
        <div v-if="stamps.length" class="view-switch">
            <button
                :disabled="page === 0"
                :aria-label="english ? 'Previous passport page' : '이전 여권 페이지'"
                @click="page--"
            >
                <ArrowLeft aria-hidden="true" /></button
            ><span>{{ page + 1 }} / {{ Math.ceil(stamps.length / 6) }}</span
            ><button
                :disabled="(page + 1) * 6 >= stamps.length"
                :aria-label="english ? 'Next passport page' : '다음 여권 페이지'"
                @click="page++"
            >
                <ArrowRight aria-hidden="true" />
            </button>
        </div>
        <dialog ref="dialog" class="stamp-dialog" :aria-label="selected?.city">
            <div ref="stampImage">
                <h3>{{ selected?.city }}</h3>
                <p>{{ selected?.country }} / TRIPLOG SOUVENIR</p>
                <p>{{ selected?.first }} → {{ selected?.last }}</p>
                <p>{{ selected?.count }} {{ t('tripsCount') }}</p>
                <p v-if="selected && selected.count > 1">
                    {{ english ? 'Return visits' : '재방문' }}: {{ selected.count - 1 }}
                </p>
                <p v-if="selected?.firstCountry">
                    {{ english ? 'First recorded visit to this country' : '이 국가의 첫 여행 기록' }}
                </p>
                <p>{{ selected?.airports.join(' / ') }}</p>
            </div>
            <button @click="save">SVG <Download aria-hidden="true" /></button
            ><button @click="dialog?.close()">{{ t('close') }} <X aria-hidden="true" /></button>
        </dialog>
    </section>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, Download, X } from '@lucide/vue'
import { statistics } from '~/utils/statistics'
const { trips, flights, airports } = useArchive(),
    { t, english } = useLanguage(),
    route = useRoute()
const year = ref(String(route.query.year || '')),
    country = ref(String(route.query.country || '')),
    page = ref(0),
    message = ref('')
const countries = [...new Set(trips.flatMap((t) => t.countries))].sort(),
    years = [...new Set(trips.map((t) => t.startDate.slice(0, 4)))].sort().reverse()
const filtered = computed(() =>
    trips.filter(
        (t) =>
            (!year.value || t.startDate.startsWith(year.value)) &&
            (!country.value || t.countries.includes(country.value))
    )
)
const stats = computed(() => statistics([], filtered.value, airports))
const summary = computed(() => [
    { label: t('tripsCount'), value: stats.value.trips },
    { label: t('countriesCount'), value: stats.value.countries },
    { label: t('citiesCount'), value: stats.value.cities },
    {
        label: english.value ? 'Continents' : '대륙',
        value: new Set(filtered.value.map((t) => t.continent).filter(Boolean)).size
    },
    { label: english.value ? 'Travel days' : '여행 일수', value: stats.value.days },
    {
        label: english.value ? 'First journey' : '첫 여행',
        value:
            trips
                .map((t) => t.startDate)
                .sort()[0]
                ?.slice(0, 4) || '—'
    }
])
const stamps = computed(() =>
    [...new Set(filtered.value.flatMap((t) => t.cities))].map((city) => {
        const records = filtered.value
            .filter((t) => t.cities.includes(city))
            .sort((a, b) => a.startDate.localeCompare(b.startDate))
        const first = records[0]!
        const place = first.places?.find((p) => p.city === city)
        const code = place?.country || (first.countries.length === 1 ? first.countries[0]! : '')
        return {
            city,
            country: code,
            first: first.startDate,
            last: records.at(-1)!.startDate,
            count: records.length,
            firstCountry:
                trips
                    .filter((t) => t.countries.includes(code))
                    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0]?.id === first.id,
            airports: [
                ...new Set(
                    flights
                        .filter((f) => records.some((t) => t.flights.includes(f.id)))
                        .flatMap((f) => [f.departure.airport, f.arrival.airport])
                )
            ]
        }
    })
)
const visible = computed(() => stamps.value.slice(page.value * 6, (page.value + 1) * 6))
const selected = ref<(typeof stamps.value)[number]>(),
    dialog = ref<HTMLDialogElement>(),
    stampImage = ref<HTMLElement>()
function countryName(code: string) {
    return new Intl.DisplayNames([english.value ? 'en' : 'ko'], { type: 'region' }).of(code)
}
function openStamp(stamp: (typeof stamps.value)[number]) {
    selected.value = stamp
    dialog.value?.showModal()
}
watch([year, country], () => {
    page.value = 0
})
function save() {
    if (!selected.value) return
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '1080')
    svg.setAttribute('height', '780')
    const rect = document.createElementNS(svg.namespaceURI, 'rect')
    rect.setAttribute('width', '1080')
    rect.setAttribute('height', '780')
    rect.setAttribute('fill', '#f3f3ef')
    svg.append(rect)
    ;[
        selected.value.city,
        selected.value.country,
        selected.value.first,
        `${selected.value.count} JOURNEYS`,
        'TRIPLOG / TRAVEL SOUVENIR'
    ].forEach((line, i) => {
        const text = document.createElementNS(svg.namespaceURI, 'text')
        text.setAttribute('x', '540')
        text.setAttribute('y', String(180 + i * 110))
        text.setAttribute('text-anchor', 'middle')
        text.setAttribute('font-family', 'sans-serif')
        text.setAttribute('font-size', i === 0 ? '64' : '34')
        text.setAttribute('fill', '#2354d8')
        text.textContent = line
        svg.append(text)
    })
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'triplog-souvenir.svg'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}
async function share() {
    const url = new URL(location.href)
    if (year.value) url.searchParams.set('year', year.value)
    if (country.value) url.searchParams.set('country', country.value)
    try {
        await navigator.clipboard.writeText(url.href)
        message.value = t('copied')
    } catch {
        message.value = url.href
    }
}
</script>
