<template>
    <div ref="shell" class="wrapped">
        <div class="wrapped__toolbar">
            <label
                >{{ t('year') }}
                <select v-model="year">
                    <option v-for="y in years" :key="y">{{ y }}</option>
                </select></label
            ><span aria-live="polite">{{ step + 1 }} / {{ slides.length }}</span
            ><button :disabled="step === 0" aria-label="Previous" @click="step--">
                <ArrowLeft aria-hidden="true" /></button
            ><button :disabled="step === slides.length - 1" aria-label="Next" @click="step++">
                <ArrowRight aria-hidden="true" /></button
            ><button @click="step = 0">{{ t('reset') }}</button>
        </div>
        <progress
            :value="step + 1"
            :max="slides.length"
            :aria-label="english ? 'Story progress' : '결산 진행률'"
        /><button @click="autoplay = !autoplay">
            <Pause v-if="autoplay" aria-hidden="true" /><Play v-else aria-hidden="true" />
            {{ autoplay ? (english ? 'Pause' : '일시정지') : english ? 'Auto play' : '자동 재생' }}
        </button>
        <section class="wrapped__slide">
            <span>{{ year }} / YOUR YEAR IN TRAVEL</span>
            <h2>{{ slides[step]?.label }}</h2>
            <strong>{{ slides[step]?.value }}</strong>
            <p>{{ slides[step]?.note }}</p>
        </section>
        <AppPhoto v-if="featuredPhoto" :image="featuredPhoto" /><AppAtlas
            v-if="annualFlights.length"
            :flights="annualFlights"
        />
        <div class="wrapped__toolbar">
            <button @click="save(1080)">PNG 1080 × 1080 <Download aria-hidden="true" /></button
            ><button @click="save(1920)">PNG 1080 × 1920 <Download aria-hidden="true" /></button
            ><button @click="share">{{ t('share') }}</button>
        </div>
        <p role="status">{{ message }}</p>
    </div>
</template>
<script setup lang="ts">
import { ArrowLeft, ArrowRight, Download, Pause, Play } from '@lucide/vue'
import { statistics, ranking, duration, days, flightKm, daysInYear } from '~/utils/statistics'
const { flights, trips, airports, photos } = useArchive()
const { t, english } = useLanguage()
const props = defineProps<{ selectedYear?: string }>()
const years = [...new Set([...flights.map((f) => f.date.slice(0, 4)), ...trips.map((t) => t.startDate.slice(0, 4))])]
    .sort()
    .reverse()
const year = ref(props.selectedYear || years[0] || String(new Date().getFullYear()))
const step = ref(0),
    message = ref('')
