/**
 * DoubleIntegralBuilderPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in doubleIntegralBuilderQueryParameters.
 *
 * The sim's one preference is whether the Volume screen gates its exact volume,
 * error and error plot behind a prediction.
 */
import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import DoubleIntegralBuilderNamespace from "../DoubleIntegralBuilderNamespace.js";
import doubleIntegralBuilderQueryParameters from "./doubleIntegralBuilderQueryParameters.js";

export class DoubleIntegralBuilderPreferencesModel {
  /** Whether the Volume screen asks for a prediction before revealing the volume and error. */
  public readonly predictFirstProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.predictFirstProperty = new BooleanProperty(
      doubleIntegralBuilderQueryParameters.predictFirst,
      tandem ? { tandem: tandem.createTandem("predictFirstProperty") } : undefined,
    );
  }

  public reset(): void {
    this.predictFirstProperty.reset();
  }
}

DoubleIntegralBuilderNamespace.register("DoubleIntegralBuilderPreferencesModel", DoubleIntegralBuilderPreferencesModel);
