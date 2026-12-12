import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/home",
  "/article/the-quiet-power-of-boring-design",
  "/signin",
  "/search",
  "/settings",
];

for (const path of PAGES) {
  test(`axe: no serious/critical violations on ${path} (corporate default)`, async ({
    page,
  }) => {
    await page.goto(path);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
    expect(blocking).toEqual([]);
  });

  for (const theme of ["business", "nord", "dracula", "synthwave"]) {
    test(`axe: no serious/critical violations on ${path} (${theme})`, async ({
      page,
      context,
    }) => {
      await context.addCookies([
        { name: "inkwell-theme", value: theme, url: "http://localhost:3100" },
      ]);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const blocking = results.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    );
      expect(blocking).toEqual([]);
    });
  }
}
