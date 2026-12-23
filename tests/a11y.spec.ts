import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Automated accessibility checks (contrast, labels, landmarks, ARIA) on every
// page, in each theme. Catches regressions, not everything a person would.
const pages = ["/", "/projects", "/experience", "/resume", "/bug-log", "/bug-log/62-cars-wrong-fuel", "/bug-log/one-account-two-owners", "/bug-log/twice-the-bus-stops", "/projects/carinfo", "/projects/neighbourhood-today", "/projects/bystander", "/projects/timevault", "/projects/mizan"];
const themes = ["light", "dark", "green", "amber"] as const;

for (const theme of themes) {
  for (const path of pages) {
    test(`${path} in ${theme} passes axe`, async ({ page, isMobile }) => {
      test.skip(isMobile && theme !== "light", "themes checked on desktop");
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const summary = results.violations.map(
        (v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`
      );
      expect(summary).toEqual([]);
    });
  }
}

// WCAG 1.4.10 (reflow): content has to fit a 320px-wide window, which is what 400%
// zoom on a laptop comes to, without sideways scrolling.
for (const path of pages) {
  test(`${path} fits a 320px window`, async ({ page, isMobile }) => {
    test.skip(isMobile, "the viewport is set below");
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "page scrolls sideways at 320px").toBeLessThanOrEqual(0);
    const overlap = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll(".site-header a, .site-header button")]
        .filter((el) => (el as HTMLElement).offsetParent)
        .map((el) => el.getBoundingClientRect());
      return boxes.some((box, i) => i > 0 && box.left < boxes[i - 1].right);
    });
    expect(overlap, "menu items overlap at 320px").toBe(false);
  });
}

// In Windows high-contrast (forced colours) the page's own colours are replaced,
// so nothing may depend on them to stay visible or laid out.
for (const path of pages) {
  test(`${path} holds up in forced-colours mode`, async ({ page, isMobile }) => {
    test.skip(isMobile, "layout doesn't depend on the screen here");
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("h1").first()).toBeVisible();
    for (const name of ["Projects", "Experience", "Resume"]) {
      await expect(page.getByRole("link", { name, exact: true }).first()).toBeVisible();
    }
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(fits, "page scrolls sideways").toBe(true);
  });
}
