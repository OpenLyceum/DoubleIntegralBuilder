/**
 * DoubleIntegralBuilderPreferencesNode.ts
 *
 * Custom preferences UI shown in Preferences → Simulation. Controls are bound
 * to DoubleIntegralBuilderPreferencesModel Properties (whose initial values come
 * from doubleIntegralBuilderQueryParameters).
 */
import { Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import DoubleIntegralBuilderColors from "../DoubleIntegralBuilderColors.js";
import DoubleIntegralBuilderNamespace from "../DoubleIntegralBuilderNamespace.js";
import { StringManager } from "../i18n/StringManager.js";
import type { DoubleIntegralBuilderPreferencesModel } from "./DoubleIntegralBuilderPreferencesModel.js";

export class DoubleIntegralBuilderPreferencesNode extends VBox {
  public constructor(preferencesModel: DoubleIntegralBuilderPreferencesModel, tandem?: Tandem) {
    const prefStrings = StringManager.getInstance().getPreferences();

    // The Preferences dialog is always white, so use the dark "light control surface"
    // colors (readable on white in both default and projector profiles), not textColorProperty
    // (which is near-white in default mode and would be invisible on the white dialog).
    const header = new Text(prefStrings.titleStringProperty, {
      font: new PhetFont({ size: 18, weight: "bold" }),
      fill: DoubleIntegralBuilderColors.controlSurfaceTextColorProperty,
    });

    const predictFirstCheckbox = new Checkbox(
      preferencesModel.predictFirstProperty,
      new Text(prefStrings.predictFirstStringProperty, {
        font: new PhetFont(14),
        fill: DoubleIntegralBuilderColors.controlSurfaceTextColorProperty,
        maxWidth: 500,
      }),
      {
        checkboxColor: DoubleIntegralBuilderColors.controlSurfaceTextColorProperty,
        checkboxColorBackground: DoubleIntegralBuilderColors.controlSurfaceColorProperty,
        spacing: 8,
        ...(tandem && { tandem: tandem.createTandem("predictFirstCheckbox") }),
      },
    );

    super({
      align: "left",
      spacing: 12,
      children: [header, predictFirstCheckbox],
    });
  }
}

DoubleIntegralBuilderNamespace.register("DoubleIntegralBuilderPreferencesNode", DoubleIntegralBuilderPreferencesNode);
