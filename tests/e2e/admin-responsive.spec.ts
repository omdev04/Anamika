import { test, expect } from "@playwright/test";

const ADMIN_ROUTES = [
  "/admin/login",
  "/admin",
  "/admin/appearance",
  "/admin/orders",
  "/admin/products",
];

test.describe("Admin dashboard responsiveness", () => {
  for (const route of ADMIN_ROUTES) {
    test(`no horizontal overflow on ${route}`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status()).toBeLessThan(500);
      await expect(page.locator("main")).toBeVisible();

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
    });
  }

  test("mobile sidebar drawer opens and closes cleanly on 375px/768px viewport", async ({
    page,
    viewport,
  }) => {
    test.skip(!viewport || viewport.width >= 1024, "Mobile/tablet drawer test");
    await page.goto("/admin", { waitUntil: "domcontentloaded" });

    const menuToggle = page.getByTestId("admin-mobile-menu-toggle");
    await expect(menuToggle).toBeVisible();
    await menuToggle.click();

    const drawer = page.getByTestId("admin-mobile-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Orders" })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Appearance" })).toBeVisible();

    await page.getByTestId("admin-mobile-menu-close").click();
    await expect(drawer).toBeHidden();
  });

  test("/admin/appearance fails closed when DB is offline without exposing editor or overflow", async ({
    page,
  }) => {
    await page.goto("/admin/appearance", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /appearance/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /authentication unavailable/i })).toBeVisible();
    await expect(page.getByTestId("appearance-live-preview")).toHaveCount(0);

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
  });

  test("/admin/login renders accessible form cleanly", async ({ page }) => {
    await page.goto("/admin/login", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /admin sign in/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });
});
