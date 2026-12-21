import { describe, expect, it } from "vitest";
import { DoubleIntegralBuilderPreferencesModel } from "../src/preferences/DoubleIntegralBuilderPreferencesModel.js";
import doubleIntegralBuilderQueryParameters from "../src/preferences/doubleIntegralBuilderQueryParameters.js";

describe("DoubleIntegralBuilderPreferencesModel", () => {
  it("starts from the predictFirst query parameter and resets to it", () => {
    expect(doubleIntegralBuilderQueryParameters.predictFirst).toBe(true);
    const preferences = new DoubleIntegralBuilderPreferencesModel();
    expect(preferences.predictFirstProperty.value).toBe(true);
    preferences.predictFirstProperty.value = false;
    preferences.reset();
    expect(preferences.predictFirstProperty.value).toBe(true);
  });
});
