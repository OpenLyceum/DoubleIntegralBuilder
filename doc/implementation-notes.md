# Implementation Notes — Double Integral Builder

## Architecture & File Map

The simulation follows the standard SceneryStack bootstrap chain (`src/main.ts` imports `src/brand.ts` → `src/splash.ts` → `src/assert.ts` → `src/init.ts` first) and registers three screens:

| Screen package | Model | View | Keyboard help |
|---|---|---|---|
| `src/volume/` | `VolumeModel.ts` | `VolumeScreenView.ts` | `VolumeKeyboardHelpContent.ts` |
| `src/bounds/` | `BoundsModel.ts` | `BoundsScreenView.ts` | `BoundsKeyboardHelpContent.ts` |
| `src/polar/` | `PolarModel.ts` | `PolarScreenView.ts` | `PolarKeyboardHelpContent.ts` |

Each screen directory also contains its `*Screen.ts` entry point (`VolumeScreen.ts`, `BoundsScreen.ts`, `PolarScreen.ts`).

### Core & Shared Modules

- `src/DoubleIntegralBuilderConstants.ts`: Hoisted layout constants (`SCREEN_VIEW_MARGIN`, `PANEL_CORNER_RADIUS`, `PLOT_WIDTH = 590`, `PLOT_HEIGHT = 420`, `PLOT_MARGIN`, `PANEL_MIN_WIDTH`, `PANEL_GAP`, `TITLE_TO_PLOT_GAP`), animation/grid/quadrature constants (`SWEEP_SECONDS = 4`, `DEFAULT_COLUMNS = 4`, `DEFAULT_ROWS = 4`, `GRID_COUNT_MIN = 1`, `GRID_COUNT_MAX = 12`, `SIMPSON_PANELS = 64`, `VOLUME_ERROR_FLOOR = 1e-12`), and polar defaults/limits (`POLAR_RADIAL_DEFAULT = 4`, `POLAR_RADIAL_MAX = 12`, `POLAR_ANGULAR_DEFAULT = 8`, `POLAR_ANGULAR_MAX = 24`, `SECTOR_RADIUS_MAX = 1.3`, `SECTOR_MIN_THICKNESS = 0.1`, `SECTOR_ANGLE_MIN = Math.PI / 12`).
- `src/DoubleIntegralBuilderColors.ts`: `ProfileColorProperty` definitions supporting default and Projector Mode profiles.
- `src/DoubleIntegralBuilderNamespace.ts`: Simulation namespace registration.
- `src/common/model/IntegralMath.ts`: Cartesian integrand library, sample-point offsets, `volumeCells`, `volumeEstimate`, 4-region library with piece definitions for both slice orders, `outerRange`, `sliceBounds`, `simpson`, `innerIntegral`, `accumulated`, `total`, and `notation`.
- `src/common/model/PolarMath.ts`: Polar region and radial integrand libraries, `thetaRange`, `radialBounds`, `polarCells`, `cellArea`, `polarSum` (with or without the \(r\) factor), `polarIntegral`, and `polarNotation`.
- `src/common/LabView.ts`: This sim’s extended fork of the shared `LabView` shell (`LabView`, `PlotCanvas`, `Plane`, `computed`, `format`, `slider` with custom `display` formatter, `startDrag` callback, and `shiftKeyboardStep: 1` for integer count sliders, `comboBox`, `button`, canvas primitives, plus `PlotGrip`, `addPlotDrag`, and `addPlotKeyboardDrag`).
- `src/common/DoubleIntegralBuilderScreenSummaryContent.ts`: Shared `ScreenSummaryContent` subclass used by `LabView`.
- `src/common/Projection.ts`: Orthographic 3D projection (`orthographic`) shared with `CirculationLab` and `ContourExplorer`.
- `src/common/DoubleIntegralBuilderButtonOptions.ts`, `src/common/DoubleIntegralBuilderPanel.ts`, `src/common/DoubleIntegralBuilderScreenIcons.ts`: Shared button styles, panel wrapper, and screen icons.

## Rendering & Interaction Details

- **Volume (`VolumeScreenView.ts`):**
  - Projects the `m × n` column faces and top caps using `orthographic(yaw, 27, 122, [369, 355])`, painter-sorting all faces by average projected depth before drawing the orange roof wireframe (`5 × 5` curves), a front turntable cue (`drawTurntable`), a top-down floor plan (`drawFloorPlan`), and the log–log `|error|` vs `n` inset (`drawErrorInset`).
  - Horizontal drag rotates the solid (`DEGREES_PER_PIXEL = 0.3`). During drag, `step(dt)` exponentially smooths angular velocity; after release above `MIN_FLICK_SPEED = 20°/s`, the solid coasts with exponential damping (`SPIN_FRICTION = 4 s⁻¹`) until speed falls below `MIN_SPIN_SPEED = 3°/s`, hits a yaw range limit, or is overridden by the slider/keyboard/Reset All.
- **Bounds (`BoundsScreenView.ts`):**
  - Draws the full region, shades the swept portion up to the active slice (`SWEPT_SAMPLES = 60`), marks piecewise split lines with dashed rules (e.g., `x = 1` on `parabolaLine`), and labels non-zero inner bound curves directly at the slice endpoints.
  - `BoundsModel.step(dt)` drives the Sweep animation; dragging the plot, dragging the slice `PlotGrip`, pressing arrow keys on the grip, or dragging the slice slider immediately stops playback (`playingProperty.value = false`).
