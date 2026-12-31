import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import {
  demoReleases,
  summarize,
  relativeISO,
  DEFAULT_FILTERS,
  filterReleases,
  validDate,
  todayISO,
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
                  const box = svg?.getBoundingClientRect()
                  const labels = legend?.getBoundingClientRect()
                  return (
                    !!box &&
                    !!labels &&
                    Math.abs(box.width - graph.clientWidth) <= 1 &&
                    (box.bottom <= labels.top + 1 ||
                      box.right <= labels.left + 1)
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
      const releaseDate = demoReleases()[0].date
      if (releaseDate.slice(0, 7) !== todayISO().slice(0, 7))
        await page
          .getByRole('button', { name: 'Next month', exact: true })
          .click()
      await page
        .locator(
          '.rd-calendar-workspace [data-day="' + releaseDate + '"] button',
        )
        .click()
      await expect(
        page.locator('.calendar-panel .agenda-release'),
      ).toContainText('After the Rain')
      await page.locator('.topbar nav button').last().click()
      await layout()
      await audit()
    },
  )
}

test('chart choice follows keyboard, filters, navigation and reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/')
  const chart = page.getByRole('combobox', { name: 'Chart type' })
  const values = page.locator('.status-card:visible .legend strong')
  await expect(chart).toHaveValue('ring')
  await expect(page.locator('.ring-total strong')).toHaveText('6')
  await chart.focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(chart).toHaveValue('bars')
  await expect(chart).toBeFocused()
  await expect(values).toHaveText(['2', '1', '1', '2'])
  await page.getByLabel('Search releases').fill('Quiet Hours')
  await expect(page.locator('main .release-row')).toHaveCount(1)
  await expect(values).toHaveText(['2', '1', '1', '2'])
  await page.locator('.topbar nav button').last().click()
  await expect(chart).toHaveValue('bars')
  await page.reload()
  await expect(chart).toHaveValue('bars')
  await page.locator('.topbar nav button').last().click()
  for (const width of [320, 360, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect
      .poll(() =>
        page.locator('.chart-bars').evaluate((panel) => {
          const svg = panel.querySelector('svg')?.getBoundingClientRect()
          const labels = Array.from(panel.querySelectorAll('li'))
          return (
            !!svg &&
            labels.every(
              (row) =>
                row.querySelector('span')!.getBoundingClientRect().right <=
                  svg.left &&
                row.querySelector('strong')!.getBoundingClientRect().left >=
                  svg.right,
            ) &&
            document.documentElement.scrollWidth <= window.innerWidth
          )
        }),
      )
      .toBe(true)
  }
  await chart.selectOption('ring')
  await expect(values).toHaveText(['2', '1', '1', '2'])
})

test('empty chart, single status, zero views and unknown clicks', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const nav = page.locator('.mobile-dock')
  await page.getByRole('button', { name: 'Remove samples' }).click()
  await nav.getByText('Insights').click()
  await expect(page.locator('.status-card')).toContainText('Add a release')
  await expect(page.locator('.status-graph')).toHaveCount(0)
  await nav.getByText('Add release').click()
  await page.getByLabel('Release title').fill('Test record')
  await page.locator('summary').click()
  await page.getByLabel('Views', { exact: true }).fill('0')
  await page.getByRole('button', { name: 'Save release' }).click()
  await nav.getByText('Insights').click()
  await expect(page.locator('.marketing-numbers strong')).toHaveText(['0', '—'])
  await expect(page.locator('.ring-total')).toHaveText('1release')
  await expect(page.locator('.status-graph svg').first()).toBeVisible()
  await page.getByLabel('Chart type').selectOption('bars')
  await expect(page.locator('.legend strong')).toHaveText(['1', '0', '0', '0'])
  await expect(page.locator('.status-graph')).toHaveCSS(
    'animation-name',
    'none',
  )
})

test('featured artwork, due alerts and short-film editing', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/')
  const feature = page.locator('.featured')
  await expect(feature.locator('.record .cover-0')).toBeVisible()
  await expect(feature).toContainText('Due in 3 days')
  await expect(feature.locator('small')).toHaveCSS('color', 'rgb(40, 27, 39)')
  expect(
    await feature
      .locator('h2')
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
  ).toBeGreaterThan(32)
  await expect(page.locator('.right-rail .alert-panel')).toHaveCount(0)
  await page
    .locator('main')
    .getByRole('button', { name: 'Edit Last Train Home' })
    .click()
  await page.getByLabel('Release date').fill(relativeISO(1))
  await page.getByRole('button', { name: 'Save release' }).click()
  await expect(feature.locator('.reel .cover-1')).toBeVisible()
  await expect(feature).toContainText('Due tomorrow')
  await expect(page.locator('.right-rail .alert-panel')).toContainText(
    'After the Rain',
  )
  await page.setViewportSize({ width: 320, height: 810 })
  await expect(page.locator('.due-banner')).toContainText('After the Rain')
  await expect(feature.locator('.medium')).toHaveCSS(
    'transition-duration',
    '0s',
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  )
  await feature.click()
  await expect(page.getByLabel('Release title')).toHaveValue('Last Train Home')
})

test('ring keyboard exploration shows matching status counts and restores total', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/')
  const graph = page.locator('.right-rail .status-graph')
  const center = graph.locator('.ring-total')
  const explorer = graph.locator('[data-slot="chart-explorer"]')
  await explorer.focus()
  await expect(center).toHaveText('2Draft')
  await page.keyboard.press('ArrowRight')
  await expect(center).toHaveText('1In production')
  await page.keyboard.press('Escape')
  await expect(center).toHaveText('6releases')
  await explorer.blur()
  await expect(center).toHaveText('6releases')
})

test.describe('touch exploration', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 920 } })
  test('tap a segment again to restore the release total', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Insights', exact: true }).tap()
    const graph = page.locator('.status-graph')
    const center = graph.locator('.ring-total')
    const segment = graph.locator('path[fill="transparent"]').nth(2)
    await expect(segment).toBeVisible()
    const position = { x: 138, y: 122 }
    await graph.tap({ position })
    await expect(center).toHaveText('1Scheduled')
    await graph.tap({ position })
    await expect(center).toHaveText('6releases')
  })
})
