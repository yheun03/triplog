import { test, expect } from '@playwright/test'

for (const width of [360, 768, 1280]) {
    for (const english of [false, true]) {
        test(`통합 GNB와 하위 메뉴 ${width} ${english ? 'en' : 'ko'}`, async ({ page }, testInfo) => {
            await page.setViewportSize({ width, height: 900 })
            const prefix = english ? 'en/' : ''
            const path = (section: string) => `/triplog/${prefix}${section}/`
            await page.goto(path('flights'))
            const navigation = page.locator('#navigation')
            const toggle = page.locator('.header__toggle')
            const openMenu = async () => {
                if (width < 1024) await toggle.click()
            }
            const fitsViewport = async () => {
                expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
            }
            if (width < 1024) {
                await expect(navigation).toBeHidden()
                await expect(toggle.locator('svg.lucide-menu')).toBeVisible()
                await toggle.click()
                await expect(toggle).toHaveAttribute('aria-expanded', 'true')
                await expect(toggle.locator('svg.lucide-x')).toBeVisible()
                await page.keyboard.press('Escape')
                await expect(navigation).toBeHidden()
                await expect(toggle).toBeFocused()
                await toggle.click()
                await page.locator('.stats').first().click()
                await expect(navigation).toBeHidden()
            }
            await page.evaluate(() => window.scrollTo(0, 400))
            await expect(page.locator('.header')).toHaveCSS('position', 'sticky')
            expect((await page.locator('.header').boundingBox())?.y).toBe(0)
            await page.evaluate(() => window.scrollTo(0, 0))
            await openMenu()
            await expect(navigation.getByRole('link')).toHaveCount(4)
            await expect(navigation.getByRole('link')).toHaveText(
                english
                    ? ['Atlas', 'Journeys', 'Flights', 'Memories']
                    : ['세계지도', '여행 기록', '비행 기록', '추억 모음']
            )
            await fitsViewport()
            const journeys = navigation.locator(`a[href="${path('journeys')}"]`)
            await journeys.focus()
            await page.keyboard.press('Enter')
            await expect(page).toHaveURL(new RegExp(`${path('journeys')}$`))
            if (width < 1024) await expect(toggle).toHaveAttribute('aria-expanded', 'false')
            const subnav = page.locator('.section-nav')
            await expect(subnav.getByRole('link')).toHaveCount(2)
            await subnav.locator(`a[href="${path('stories')}"]`).click()
            await expect(page).toHaveURL(new RegExp(`${path('stories')}$`))
            await expect(journeys).toHaveClass(/is-active/)
            await expect(subnav.locator('[aria-current="page"]')).toHaveAttribute('href', path('stories'))
            await openMenu()
            const memories = navigation.locator(`a[href="${path('gallery')}"]`)
            await memories.click()
            await expect(subnav.getByRole('link')).toHaveCount(3)
            for (const section of ['passport', 'wrapped', 'gallery']) {
                await subnav.locator(`a[href="${path(section)}"]`).click()
                await expect(page).toHaveURL(new RegExp(`${path(section)}$`))
                await expect(memories).toHaveClass(/is-active/)
                await expect(subnav.locator('[aria-current="page"]')).toHaveAttribute('href', path(section))
                await fitsViewport()
            }
            await page.locator('.header__tools select').selectOption('dark')
            await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
            await page.reload()
            await expect(subnav.locator('[aria-current="page"]')).toHaveAttribute('href', path('gallery'))
            await page.screenshot({ path: testInfo.outputPath(`navigation-${width}-${english ? 'en' : 'ko'}.png`) })
            await page.locator('.header .logo').click()
            await expect(page).toHaveURL(new RegExp(`/triplog/${prefix}$`))
            await expect(subnav).toHaveCount(0)
        })
    }
}
