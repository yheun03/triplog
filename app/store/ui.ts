import { defineStore } from 'pinia'
export const useUiStore = defineStore('ui', () => {
    const menu = ref(false)
    const theme = ref('system')
    const journeyView = ref<'grid' | 'list' | 'timeline'>('grid')
    return { menu, theme, journeyView }
})
