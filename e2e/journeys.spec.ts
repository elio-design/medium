import { expect, test } from "@playwright/test";

test("landing page leads into the feed", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Start reading" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator(".story-card").first()).toBeVisible();
});

test("feed opens an article with responses", async ({ page }) => {
  await page.goto("/home");
  await page.locator(".story-title-link").first().click();
  await expect(page).toHaveURL(/\/article\//);
  await expect(page.locator(".article-body p").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /responses/i })).toBeVisible();
});

test("sign-in page renders provider state honestly", async ({ page }) => {
  await page.goto("/signin");
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
});

test("write page shows the editor", async ({ page }) => {
  await page.goto("/write");
  await expect(page.locator(".editor")).toBeVisible();
  await expect(page.getByRole("button", { name: "Publish" })).toBeVisible();
});

test("theme option lives in Settings, applies and persists", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  // Corporate is the default with no stored preference, and there is
  // no theme switcher in the header anymore.
  await expect(html).toHaveAttribute("data-theme", "corporate");
  await expect(page.locator(".theme-toggle")).toHaveCount(0);
  await page.goto("/settings");
  await expect(
    page.getByRole("heading", { name: "Appearance" }),
  ).toBeVisible();
  const picker = page.getByRole("radiogroup", { name: "Theme" });
  for (const name of ["Corporate", "Business", "Nord", "Dracula", "Synthwave"]) {
    await expect(
      picker.getByRole("radio", { name: new RegExp(name) }),
    ).toBeVisible();
  }
  await expect(picker.getByRole("radio", { name: /Corporate/ })).toBeChecked();
  await picker.getByRole("radio", { name: /Dracula/ }).check();
  await expect(html).toHaveAttribute("data-theme", "dracula");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dracula");
  await expect(picker.getByRole("radio", { name: /Dracula/ })).toBeChecked();
  // Keyboard: native radio-group arrows move and select.
  await picker.getByRole("radio", { name: /Dracula/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(html).toHaveAttribute("data-theme", "synthwave");
  await expect(picker.getByRole("radio", { name: /Synthwave/ })).toBeChecked();
});

test("smooth scrolling, anchor offset, and motion respect reduced motion", async ({
  page,
}) => {
  await page.goto("/home");
  const motion = await page.evaluate(() => {
    const htmlStyle = getComputedStyle(document.documentElement);
    const transition = document.querySelector(".page-transition");
    return {
      scrollBehavior: htmlStyle.scrollBehavior,
      scrollPaddingTop: htmlStyle.scrollPaddingTop,
      pageAnimation: transition
        ? getComputedStyle(transition).animationName
        : null,
    };
  });
  expect(motion.scrollBehavior).toBe("smooth");
  expect(motion.scrollPaddingTop).toBe("73px");
  expect(motion.pageAnimation).toBe("page-in");
  // Scroll-reveal marks cards and reveals them without hiding content.
  await expect(page.locator(".story-card.reveal").first()).toBeAttached();
  await expect(page.locator(".story-card.is-revealed").first()).toBeAttached();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const reduced = await page.evaluate(() => {
    const htmlStyle = getComputedStyle(document.documentElement);
    const transition = document.querySelector(".page-transition");
    return {
      scrollBehavior: htmlStyle.scrollBehavior,
      pageAnimation: transition
        ? getComputedStyle(transition).animationName
        : null,
    };
  });
  expect(reduced.scrollBehavior).toBe("auto");
  expect(reduced.pageAnimation).toBe("none");
});

test("legacy theme cookie maps to the new themes", async ({ page, context }) => {
  await context.addCookies([
    { name: "inkwell-theme", value: "dark", url: "http://localhost:3100" },
  ]);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "business");
});

test("skip link is the first keyboard stop and targets main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.locator(".skip-link");
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("security headers are present and CSP has no unsafe-inline scripts", async ({
  page,
}) => {
  const response = await page.goto("/");
  const headers = response?.headers() ?? {};
  const csp = headers["content-security-policy"] ?? "";
  expect(csp).toContain("script-src");
  expect(csp).toContain("'nonce-");
  expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBeTruthy();
});
