import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
for (const theme of ['light', 'dark']) {
    test(`주요 페이지 WCAG 자동 검사 ${theme}`, async ({ page }) => {
        test.setTimeout(60000)
        for (const path of ['', 'atlas/', 'journeys/', 'flights/', 'gallery/', 'passport/', 'wrapped/', 'stories/']) {
            await page.goto(`http://127.0.0.1:4173/triplog/${path}`)
            await page.locator('.header__tools select').selectOption(theme)
            await page.waitForLoadState('networkidle')
            const result = await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
                .analyze()
            expect(
                result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
                `${theme} ${path}`
            ).toEqual([])
        }
    })
}
