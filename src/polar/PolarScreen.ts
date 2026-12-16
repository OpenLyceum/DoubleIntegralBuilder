/**
 * PolarScreen.ts
 *
 * The top-level Screen component. It wires together the model and view
 * factories and passes screen-level options (name, background color, tandem)
 * to the parent Screen class.
 *
 * Registered in the screens array in src/main.ts. Its home-screen and navigation-bar
 * icons come from createPolarIcon() in src/common/DoubleIntegralBuilderScreenIcons.ts
 * (see doc/multi-screen.md).
 */
import { type EmptySelfOptions, optionize } from "scenerystack/phet-core";
import type { ScreenOptions } from "scenerystack/sim";
import { Screen } from "scenerystack/sim";
import type { Tandem } from "scenerystack/tandem";
import { createPolarIcon } from "../common/DoubleIntegralBuilderScreenIcons.js";
import DoubleIntegralBuilderColors from "../DoubleIntegralBuilderColors.js";
import { PolarModel } from "./model/PolarModel.js";
import { PolarKeyboardHelpContent } from "./view/PolarKeyboardHelpContent.js";
import { PolarScreenView } from "./view/PolarScreenView.js";

// Require tandem to be explicit — accidental omission would break PhET-iO.
type PolarScreenOptions = ScreenOptions & { tandem: Tandem };

export class PolarScreen extends Screen<PolarModel, PolarScreenView> {
  public constructor(options: PolarScreenOptions) {
    super(
      // Model factory — called once when the screen is first shown
      () => new PolarModel(),
      // View factory — receives the model instance
      (model) =>
        new PolarScreenView(model, {
          tandem: options.tandem.createTandem("view"),
        }),
      optionize<PolarScreenOptions, EmptySelfOptions, ScreenOptions>()(
        {
          backgroundColorProperty: DoubleIntegralBuilderColors.backgroundColorProperty,
          createKeyboardHelpNode: () => new PolarKeyboardHelpContent(),
          homeScreenIcon: createPolarIcon(),
          navigationBarIcon: createPolarIcon(),
        },
        options,
      ),
    );
  }
}
