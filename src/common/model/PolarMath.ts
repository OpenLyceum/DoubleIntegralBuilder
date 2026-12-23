import { roundSymmetric, toFixedNumber } from "scenerystack/dot";
import { simpson } from "./IntegralMath.js";

/**
 * Polar regions α ≤ θ ≤ β, r_in(θ) ≤ r ≤ r_out(θ), the integrands offered over them, and the
 * polar Riemann sums built from Δr × Δθ cells. The point of the screen is dA = r dr dθ: each
 * cell's area is exactly r̄ Δr Δθ, and a sum that drops the r converges to the wrong number.
 */

export const polarRegions = ["sector", "disk", "annulus", "cardioid", "petal"] as const;
export type PolarRegion = (typeof polarRegions)[number];

/** The adjustable annular sector a ≤ r ≤ b, 0 ≤ θ ≤ β. Other regions ignore it. */
export type SectorShape = { readonly inner: number; readonly outer: number; readonly angle: number };

/** Writes a decimal bound; views pass one that follows the locale. */
type FormatNumber = (value: number) => string;

type RegionEntry = {
  readonly theta: (shape: SectorShape) => readonly [number, number];
  readonly inner: (theta: number, shape: SectorShape) => number;
  readonly outer: (theta: number, shape: SectorShape) => number;
  /** The iterated integral's bounds, as RichText: [θ from, θ to, r from, r to]. */
  readonly bounds: (shape: SectorShape, formatNumber: FormatNumber) => readonly [string, string, string, string];
};

const TWO_PI = 2 * Math.PI;
const decimal: FormatNumber = (value) => `${toFixedNumber(value, 2)}`;
/** A multiple of π in short form, such as 2π/3, when it is one; otherwise the radian value. */
function angleLabel(angle: number, formatNumber: FormatNumber): string {
  for (const denominator of [1, 2, 3, 4, 6, 12]) {
    const numerator = (angle / Math.PI) * denominator;
    // The other form shows two decimals, so this tolerance is finer than anything displayed.
    if (Math.abs(numerator - roundSymmetric(numerator)) < 1e-3) {
      const top = roundSymmetric(numerator);
      const head = top === 1 ? "π" : `${top}π`;
      return denominator === 1 ? head : `${head}/${denominator}`;
    }
  }
  return formatNumber(angle);
}

const regionLibrary: Readonly<Record<PolarRegion, RegionEntry>> = {
  sector: {
    theta: (shape) => [0, shape.angle],
    inner: (_theta, shape) => shape.inner,
    outer: (_theta, shape) => shape.outer,
    bounds: (shape, formatNumber) => [
      "0",
      angleLabel(shape.angle, formatNumber),
      formatNumber(shape.inner),
      formatNumber(shape.outer),
    ],
  },
  disk: { theta: () => [0, TWO_PI], inner: () => 0, outer: () => 1, bounds: () => ["0", "2π", "0", "1"] },
  annulus: { theta: () => [0, TWO_PI], inner: () => 0.5, outer: () => 1, bounds: () => ["0", "2π", "1/2", "1"] },
  cardioid: {
    theta: () => [0, TWO_PI],
    inner: () => 0,
    outer: (theta) => 1 + Math.cos(theta),
    bounds: () => ["0", "2π", "0", "1 + cos θ"],
  },
  petal: {
    theta: () => [-Math.PI / 4, Math.PI / 4],
    inner: () => 0,
    // max(0, …) keeps rounding at the tips from giving a negative radius.
    outer: (theta) => Math.max(0, Math.cos(2 * theta)),
    bounds: () => ["−π/4", "π/4", "0", "cos 2θ"],
  },
};

export const polarIntegrands = ["one", "radiusSquared", "gaussian", "cone"] as const;
export type PolarIntegrand = (typeof polarIntegrands)[number];

type PolarIntegrandEntry = {
  /** f(x, y) and the same function written in r. */
  readonly label: string;
  readonly polar: string;
  readonly f: (r: number) => number;
};

// Each integrand depends on r alone, so a cell's height is the same along its arc.
const integrandLibrary: Readonly<Record<PolarIntegrand, PolarIntegrandEntry>> = {
  one: { label: "1", polar: "1", f: () => 1 },
  radiusSquared: { label: "x<sup>2</sup> + y<sup>2</sup>", polar: "r<sup>2</sup>", f: (r) => r * r },
  gaussian: {
    label: "e<sup>−(x<sup>2</sup> + y<sup>2</sup>)</sup>",
    polar: "e<sup>−r<sup>2</sup></sup>",
    f: (r) => Math.exp(-r * r),
  },
  cone: { label: "2 − √(x<sup>2</sup> + y<sup>2</sup>)", polar: "2 − r", f: (r) => 2 - r },
};

