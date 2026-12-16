# Model — Double Integral Builder

Double Integral Builder models double integrals from three complementary perspectives across three screens: **Volume** (3D Riemann columns over the unit square), **Bounds** (iterated integrals and slice order over planar regions), and **Polar** (polar partitions and the Jacobian factor \(dA = r\,dr\,d\theta\)).

---

## 1. Volume (`Riemann Columns over the Unit Square`)

Approximates \(\iint_{[0,1]^2} f(x, y)\,dA\) by partitioning the unit square \([0, 1] \times [0, 1]\) into \(m\) columns along \(x\) and \(n\) rows along \(y\), each of base area \(\Delta A = \frac{1}{mn}\).

### Cartesian Integrand Library

Shared by both **Volume** and **Bounds**:

| Key | Formula \(f(x, y)\) | Exact volume over \([0, 1]^2\) |
|---|---|---|
| `paraboloid` | \(1 + x^2 + y^2\) | \(5/3\) |
| `product` | \(4xy\) | \(1\) |
| `waves` | \(2\sin(\pi x)\sin(\pi y)\) | \(8/\pi^2\) |
| `plane` | \(2 - x - y\) | \(1\) |
| `one` | \(1\) | \(1\) |

### Sample Points & Error Convergence

Each cell \([x_i, x_i + \Delta x] \times [y_j, y_j + \Delta y]\) evaluates \(f(x_i^*, y_j^*)\) at one of five sample-point offsets \((o_x, o_y) \in \{(0,0), (1,0), (0,1), (1,1), (\tfrac{1}{2}, \tfrac{1}{2})\}\) (`lowerLeft`, `lowerRight`, `upperLeft`, `upperRight`, `midpoint`):
\[
\Sigma = \sum_{i,j} f(x_i^*, y_j^*)\,\Delta A, \qquad \Delta V = \Sigma - V.
\]
- A top-down **floor plan** displays every cell and its sample point without 3D occlusion.
- A **log–log error inset** plots \(|\Sigma_{n \times n} - V|\) against \(n \in \{1, \dots, 12\}\) (floored at \(10^{-12}\)) for the active integrand and sample-point rule, visually separating the midpoint rule’s \(O(n^{-2})\) convergence from the corner rules’ \(O(n^{-1})\) convergence (and showing exactness for linear/constant integrands).

### Controls, Ranges & Defaults

| Control | Range | Default | Step |
|---|---|---|---|
| Integrand \(f(x, y)\) | 5 Cartesian integrands | `paraboloid` | — |
| Columns \(m\) | \([1, 12]\) | \(4\) | \(1\) |
| Rows \(n\) | \([1, 12]\) | \(4\) | \(1\) |
| Sample point | 4 corners + `midpoint` | `midpoint` | — |
| View angle (yaw) | \([-75^\circ, 10^\circ]\) (pitch \(27^\circ\)) | \(-35^\circ\) | \(5^\circ\) |

---

## 2. Bounds (`Iterated Integrals & Order of Integration`)

Explores Fubini’s theorem by sweeping either horizontal slices (\(dx\,dy\), outer variable \(y\)) or vertical slices (\(dy\,dx\), outer variable \(x\)) across a planar region \(R\) with any of the five Cartesian integrands.

### Planar Region Library

| Key | Region \(R\) | Horizontal slices (\(dx\,dy\)) | Vertical slices (\(dy\,dx\)) | Area (\(f = 1\)) |
|---|---|---|---|---|
| `parabolaLine` | Between \(x = y^2\) and \(x = 2 - y\), \(y \ge 0\) | \(\int_0^1 \int_{y^2}^{2-y} f\,dx\,dy\) | \(\int_0^1 \int_0^{\sqrt{x}} f\,dy\,dx + \int_1^2 \int_0^{2-x} f\,dy\,dx\) | \(7/6\) |
| `triangle` | \(0 \le y \le x \le 1\) | \(\int_0^1 \int_y^1 f\,dx\,dy\) | \(\int_0^1 \int_0^x f\,dy\,dx\) | \(1/2\) |
| `lens` | Between \(y = x^2\) and \(y = \sqrt{x}\) | \(\int_0^1 \int_{y^2}^{\sqrt{y}} f\,dx\,dy\) | \(\int_0^1 \int_{x^2}^{\sqrt{x}} f\,dy\,dx\) | \(1/3\) |
| `quarterDisk` | \(x \ge 0, y \ge 0, x^2 + y^2 \le 1\) | \(\int_0^1 \int_0^{\sqrt{1-y^2}} f\,dx\,dy\) | \(\int_0^1 \int_0^{\sqrt{1-x^2}} f\,dy\,dx\) | \(\pi/4\) |

The slice position is stored as a normalized fraction \(u \in [0, 1]\) of the outer variable’s range \([a, b]\), so \(t = a + u(b - a)\) remains inside \(R\) whenever the region or slice direction changes. Pressing **Sweep** resets \(u = 0\) and advances linearly across the region over \(4\text{ s}\) (`SWEEP_SECONDS = 4`).

**Readouts:** Iterated integral notation (splitting into two terms at \(x = 1\) for vertical slices on `parabolaLine`), active slice bounds, inner slice integral \(\int f\,d(\text{inner})\), accumulated integral up to the current slice (matching the shaded swept area), and the total double integral over \(R\).

### Controls, Ranges & Defaults

| Control | Range | Default | Step |
|---|---|---|---|
| Region | 4 regions | `parabolaLine` | — |
| Integrand \(f(x, y)\) | 5 Cartesian integrands | `one` | — |
| Slice direction | `horizontal`, `vertical` | `horizontal` | — |
| Slice fraction \(u\) | \([0, 1]\) (displayed as outer coordinate) | \(0.45\) | \(0.01\) |

