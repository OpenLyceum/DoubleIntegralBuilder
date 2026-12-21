/**
 * doubleIntegralBuilderQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in DoubleIntegralBuilderPreferencesModel (initialize that Property from this query parameter).
 *
 * Usage: append e.g. `?predictFirst=false` to the sim URL.
 */
import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import DoubleIntegralBuilderNamespace from "../DoubleIntegralBuilderNamespace.js";

const doubleIntegralBuilderQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether the Volume screen asks the student to predict over, exact or under
   * before it shows the exact volume, the error ΔV and the log–log error plot.
   * On by default: committing first is what makes the reveal teach. Turn it off
   * for a lecture demo or a review session where the instructor wants the
   * evidence on screen from the start.
   */
  predictFirst: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },
});

DoubleIntegralBuilderNamespace.register("doubleIntegralBuilderQueryParameters", doubleIntegralBuilderQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default doubleIntegralBuilderQueryParameters;
