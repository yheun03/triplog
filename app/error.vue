<template>
    <main class="section">
        <AppLogo />
        <h1>{{ error?.statusCode || 500 }}</h1>
        <p>
            {{
                error?.statusCode === 404
                    ? '기록을 찾을 수 없습니다. / Record not found.'
                    : '페이지를 표시할 수 없습니다. / Unable to display this page.'
            }}
        </p>
        <a href="/triplog/">홈으로 / Home <ArrowRight aria-hidden="true" /></a>
    </main>
</template>
<script setup lang="ts">
import { ArrowRight } from '@lucide/vue'
import type { NuxtError } from '#app'
defineProps<{ error: NuxtError }>()
</script>
