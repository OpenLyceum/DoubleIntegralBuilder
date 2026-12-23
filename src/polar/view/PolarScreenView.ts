import { Multilink } from "scenerystack/axon";
import { Range, Vector2 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { DragListener, KeyboardListener, Node, Rectangle } from "scenerystack/scenery";
import type { ScreenViewOptions } from "scenerystack/sim";
import { Utterance } from "scenerystack/utterance-queue";
import {
  addPlotKeyboardDrag,
  announcer,
  comboBox,
  computed,
  dot,
  format,
  LabView,
  line,
  Plane,
  PlotCanvas,
  type PlotColors,
  PlotGrip,
  plotLabel,
  slider,
} from "../../common/LabView.js";
import {
  cellArea,
  type PolarCell,
  type PolarIntegrand,
  type PolarRegion,
  polarIntegral,
  polarIntegrandInR,
  polarIntegrandLabel,
  polarIntegrands,
  polarNotation,
  polarRegions,
  polarSum,
  polarValue,
  radialBounds,
  thetaRange,
} from "../../common/model/PolarMath.js";
import { plainMarkup as plain } from "../../common/plainMarkup.js";
import { spokenPolarNotation } from "../../common/spokenIntegral.js";
import { PLOT_HEIGHT, PLOT_WIDTH } from "../../DoubleIntegralBuilderConstants.js";
import { StringManager } from "../../i18n/StringManager.js";
import type { PolarModel } from "../model/PolarModel.js";

type Point = readonly [number, number];

const TWO_PI = 2 * Math.PI;
// Arc resolution: one boundary point per this many radians.
const ARC_STEP = 0.04;
// Cell shading runs from this opacity (f = 0) up by CELL_ALPHA_RANGE (largest f on the grid).
const CELL_ALPHA_MIN = 0.1;
const CELL_ALPHA_RANGE = 0.55;
// Grip keyboard steps: radii in plane units, the angle in radians.
const RADIUS_STEP = 0.05;
const RADIUS_FINE_STEP = 0.01;
const ANGLE_STEP = Math.PI / 24;
const ANGLE_FINE_STEP = Math.PI / 180;

/** "f = x² + y² = r²" as RichText; the constant 1 reads the same both ways, so it is written once. */
function integrandText(id: PolarIntegrand): string {
  const [cartesian, polar] = [polarIntegrandLabel(id), polarIntegrandInR(id)];
  return cartesian === polar ? `f = ${polar}` : `f = ${cartesian} = ${polar}`;
}

const polarPoint = (r: number, theta: number): Point => [r * Math.cos(theta), r * Math.sin(theta)];
const degrees = (angle: number) => `${format((angle * 180) / Math.PI, 0)}°`;

/** Points along the arc of radius r from θ₁ to θ₂, enough to look round. */
function arc(r: number, theta1: number, theta2: number): Point[] {
  const steps = Math.max(2, Math.ceil(Math.abs(theta2 - theta1) / ARC_STEP));
  return Array.from({ length: steps + 1 }, (_, i) => polarPoint(r, theta1 + ((theta2 - theta1) * i) / steps));
}

/** A cell's outline: the inner arc out, then the outer arc back. */
function cellOutline(cell: PolarCell): Point[] {
  return [...arc(cell.r1, cell.theta1, cell.theta2), ...arc(cell.r2, cell.theta2, cell.theta1)];
}

/** θ moved into [from, from + 2π), so it can be compared with the region's wedges. */
function intoRange(theta: number, from: number): number {
  let angle = theta;
  while (angle < from) {
    angle += TWO_PI;
  }
  while (angle >= from + TWO_PI) {
    angle -= TWO_PI;
  }
  return angle;
}

/** A shared arrow-key proxy: right or up raises the value, left or down lowers it. */
function scalarPosition(read: () => number, write: (value: number) => void) {
  return {
    get value() {
      return new Vector2(read(), -read());
    },
    set value(position: Vector2) {
      const current = read();
      write(position.x !== current ? position.x : -position.y);
    },
  };
}

export class PolarScreenView extends LabView {
  public constructor(model: PolarModel, options?: ScreenViewOptions) {
    const manager = StringManager.getInstance();
    const { controls: s, responses, screenSummary } = manager.getPolarA11yStrings();
    const common = Object.values(manager.getCommonA11yStrings());
    const { regionProperty, integrandProperty, radialProperty, angularProperty, properties } = model;
    const region = () => regionProperty.value;
    const integrand = () => integrandProperty.value;

    const notationLine = computed(properties, () => polarNotation(region(), model.shape, integrand(), format));
    const withR = computed(
      [...properties, s.polarSumStringProperty],
      () => `${s.polarSumStringProperty.value} ${format(polarSum(model.cells, integrand()), 4)}`,
    );
    const withoutR = computed(
      [...properties, s.naiveSumStringProperty],
      () => `${s.naiveSumStringProperty.value} ${format(polarSum(model.cells, integrand(), false), 4)}`,
    );
    const exact = computed(
      [...properties, s.exactStringProperty],
      () => `${s.exactStringProperty.value} ${format(polarIntegral(region(), model.shape, integrand()), 4)}`,
    );
    const cellLine = computed([...properties, s.cellStringProperty], () => {
      const cell = model.selectedCell;
      return cell
        ? StringUtils.fillIn(s.cellStringProperty.value, {
            r: format(cell.r, 3),
            dr: format(cell.r2 - cell.r1, 3),
            dTheta: `${format(cell.theta2 - cell.theta1, 3)} (${degrees(cell.theta2 - cell.theta1)})`,
          })
        : "";
    });
    const areaLine = computed([...properties, s.cellAreaStringProperty], () => {
      const cell = model.selectedCell;
      return cell ? StringUtils.fillIn(s.cellAreaStringProperty.value, { area: format(cellArea(cell), 4) }) : "";
    });
    const naiveLine = computed([...properties, s.cellNaiveStringProperty], () => {
      const cell = model.selectedCell;
      return cell
        ? StringUtils.fillIn(s.cellNaiveStringProperty.value, {
            naive: format((cell.r2 - cell.r1) * (cell.theta2 - cell.theta1), 4),
          })
        : "";
    });
    const collapsedNote = computed([...properties, s.collapsedStringProperty], () =>
      model.collapsed ? s.collapsedStringProperty.value : "",
    );
    const lines = [notationLine, withR, withoutR, exact, cellLine, areaLine, naiveLine, collapsedNote];
    const details = computed([...lines, ...common], () =>
      [
        plain(integrandText(integrand())),
        spokenPolarNotation(region(), model.shape, integrand(), format),
        withR.value,
        withoutR.value,
        exact.value,
        cellLine.value,
        areaLine.value,
        naiveLine.value,
        collapsedNote.value,
      ]
        .filter(Boolean)
        .join(". "),
    );

    // x reaches 2 for the cardioid and −1.3 for the widest sector; y stays within ±1.4.
    const plane = new Plane(new Range(-1.35, 2.25), new Range(-1.4, 1.4));
    const toPlot = (point: Point) => plane.project(point);
    const plot = new PlotCanvas([...properties, collapsedNote], (context, colors) => {
      plane.axes(context, colors);
      drawCells(context, colors, model.cells, integrand(), toPlot);
      drawBoundary(context, colors, region(), model, toPlot);
      const cell = model.selectedCell;
      if (collapsedNote.value) {
        plotLabel(context, collapsedNote.value, [16, PLOT_HEIGHT - 12], colors.ink);
      } else if (cell) {
        drawSelected(context, colors, cell, toPlot);
      }
    });

    // Tap a cell, or use the arrow keys, to pick the cell the readouts describe.
    const picker = new Rectangle(0, 0, PLOT_WIDTH, PLOT_HEIGHT, {
      fill: "transparent",
      cursor: "pointer",
      tagName: "div",
      ariaRole: "application",
      focusable: true,
      accessibleName: s.cellPickerStringProperty,
      accessibleHelpText: s.cellPickerHelpStringProperty,
      accessibleNameBehavior: (_node, behavior, label) => ({ ...behavior, ariaLabel: label }),
    });
    const announceCell = announcer(picker, () => `${cellLine.value}. ${areaLine.value}`);
    const pick = new DragListener({
      start: (event) => {
        const local = plot.globalToLocalPoint(event.pointer.point);
        const [x, y] = plane.unproject([local.x, local.y]);
        const [from, to] = thetaRange(region(), model.shape);
        const theta = intoRange(Math.atan2(y, x), from);
        const wedge = Math.floor(((theta - from) / (to - from)) * angularProperty.value);
        const cells = model.cells[wedge];
        const r = Math.hypot(x, y);
        const step = cells?.findIndex((cell) => r >= cell.r1 && r <= cell.r2) ?? -1;
        if (step >= 0) {
          model.wedgeProperty.value = wedge;
          model.stepProperty.value = step;
          announceCell();
        }
      },
    });
    const keys = new KeyboardListener({
      keys: ["arrowLeft", "arrowRight", "arrowUp", "arrowDown"],
      fire: (_event, pressed) => {
        const moves: Record<typeof pressed, Point> = {
          arrowLeft: [-1, 0],
          arrowRight: [1, 0],
          arrowUp: [0, 1],
          arrowDown: [0, -1],
        };
        model.moveSelection(...moves[pressed]);
        announceCell();
      },
    });
    picker.addInputListener(pick);
    picker.addInputListener(keys);
    picker.addDisposable(pick, keys);
    plot.addChild(picker);
    plot.addDisposable(picker);

    // The annular sector's three grips sit above the picker.
    const unproject = (x: number, y: number) => plane.unproject([x, y]);
    const innerGrip = new PlotGrip(
      plot,
      (x, y) => model.setInnerRadius(Math.hypot(...unproject(x, y))),
      () => `a = ${format(model.innerRadiusProperty.value)}`,
    );
    const outerGrip = new PlotGrip(
      plot,
      (x, y) => model.setOuterRadius(Math.hypot(...unproject(x, y))),
      () => `b = ${format(model.outerRadiusProperty.value)}`,
    );
    const angleGrip = new PlotGrip(
      plot,
      (x, y) => {
        const [px, py] = unproject(x, y);
        let angle = intoRange(Math.atan2(py, px), 0);
        // Dragging past θ = 0 from a nearly closed sector closes it rather than snapping shut…
        if (model.angleProperty.value > 1.5 * Math.PI && angle < Math.PI / 2) {
          angle = TWO_PI;
        }
        // …and dragging back past θ = 0 from a narrow one keeps it narrow instead of flipping open.
        if (model.angleProperty.value < Math.PI / 2 && angle > 1.5 * Math.PI) {
          angle = 0;
        }
        model.setAngle(angle);
      },
      () => `β = ${degrees(model.angleProperty.value)}`,
    );
    addPlotKeyboardDrag(
      innerGrip,
      s.innerGripStringProperty,
      {
        dragDelta: RADIUS_STEP,
        shiftDragDelta: RADIUS_FINE_STEP,
        positionProperty: scalarPosition(
          () => model.innerRadiusProperty.value,
          (value) => model.setInnerRadius(value),
        ),
      },
      s.innerGripHelpTextStringProperty,
      innerGrip.announce,
    );
    addPlotKeyboardDrag(
      outerGrip,
      s.outerGripStringProperty,
      {
        dragDelta: RADIUS_STEP,
        shiftDragDelta: RADIUS_FINE_STEP,
        positionProperty: scalarPosition(
          () => model.outerRadiusProperty.value,
          (value) => model.setOuterRadius(value),
        ),
      },
      s.outerGripHelpTextStringProperty,
      outerGrip.announce,
    );
    addPlotKeyboardDrag(
      angleGrip,
      s.angleGripStringProperty,
      {
        dragDelta: ANGLE_STEP,
        shiftDragDelta: ANGLE_FINE_STEP,
        positionProperty: scalarPosition(
          () => model.angleProperty.value,
          (value) => model.setAngle(value),
        ),
      },
      s.angleGripHelpTextStringProperty,
      angleGrip.announce,
    );
    innerGrip.cursor = "move";
    outerGrip.cursor = "move";
    angleGrip.cursor = "move";
    Multilink.multilink(properties, () => {
      const sector = region() === "sector";
      const { inner, outer, angle } = model.shape;
      for (const grip of [innerGrip, outerGrip, angleGrip]) {
        grip.visible = sector;
      }
      innerGrip.place(toPlot(polarPoint(inner, angle / 2)));
      outerGrip.place(toPlot(polarPoint(outer, angle / 2)));
      angleGrip.place(toPlot(polarPoint(outer, angle)));
    });
    plot.pdomOrder = [picker, outerGrip, innerGrip, angleGrip];

    const listParent = new Node();
    super(
      {
        title: manager.getScreenNames().polarStringProperty,
        summary: screenSummary,
        details,
        plot,
        listParent,
        controls: [
          comboBox(
            regionProperty,
            polarRegions.map((id: PolarRegion) => ({ value: id, label: s[`${id}StringProperty`] })),
            listParent,
            s.regionStringProperty,
            s.regionHelpTextStringProperty,
          ),
          comboBox(
            integrandProperty,
            polarIntegrands.map((id: PolarIntegrand) => ({
              value: id,
              label: integrandText(id),
              name: plain(integrandText(id)),
            })),
            listParent,
            s.integrandStringProperty,
            s.integrandHelpTextStringProperty,
          ),
          slider(s.radialStringProperty, radialProperty, 1, { accessibleHelpText: s.radialHelpTextStringProperty }),
          slider(s.angularStringProperty, angularProperty, 1, { accessibleHelpText: s.angularHelpTextStringProperty }),
        ],
        readouts: [notationLine, withR, withoutR, exact, cellLine, areaLine, naiveLine],
        reset: () => model.reset(),
      },
      options,
    );
    const regionChangedUtterance = new Utterance({ alert: responses.regionChangedStringProperty });
    const onRegionChanged = () => this.addAccessibleContextResponse(regionChangedUtterance);
    regionProperty.lazyLink(onRegionChanged);
    this.addDisposable({
      dispose: () => {
        regionProperty.unlink(onRegionChanged);
      },
    });
  }
}

type Project = (point: Point) => Point;

/** Every cell, shaded by f at its sample point, with the polar grid drawn over them. */
function drawCells(
  context: CanvasRenderingContext2D,
  colors: PlotColors,
  cells: readonly (readonly PolarCell[])[],
  integrand: PolarIntegrand,
  project: Project,
): void {
  const all = cells.flat();
  const largest = Math.max(1e-9, ...all.map((cell) => polarValue(integrand, cell.r)));
  for (const cell of all) {
    const outline = cellOutline(cell).map(project);
    context.globalAlpha = CELL_ALPHA_MIN + (CELL_ALPHA_RANGE * polarValue(integrand, cell.r)) / largest;
    line(context, outline, colors.accent, 0, colors.accent);
    context.globalAlpha = 0.6;
    line(context, [...outline, outline[0] ?? [0, 0]], colors.ink, 0.8);
  }
  context.globalAlpha = 1;
}

/** The region's true outline, which the stepped cells approximate for a curved boundary. */
function drawBoundary(
  context: CanvasRenderingContext2D,
  colors: PlotColors,
  region: PolarRegion,
  model: PolarModel,
  project: Project,
): void {
  const [from, to] = thetaRange(region, model.shape);
  const steps = Math.max(2, Math.ceil((to - from) / ARC_STEP));
  const angles = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
  const curve = (side: 0 | 1) =>
    angles.map((theta) => project(polarPoint(radialBounds(region, model.shape, theta)[side], theta)));
  const outer = curve(1);
  const inner = curve(0);
  if (to - from >= TWO_PI - 1e-9) {
    // A closed region: two separate curves, with no seam along θ = 0.
    line(context, outer, colors.ink, 2);
    if (inner.some(([x, y]) => x !== inner[0]?.[0] || y !== inner[0]?.[1])) {
      line(context, inner, colors.ink, 2);
    }
  } else {
    line(context, [...outer, ...inner.reverse(), outer[0] ?? [0, 0]], colors.ink, 2);
  }
}

/** The chosen cell, its sample point, and its side Δr and the arc through that point, of length r̄ Δθ. */
function drawSelected(context: CanvasRenderingContext2D, colors: PlotColors, cell: PolarCell, project: Project): void {
  const outline = cellOutline(cell).map(project);
  line(context, [...outline, outline[0] ?? [0, 0]], colors.alternate, 3);
  dot(context, project(polarPoint(cell.r, cell.theta)), colors.alternate, 4);
  line(context, arc(cell.r, cell.theta1, cell.theta2).map(project), colors.alternate, 1.5);
  // Labels sit just outside the cell: Δr beside its first radial side, r̄ Δθ past the end of the middle arc.
  const outward = 0.12;
  const [rx, ry] = project(polarPoint(cell.r, cell.theta1 - outward / Math.max(cell.r, 0.3)));
  plotLabel(context, "Δr", [rx - 8, ry + 5], colors.ink);
  const [ax, ay] = project(polarPoint(cell.r, cell.theta2 + outward / Math.max(cell.r, 0.3)));
  plotLabel(context, "r̄ Δθ", [ax - 14, ay + 5], colors.ink);
}