export function polarIntegrandLabel(integrand: PolarIntegrand): string {
  return integrandLibrary[integrand].label;
}

export function polarIntegrandInR(integrand: PolarIntegrand): string {
  return integrandLibrary[integrand].polar;
}

export function polarValue(integrand: PolarIntegrand, r: number): number {
  return integrandLibrary[integrand].f(r);
}

export function thetaRange(region: PolarRegion, shape: SectorShape): readonly [number, number] {
  return regionLibrary[region].theta(shape);
}

export function radialBounds(region: PolarRegion, shape: SectorShape, theta: number): readonly [number, number] {
  const entry = regionLibrary[region];
  return [entry.inner(theta, shape), entry.outer(theta, shape)];
}

/** One polar cell r₁ ≤ r ≤ r₂, θ₁ ≤ θ ≤ θ₂, sampled at its middle. */
export type PolarCell = {
  readonly r1: number;
  readonly r2: number;
  readonly theta1: number;
  readonly theta2: number;
  readonly r: number;
  readonly theta: number;
};

/**
 * The m × n cells: θ is cut into n equal wedges, and each wedge's radial span, read at the
 * wedge's middle angle, is cut into m equal steps. Indexed [wedge][step].
 */
export function polarCells(region: PolarRegion, shape: SectorShape, m: number, n: number): PolarCell[][] {
  const [from, to] = thetaRange(region, shape);
  const dTheta = (to - from) / n;
  return Array.from({ length: n }, (_, i) => {
    const theta1 = from + i * dTheta;
    const theta = theta1 + dTheta / 2;
    const [low, high] = radialBounds(region, shape, theta);
    const dr = (high - low) / m;
    return Array.from({ length: m }, (_step, j) => {
      const r1 = low + j * dr;
      return { r1, r2: r1 + dr, theta1, theta2: theta1 + dTheta, r: r1 + dr / 2, theta };
    });
  });
}

/** The exact area of a cell, ½(r₂² − r₁²)Δθ, which equals r̄ Δr Δθ. */
export function cellArea(cell: PolarCell): number {
  return 0.5 * (cell.r2 ** 2 - cell.r1 ** 2) * (cell.theta2 - cell.theta1);
}

/** Σ f(r*) r* Δr Δθ, or with `withR` false the tempting Σ f(r*) Δr Δθ. */
export function polarSum(cells: readonly (readonly PolarCell[])[], integrand: PolarIntegrand, withR = true): number {
  let sum = 0;
  for (const wedge of cells) {
    for (const cell of wedge) {
      const weight = withR ? cell.r : 1;
      sum += polarValue(integrand, cell.r) * weight * (cell.r2 - cell.r1) * (cell.theta2 - cell.theta1);
    }
  }
  return sum;
}

/** ∫∫ f r dr dθ over the region, by nested Simpson's rule. */
export function polarIntegral(region: PolarRegion, shape: SectorShape, integrand: PolarIntegrand): number {
  const [from, to] = thetaRange(region, shape);
  return simpson(
    (theta) => {
      const [low, high] = radialBounds(region, shape, theta);
      return simpson((r) => polarValue(integrand, r) * r, low, high);
    },
    from,
    to,
    256,
  );
}

/** The iterated integral's bounds, as RichText: [θ from, θ to, r from, r to]. */
export function polarBounds(region: PolarRegion, shape: SectorShape, formatNumber: FormatNumber = decimal) {
  return regionLibrary[region].bounds(shape, formatNumber);
}

/** The iterated integral as RichText, such as ∫₀^{2π} ∫₀^{1 + cos θ} f r dr dθ. */
export function polarNotation(
  region: PolarRegion,
  shape: SectorShape,
  integrand: PolarIntegrand,
  formatNumber: FormatNumber = decimal,
): string {
  const [thetaFrom, thetaTo, rFrom, rTo] = polarBounds(region, shape, formatNumber);
  const f = integrand === "one" ? "" : `(${polarIntegrandInR(integrand)}) `;
  return `∫<sub>${thetaFrom}</sub><sup>${thetaTo}</sup> ∫<sub>${rFrom}</sub><sup>${rTo}</sup> ${f}r dr dθ`;
}
