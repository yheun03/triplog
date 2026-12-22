import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
    testDir: './tests/compatibility',
    outputDir: '.worklog/webkit-results',
    use: { ...devices['iPhone 13'], browserName: 'webkit', baseURL: 'http://127.0.0.1:4173/triplog/' },
    webServer: { command: 'node scripts/preview.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: true }
})
