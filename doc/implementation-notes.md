# Double Integral Builder — Implementation Notes

How the code is organised and why. The mathematics, ranges and defaults are in [model.md](model.md).

## Architecture

Three screens, `src/volume/`, `src/bounds/` and `src/polar/`, each with a model of input Properties and a view that draws one canvas plot. Readouts are computed on demand from two pure modules, which the unit tests exercise directly:

- `src/common/model/IntegralMath.ts`: Cartesian integrands with their exact square volumes, sample points, `volumeCells`/`volumeEstimate`, the region library (one list of pieces per slice order, each with its bound labels), `outerRange`, `sliceBounds`, `simpson`, `innerIntegral`, `accumulated`, `total`, `notation`.
- `src/common/model/PolarMath.ts`: polar regions and radial integrands, `thetaRange`, `radialBounds`, `polarCells`, `cellArea`, `polarSum` (with or without \(r\)), `polarIntegral`, `polarNotation`.

Models:

- `VolumeModel`: integrand, columns, rows, sample point, yaw, and a `Prediction` over/exact/under (`comparison` computes the true answer).
- `BoundsModel`: region, integrand, slice direction, slice fraction, `playingProperty`; `step(dt)` runs Sweep.
- `PolarModel`: region, integrand, \(m\), \(n\), sector \(a\), \(b\), \(\beta\), and the selected cell as `wedgeProperty`/`stepProperty`. `setInnerRadius`/`setOuterRadius` keep \(b - a \ge 0.1\); `selection` clamps the indices to the current grid; `moveSelection` wraps in \(\theta\) only on closed (\(2\pi\)) regions.

`src/common/LabView.ts` is this sim's fork of the shared lab shell. On top of `LabView`, `PlotCanvas` and `Plane` it adds `PlotGrip`, `addPlotDrag`, `addPlotKeyboardDrag`, and a slider with a `display` mapping (shown and spoken text), `dependencies` for that text, a `startDrag` hook and whole-number Shift steps for count sliders. `src/common/Projection.ts` is shared with CirculationLab and ContourExplorer.

## Key design decisions

- **Regions are lists of pieces per order.** A region whose vertical slices change formula (`parabolaLine` at \(x = 1\)) is two pieces; `sliceBounds`, `accumulated` and `notation` all walk the same list, so the readout, the shading and the written integral cannot disagree.
- **The slice is stored as a fraction of the outer range,** not as a coordinate, so switching region or direction never leaves it outside the region. The slider's `display` shows (and speaks) the outer coordinate instead of the fraction.
- **sin² substitution for outer integrals.** Square-root bounds have infinite slope at an end of the outer range; integrating in \(\phi\) with \(t = t_0 + \text{span}\sin^2\phi\) makes the integrand smooth so 128 Simpson panels converge.
- **Polar cells read bounds at the wedge's middle angle.** Simple and honest about the stepping; the true outline is drawn on top so the gap is visible.
- **Volume prediction re-arms on integrand and sample point only.** Students can refine the grid after answering to watch the error shrink without being asked again; the verdict stays the one judged at commit time.
- **Display-only height scale on Volume** (tallest point 1.5 units, from a 21 × 21 grid) so every integrand fills the view; readouts never use it.

## Rendering and interaction

- **Volume:** columns and roof projected with `orthographic(yaw, 27, 122, [369, 355])`, faces painter-sorted by depth, then the roof wireframe, turntable cue, floor plan and (once revealed) the error inset. Horizontal drag turns the solid at 0.3° per pixel; a release faster than 20°/s keeps spinning with exponential friction (4 s⁻¹) until below 3°/s, at a yaw limit, or when the slider, keyboard or Reset All takes over.
- **Bounds:** the swept part is shaded from 60 slice samples; dashed rules mark piece splits; the inner bound curves are labelled at the slice's ends. Any drag on the plot, the grip, its arrow keys or the slider stops a running Sweep.
- **Polar:** cells shaded by \(f(\bar{r})\) relative to the largest value; the region outline is drawn as two curves on closed regions so there is no seam at \(\theta = 0\). On the sector, three `PlotGrip`s (\(a\), \(b\), \(\beta\)) sit above the cell picker and show their values on hover and focus. The \(\beta\) grip guards the wrap across \(\theta = 0\), so dragging past \(2\pi\) holds the sector closed instead of snapping it shut.

## Preferences and query parameters

| Query parameter | Type | Default | Preference | Effect |
|---|---|---|---|---|
| `predictFirst` | boolean | `true` | Preferences → Simulation checkbox, live | Volume asks for over/exact/under before showing the exact volume, ΔV and the error inset. Off: the evidence shows from the start and the prediction prompt, buttons and feedback are hidden. |

The chain is `doubleIntegralBuilderQueryParameters` → `DoubleIntegralBuilderPreferencesModel.predictFirstProperty` (tandem `preferences.predictFirstProperty`) → `DoubleIntegralBuilderPreferencesNode` checkbox. `main.ts` builds one preferences model and passes it to `VolumeScreen`, whose view ORs `prediction.revealedProperty` with `!predictFirstProperty`; the shared `Prediction` is untouched. Switching the preference back on returns to whatever the student had committed.

## Accessibility

| Screen | Pointer | Keyboard |
|---|---|---|
| Volume | drag or flick on the plot to turn | arrow keys on the plot (5°, Shift 1°); controls; prediction buttons |
| Bounds | tap or drag on the plot, or drag the slice grip | arrow keys on the grip move along the outer axis (0.05, Shift 0.01); slider; Sweep |
| Polar | tap a cell; drag the sector grips | cell picker (left/right in \(\theta\), up/down in \(r\)); grips in the order `[picker, outerGrip, innerGrip, angleGrip]` (\(a\), \(b\): 0.05, Shift 0.01; \(\beta\): \(\pi/24\), Shift \(\pi/180\)) |

The Volume `GatedNode` hides the exact volume and \(\Delta V\) on screen and in the PDOM until the prediction is made; the error inset is drawn only once revealed. Integrand and sample-point changes are announced as context responses. So are the prediction feedback, the new value after a grip or the solid is moved, and the selected polar cell with its area (`announcer` in `LabView.ts`). Integrals are described in words by `spokenIntegral.ts`, from the bounds rather than the RichText notation.

## Testing

- `tests/integral-math.test.ts`: sample points per column; every integrand's exact volume, with corner and midpoint sums converging; each region's area in both orders; the same integral in both orders (Fubini); the two-piece split at \(x = 1\); accumulation up to the slice; the slice staying inside the region during a sweep.
- `tests/polar-math.test.ts`: the polar regions' areas; radial integrals over the unit disk; the cell-area identity; exactness for constant radial bounds; convergence for a curved boundary while the sum without \(r\) converges to the wrong value; `polarNotation`; `PolarModel` thickness and selection clamping.
- `tests/prediction.test.ts`, `tests/volume-prediction.test.ts`: the shared `Prediction`, and Volume re-arming on a new sample point but not a finer grid.
- `tests/spoken-integral.test.ts`: the words for all eight region and direction combinations, and for polar bounds.
- `tests/reset.test.ts`: Reset All on each model.
- `tests/preferences.test.ts`: the preference starts from `predictFirst` and resets to it.
- `tests/browser/plot-keyboard.spec.ts`: keyboard operation of the plot and grips in a real browser.
- `tests/browser/plot-pointer.spec.ts`: picking a polar cell, the angle grip at \(\theta = 0\), and flicking the solid.
- `tests/browser/announcements.spec.ts`: live-region announcements, feedback after a grid change, `predictFirst=false`, and spoken and localized bounds.
