import { defineConfig } from '@playwright/test'
export default defineConfig({
    testDir: './tests/e2e',
    use: {
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
        baseURL: 'http://127.0.0.1:4173/triplog/',
        screenshot: 'only-on-failure'
    },
    webServer: { command: 'node scripts/preview.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: true }
})
