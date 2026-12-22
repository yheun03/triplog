<template>
    <NuxtLink :to="link('/')" class="logo" :aria-label="english ? 'Triplog home' : 'Triplog 홈'"
        ><svg :viewBox="`0 0 ${wordmark.width} 98`" role="img" aria-label="Triplog.">
            <path :d="wordmark.d" fill="currentColor" />
            <circle :cx="wordmark.dot" cy="74" r="8" fill="#ff4500" /></svg
    ></NuxtLink>
</template>
<script setup lang="ts">
import wordmark from '../../../data/wordmark.json'
const { link, english } = useLanguage()
</script>
