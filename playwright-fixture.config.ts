import { defineConfig } from '@playwright/test'
export default defineConfig({
    testDir: './tests/fixture-e2e',
    outputDir: '.worklog/fixture-results',
    use: {
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
        baseURL: 'http://127.0.0.1:4174/triplog/',
        screenshot: 'only-on-failure'
    },
    webServer: {
        command: 'node scripts/preview.mjs',
        env: { PORT: '4174', PREVIEW_ROOT: '.worklog/fixture-site/.output/public' },
        url: 'http://127.0.0.1:4174',
        reuseExistingServer: true
    }
})
