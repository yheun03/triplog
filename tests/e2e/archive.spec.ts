import { test, expect } from '@playwright/test'
for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    test(`메뉴, 실제 항공편, 필터, 반응형 ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 })
        await page.goto('http://127.0.0.1:4173/triplog/flights/')
        await expect(page.locator('h1')).toContainText('비행 기록')
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
        await page.getByRole('searchbox').fill('ZZZZZ')
        await expect(page.locator('.flight-row')).toHaveCount(0)
        await page.getByRole('button', { name: '초기화', exact: true }).click()
        await expect(page.locator('.flight-row')).toHaveCount(24)
        await page.locator('.flight-row').first().click()
        await expect(page.locator('h1')).toContainText('→')
        await page.reload()
        await expect(page.locator('h1')).toContainText('→')
        await page.screenshot({ path: `test-results/flights-${width}.png`, fullPage: true })
    })
}
test('전체 메뉴와 영문 전환', async ({ page }) => {
    for (const path of [
        '',
        'atlas/',
        'journeys/',
        'flights/',
        'gallery/',
        'passport/',
        'wrapped/',
        'stories/',
        'en/flights/'
    ]) {
        await page.goto(`http://127.0.0.1:4173/triplog/${path}`)
        await expect(page.locator('h1')).toBeVisible()
    }
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('지도 로딩, 테마와 결산 이미지 저장', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('http://127.0.0.1:4173/triplog/atlas/')
    await expect(page.locator('canvas')).toBeVisible()
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Globe', exact: true }).click()
    await expect(page.getByRole('button', { name: '2D', exact: true })).toBeVisible()
    await page.locator('.header__tools select').selectOption('dark')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.goto('http://127.0.0.1:4173/triplog/wrapped/2026/')
    await expect(page.locator('.wrapped__slide')).toContainText('2026')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'PNG 1080 × 1080 ↓', exact: true }).click()
    expect((await download).suggestedFilename()).toBe('triplog-2026-1080.png')
    expect(errors).toEqual([])
})

test('저장소 차단과 알 수 없는 정적 경로', async ({ page }) => {
    await page.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
            get() {
                throw new Error('blocked')
            }
        })
    )
    await page.goto('http://127.0.0.1:4173/triplog/flights/')
    await expect(page.getByRole('searchbox')).toBeEnabled()
    await expect(page.locator('.flight-row')).toHaveCount(24)
    const response = await page.goto('http://127.0.0.1:4173/triplog/flights/nonexistent/')
    expect(response?.status()).toBe(404)
    await expect(page.locator('h1')).toContainText('404')
})

test('WebGL 미지원에서도 대체 지도와 항공 기록을 제공한다', async ({ page }) => {
    await page.addInitScript(() =>
        Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null })
    )
    await page.goto('http://127.0.0.1:4173/triplog/atlas/')
    await expect(page.locator('.atlas__static')).toBeVisible()
    await expect(page.locator('.flight-row')).toHaveCount(24)
})
