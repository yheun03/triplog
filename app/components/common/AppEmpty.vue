<template>
    <div class="empty">
        <span class="empty__index" aria-hidden="true">[ — ]</span>
        <h3>{{ t('empty') }}</h3>
        <p>{{ t('emptyDescription') }}</p>
    </div>
</template>
<script setup lang="ts">
const { t } = useLanguage()
</script>
