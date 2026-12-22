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
        await expect(page.locator('.flight-row')).toHaveCount(28)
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