- **Polar (`PolarScreenView.ts`):**
  - Shades each polar cell with opacity proportional to \(f(\bar{r})\) relative to the maximum value on the grid, overlays the exact continuous region outline (`drawBoundary`, with no seam at \(\theta = 0\) on closed \(2\pi\) regions), and outlines the selected cell with \(\Delta r\) and \(\bar{r}\,\Delta\theta\) labels (`drawSelected`).
  - On the `sector` region, three `PlotGrip` handles (`innerGrip`, `outerGrip`, `angleGrip`) sit above the cell picker and show hover/focus readouts (`a = …`, `b = …`, `β = …`); `angleGrip` includes wrap-around guards across \(\theta = 0\) so dragging past \(2\pi\) closes the sector rather than snapping shut.

## Interactive Handles & Keyboard Navigation

| Screen | Direct pointer interaction | Keyboard interaction |
|---|---|---|
| **Volume** | Drag or flick horizontally across the plot (`addPlotDrag`) to rotate the 3D solid | Focus the plot (`addPlotKeyboardDrag`, `leftRight`, `5°` step / Shift `1°`) or use the Integrand, Columns, Rows, Sample point, and View angle controls (count sliders keep whole-number Shift steps) |
| **Bounds** | Tap/drag anywhere on the plot or drag the slice `PlotGrip` (with live bounds readout) | Focus the slice `PlotGrip` (`addPlotKeyboardDrag`, `0.05` / Shift `0.01`, any arrow key moves along the outer axis) or use the Region, Integrand, Slice direction, Slice slider, and Sweep button |
| **Polar** | Tap any polar cell to select it; on `sector`, drag `a`, `b`, or `β` `PlotGrip`s | Focus the cell picker (`arrowLeft`/`arrowRight` in \(\theta\), wrapping on closed regions; `arrowUp`/`arrowDown` in \(r\)), or tab to `outerGrip`, `innerGrip`, `angleGrip` (`plot.pdomOrder = [picker, outerGrip, innerGrip, angleGrip]`) and use arrow keys |

## Accessibility, Localization & Preferences

- **PDOM structure:** `LabView` places `title`, `plot`, `panel`, `reset`, and `listParent` inside an inner `content` `Node` with `pdomOrder: [config.plot, panel, reset]`, avoiding setting `pdomOrder` directly on `ScreenView`.
- **Summaries & keyboard help:** Live screen descriptions use `DoubleIntegralBuilderScreenSummaryContent`; each screen pairs with its own `*KeyboardHelpContent.ts`. The Bounds slice slider uses `pdomDependencies: [regionProperty, sweepProperty]` so ARIA value text tracks the displayed outer coordinate rather than the raw `[0, 1]` fraction.
- **Localization:** Dynamic locale switching via `src/i18n/StringManager.ts` and `src/i18n/strings_en.json`, `src/i18n/strings_es.json`, and `src/i18n/strings_fr.json`.
- **Preferences & query parameters:** `src/main.ts` enables Projector Mode, Interactive Highlights, and Dynamic Locale. Simulation-specific scaffolding lives in `src/preferences/DoubleIntegralBuilderPreferencesModel.ts`, `src/preferences/DoubleIntegralBuilderPreferencesNode.ts`, and `src/preferences/doubleIntegralBuilderQueryParameters.ts` (currently no custom preferences or public query parameters).

## Disposal & Memory Management

- `VolumeModel`, `BoundsModel`, and `PolarModel` each list all Axon properties in `readonly properties` and dispose them in `dispose()`.
- `PlotCanvas`, `addPlotDrag`, `addPlotKeyboardDrag`, `PlotGrip`, and the Polar `picker` clean up their linked properties and input listeners via `addDisposable(...)`.

## Tooling & Testing

- **Runtime & stack:** Node `>=26`, TypeScript 7, Biome, Vite 8, SceneryStack 3, Knip (`npm run check:unused`), and dependency-cruiser (`npm run check:architecture`).
- **Unit & model tests (Vitest + happy-dom):**
  - `tests/setup.ts`: test environment setup.
  - `tests/integral-math.test.ts`: covers Cartesian integrands, volume Riemann sums and midpoint convergence, region slice bounds, piece splits, and Fubini equivalence between horizontal and vertical sweep orders.
  - `tests/polar-math.test.ts`: covers all 5 polar region areas, radial integrals over the unit disk, exact cell area identity \(\tfrac{1}{2}(r_2^2 - r_1^2)\Delta\theta = \bar{r}\,\Delta r\,\Delta\theta\), polar Riemann convergence vs missing-\(r\) divergence, `polarNotation`, and `PolarModel` thickness/selection invariants.
  - `tests/memory-leak.test.ts` (with `tests/helpers/memoryLeak.ts`): verifies GC reclamation and disposal idempotency for `VolumeModel`, `BoundsModel`, and `PolarModel`.
- **Policy & architecture tests:** `tests/architecture.node-test.ts` and `tests/biome-plugins.node-test.ts` (`npm run test:architecture`).
- **Browser, soak & fuzz tests (Playwright / Vitest):**
  - `tests/browser/plot-keyboard.spec.ts` (`npm run test:browser`): Playwright keyboard interaction coverage on plots and grips.
  - `tests/soak/headless.soak.ts` (with `tests/helpers/headlessSoak.ts`) and `tests/soak/browser.spec.ts` (`npm run test:soak`).
  - `tests/fuzz/fuzz.spec.ts` (`npm run test:fuzz`, `test:fuzz:quick`, `test:fuzz:long`).
