/**
 * spokenIntegral.ts
 *
 * Iterated integrals in words, for the accessible descriptions. Built from the same bounds as
 * the visual notation, not from its markup, so a limit is never mistaken for a power.
 */

import { StringUtils } from "scenerystack/phetcommon";
import { StringManager } from "../i18n/StringManager.js";
import { pieces, type RegionId, type Sweep } from "./model/IntegralMath.js";
import {
  type PolarIntegrand,
  type PolarRegion,
  polarBounds,
  polarIntegrandInR,
  type SectorShape,
} from "./model/PolarMath.js";
import { plainMarkup } from "./plainMarkup.js";

/** "the integral from … to … of …", in the current locale. Bounds may carry RichText markup. */
export function spokenIntegral(from: string, to: string, integrand: string): string {
  const { integralStringProperty } = StringManager.getInstance().getCommonA11yStrings();
  return StringUtils.fillIn(integralStringProperty.value, {
    from: plainMarkup(from),
    to: plainMarkup(to),
    integrand,
  });
}

/** The words for IntegralMath's `notation`: one iterated integral per piece. */
export function spokenNotation(region: RegionId, sweep: Sweep): string {
  const { integralSumStringProperty } = StringManager.getInstance().getCommonA11yStrings();
  const differentials = sweep === "horizontal" ? "dx dy" : "dy dx";
  return pieces(region, sweep)
    .map((piece) =>
      spokenIntegral(
        piece.fromLabel,
        piece.toLabel,
        spokenIntegral(piece.lowLabel, piece.highLabel, `f ${differentials}`),
      ),
    )
    .reduce((first, second) => StringUtils.fillIn(integralSumStringProperty.value, { first, second }));
}

/** The words for PolarMath's `polarNotation`. */
export function spokenPolarNotation(
  region: PolarRegion,
  shape: SectorShape,
  integrand: PolarIntegrand,
  formatNumber: (value: number) => string,
): string {
  const [thetaFrom, thetaTo, rFrom, rTo] = polarBounds(region, shape, formatNumber);
  const f = integrand === "one" ? "" : `(${plainMarkup(polarIntegrandInR(integrand))}) `;
  return spokenIntegral(thetaFrom, thetaTo, spokenIntegral(rFrom, rTo, `${f}r dr dθ`));
}
