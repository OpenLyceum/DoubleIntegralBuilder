import { describe, expect, it } from "vitest";
import { BoundsModel } from "../src/bounds/model/BoundsModel.js";
import { PolarModel } from "../src/polar/model/PolarModel.js";
import { VolumeModel } from "../src/volume/model/VolumeModel.js";

const values = (model: { properties: readonly { value: unknown }[] }) =>
  model.properties.map((property) => property.value);

/** Checks that `initial` differs everywhere from the model's current state, then that reset() restores it. */
function expectFullReset(
  model: { properties: readonly { value: unknown }[]; reset: () => void },
  initial: readonly unknown[],
): void {
  values(model).forEach((value, index) => {
    expect(value, `property ${index} was changed`).not.toEqual(initial[index]);
  });
  model.reset();
  expect(values(model)).toEqual(initial);
}

describe("Reset All", () => {
  it("restores the Volume screen and clears the prediction", () => {
    const model = new VolumeModel();
    const initial = values(model);
    model.integrandProperty.value = "plane";
    model.columnsProperty.value = 7;
    model.rowsProperty.value = 9;
    model.samplingProperty.value = "upperLeft";
    model.rotationProperty.value = 0;
    model.predict("over");
    expectFullReset(model, initial);
    expect(model.prediction.choiceProperty.value).toBeNull();
    expect(model.prediction.verdictProperty.value).toBeNull();
    expect(model.prediction.answeredAs).toBeNull();
    expect(model.prediction.revealedProperty.value).toBe(false);
    expect(model.judgedGridProperty.value).toBeNull();
    model.dispose();
  });

  it("restores the Bounds screen and stops a sweep", () => {
    const model = new BoundsModel();
    const initial = values(model);
    model.regionProperty.value = "lens";
    model.integrandProperty.value = "product";
    model.sweepProperty.value = "vertical";
    model.sweep();
    model.step(0.5);
    expectFullReset(model, initial);
    model.dispose();
  });

  it("restores the Polar screen", () => {
    const model = new PolarModel();
    const initial = values(model);
    model.regionProperty.value = "petal";
    model.integrandProperty.value = "cone";
    model.radialProperty.value = 6;
    model.angularProperty.value = 5;
    model.setInnerRadius(0.2);
    model.setOuterRadius(0.9);
    model.setAngle(1);
    model.wedgeProperty.value = 0;
    model.stepProperty.value = 0;
    expectFullReset(model, initial);
    model.dispose();
  });
});
