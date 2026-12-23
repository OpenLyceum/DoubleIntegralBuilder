# AGENTS.md — Double Integral Builder

Sim-specific context for AI assistants. General SceneryStack guidance: [OpenLyceum/.github/AGENTS.md](https://github.com/OpenLyceum/.github/blob/main/AGENTS.md).

## Project

Double Integral Builder (`double-integral-builder`) builds double integrals from Riemann sums and iterated integrals.

- **Volume:** columns under z = f(x, y) over the unit square.
  - The integrand comes from a combo box: 1 + x² + y², 4xy, 2 sin(πx) sin(πy), 2 − x − y, or 1.
  - Separate m × n column counts.
  - The sample point (four corners or the midpoint) comes from a combo box.
  - The solid turns by drag, flick or slider.
  - A floor plan shows the sample points, and a log–log inset plots |error| against n for n × n columns, where the lower-left and upper-right corners of 1 + x² + y² are first order and the midpoint second order. The mixed corners are second order (or exact) by symmetry, and so is every corner for the sine integrand. A grid that is not n × n has no marker, and the plot says so.
- **Bounds:** a region from a combo box: between x = y² and x = 2 − y, the triangle 0 ≤ y ≤ x ≤ 1, between y = x² and y = √x, or the quarter disk.
  - Choose an integrand and the slice direction.
  - Each order is written as an iterated integral; the parabola-and-line region needs two pieces for vertical slices.
  - The slice runs over a fraction of the outer range, so it never leaves the region. Move it by grip, slider or tap, or press Sweep.
  - Readouts give the slice bounds, the inner integral at the slice, the integral accumulated so far (the swept part is shaded), and the whole integral.
- **Polar:** dA = r dr dθ.
  - Regions are α ≤ θ ≤ β, r_in(θ) ≤ r ≤ r_out(θ): an annular sector (default) whose radii a, b and opening angle β have grips (drag or arrow keys), the unit disk, the annulus ½ ≤ r ≤ 1, the cardioid r ≤ 1 + cos θ, and the rose petal r ≤ cos 2θ.
  - Integrands depend on r only: 1, x² + y², e^(−(x² + y²)), 2 − √(x² + y²).
  - m radial × n angular divisions. Each wedge's radial span is read at its middle angle, so curved boundaries are stepped.
  - A cell picker (tap, or arrow keys: left/right in θ, up/down in r) outlines one cell and shows its area ½(r₂² − r₁²)Δθ = r̄ Δr Δθ beside Δr Δθ.
  - Readouts: the iterated integral, Σ f r Δr Δθ, the same sum without r, and the exact integral (nested Simpson).
  - With f = 1 the polar midpoint sum is exact whenever the radial bounds are constant, and over a full period even for the cardioid when n ≥ 3 (n = 1 reads it only at r = 0, so its cells collapse and the plot says why); tests use r² to see convergence.

## Key files

| File | Purpose |
|---|---|
| `src/common/model/IntegralMath.ts` | Integrand library with exact square volumes, sample points and `volumeCells`, the region library (pieces for both orders with bound labels), `sliceBounds`, `innerIntegral`, `accumulated`, `total`, `notation` |
| `src/volume/view/VolumeScreenView.ts` | Projected columns, roof wireframe, floor plan, error inset, rotation with inertia |
| `src/bounds/view/BoundsScreenView.ts` | Region, swept area, slice and grip, iterated-integral readouts |
| `src/common/model/PolarMath.ts` | Polar region and integrand libraries, `polarCells`, `cellArea`, `polarSum` (with or without r), `polarIntegral`, `polarNotation` |
| `src/polar/view/PolarScreenView.ts` | Polar cells shaded by f, region outline, selected cell with Δr and r̄ Δθ labels, cell picker, sector grips |
| `src/common/LabView.ts` | Shared layout and controls (this sim's fork adds `PlotGrip`, `addPlotDrag`, `addPlotKeyboardDrag`, a slider `display` mapping), plus `comboBox` and `button` |
| `src/common/spokenIntegral.ts`, `plainMarkup.ts` | Integrals in words for the descriptions, built from the bounds; formulas as plain text |
| `src/common/Projection.ts` | Orthographic projection, shared with Contour Explorer and Circulation Lab |

## Predict, then reveal

Volume asks whether the columns will overestimate, match or underestimate the volume. The exact volume, ΔV and the error inset wait behind the gate. A new integrand or sample point asks again; a finer grid does not, so the feedback names the grid it judged (`VolumeModel.judgedGridProperty`). The Bounds and Polar screens are not gated yet.

The gate is a preference: `?predictFirst=false` (or Preferences → Simulation) shows the evidence from the start and hides the prediction prompt. `VolumeScreenView` derives its own revealed Property from the prediction and `predictFirstProperty`, so `Prediction.ts` stays identical to the other sims' copies.

`src/common/model/Prediction.ts` (the commitment and its verdict, judged when made; listed properties re-arm it) and `src/common/GatedNode.ts` (hides the evidence, on screen and in the PDOM, behind a dashed placeholder of the same size) are shared by the math sims. Keep the copies identical apart from the Colors import, and copy a fix to every sim that has them.

## Compliance carve-outs

- `.github/workflows/ci.yml`: passes `run-browser-tests: true`, so CI runs the Chromium specs in `tests/browser/`.

## Testing

See the shared Vitest setup (`vitest.config.ts`, `tests/setup.ts`) and `tests/memory-leak.test.ts` for disposal coverage. Add sim-specific unit tests under `tests/` as physics and UI logic land.

## Accessibility

Follow [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md): PDOM names, per-screen `*ScreenSummaryContent`, and keyboard-help content. Document any intentional deviations under Compliance carve-outs.
