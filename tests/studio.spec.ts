import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {
  demoReleases,
  summarize,
  relativeISO,
  DEFAULT_FILTERS,
  filterReleases,
  validDate,
} from '../src/model'

test('local boundaries, statuses, missing figures and sample exclusion', () => {
  const day = '2028-02-29'
  const base = new Date(2028, 1, 29)
  const rows = demoReleases(base)
  expect(validDate(day)).toBe(true)
  expect(validDate('2027-02-29')).toBe(false)
  expect(summarize(rows, day).manualViewRecords).toBe(0)
  const live = [-1, 0, 7, 8].map((n, i) => ({
    ...rows[i],
    sample: false,
    date: relativeISO(n, base),
    views: i === 0 ? 0 : null,
  }))
  const all = [...live, ...rows.slice(4)]
  expect(filterReleases(all, '', DEFAULT_FILTERS, day).upcoming).toHaveLength(3)
  expect(summarize(all, day)).toMatchObject({
    due: live.slice(0, 3),
    manualViews: 0,
    manualViewRecords: 1,
    manualClickRecords: 0,
  })
})
for (const theme of ['light', 'dark'] as const) {
  test(
    theme + ' workspace, keyboard, overflow and contrast',
    async ({ page }) => {
      test.setTimeout(120000)
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      const layout = async () => {
        for (const width of [320, 360, 390, 430, 768, 1440]) {
          await page.setViewportSize({ width, height: 900 })
          await expect
            .poll(() =>
              page.locator('.status-graph:visible').evaluateAll((graphs) =>
                graphs.every((graph) => {
                  const svg = graph.querySelector('svg')
                  const legend = graph.nextElementSibling
                  return (
                    !!svg &&
                    !!legend &&
                    Math.abs(
                      svg.getBoundingClientRect().width - graph.clientWidth,
                    ) <= 1 &&
                    svg.getBoundingClientRect().bottom <=
                      legend.getBoundingClientRect().top
                  )
                }),
              ),
            )
            .toBe(true)
          expect(
            await page.evaluate(() =>
              [
                document.documentElement,
                ...document.querySelectorAll(
                  'dialog[open],.mini-calendar,.sheet-form',
                ),
              ]
                .filter((el) => el.scrollWidth > el.clientWidth + 1)
                .map((el) => el.className),
            ),
            String(width),
          ).toEqual([])
          if (width === 390 || width === 1440)
            await page.screenshot({
              path:
                'test-results/' +
                theme +
                width +
                (await page.locator('h1').innerText()) +
                ((await page.locator('dialog').count()) ? 'dialog' : '') +
                '.png',
              fullPage:
                width === 1440 && !(await page.locator('dialog').count()),
            })
        }
      }
      const audit = async () => {
        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze()
        expect
          .soft(
            violations.map((v) => [
              v.id,
              v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary]),
            ]),
          )
          .toEqual([])
      }
      await layout()
      await audit()
      const filter = page.locator('.filter-btn')
      await filter.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('dialog')).toBeVisible()
      await audit()
      await page.keyboard.press('Escape')
      await expect(filter).toBeFocused()
      await page.locator('.alert-panel button').first().click()
      await expect(page.getByLabel('Release title')).toHaveValue(
        'After the Rain',
      )
      await layout()
      await audit()
      await page.keyboard.press('Escape')
      await page.locator('.topbar nav button').nth(1).click()
      await layout()
      await audit()
      await page.locator('.has-event').first().click()
      await expect(page.locator('.calendar-panel .release-row')).toContainText(
        'After the Rain',
      )
      await page.locator('.topbar nav button').last().click()
      await layout()
      await audit()
    },
  )
}
