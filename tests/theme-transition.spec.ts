import { test, expect } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`theme toggle is persistent and respects reduced motion (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark", reducedMotion });
    await page.addInitScript(() => {
      const w = window as Window & { themeTransitions: number };
      w.themeTransitions = 0;
      const original = document.startViewTransition;
      if (original)
        document.startViewTransition = function (callback) {
          w.themeTransitions++;
          return original.call(document, callback);
        };
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-theme", "dark");
    const toggle = page.getByRole("button", { name: "Switch to light mode" });
    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", "light");
    await expect(
      page.getByRole("button", { name: "Switch to dark mode" }),
    ).toBeFocused();
    expect(
      await page.evaluate(() => localStorage.getItem("release-desk.theme")),
    ).toBe("light");
    const supported = await page.evaluate(
      () => typeof document.startViewTransition === "function",
    );
    const count = await page.evaluate(
      () => (window as Window & { themeTransitions: number }).themeTransitions,
    );
    expect(count).toBe(reducedMotion === "reduce" || !supported ? 0 : 1);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            !document
              .getAnimations()
              .some(
                (a) =>
                  a.playState === "running" &&
                  a.effect instanceof KeyframeEffect &&
                  a.effect.pseudoElement?.includes("view-transition"),
              ),
        ),
      )
      .toBeTruthy();
    await page.reload();
    await expect(root).toHaveAttribute("data-theme", "light");
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(root).toHaveAttribute("data-theme", "dark");
    expect(errors).toEqual([]);
  });
}

test("theme switch still works without the View Transition API", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(document, "startViewTransition", {
      value: undefined,
      configurable: true,
    }),
  );
  await page.emulateMedia({
    colorScheme: "dark",
    reducedMotion: "no-preference",
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
