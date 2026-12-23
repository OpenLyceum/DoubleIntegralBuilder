import { describe, expect, it } from "vitest";
import { type RegionId, regions, type Sweep } from "../src/common/model/IntegralMath.js";
import type { SectorShape } from "../src/common/model/PolarMath.js";
import { plainMarkup } from "../src/common/plainMarkup.js";
import { spokenNotation, spokenPolarNotation } from "../src/common/spokenIntegral.js";

const spoken: Record<RegionId, Record<Sweep, string>> = {
  parabolaLine: {
    horizontal: "the integral from 0 to 1 of the integral from y² to 2 − y of f dx dy",
    vertical:
      "the integral from 0 to 1 of the integral from 0 to √x of f dy dx plus the integral from 1 to 2 of the integral from 0 to 2 − x of f dy dx",
  },
  triangle: {
    horizontal: "the integral from 0 to 1 of the integral from y to 1 of f dx dy",
    vertical: "the integral from 0 to 1 of the integral from 0 to x of f dy dx",
  },
  lens: {
    horizontal: "the integral from 0 to 1 of the integral from y² to √y of f dx dy",
    vertical: "the integral from 0 to 1 of the integral from x² to √x of f dy dx",
  },
  quarterDisk: {
    horizontal: "the integral from 0 to 1 of the integral from 0 to √(1 − y²) of f dx dy",
    vertical: "the integral from 0 to 1 of the integral from 0 to √(1 − x²) of f dy dx",
  },
};

describe("integrals in words", () => {
  it("name both limits of every region in both orders", () => {
    for (const region of regions) {
      for (const sweep of ["horizontal", "vertical"] as const satisfies readonly Sweep[]) {
        expect(spokenNotation(region, sweep), `${region} ${sweep}`).toBe(spoken[region][sweep]);
      }
    }
  });

  it("read polar limits, with decimals in the caller's format", () => {
    const shape: SectorShape = { inner: 0.4, outer: 1.2, angle: (2 * Math.PI) / 3 };
    const comma = (value: number) => `${value}`.replace(".", ",");
    expect(spokenPolarNotation("sector", shape, "one", comma)).toBe(
      "the integral from 0 to 2π/3 of the integral from 0,4 to 1,2 of r dr dθ",
    );
    expect(spokenPolarNotation("cardioid", shape, "gaussian", comma)).toBe(
      "the integral from 0 to 2π of the integral from 0 to 1 + cos θ of (e^(−r²)) r dr dθ",
    );
  });

  it("turn powers in formulas into plain text", () => {
    expect(plainMarkup("1 + x<sup>2</sup> + y<sup>2</sup>")).toBe("1 + x² + y²");
    expect(plainMarkup("e<sup>−(x<sup>2</sup> + y<sup>2</sup>)</sup>")).toBe("e^(−(x² + y²))");
  });
});
