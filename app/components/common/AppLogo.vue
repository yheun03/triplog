<template>
    <NuxtLink :to="link('/')" class="logo" aria-label="Triplog home">
        <svg viewBox="0 0 270 98" role="img" aria-label="Triplog.">
            <text x="0" y="82" fill="currentColor" font-size="86" font-weight="700" letter-spacing="-5">Triplog</text>
            <circle cx="257" cy="74" r="8" fill="#ff4500" />
        </svg>
    </NuxtLink>
</template>
<script setup lang="ts">
const { link } = useLanguage()
</script>