const result = computed(() => ({
    ...statistics(
        flights.filter((f) => f.date.startsWith(year.value)),
        trips.filter((t) => t.startDate.startsWith(year.value)),
        airports
    ),
    days: trips.reduce((sum, trip) => sum + daysInYear(trip.startDate, trip.endDate, year.value), 0)
}))
const annualFlights = computed(() => flights.filter((f) => f.date.startsWith(year.value)))
const annualTrips = computed(() =>
    trips.filter((t) => t.startDate.startsWith(year.value)).sort((a, b) => a.startDate.localeCompare(b.startDate))
)
const annualPhotos = computed(() => photos.filter((p) => annualTrips.value.some((t) => t.id === p.tripId)))
const annualPhotoCount = computed(() => annualTrips.value.reduce((sum, t) => sum + (t.photoCount || 0), 0))
const featuredPhoto = computed(() => annualPhotos.value.find((p) => p.featured))
const autoplay = ref(false)
const shell = ref<HTMLElement>()
let visible = true,
    observer: IntersectionObserver | undefined
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
    observer = new IntersectionObserver((entries) => (visible = !!entries[0]?.isIntersecting))
    if (shell.value) observer.observe(shell.value)
    timer = setInterval(() => {
        if (autoplay.value && !document.hidden && visible) {
            if (step.value < slides.value.length - 1) step.value++
            else autoplay.value = false
        }
    }, 8000)
})
onBeforeUnmount(() => {
    clearInterval(timer)
    observer?.disconnect()
})
const slides = computed(() => [
    ...(annualTrips.value[0]
        ? [
              {
                  label: english.value ? 'First journey' : '올해의 첫 여행',
                  value: annualTrips.value[0].title,
                  note: annualTrips.value[0].startDate
              }
          ]
        : []),
    ...(annualTrips.value.length
        ? [
              {
                  label: t('citiesCount'),
                  value: [...new Set(annualTrips.value.flatMap((t) => t.cities))].join(', '),
                  note: `${result.value.days} ${english.value ? 'travel days' : '여행 일수'}`
              }
          ]
        : []),
    ...(() => {
        const before = new Set(trips.filter((t) => t.startDate.slice(0, 4) < year.value).flatMap((t) => t.countries))
        const fresh = [...new Set(annualTrips.value.flatMap((t) => t.countries))].filter((c) => !before.has(c))
        return fresh.length
            ? [
                  {
                      label: english.value ? 'First-time countries' : '처음 방문한 국가',
                      value: fresh
                          .map((c) => new Intl.DisplayNames([english.value ? 'en' : 'ko'], { type: 'region' }).of(c))
                          .join(', '),
                      note: ''
                  }
              ]
            : []
    })(),
    {
        label: t('flightsCount'),
        value: String(result.value.flights),
        note: english.value ? 'Verified completed flights' : '확인된 탑승 완료 기록'
    },
    ...(result.value.timedFlights
        ? [
              {
                  label: t('duration'),
                  value: `${Math.floor(result.value.minutes / 60)}h ${result.value.minutes % 60}m`,
                  note: `${result.value.timedFlights} / ${result.value.flights} ${english.value ? 'verified timestamp pairs' : '실제 시각 확인 구간'}`
              }
          ]
        : []),
    {
        label: t('distance'),
        value: `${Math.round(result.value.km).toLocaleString()} km`,
        note: english.value ? 'Great-circle estimate, not actual flown distance' : '실제 궤적이 아닌 대권거리 추정값'
    },
    ...(() => {
        const top = ranking(annualFlights.value, (f) => f.airline)[0]
        return top
            ? [
                  {
                      label: english.value ? 'Most flown airline' : '가장 많이 이용한 항공사',
                      value: top.name,
                      note: `${top.count} ${t('flightsCount')}`
                  }
              ]
            : []
    })(),
    ...(() => {
        const top = ranking(annualFlights.value, (f) => f.aircraft.type)[0]
        return top
            ? [
                  {
                      label: english.value ? 'Most flown aircraft type' : '가장 많이 탑승한 기종',
                      value: top.name,
                      note: `${top.count} ${t('flightsCount')}`
                  }
              ]
            : []
    })(),
    ...(() => {
        const list = annualFlights.value.filter((f) => duration(f) !== null).sort((a, b) => duration(a)! - duration(b)!)
        return list.length
            ? [
                  {
                      label: english.value ? 'Longest flight' : '가장 긴 실제 비행',
                      value: `${list.at(-1)!.airline}${list.at(-1)!.number}`,
                      note: `${duration(list.at(-1)!)} min`
                  },
                  {
                      label: english.value ? 'Shortest flight' : '가장 짧은 실제 비행',
                      value: `${list[0]!.airline}${list[0]!.number}`,
                      note: `${duration(list[0]!)} min`
                  }
              ]
            : []
    })(),
    ...(() => {
        const list = [...annualTrips.value].sort((a, b) => days(b.startDate, b.endDate) - days(a.startDate, a.endDate))
        return list[0]
            ? [
                  {
                      label: english.value ? 'Longest journey' : '가장 오래 머문 여행',
                      value: list[0].title,
                      note: `${days(list[0].startDate, list[0].endDate)} days`
                  }
              ]
            : []
    })(),
    ...(() => {
        const list = annualTrips.value
            .map((trip) => ({
                trip,
                km: flights
                    .filter((f) => trip.flights.includes(f.id))
                    .reduce((sum, f) => sum + (flightKm(f, airports) || 0), 0)
            }))
            .filter((item) => item.km > 0)
            .sort((a, b) => b.km - a.km)
        return list[0]
            ? [
                  {
                      label: english.value ? 'Journey with the most flight distance' : '비행거리가 가장 긴 여행',
                      value: list[0].trip.title,
                      note: `${Math.round(list[0].km).toLocaleString()} km / ${t('distance')}`
                  }
              ]
            : []
    })(),
    ...annualTrips.value
        .filter((t) => t.memorable)
        .map((t) => ({
            label: english.value ? 'A memorable journey' : '기억에 남는 여행',
            value: t.title,
            note: t.description
        })),
    ...(annualPhotoCount.value ? [{ label: t('photosCount'), value: String(annualPhotoCount.value), note: '' }] : []),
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
    autoplay.value = false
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
    if (featuredPhoto.value && height > 1080) {
        const image = new Image()
        image.src = `/triplog/${featuredPhoto.value.src}`
        try {
            await image.decode()
            const ratio = Math.min(920 / image.width, 700 / image.height)
            ctx.drawImage(image, 80 + (920 - image.width * ratio) / 2, 900, image.width * ratio, image.height * ratio)
        } catch {
            /* 사진 실패 시 통계 이미지를 유지 */
        }
    }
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
