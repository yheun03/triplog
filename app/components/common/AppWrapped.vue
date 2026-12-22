<template>
    <div class="wrapped">
        <div class="wrapped__toolbar">
            <label
                >{{ t('year') }}
                <select v-model="year">
                    <option v-for="y in years" :key="y">{{ y }}</option>
                </select></label
            ><span aria-live="polite">{{ step + 1 }} / {{ slides.length }}</span
            ><button :disabled="step === 0" aria-label="Previous" @click="step--">←</button
            ><button :disabled="step === slides.length - 1" aria-label="Next" @click="step++">→</button
            ><button @click="step = 0">{{ t('reset') }}</button>
        </div>
        <section class="wrapped__slide">
            <span>{{ year }} / YOUR YEAR IN TRAVEL</span>
            <h2>{{ slides[step]?.label }}</h2>
            <strong>{{ slides[step]?.value }}</strong>
            <p>{{ slides[step]?.note }}</p>
        </section>
        <div class="wrapped__toolbar">
            <button @click="save(1080)">PNG 1080 × 1080 ↓</button><button @click="save(1920)">PNG 1080 × 1920 ↓</button
            ><button @click="share">{{ t('share') }}</button>
        </div>
        <p role="status">{{ message }}</p>
    </div>
</template>
<script setup lang="ts">
import { statistics } from '~/utils/statistics'
const { flights, trips, airports } = useArchive()
const { t, english } = useLanguage()
const props = defineProps<{ selectedYear?: string }>()
const years = [...new Set([...flights.map((f) => f.date.slice(0, 4)), ...trips.map((t) => t.startDate.slice(0, 4))])]
    .sort()
    .reverse()
const year = ref(props.selectedYear || years[0] || String(new Date().getFullYear()))
const step = ref(0),
    message = ref('')
const result = computed(() =>
    statistics(
        flights.filter((f) => f.date.startsWith(year.value)),
        trips.filter((t) => t.startDate.startsWith(year.value)),
        airports
    )
)
const slides = computed(() => [
    {
        label: t('flightsCount'),
        value: String(result.value.flights),
        note: english.value ? 'Verified completed flights' : '확인된 탑승 완료 기록'
    },
    {
        label: t('distance'),
        value: `${Math.round(result.value.km).toLocaleString()} km`,
        note: english.value ? 'Great-circle estimate, not actual flown distance' : '실제 궤적이 아닌 대권거리 추정값'
    },
    { label: t('aircraftCount'), value: String(result.value.aircraft), note: '' },
    ...(result.value.trips
        ? [
              {
                  label: t('tripsCount'),
                  value: String(result.value.trips),
                  note: `${result.value.countries} ${t('countriesCount')}`
              }
          ]
        : [])
])
watch(year, () => {
    step.value = 0
})
async function save(height: number) {
    await document.fonts.ready
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#191919'
    ctx.fillRect(0, 0, 1080, height)
    ctx.fillStyle = '#f3f3ef'
    ctx.font = 'bold 80px sans-serif'
    ctx.fillText('Triplog.', 80, 150)
    ctx.fillStyle = '#ff4500'
    ctx.font = '54px sans-serif'
    ctx.fillText(year.value, 80, 250)
    ctx.fillStyle = '#f3f3ef'
    ctx.font = '40px sans-serif'
    const lines = [
        `${t('flightsCount')}: ${result.value.flights}`,
        `${t('distance')}: ${Math.round(result.value.km).toLocaleString()} km`,
        `${t('aircraftCount')}: ${result.value.aircraft}`,
        `${t('tripsCount')}: ${result.value.trips}`
    ]
    lines.forEach((text, i) => ctx.fillText(text, 80, 380 + i * 110, 920))
    ctx.font = '24px sans-serif'
    ctx.fillStyle = '#bdc6d1'
    ctx.fillText('YOUNGHWAN EUN / PERSONAL TRAVEL ARCHIVE', 80, height - 70)
    const anchor = document.createElement('a')
    anchor.download = `triplog-${year.value}-${height}.png`
    anchor.href = canvas.toDataURL('image/png')
    anchor.click()
}
async function share() {
    const url = new URL(location.href)
    url.pathname = url.pathname.replace(/\/wrapped\/.*/, `/wrapped/${year.value}/`)
    try {
        await navigator.clipboard.writeText(url.href)
        message.value = t('copied')
    } catch {
        message.value = url.href
    }
}
</script>
