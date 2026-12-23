import { expect, test } from "@playwright/test";

test("seeking the slice by keyboard cancels a sweep", async ({ page }) => {
  await page.goto("/?ea&screens=2");
  const slice = page.getByRole("slider", { name: "Slice", exact: true });
  await page.getByRole("button", { name: "Sweep", exact: true }).press("Enter");
  await slice.press("Home");
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(slice).toHaveAttribute("aria-valuenow", "0");
});

test("the slice grip moves along either arrow axis and stays inside the region", async ({ page }) => {
  await page.goto("/?ea&screens=2");
  const grip = page.getByRole("application", { name: "Slice grip", exact: true });
  const slice = page.getByRole("slider", { name: "Slice", exact: true });

  await grip.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(grip).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(slice).toHaveAttribute("aria-valuenow", "0.5");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(slice).toHaveAttribute("aria-valuenow", "0.51");
  await expect(slice).toHaveAttribute("aria-valuetext", "y = 0.51");

  // Vertical slices across the same region run over 0 ≤ x ≤ 2, and the inner bounds switch at x = 1.
  const direction = page.getByRole("button", { name: /^Slice direction/ });
  await direction.press("Enter");
  await page.getByRole("option", { name: "Vertical" }).press("Enter");
  await expect(slice).toHaveAttribute("aria-valuetext", "x = 1.02");
  await expect(page.getByText(/x = 1\.02:\s+0 ≤ y ≤ 0\.98/).first()).toBeAttached();
  await expect(grip).not.toBeFocused();
});

test("the solid rotates directly with coarse and fine keyboard steps", async ({ page }) => {
  await page.goto("/?ea&screens=1");
  const solid = page.getByRole("application", { name: "Rotate the solid", exact: true });
  const angle = page.getByRole("slider", { name: "View angle", exact: true });

  await solid.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(solid).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(angle).toHaveAttribute("aria-valuenow", "-40");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(angle).toHaveAttribute("aria-valuenow", "-39");
  await expect(solid).toBeFocused();
});

test("the polar cell picker steps in r and θ and reports the cell's area", async ({ page }) => {
  await page.goto("/?ea&screens=3");
  const picker = page.getByRole("application", { name: "Polar cell picker", exact: true });
  const cell = (pattern: RegExp) => page.getByText(pattern).first();
  // The default sector 0.4 ≤ r ≤ 1.2 in four steps: the outer cell is r̄ = 1.1.
  await expect(cell(/Selected cell: r̄ = 1\.1, Δr = 0\.2/)).toBeAttached();
  await picker.press("ArrowDown");
  await expect(cell(/Selected cell: r̄ = 0\.9, Δr = 0\.2/)).toBeAttached();
  // r̄ Δr Δθ = 0.9 × 0.2 × π/12.
  await expect(cell(/r̄ Δr Δθ = 0\.0471/)).toBeAttached();
  await expect(cell(/Δr Δθ = 0\.0524/)).toBeAttached();
  await expect(picker).toBeFocused();
});

test("the sector grips reshape the region from the keyboard", async ({ page }) => {
  await page.goto("/?ea&screens=3");
  const outer = page.getByRole("application", { name: "Outer radius b", exact: true });
  await outer.press("ArrowLeft");
  await expect(page.getByText(/from 0\.4 to 1\.15 of r dr dθ/).first()).toBeAttached();
  const angle = page.getByRole("application", { name: "Opening angle β", exact: true });
  for (let i = 0; i < 4; i++) {
    await angle.press("ArrowRight");
  }
  // 2π/3 + 4 × π/24 = 5π/6.
  await expect(page.getByText(/from 0 to 5π\/6 of/).first()).toBeAttached();
  await page.getByRole("button", { name: /^Region/ }).press("Enter");
  await page.getByRole("option", { name: /Unit disk/ }).press("Enter");
  await expect(outer).toBeHidden();
});
