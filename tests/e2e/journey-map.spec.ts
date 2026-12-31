import { test, expect } from '@playwright/test'
import sendai from '../../data/details/2026-sendai.json' with { type: 'json' }
import osaka from '../../data/details/2026-osaka.json' with { type: 'json' }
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
        await expect(page.locator('.journal__places button')).toHaveCount(sendai.places.length)
        await expect(atlas.getByRole('button', { name: '본문 따라가기', exact: true })).toHaveAttribute(
            'aria-pressed',
            'true'
        )
        await expect(progress).toHaveAttribute('value', '1')
        await expect(atlas.getByRole('button', { name: '경로 일시정지' })).toHaveCount(0)
        await atlas.getByRole('button', { name: '경로 애니메이션 실행', exact: true }).click()
        await expect.poll(async () => Number(await progress.getAttribute('value'))).toBeGreaterThan(0)
        await atlas.getByRole('button', { name: '경로 일시정지' }).click()
        const paused = await progress.getAttribute('value')
        await page.waitForTimeout(200)
        await expect(progress).toHaveAttribute('value', paused!)
        await atlas.getByRole('button', { name: '경로 계속 재생', exact: true }).click()
        await expect(progress).toHaveAttribute('value', '1', { timeout: 10000 })
        await expect(atlas.getByRole('button', { name: '경로 애니메이션 다시 실행' })).toBeVisible()
        await atlas.screenshot({ path: testInfo.outputPath(`sendai-${width}.png`) })
        await atlas.getByRole('button', { name: '경로 애니메이션 다시 실행' }).click()
        await expect.poll(async () => Number(await progress.getAttribute('value'))).toBeLessThan(1)
        await atlas.getByRole('button', { name: '본문 따라가기', exact: true }).click()
        await expect(atlas.getByRole('button', { name: '본문 따라가기', exact: true })).toHaveAttribute(
            'aria-pressed',
            'true'
        )
        await expect(progress).toHaveAttribute('value', '1')
        await expect(atlas.getByRole('button', { name: '경로 애니메이션 실행', exact: true })).toBeVisible()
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
    await expect(page.locator('.journal__places button')).toHaveCount(osaka.places.length)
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

test('본문의 장소별 스크롤과 역방향 이동이 현재 지도 위치에 반영된다', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('journeys/2026-osaka/')
    const atlas = page.locator('.journal__layout .atlas')
    const location = page.locator('.journal__location strong')
    const moveTo = async (id: string) => {
        const anchor = page.locator(`.journal__place-anchor[data-place-id="${id}"]`).first()
        await expect(anchor).toBeAttached()
        await anchor.evaluate((element) =>
            window.scrollTo(0, scrollY + element.getBoundingClientRect().top - innerHeight * 0.35 + 2)
        )
        await expect(anchor).toHaveClass(/is-current/)
    }
    await moveTo('2026-osaka-stop-02')
    await expect(location).toHaveText('오사카성')
    await expect(atlas.getByRole('button', { name: '영역 맞춤', exact: true })).toBeEnabled({ timeout: 15000 })
    await moveTo('2026-osaka-stop-03')
    await expect(location).toHaveText('우메다 스카이빌딩')
    await moveTo('2026-osaka-stop-02')
    await expect(location).toHaveText('오사카성')
    // 재생 중에 다음 장소를 읽기 시작하면 본문 따라가기로 돌아옵니다.
    await atlas.getByRole('button', { name: '경로 애니메이션 실행', exact: true }).click()
    await expect(atlas.getByRole('button', { name: '경로 일시정지' })).toBeVisible()
    await moveTo('2026-osaka-stop-03')
    await expect(location).toHaveText('우메다 스카이빌딩')
    await expect(atlas.getByRole('button', { name: '본문 따라가기', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true'
    )
    await expect(atlas.getByRole('button', { name: '경로 애니메이션 실행', exact: true })).toBeVisible()
    await expect(page.locator('.journal__days [aria-current="step"]')).toHaveText('Day 2')
    await atlas.screenshot({ path: testInfo.outputPath('osaka-follow.png') })
})

test('같은 장소를 다시 방문한 본문도 방문 순서에 맞는 지점으로 구분한다', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto('journeys/2026-sendai/')
    for (const stop of ['01', '03', '01']) {
        const anchor = page.locator(`.journal__place-anchor[data-place-id="2026-sendai-stop-${stop}"]`).first()
        await expect(anchor).toBeAttached()
        await anchor.evaluate((element) =>
            window.scrollTo(0, scrollY + element.getBoundingClientRect().top - innerHeight * 0.35 + 2)
        )
        await expect(anchor).toHaveClass(/is-current/)
        await expect(page.locator('.journal__location strong')).toHaveText('센다이 공항')
    }
})

for (const width of [390, 768, 1440]) {
    test(`축약 본문에 생략된 블로그 지도 장소도 목록에서 연결된다 ${width}`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 1000 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto('journeys/2026-osaka/')
        await expect(page.locator('.journal__places button')).toHaveCount(osaka.places.length)
        await expect(page.locator('.journal__content .prose img')).toHaveCount(0)
        await expect(page.locator('#day-01 .prose a').last()).toHaveAttribute(
            'href',
            'https://blog.naver.com/illusion__is/224492699880'
        )
        if (width < 768) await page.getByRole('button', { name: '지도 보기 전환' }).click()
        const sourcePlace = osaka.places.find((place) => place.name === '돈키호테 도톤보리점')!
        await expect(page.locator(`.prose [data-place-id="${sourcePlace.id}"]`)).toHaveCount(0)
        const list = page.locator('#day-01 .journal__place-list')
        await expect(list).not.toHaveAttribute('open')
        await list.locator('summary').click()
        const button = list.locator(`[data-place-id="${sourcePlace.id}"]`)
        await expect(button).toBeVisible()
        await expect(
            page.locator('.journal__layout .atlas').getByRole('button', { name: '영역 맞춤', exact: true })
        ).toBeEnabled({ timeout: 15000 })
        await button.evaluate((element) =>
            window.scrollTo(0, scrollY + element.getBoundingClientRect().top - innerHeight * 0.35 + 2)
        )
        await expect(page.locator('.journal__location strong')).toHaveText(sourcePlace.name)
        await expect(button).toHaveClass(/is-current/)
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
        await page.screenshot({ path: testInfo.outputPath(`osaka-summary-${width}.png`) })
    })
}
