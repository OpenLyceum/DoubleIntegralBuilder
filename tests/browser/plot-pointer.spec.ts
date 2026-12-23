import { expect, type Page, test } from "@playwright/test";

type Point = readonly [number, number];

// The Polar plane: x from −1.35 to 2.25 and y from −1.4 to 1.4 on a 590 × 420 plot with a 23 px margin.
const POLAR_SCALE = Math.min((590 - 46) / 3.6, (420 - 46) / 2.8);
const polarPixel = (r: number, theta: number): Point => [
  295 + POLAR_SCALE * (r * Math.cos(theta) - 0.45),
  210 - POLAR_SCALE * r * Math.sin(theta),
];

// At this viewport the 1024 × 618 layout is scaled to fit above the navigation bar, with the plot's
// top-left corner here. A pixel or two of font variation in the title above it does not matter.
test.use({ viewport: { width: 1280, height: 800 } });
const PLOT_SCALE = 1.19;
const toPage = ([x, y]: Point): Point => [54 + PLOT_SCALE * x, 78 + PLOT_SCALE * y];

/** Opens one screen and waits for its controls. */
async function open(page: Page, screen: number, control: string): Promise<void> {
  await page.goto(`/?ea&screens=${screen}`);
  await page.getByRole("application", { name: control, exact: true }).waitFor({ state: "attached" });
  await nextFrames(page, 10);
}

/** Lets the simulation step a number of animation frames. */
async function nextFrames(page: Page, count: number): Promise<void> {
  await page.evaluate(async (frames) => {
    for (let i = 0; i < frames; i++) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }, count);
}

async function drag(page: Page, from: Point, to: Point, release = true): Promise<void> {
  await page.mouse.move(...from);
  await page.mouse.down();
  // One move per frame, so the simulation sees a drag with a speed rather than a jump.
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / 12, from[1] + ((to[1] - from[1]) * i) / 12);
    await nextFrames(page, 1);
  }
  if (release) {
    await page.mouse.up();
  }
}

test("a tap picks the polar cell under the pointer", async ({ page }) => {
  await open(page, 3, "Polar cell picker");
  // The first wedge of eight spans 0 to π/12; the second step is 0.6 ≤ r ≤ 0.8.
  await page.mouse.click(...toPage(polarPixel(0.7, Math.PI / 24)));
  await expect(page.getByText(/Selected cell: r̄ = 0\.7, Δr = 0\.2/).first()).toBeAttached();
  // Outside the region nothing changes.
  await page.mouse.click(...toPage(polarPixel(1.2, -Math.PI / 2)));
  await expect(page.getByText(/Selected cell: r̄ = 0\.7, Δr = 0\.2/).first()).toBeAttached();
});

test("the angle grip does not jump across θ = 0", async ({ page }) => {
  await open(page, 3, "Polar cell picker");
  const at = (theta: number) => toPage(polarPixel(1.2, theta));
  // Narrow the sector, then drag back past θ = 0: it stays at its minimum.
  await drag(page, at((2 * Math.PI) / 3), at(0.4));
  await drag(page, at(0.4), at(-0.3));
  await expect(page.getByText(/from 0 to π\/12 of/).first()).toBeAttached();
  // Open it nearly all the way round, then past θ = 0: it closes instead of snapping shut.
  const angle = page.getByRole("application", { name: "Opening angle β", exact: true });
  for (let i = 0; i < 42; i++) {
    await angle.press("ArrowRight");
  }
  await expect(page.getByText(/from 0 to 11π\/6 of/).first()).toBeAttached();
  await drag(page, at((11 * Math.PI) / 6), at(0.2));
  await expect(page.getByText(/from 0 to 2π of/).first()).toBeAttached();
});

test("a flick keeps the solid turning, and the slider stops it", async ({ page }) => {
  await open(page, 1, "Rotate the solid");
  const angle = page.getByRole("slider", { name: "View angle", exact: true });
  const read = async () => Number(await angle.getAttribute("aria-valuenow"));
  await drag(page, toPage([350, 250]), toPage([310, 250]), false);
  const held = await read();
  await page.mouse.up();
  await expect.poll(read).toBeGreaterThan(held);
  await angle.press("Home");
  await expect(angle).toHaveAttribute("aria-valuenow", "-75");
  await nextFrames(page, 20);
  await expect(angle).toHaveAttribute("aria-valuenow", "-75");
});
