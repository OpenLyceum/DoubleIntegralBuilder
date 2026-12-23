import { describe, expect, it } from "vitest";
import {
  cellArea,
  type PolarRegion,
  polarCells,
  polarIntegral,
  polarNotation,
  polarRegions,
  polarSum,
  type SectorShape,
} from "../src/common/model/PolarMath.js";
import { PolarModel } from "../src/polar/model/PolarModel.js";

const shape: SectorShape = { inner: 0.4, outer: 1.2, angle: (2 * Math.PI) / 3 };

describe("polar regions", () => {
  it("have their known areas", () => {
    const areas: Record<PolarRegion, number> = {
      sector: 0.5 * shape.angle * (shape.outer ** 2 - shape.inner ** 2),
      disk: Math.PI,
      annulus: (3 * Math.PI) / 4,
      cardioid: (3 * Math.PI) / 2,
      petal: Math.PI / 8,
    };
    for (const region of polarRegions) {
      expect(polarIntegral(region, shape, "one"), region).toBeCloseTo(areas[region], 6);
    }
  });

  it("integrates the radial integrands exactly over the unit disk", () => {
    expect(polarIntegral("disk", shape, "radiusSquared")).toBeCloseTo(Math.PI / 2, 8);
    expect(polarIntegral("disk", shape, "gaussian")).toBeCloseTo(Math.PI * (1 - Math.exp(-1)), 6);
    // ∫₀^{2π} ∫₀¹ (2 − r) r dr dθ = 2π (1 − 1/3).
    expect(polarIntegral("disk", shape, "cone")).toBeCloseTo((4 * Math.PI) / 3, 8);
  });
});

describe("polar sums", () => {
  it("give each cell the area ½(r₂² − r₁²)Δθ = r̄ Δr Δθ", () => {
    for (const wedge of polarCells("sector", shape, 3, 5)) {
      for (const cell of wedge) {
        expect(cellArea(cell)).toBeCloseTo(cell.r * (cell.r2 - cell.r1) * (cell.theta2 - cell.theta1), 12);
      }
    }
  });

  it("are exact for the area of a region with constant radial bounds", () => {
    for (const region of ["sector", "disk", "annulus"] as const) {
      expect(polarSum(polarCells(region, shape, 2, 3), "one")).toBeCloseTo(polarIntegral(region, shape, "one"), 10);
    }
  });

  it("converge for a curved boundary, while dropping r converges to the wrong number", () => {
    // With f = 1 each wedge's sum is ½R(θ*)²Δθ, a midpoint rule over a whole period, so it is
    // already exact; r² makes the radial sum approximate too.
    const exact = polarIntegral("cardioid", shape, "radiusSquared");
    const error = (n: number) => Math.abs(polarSum(polarCells("cardioid", shape, n, n), "radiusSquared") - exact);
    expect(error(32)).toBeLessThan(error(8));
    expect(error(64)).toBeLessThan(1e-3);
    // Without r the unit disk "area" is Σ Δr Δθ = 1 · 2π, not π.
    expect(polarSum(polarCells("disk", shape, 40, 40), "one", false)).toBeCloseTo(2 * Math.PI, 10);
  });

  it("need three wedges to be exact for the cardioid's area", () => {
    const sum = (n: number) => polarSum(polarCells("cardioid", shape, 4, n), "one");
    expect(sum(1)).toBeCloseTo(0, 12);
    expect(sum(2)).toBeCloseTo(Math.PI, 12);
    expect(sum(3)).toBeCloseTo((3 * Math.PI) / 2, 12);
    expect(sum(4)).toBeCloseTo((3 * Math.PI) / 2, 12);
  });

  it("write the iterated integral with its bounds", () => {
    expect(polarNotation("cardioid", shape, "one")).toBe(
      "∫<sub>0</sub><sup>2π</sup> ∫<sub>0</sub><sup>1 + cos θ</sup> r dr dθ",
    );
    expect(polarNotation("sector", shape, "radiusSquared")).toBe(
      "∫<sub>0</sub><sup>2π/3</sup> ∫<sub>0.4</sub><sup>1.2</sup> (r<sup>2</sup>) r dr dθ",
    );
  });
});

describe("PolarModel", () => {
  it("reaches 5π/6 in 30 fine steps from the default angle", () => {
    const model = new PolarModel();
    for (let i = 0; i < 30; i++) {
      model.setAngle(model.angleProperty.value + Math.PI / 180);
    }
    expect(model.angleProperty.value).toBeCloseTo((5 * Math.PI) / 6, 10);
    expect(polarNotation("sector", model.shape, "one")).toContain("5π/6");
    model.dispose();
  });

  it("reports a collapsed grid only for a cardioid cut into one wedge", () => {
    const model = new PolarModel();
    model.angularProperty.value = 1;
    for (const region of polarRegions) {
      model.regionProperty.value = region;
      expect(model.collapsed, region).toBe(region === "cardioid");
    }
    model.regionProperty.value = "cardioid";
    model.angularProperty.value = 2;
    expect(model.collapsed).toBe(false);
    model.dispose();
  });

  it("keeps the sector at least 0.1 thick and the selection on the grid", () => {
    const model = new PolarModel();
    model.setInnerRadius(1.25);
    expect(model.innerRadiusProperty.value).toBeCloseTo(1.1);
    model.setOuterRadius(0.5);
    expect(model.outerRadiusProperty.value).toBeCloseTo(1.2);

    model.radialProperty.value = 2;
    expect(model.selection[1]).toBe(1);
    model.moveSelection(0, 5);
    expect(model.selection[1]).toBe(1);
    // An open sector stops at its edges; a closed region wraps around.
    model.wedgeProperty.value = 0;
    model.moveSelection(-1, 0);
    expect(model.selection[0]).toBe(0);
    model.regionProperty.value = "disk";
    model.moveSelection(-1, 0);
    expect(model.selection[0]).toBe(model.angularProperty.value - 1);
    // The petal spans only π/2, so it stops at its tips too.
    model.regionProperty.value = "petal";
    model.wedgeProperty.value = 0;
    model.moveSelection(-1, 0);
    expect(model.selection[0]).toBe(0);

    model.reset();
    expect(model.regionProperty.value).toBe("sector");
    model.dispose();
  });
});
