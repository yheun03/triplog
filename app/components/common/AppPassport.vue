<template>
    <section class="passport">
        <span>PERSONAL TRAVEL PASSPORT</span>
        <h2>Younghwan Eun</h2>
        <p>{{ t('noVisits') }}</p>
        <AppEmpty v-if="!stamps.length" />
        <div v-else class="stamp-grid">
            <button v-for="stamp in stamps" :key="stamp.country" @click="openStamp(stamp)">
                <svg viewBox="0 0 240 180" aria-hidden="true">
                    <rect
                        x="10"
                        y="10"
                        width="220"
                        height="160"
                        rx="45"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                    />
                    <path d="M35 55h170M35 125h170" stroke="currentColor" />
                    <text x="120" y="42" text-anchor="middle" font-size="12">TRIPLOG / TRAVEL SOUVENIR</text>
                    <text x="120" y="108" text-anchor="middle" font-size="48">{{ stamp.country }}</text>
                    <text x="120" y="150" text-anchor="middle" font-size="14">{{ stamp.first }}</text></svg
                ><span>{{ stamp.count }} {{ t('tripsCount') }}</span>
            </button>
        </div>
        <dialog ref="dialog">
            <h3>{{ selected?.country }}</h3>
            <p>{{ selected?.first }} → {{ selected?.last }}</p>
            <p>{{ selected?.count }} {{ t('tripsCount') }}</p>
            <button @click="dialog?.close()">{{ t('close') }}</button>
        </dialog>
    </section>
</template>
<script setup lang="ts">
const { trips } = useArchive()
const { t } = useLanguage()
const stamps = computed(() =>
    [...new Set(trips.flatMap((t) => t.countries))].map((country) => {
        const records = trips
            .filter((t) => t.countries.includes(country))
            .sort((a, b) => a.startDate.localeCompare(b.startDate))
        return { country, first: records[0]!.startDate, last: records.at(-1)!.startDate, count: records.length }
    })
)
const selected = ref<(typeof stamps.value)[number]>()
const dialog = ref<HTMLDialogElement>()
function openStamp(stamp: (typeof stamps.value)[number]) {
    selected.value = stamp
    dialog.value?.showModal()
}
</script>
