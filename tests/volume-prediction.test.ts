import { describe, expect, it } from "vitest";
import { VolumeModel } from "../src/volume/model/VolumeModel.js";

describe("Volume prediction", () => {
  it("compares the column sum with the volume and asks again for a new sample point, not a finer grid", () => {
    const model = new VolumeModel();
    model.samplingProperty.value = "upperRight";
    // 1 + x² + y² increases toward (1, 1), so upper-right samples overestimate.
    expect(model.comparison).toBe("over");
    model.prediction.commit("under");
    expect(model.prediction.verdictProperty.value).toBe("wrong");
    model.columnsProperty.value += 1;
    expect(model.prediction.revealedProperty.value).toBe(true);
    model.samplingProperty.value = "lowerLeft";
    expect(model.prediction.revealedProperty.value).toBe(false);
    expect(model.comparison).toBe("under");
    model.dispose();
  });
});
