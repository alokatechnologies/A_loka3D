import { test, expect } from "@playwright/test";

test.describe("ALOKA AI Marketing Website E2E Tests", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("01. should load page with valid title and meta description", async ({ page }) => {
    await expect(page).toHaveTitle(/ALOKA AI — Intelligence Beyond Limits/i);
    const metaDesc = page.locator('meta[name="description"]');
    await expect(metaDesc).toHaveAttribute("content", /ALOKA AI/i);
  });

  test("02. should display navigation with brand logo and clean links", async ({ page }) => {
    const brand = page.locator('a[aria-label="ALOKA AI Home"]').first();
    await expect(brand).toBeVisible();

    await expect(page.locator('a[href="#about"]').first()).toBeVisible();
    await expect(page.locator('a[href="#capabilities"]').first()).toBeVisible();
    await expect(page.locator('a[href="#experience"]').first()).toBeVisible();
    await expect(page.locator('a[href="#contact"]').first()).toBeVisible();

    // Verify Personas link is completely absent
    await expect(page.locator('a[href="#personas"]')).toHaveCount(0);
  });

  test("03. should render Hero with headline and 3D Core container", async ({ page }) => {
    const headline = page.getByRole("heading", { name: /INTELLIGENCE/i });
    await expect(headline).toBeVisible();

    const exploreBtn = page.getByRole("link", { name: /EXPLORE ALOKA/i }).first();
    await expect(exploreBtn).toBeVisible();

    const threeContainer = page.locator('[aria-label="Interactive 3D ALOKA Metallic AI Core"]');
    await expect(threeContainer).toBeVisible();
  });

  test("04. should render all 6 AI Capabilities", async ({ page }) => {
    const capabilitiesHeading = page.getByRole("heading", { name: /POWERFUL FEATURES/i });
    await expect(capabilitiesHeading).toBeVisible();

    await expect(page.getByText("AI Conversations")).toBeVisible();
    await expect(page.getByText("Voice Intelligence")).toBeVisible();
    await expect(page.getByText("Smart Automation")).toBeVisible();
    await expect(page.getByText("Appointment Assistance")).toBeVisible();
    await expect(page.getByText("Hotel Discovery")).toBeVisible();
    await expect(page.getByText("Web Actions")).toBeVisible();
  });

  test("05. should support interaction in the demo interface", async ({ page }) => {
    const expHeading = page.getByRole("heading", { name: /CHAT\. SPEAK\. EXPLORE\./i });
    await expect(expHeading).toBeVisible();

    const tryDemoBtn = page.getByRole("button", { name: /Try Demo/i });
    await tryDemoBtn.click();

    await expect(page.getByText(/Hello! I'm ALOKA/i)).toBeVisible();
  });

  test("06. should expand FAQ items when clicked", async ({ page }) => {
    const firstFaqBtn = page.getByRole("button", { name: /What is ALOKA AI\?/i });
    await expect(firstFaqBtn).toBeVisible();

    const secondFaqBtn = page.getByRole("button", { name: /How does ALOKA adapt to different tasks and workflows\?/i });
    await secondFaqBtn.click();

    await expect(page.getByText(/ALOKA dynamically routes tasks across specialized cognitive models/i)).toBeVisible();
  });
});
