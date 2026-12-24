import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

for (const width of [390, 1440]) {
    test(`여행 상세의 방문 경로 재생과 전체 지점 ${width}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 1000 })
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        await page.goto('journeys/2026-sendai/')
        if (width < 768) await page.getByRole('button', { name: '지도 보기 전환' }).click()
        const atlas = page.locator('.journal__layout .atlas')
        await atlas.scrollIntoViewIfNeeded()
        const progress = atlas.getByRole('progressbar', { name: '방문 경로 진행률' })
        await expect(atlas.getByRole('button', { name: '영역 맞춤', exact: true })).toBeEnabled({ timeout: 15000 })
        // 후반 일차의 장소도 초기 지도 데이터와 본문에 포함되어 있어야 합니다.
        await expect(page.locator('.journal__places button')).toHaveCount(12)
        const replay = atlas.getByRole('button', { name: /경로 (일시정지|재생|다시 보기)/ })
        if ((await replay.textContent())?.includes('다시 보기')) await replay.click()
        if ((await replay.textContent())?.includes('재생')) await replay.click()
        await expect.poll(async () => Number(await progress.getAttribute('value'))).toBeGreaterThan(0)
        await atlas.getByRole('button', { name: '경로 일시정지' }).click()
        const paused = await progress.getAttribute('value')
        await page.waitForTimeout(200)
        await expect(progress).toHaveAttribute('value', paused!)
        await atlas.getByRole('button', { name: '경로 재생', exact: true }).click()
        await expect(progress).toHaveAttribute('value', '1', { timeout: 10000 })
        await expect(atlas.getByRole('button', { name: '경로 다시 보기' })).toBeVisible()
        await atlas.screenshot({ path: testInfo.outputPath(`sendai-${width}.png`) })
        await atlas.getByRole('button', { name: '경로 다시 보기' }).click()
        await expect.poll(async () => Number(await progress.getAttribute('value'))).toBeLessThan(1)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
        expect(errors).toEqual([])
    })
}

test('모션 감소와 상세 지도 연결 실패에서도 방문 경로를 표시한다', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.route('https://tiles.openfreemap.org/**', (route) => route.abort())
    await page.goto('journeys/2026-osaka/')
    const atlas = page.locator('.journal__layout .atlas')
    await atlas.scrollIntoViewIfNeeded()
    await expect(atlas.getByRole('button', { name: '영역 맞춤', exact: true })).toBeEnabled({ timeout: 15000 })
    await expect(atlas.getByRole('progressbar', { name: '방문 경로 진행률' })).toHaveAttribute('value', '1')
    await expect(atlas.locator('canvas')).toBeVisible()
    await expect(atlas.locator('.atlas__static')).toHaveCount(0)
    await expect(page.locator('.journal__places button')).toHaveCount(8)
    await atlas.screenshot({ path: testInfo.outputPath('osaka-fallback.png') })
})

test('여행 상세 지도와 경로 컨트롤의 라이트 및 다크 접근성', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('journeys/2026-sendai/')
    const atlas = page.locator('.journal__layout .atlas')
    await atlas.scrollIntoViewIfNeeded()
    await expect(atlas.getByRole('button', { name: '영역 맞춤', exact: true })).toBeEnabled({ timeout: 15000 })
    for (const theme of ['light', 'dark']) {
        await page.locator('.header__tools select').selectOption(theme)
        const result = await new AxeBuilder({ page })
            .include('.journal__layout aside')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
            .analyze()
        expect(
            result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
            theme
        ).toEqual([])
    }
})
