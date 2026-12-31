import { test, expect } from "@playwright/test";
import { addMonths, format, parseISO, startOfMonth } from "date-fns";

for (const viewport of [
  { width: 1278, height: 664 },
  { width: 390, height: 710 },
]) {
  test(`date picker month caption and modal scroll stacking at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await page.goto("/");
    await page
      .getByRole("button", { name: "Edit After the Rain", exact: true })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    const header = dialog.locator(".sheet-inner > header");
    const date = dialog.getByRole("textbox", {
      name: "Release date",
      exact: true,
    });
    const trigger = dialog.getByRole("button", { name: "Open date picker" });
    await trigger.click();
    const calendar = dialog.locator(".rd-calendar-picker");
    const caption = calendar.locator(".rdcal-caption-label");
    const previous = calendar.getByRole("button", {
      name: "Previous month",
      exact: true,
    });
    const next = calendar.getByRole("button", {
      name: "Next month",
      exact: true,
    });
    await expect(calendar).toBeVisible();
    await expect(caption).toHaveText(
      format(parseISO(await date.inputValue()), "MMMM yyyy"),
    );
    await expect
      .poll(async () =>
        dialog.evaluate((el) => {
          const headerBottom = el
            .querySelector(".sheet-inner > header")!
            .getBoundingClientRect().bottom;
          const navTop = el
            .querySelector(".rd-calendar-picker .rdcal-nav-button")!
            .getBoundingClientRect().top;
          return navTop >= headerBottom - 1;
        }),
      )
      .toBeTruthy();
    await page.screenshot({
      path: `test-results/calendar-aligned-${viewport.width}.png`,
      animations: "disabled",
    });
    // Force the precise scroll position where the calendar navigation used to paint
    // over the sticky Edit release heading. Check actual hit-test stacking, not
    // just the visibility of elements (which Playwright considers visible behind overlays).
    const overlap = await dialog.evaluate((el) => {
      const head = el.querySelector(".sheet-inner > header")!;
      const nav = el.querySelector(".rd-calendar-picker .rdcal-nav-button")!;
      el.scrollTop +=
        nav.getBoundingClientRect().top - head.getBoundingClientRect().top - 8;
      const h = head.getBoundingClientRect(),
        r = nav.getBoundingClientRect();
      const x = r.left + r.width / 2,
        y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      return {
        overlap: y >= h.top && y < h.bottom,
        headerOnTop: !!hit && head.contains(hit),
        header: [h.top, h.bottom],
        nav: [r.top, r.bottom],
      };
    });
    expect(overlap.overlap, JSON.stringify(overlap)).toBeTruthy();
    expect(overlap.headerOnTop, JSON.stringify(overlap)).toBeTruthy();
    await expect(
      header.getByRole("heading", { name: "Edit release" }),
    ).toBeVisible();
    await page.screenshot({
      path: `test-results/calendar-scroll-${viewport.width}.png`,
      animations: "disabled",
    });
    // Scroll the picker back below the sticky header; it remains interactive.
    await dialog.evaluate((el) => {
      const h = el
        .querySelector(".sheet-inner > header")!
        .getBoundingClientRect();
      const n = el
        .querySelector(".rd-calendar-picker .rdcal-nav-button")!
        .getBoundingClientRect();
      el.scrollTop += n.top - h.bottom - 10;
    });
    const selected = startOfMonth(parseISO(await date.inputValue()));
    await next.click();
    await expect(caption).toHaveText(
      format(addMonths(selected, 1), "MMMM yyyy"),
    );
    await previous.click();
    await expect(caption).toHaveText(format(selected, "MMMM yyyy"));
    await page.keyboard.press("Escape");
    await expect(calendar).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(dialog).toBeVisible();
  });
}
