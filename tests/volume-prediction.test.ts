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

  it("remembers the grid each answer was judged on", () => {
    const model = new VolumeModel();
    model.integrandProperty.value = "plane";
    model.samplingProperty.value = "lowerRight";
    model.predict("exact");
    expect(model.prediction.verdictProperty.value).toBe("right");
    model.rowsProperty.value = 12;
    // The first-order errors in x and y only cancel on an n × n grid.
    expect(model.comparison).toBe("under");
    expect(model.judgedGridProperty.value).toEqual({ columns: 4, rows: 4 });
    model.predict("under");
    expect(model.prediction.verdictProperty.value).toBe("right");
    expect(model.prediction.answeredAs).toBe("under");
    expect(model.judgedGridProperty.value).toEqual({ columns: 4, rows: 12 });
    model.dispose();
  });
});