---

## 3. Polar (`Polar Coordinates & dA = r dr dθ`)

Demonstrates why the polar area element includes the radial factor \(r\),
\[
\Delta A = \tfrac{1}{2}(r_2^2 - r_1^2)\Delta\theta = \bar{r}\,\Delta r\,\Delta\theta, \qquad \bar{r} = \tfrac{1}{2}(r_1 + r_2),
\]
by partitioning a polar region \(\alpha \le \theta \le \beta\), \(r_{\text{in}}(\theta) \le r \le r_{\text{out}}(\theta)\) into \(m\) radial steps by \(n\) angular wedges.

### Polar Region Library

| Key | Angle range \([\alpha, \beta]\) | Radial bounds \([r_{\text{in}}(\theta), r_{\text{out}}(\theta)]\) | Area (\(f = 1\)) |
|---|---|---|---|
| `sector` (adjustable) | \([0, \beta]\), \(\beta \in [\pi/12, 2\pi]\) | \([a, b]\), \(0 \le a \le b - 0.1\), \(b \le 1.3\) | \(\tfrac{1}{2}\beta(b^2 - a^2)\) |
| `disk` | \([0, 2\pi]\) | \([0, 1]\) | \(\pi\) |
| `annulus` | \([0, 2\pi]\) | \([1/2, 1]\) | \(3\pi/4\) |
| `cardioid` | \([0, 2\pi]\) | \([0, 1 + \cos\theta]\) | \(3\pi/2\) |
| `petal` | \([-\pi/4, \pi/4]\) | \([0, \cos 2\theta]\) | \(\pi/8\) |

### Radial Integrand Library

Each polar integrand depends only on \(r = \sqrt{x^2 + y^2}\), so cell values are constant along circular arcs:

| Key | Cartesian form \(f(x, y)\) | Polar form \(f(r)\) | Integral over unit disk |
|---|---|---|---|
| `one` | \(1\) | \(1\) | \(\pi\) |
| `radiusSquared` | \(x^2 + y^2\) | \(r^2\) | \(\pi/2\) |
| `gaussian` | \(e^{-(x^2 + y^2)}\) | \(e^{-r^2}\) | \(\pi(1 - e^{-1})\) |
| `cone` | \(2 - \sqrt{x^2 + y^2}\) | \(2 - r\) | \(4\pi/3\) |

### Partitioning, Selected Cell & Readouts

- Angular range \([\alpha, \beta]\) is cut into \(n\) equal wedges of width \(\Delta\theta\). Each wedge reads \([r_{\text{in}}(\theta^*), r_{\text{out}}(\theta^*)]\) at its midpoint angle \(\theta^*\) and divides that span into \(m\) equal radial steps of width \(\Delta r\), sampling \(f\) at the cell midpoint \((\bar{r}, \theta^*)\). Curved boundaries therefore appear stepped relative to the true region outline.
- Readouts compare:
  - the iterated integral notation,
  - the true polar Riemann sum \(\sum f(\bar{r})\,\bar{r}\,\Delta r\,\Delta\theta\),
  - the naive sum omitting the Jacobian factor \(\sum f(\bar{r})\,\Delta r\,\Delta\theta\) (which converges to the wrong limit, e.g., \(2\pi\) instead of \(\pi\) for the unit disk with \(f = 1\)),
  - the exact polar integral \(\iint f\,r\,dr\,d\theta\),
  - and the selected cell’s midpoint radius \(\bar{r}\), \(\Delta r\), \(\Delta\theta\), exact area \(\bar{r}\,\Delta r\,\Delta\theta\), and naive product \(\Delta r\,\Delta\theta\).
- Note that for \(f = 1\), the midpoint polar sum is already exact on regions with constant radial bounds (`sector`, `disk`, `annulus`), and over a full period on the `cardioid` because \(\tfrac{1}{2}(1 + \cos\theta)^2\) integrates exactly under the periodic midpoint rule.

### Controls, Ranges & Defaults

| Control | Range | Default | Step |
|---|---|---|---|
| Polar region | 5 polar regions | `sector` | — |
| Integrand | 4 radial integrands | `one` | — |
| Radial divisions \(m\) | \([1, 12]\) (integer) | \(4\) | \(1\) |
| Angular divisions \(n\) | \([1, 24]\) (integer) | \(8\) | \(1\) |
| Sector inner radius \(a\) | \([0, 1.2]\), \(a \le b - 0.1\) | \(0.4\) | \(0.05\) (Shift: \(0.01\)) |
| Sector outer radius \(b\) | \([0.1, 1.3]\), \(b \ge a + 0.1\) | \(1.2\) | \(0.05\) (Shift: \(0.01\)) |
| Sector angle \(\beta\) | \([\pi/12, 2\pi]\) | \(2\pi/3\) | \(\pi/24\) (Shift: \(\pi/180\)) |

---

## Numerical Methods & Simplifications

- **Bounds quadrature:** Inner slice integrals use composite Simpson’s rule with `SIMPSON_PANELS = 64` panels. Accumulated and total outer integrals evaluate each piece separately using the change of variable \(t = \text{from} + \text{span}\cdot\sin^2\phi\) over \(\phi \in [0, \pi/2]\) with \(128\) panels (`2 * SIMPSON_PANELS`), which smooths endpoint derivative singularities in square-root bounds such as \(\sqrt{x}\) and \(\sqrt{1 - y^2}\).
- **Polar quadrature:** Exact polar integrals use nested composite Simpson’s rule (\(64\) radial panels inside \(256\) angular panels).
- **Volume height scaling:** For display only, 3D column heights and the roof wireframe are uniformly scaled so the maximum roof height on a \(21 \times 21\) sample grid stands \(1.5\) model units tall; numeric readouts always use unscaled values.
