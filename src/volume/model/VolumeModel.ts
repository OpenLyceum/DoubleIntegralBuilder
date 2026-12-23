import { NumberProperty, Property, StringUnionProperty } from "scenerystack/axon";
import { Range } from "scenerystack/dot";
import type { TModel } from "scenerystack/joist";
import {
  exactVolume,
  type Integrand,
  integrands,
  type Sampling,
  samplings,
  volumeCells,
  volumeEstimate,
} from "../../common/model/IntegralMath.js";
import { Prediction } from "../../common/model/Prediction.js";
import { DEFAULT_COLUMNS, DEFAULT_ROWS, GRID_COUNT_MAX, GRID_COUNT_MIN } from "../../DoubleIntegralBuilderConstants.js";

/** How the column sum compares with the volume; the student predicts one. */
export const comparisons = ["over", "exact", "under"] as const;
export type Comparison = (typeof comparisons)[number];

type Grid = { readonly columns: number; readonly rows: number };

/** Columns under z = f(x, y) over the unit square: m × n of them, each sampled at one point. */
export class VolumeModel implements TModel {
  public readonly integrandProperty = new StringUnionProperty<Integrand>("paraboloid", { validValues: integrands });
  public readonly columnsProperty = new NumberProperty(DEFAULT_COLUMNS, {
    range: new Range(GRID_COUNT_MIN, GRID_COUNT_MAX),
  });
  public readonly rowsProperty = new NumberProperty(DEFAULT_ROWS, {
    range: new Range(GRID_COUNT_MIN, GRID_COUNT_MAX),
  });
  public readonly samplingProperty = new StringUnionProperty<Sampling>("midpoint", { validValues: samplings });
  public readonly rotationProperty = new NumberProperty(-35, { range: new Range(-75, 10) });
  public readonly properties = [
    this.integrandProperty,
    this.columnsProperty,
    this.rowsProperty,
    this.samplingProperty,
    this.rotationProperty,
  ] as const;
  /**
   * Will the columns overestimate, match or underestimate the volume? The exact volume, the error
   * and the error plot stay hidden until the student commits. A new integrand or sample point
   * asks again; refining the grid does not, so the feedback names the grid that was judged.
   */
  public readonly prediction = new Prediction<Comparison>(
    () => this.comparison,
    [this.integrandProperty, this.samplingProperty],
  );

  /** The grid the last prediction was judged on: the right answer can change with the grid. */
  public readonly judgedGridProperty = new Property<Grid | null>(null);

  /** Commits the student's prediction for the current grid. */
  public predict(choice: Comparison): void {
    this.judgedGridProperty.value = { columns: this.columnsProperty.value, rows: this.rowsProperty.value };
    this.prediction.commit(choice);
  }

  /** Whether Σ f ΔA lies above, on or below the exact volume. */
  public get comparison(): Comparison {
    const exact = exactVolume(this.integrandProperty.value);
    const sum = volumeEstimate(
      volumeCells(
        this.columnsProperty.value,
        this.rowsProperty.value,
        this.samplingProperty.value,
        this.integrandProperty.value,
      ),
    );
    const tolerance = 1e-9 * Math.max(1, Math.abs(exact));
    return sum - exact > tolerance ? "over" : sum - exact < -tolerance ? "under" : "exact";
  }

  public reset(): void {
    for (const property of this.properties) {
      property.reset();
    }
    this.prediction.reset();
    this.judgedGridProperty.reset();
  }

  public dispose(): void {
    this.prediction.dispose();
    this.judgedGridProperty.dispose();
    for (const property of this.properties) {
      property.dispose();
    }
  }
}
