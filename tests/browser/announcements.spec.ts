import { expect, type Page, test } from "@playwright/test";

/** Records every live-region announcement, so one that is replaced quickly is not missed. */
async function open(page: Page, query: string): Promise<() => Promise<string[]>> {
  await page.goto(`/?ea&${query}`);
  await page.locator("[aria-live]").first().waitFor({ state: "attached" });
  await page.evaluate(() => {
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    for (const region of document.querySelectorAll("[aria-live]")) {
      new MutationObserver(() => {
        if (region.textContent) {
          spoken.push(region.textContent);
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
  return () => page.evaluate(() => (window as unknown as { spoken: string[] }).spoken);
}

async function choose(page: Page, list: RegExp, option: string): Promise<void> {
  await page.getByRole("button", { name: list }).press("Enter");
  await page.getByRole("option", { name: option, exact: true }).press("Enter");
}

test("prediction feedback is announced, names its grid, and follows a second answer", async ({ page }) => {
  const spoken = await open(page, "screens=1");
  await choose(page, /^Integrand/, "f(x, y) = 2 − x − y");
  await choose(page, /^Sample location/, "Lower-right corner");
  await page.getByRole("button", { name: "Exact", exact: true }).press("Enter");
  const exact = "Right. With 4 × 4 columns, Σ = V: the columns match the solid exactly.";
  await expect.poll(spoken).toContain(exact);

  const rows = page.getByRole("slider", { name: "Columns along y", exact: true });
  await rows.press("End");
  // The old verdict still names the grid it was made for, and the plot says it has no marker.
  await expect(page.getByText(/With 4 × 4 columns, Σ = V.*4 × 12: not on this curve/).first()).toBeAttached();

  await page.getByRole("button", { name: "Under", exact: true }).press("Enter");
  const under = "Right. With 4 × 12 columns, Σ < V: the columns hold less than the solid.";
  await expect.poll(spoken).toContain(under);
  await expect(page.getByText(under).first()).toBeAttached();
  await expect(page.getByText(exact)).toHaveCount(0);
});

test("the evidence is shown from the start when predictFirst is off", async ({ page }) => {
  await open(page, "screens=1&predictFirst=false");
  await expect(page.getByText(/V = 1\.66667/).first()).toBeAttached();
  await expect(page.getByRole("button", { name: "Over", exact: true })).toHaveCount(0);
});

test("moving the solid, the slice, a sector grip or the cell picker announces the new value", async ({ page }) => {
  const press = (name: string, key: string) =>
    page.getByRole("application", { name, exact: true }).press(key, { delay: 50 });
  let spoken = await open(page, "screens=1");
  await press("Rotate the solid", "ArrowRight");
  await expect.poll(spoken).toContain("View angle -40°");

  spoken = await open(page, "screens=2");
  await press("Slice grip", "ArrowUp");
  await expect.poll(async () => (await spoken()).join("|")).toMatch(/y = 0\.5:\s+0\.25 ≤ x ≤ 1\.5/);

  spoken = await open(page, "screens=3");
  await press("Outer radius b", "ArrowLeft");
  await expect.poll(spoken).toContain("b = 1.15");
  await press("Inner radius a", "ArrowRight");
  await expect.poll(spoken).toContain("a = 0.45");
  // 120° + 7.5°, which may round either way.
  await press("Opening angle β", "ArrowRight");
  await expect.poll(async () => (await spoken()).join("|")).toMatch(/β = 12[78]°/);
  await press("Polar cell picker", "ArrowDown");
  await expect.poll(async () => (await spoken()).join("|")).toMatch(/Selected cell: r̄ = .*Δr = .*Δθ = .*r̄ Δr Δθ = 0\./);
});

test("Bounds describes both limits of each integral in words", async ({ page }) => {
  await open(page, "screens=2");
  await choose(page, /^Slice direction/, "Vertical");
  await expect(
    page
      .getByText(/from 0 to √x of f dy dx plus the integral from 1 to 2 of the integral from 0 to 2 − x of f dy dx/)
      .first(),
  ).toBeAttached();
});

test("French bounds use a decimal comma", async ({ page }) => {
  await open(page, "screens=3&locale=fr");
  await expect(page.getByText(/l’intégrale de 0,4 à 1,2 de r dr dθ/).first()).toBeAttached();
});
