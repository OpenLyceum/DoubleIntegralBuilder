/**
 * DoubleIntegralBuilderScreenSummaryContent.ts
 *
 * The accessible screen summary shared by every Double Integral Builder lab. Each
 * screen supplies its own play-area, control-area and hint strings, plus a live
 * current-details Property built from that screen's model, so the summary is one
 * class rather than a file per screen.
 */
import type { TReadOnlyProperty } from "scenerystack/axon";
import { ScreenSummaryContent } from "scenerystack/sim";

export type SummaryStrings = {
  playAreaStringProperty: TReadOnlyProperty<string>;
  controlAreaStringProperty: TReadOnlyProperty<string>;
  interactionHintStringProperty: TReadOnlyProperty<string>;
};

export class DoubleIntegralBuilderScreenSummaryContent extends ScreenSummaryContent {
  public constructor(summary: SummaryStrings, details: TReadOnlyProperty<string>) {
    super({
      playAreaContent: summary.playAreaStringProperty,
      controlAreaContent: summary.controlAreaStringProperty,
      interactionHintContent: summary.interactionHintStringProperty,
      currentDetailsContent: details,
    });
  }
}
