import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { format, addMonths, startOfMonth } from 'date-fns'
import { todayISO } from '../src/model'

for (const theme of ['dark', 'light'] as const) {
  test(
    theme + ' editor and calendar controls, validation and persistence',
    async ({ page }) => {
      test.setTimeout(90_000)
      page.setDefaultTimeout(8000)
      const width = theme === 'dark' ? 390 : 1440
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('/')
      await page.evaluate(() => document.fonts.ready)
      const add = page.locator(width < 600 ? '.mobile-add' : '.desktop-add')
      await add.click()
      const dialog = page.getByRole('dialog')
      const title = dialog.getByLabel('Release title')
      const date = dialog.getByRole('textbox', {
        name: 'Release date',
        exact: true,
      })
      const save = dialog.getByRole('button', { name: 'Save release' })
      await expect(dialog).toBeVisible()
      await page.screenshot({
        path: 'test-results/form-' + theme + '-' + width + '.png',
        animations: 'disabled',
      })
      await save.click()
      await expect(title).toHaveAttribute('aria-invalid', 'true')
      await expect(title).toBeFocused()
      await title.fill(' Calendar check ')
      await date.fill('2027-02-29')
      await save.click()
      await expect(date).toHaveAttribute('aria-invalid', 'true')
      await expect(date).toBeFocused()
      const media = dialog.getByRole('combobox', {
        name: 'Media type',
        exact: true,
      })
      await media.focus()
      await media.press('Enter')
      await expect(dialog.getByRole('listbox')).toBeVisible()
      await page.screenshot({
        path: 'test-results/form-select-' + theme + '-' + width + '.png',
        animations: 'disabled',
      })
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(media).toContainText('Short film')
      await expect(media).toBeFocused()
      const status = dialog.getByRole('combobox', {
        name: 'Status',
        exact: true,
      })
      await status.click()
      await dialog
        .getByRole('option', { name: 'Scheduled', exact: true })
        .click()
      await expect(status).toContainText('Scheduled')
      const picker = dialog.getByRole('button', { name: 'Open date picker' })
      await picker.click()
      const cal = dialog.locator('.rd-calendar-picker')
      await expect(cal).toBeVisible()
      const next = cal.getByRole('button', { name: 'Next month', exact: true })
      await next.click()
      const month = startOfMonth(addMonths(new Date(), 1))
      await expect(cal.locator('.rdcal-caption-label')).toHaveText(
        format(month, 'MMMM yyyy'),
      )
      const iso = todayISO(month)
      const day = cal.locator('[data-day="' + iso + '"] button')
      await expect(day).toBeVisible()
      await day.focus()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('Enter')
      const selectedDate = todayISO(
        new Date(month.getFullYear(), month.getMonth(), 2),
      )
      await expect(date).toHaveValue(selectedDate)
      await expect(cal).toHaveCount(0)
      await expect(picker).toBeFocused()
      await picker.click()
      await expect(
        cal.locator('[data-day="' + selectedDate + '"]'),
      ).toHaveAttribute('aria-selected', 'true')
      await page.screenshot({
        path: 'test-results/form-date-' + theme + '-' + width + '.png',
        animations: 'disabled',
      })
      await page.keyboard.press('Escape')
      await expect(cal).toHaveCount(0)
      await expect(dialog).toBeVisible()
      await dialog.getByText('Optional manual campaign metrics').click()
      await dialog.getByLabel('Views', { exact: true }).fill('-1')
      await save.click()
      await expect(dialog.getByLabel('Views', { exact: true })).toHaveAttribute(
        'aria-invalid',
        'true',
      )
      await dialog.getByLabel('Views', { exact: true }).fill('0')
      await save.click()
      await expect(dialog).toHaveCount(0)
      await expect(
        page
          .locator('main')
          .getByRole('button', { name: 'Edit Calendar check' }),
      ).toBeVisible()
      await page.reload()
      await page
        .locator(width < 600 ? '.mobile-dock' : '.topbar')
        .getByRole('button', { name: 'Calendar', exact: true })
        .click()
      await page
        .locator('.rd-calendar-workspace')
        .getByRole('button', { name: 'Next month', exact: true })
        .click()
      const cell = page.locator(
        '.rd-calendar-workspace [data-day="' + selectedDate + '"] button',
      )
      await expect(cell).toHaveAccessibleName(/release/)
      await cell.click()
      const agenda = page.locator('.calendar-agenda')
      await expect(agenda).toContainText('Calendar check')
      await page.screenshot({
        path: 'test-results/calendar-' + theme + '-' + width + '.png',
        animations: 'disabled',
        fullPage: width === 1440,
      })
      for (const w of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width: w, height: 900 })
        expect(
          await page.evaluate(() =>
            [
              document.documentElement,
              ...document.querySelectorAll('.rd-calendar,.calendar-panel'),
            ].every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
          String(w),
        ).toBeTruthy()
      }
      await page.setViewportSize({ width, height: 900 })
      const calendarAudit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
      expect(
        calendarAudit.violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target),
        ]),
      ).toEqual([])
      await agenda.getByRole('button', { name: /Calendar check/ }).click()
      await expect(
        dialog.getByRole('textbox', { name: 'Release date', exact: true }),
      ).toHaveValue(selectedDate)
      await page.keyboard.press('Escape')
      await expect(agenda).toContainText('Calendar check')
      await agenda
        .getByRole('button', {
          name:
            'Add release on ' +
            format(
              new Date(month.getFullYear(), month.getMonth(), 2),
              'MMM d, yyyy',
            ),
        })
        .click()
      await expect(
        dialog.getByRole('textbox', { name: 'Release date', exact: true }),
      ).toHaveValue(selectedDate)
      await page.setViewportSize({ width: 320, height: 710 })
      await picker.click()
      await expect(cal).toBeVisible()
      expect(
        await page.evaluate(() =>
          [
            document.querySelector('dialog')!,
            ...document.querySelectorAll('.release-editor,.rd-calendar'),
          ].every((el) => el.scrollWidth <= el.clientWidth + 1),
        ),
      ).toBeTruthy()
      const pickerAudit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
      expect(
        pickerAudit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      ).toEqual([])
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
      expect(errors).toEqual([])
    },
  )
}
