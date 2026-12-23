import { NumberProperty, StringUnionProperty } from "scenerystack/axon";
import { Range, toFixedNumber } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import {
  cellArea,
  type PolarCell,
  type PolarIntegrand,
  type PolarRegion,
  polarCells,
  polarIntegrands,
  polarRegions,
  type SectorShape,
  thetaRange,
} from "../../common/model/PolarMath.js";
import {
  GRID_COUNT_MIN,
  POLAR_ANGULAR_DEFAULT,
  POLAR_ANGULAR_MAX,
  POLAR_RADIAL_DEFAULT,
  POLAR_RADIAL_MAX,
  SECTOR_ANGLE_MIN,
  SECTOR_MIN_THICKNESS,
  SECTOR_RADIUS_MAX,
} from "../../DoubleIntegralBuilderConstants.js";

/**
 * A polar region cut into m radial steps and n angular wedges, an integrand, and one selected
 * cell to inspect. The annular sector's radii and opening angle can be reshaped.
 */
export class PolarModel implements TModel {
  public readonly regionProperty = new StringUnionProperty<PolarRegion>("sector", { validValues: polarRegions });
  public readonly integrandProperty = new StringUnionProperty<PolarIntegrand>("one", {
    validValues: polarIntegrands,
  });
  public readonly radialProperty = new NumberProperty(POLAR_RADIAL_DEFAULT, {
    range: new Range(GRID_COUNT_MIN, POLAR_RADIAL_MAX),
    numberType: "Integer",
  });
  public readonly angularProperty = new NumberProperty(POLAR_ANGULAR_DEFAULT, {
    range: new Range(GRID_COUNT_MIN, POLAR_ANGULAR_MAX),
    numberType: "Integer",
  });
  public readonly innerRadiusProperty = new NumberProperty(0.4, {
    range: new Range(0, SECTOR_RADIUS_MAX - SECTOR_MIN_THICKNESS),
  });
  public readonly outerRadiusProperty = new NumberProperty(1.2, {
    range: new Range(SECTOR_MIN_THICKNESS, SECTOR_RADIUS_MAX),
  });
  public readonly angleProperty = new NumberProperty((2 * Math.PI) / 3, {
    range: new Range(SECTOR_ANGLE_MIN, 2 * Math.PI),
  });
  /** The selected cell's wedge (θ) and step (r) indices; read through `selection`, which clamps them. */
  public readonly wedgeProperty = new NumberProperty(2, { numberType: "Integer" });
  public readonly stepProperty = new NumberProperty(POLAR_RADIAL_DEFAULT - 1, { numberType: "Integer" });
  public readonly properties = [
    this.regionProperty,
    this.integrandProperty,
    this.radialProperty,
    this.angularProperty,
    this.innerRadiusProperty,
    this.outerRadiusProperty,
    this.angleProperty,
    this.wedgeProperty,
    this.stepProperty,
  ] as const;

  public get shape(): SectorShape {
    return {
      inner: this.innerRadiusProperty.value,
      outer: this.outerRadiusProperty.value,
      angle: this.angleProperty.value,
    };
  }

  public get cells(): PolarCell[][] {
    return polarCells(this.regionProperty.value, this.shape, this.radialProperty.value, this.angularProperty.value);
  }

  /** The selected [wedge, step], kept inside the current grid. */
  public get selection(): readonly [number, number] {
    const clampIndex = (index: number, count: number) => Math.max(0, Math.min(count - 1, index));
    return [
      clampIndex(this.wedgeProperty.value, this.angularProperty.value),
      clampIndex(this.stepProperty.value, this.radialProperty.value),
    ];
  }

  public get selectedCell(): PolarCell | null {
    const [wedge, step] = this.selection;
    return this.cells[wedge]?.[step] ?? null;
  }

  /**
   * True when every cell has zero area: a cardioid cut into a single wedge, which is read at
   * θ = π, where r = 0.
   */
  public get collapsed(): boolean {
    return this.cells.flat().every((cell) => cellArea(cell) < 1e-12);
  }

  /** Moves the selection by whole cells; θ wraps around a closed region, r stops at the ends. */
  public moveSelection(dWedge: number, dStep: number): void {
    const [wedge, step] = this.selection;
    const n = this.angularProperty.value;
    const [from, to] = thetaRange(this.regionProperty.value, this.shape);
    const closed = to - from >= 2 * Math.PI - 1e-9;
    const nextWedge = closed ? (wedge + dWedge + n) % n : Math.max(0, Math.min(n - 1, wedge + dWedge));
    this.wedgeProperty.value = nextWedge;
    this.stepProperty.value = Math.max(0, Math.min(this.radialProperty.value - 1, step + dStep));
  }

  /** Sets the sector's inner radius, keeping it at least SECTOR_MIN_THICKNESS inside the outer one. */
  public setInnerRadius(value: number): void {
    const limit = this.outerRadiusProperty.value - SECTOR_MIN_THICKNESS;
    this.innerRadiusProperty.value = this.innerRadiusProperty.range.constrainValue(
      toFixedNumber(Math.min(value, limit), 2),
    );
  }

  /** Sets the sector's outer radius, keeping it at least SECTOR_MIN_THICKNESS outside the inner one. */
  public setOuterRadius(value: number): void {
    const limit = this.innerRadiusProperty.value + SECTOR_MIN_THICKNESS;
    this.outerRadiusProperty.value = this.outerRadiusProperty.range.constrainValue(
      toFixedNumber(Math.max(value, limit), 2),
    );
  }

  /** Sets the sector's opening angle, unrounded so that repeated small steps in π/180 do not drift. */
  public setAngle(value: number): void {
    this.angleProperty.value = this.angleProperty.range.constrainValue(value);
  }

  public reset(): void {
    for (const property of this.properties) {
      property.reset();
    }
  }

  public dispose(): void {
    for (const property of this.properties) {
      property.dispose();
    }
  }
}
