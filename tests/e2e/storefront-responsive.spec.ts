import { test, expect } from "@playwright/test";

const CORE_ROUTES = ["/", "/shop", "/size-chart", "/about", "/contact", "/faq"];

test.describe("Storefront mobile-first responsiveness", () => {
  for (const route of CORE_ROUTES) {
    test(`no horizontal overflow on ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("header")).toBeVisible();
      await expect(page.locator("main")).toBeVisible();

      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
    });
  }

  test("mobile nav drawer opens and closes on 375px viewport", async ({ page, viewport }) => {
    test.skip(!viewport || viewport.width >= 1024, "Mobile/tablet drawer test");
    await page.goto("/", { waitUntil: "networkidle" });

    const menuToggle = page.getByTestId("mobile-menu-toggle");
    await expect(menuToggle).toBeVisible();
    await menuToggle.click();

    const drawer = page.getByTestId("mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Shop" })).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Size Chart" })).toBeVisible();

    await page.getByTestId("mobile-menu-close").click();
    await expect(drawer).toBeHidden();
  });

  test("mobile filter drawer opens on /shop", async ({ page, viewport }) => {
    test.skip(!viewport || viewport.width >= 1024, "Mobile/tablet filter drawer test");
    await page.goto("/shop", { waitUntil: "networkidle" });

    const filterToggle = page.getByTestId("mobile-filter-toggle");
    await expect(filterToggle).toBeVisible();
    await filterToggle.click();

    const filterDrawer = page.getByTestId("mobile-filter-drawer");
    await expect(filterDrawer).toBeVisible();
    await expect(filterDrawer.getByText("Filter Products")).toBeVisible();

    await page.getByTestId("mobile-filter-close").click();
    await expect(filterDrawer).toBeHidden();
  });

  test("/size-chart renders measurement tables cleanly", async ({ page }) => {
    await page.goto("/size-chart", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /size chart/i })).toBeVisible();
    await expect(
      page.getByRole("main").getByText(/No replacement or return/i)
    ).toBeVisible();
    await expect(page.locator("table").first()).toBeVisible();
  });

  for (const { route, passwordId } of [
    { route: "/account/login", passwordId: "login-password" },
    { route: "/account/register", passwordId: "register-password" },
  ]) {
    test(`${route} can show and hide the password`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });

      const password = page.locator(`#${passwordId}`);
      await password.fill("sample-password");
      await page.getByRole("button", { name: "Show password" }).click();
      await expect(password).toHaveAttribute("type", "text");
      await expect(password).toHaveValue("sample-password");

      await page.getByRole("button", { name: "Hide password" }).click();
      await expect(password).toHaveAttribute("type", "password");
      await expect(password).toHaveValue("sample-password");
    });
  }

  test("product detail route handles graceful fallback or seeded product", async ({ page }) => {
    const response = await page.goto("/product/classic-cotton-medical-apron", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBeLessThan(500);
    await expect(page.locator("main")).toBeVisible();

    const noReturnNotice = page.getByText(/No replacement or return\. Please check the size chart before ordering\./i);
    const notFoundHeading = page.getByRole("heading", { name: /product not found/i });
    const hasNotice = (await noReturnNotice.count()) > 0;
    const hasNotFound = (await notFoundHeading.count()) > 0;
    expect(hasNotice || hasNotFound).toBeTruthy();
  });
});
