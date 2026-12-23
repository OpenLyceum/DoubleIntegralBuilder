# Double Integral Builder — Model

The mathematics behind Double Integral Builder: double Riemann sums, iterated integrals and the order of integration, and polar coordinates with \(dA = r\,dr\,d\theta\). How the code is organised is in [implementation-notes.md](implementation-notes.md).

## Overview

| Screen | Students manipulate | Students observe |
|---|---|---|
| **Volume** — Riemann columns over the unit square | integrand, \(m \times n\) columns, sample point, view angle | the column sum against the exact volume; how fast the error falls with \(n\) |
| **Bounds** — iterated integrals and order of integration | region, integrand, slice direction, slice position, Sweep | the bounds of each slice, the inner integral, the integral accumulated so far, the same total in both orders |
| **Polar** — \(dA = r\,dr\,d\theta\) | polar region (and the sector's \(a\), \(b\), \(\beta\)), integrand, \(m\) radial × \(n\) angular cells, selected cell | why each cell's area carries a factor \(r\): the sum with \(r\) converges to the integral, the sum without it does not |

## Volume

\(\iint_{[0,1]^2} f\,dA\) is approximated by \(m\) columns along \(x\) and \(n\) along \(y\), each of base \(\Delta A = 1/(mn)\), with height \(f\) at one sample point of the cell:

\[
\Sigma = \sum_{i,j} f(x_i^*, y_j^*)\,\Delta A, \qquad \Delta V = \Sigma - V.
\]

The sample point is a corner (lower-left, lower-right, upper-left, upper-right) or the midpoint.

| Integrand (also used on Bounds) | \(f(x, y)\) | \(V\) over \([0, 1]^2\) |
|---|---|---|
| `paraboloid` | \(1 + x^2 + y^2\) | \(5/3\) |
| `product` | \(4xy\) | \(1\) |
| `waves` | \(2\sin(\pi x)\sin(\pi y)\) | \(8/\pi^2\) |
| `plane` | \(2 - x - y\) | \(1\) |
| `one` | \(1\) | \(1\) |

- A **floor plan** shows every cell and its sample point without 3D occlusion.
- **Predict, then reveal:** students first say whether the columns will **overestimate**, **match** or **underestimate** \(V\) (match means within \(10^{-9}\max(1, |V|)\)). The exact volume, \(\Delta V\) and the error inset stay hidden until they answer. The answer is judged when given; a new integrand or sample point asks again, a finer grid does not. Because the right answer can change with the grid (for `plane` with a lower-right corner it is a match on \(n \times n\) but not on \(4 \times 12\)), the feedback names the grid it judged.
- The **error inset** plots \(|\Sigma_{n \times n} - V|\) against \(n = 1, \dots, 12\) on log–log axes (floored at \(10^{-12}\)) for the current integrand and sample point. The midpoint rule falls like \(1/n^2\), and is exact for `plane`, `product` and `one`. Corner rules are first order (\(1/n\)) in general, but on these grids only the lower-left and upper-right corners of `paraboloid`, `product` and `plane` show it. At the lower-right and upper-left corners the first-order errors in \(x\) and \(y\) cancel, because the integrands are symmetric in \(x\) and \(y\) and the grid is \(n \times n\): the error is second order, or zero for `plane`. `waves` vanishes on the boundary, so all its corners are second order. An unequal grid has no marker on the curve, and the plot says so.

| Control | Range | Default | Step |
|---|---|---|---|
| Integrand | 5 | `paraboloid` | — |
| Columns \(m\), rows \(n\) | 1–12 each | 4 × 4 | 1 |
| Sample point | 4 corners, midpoint | midpoint | — |
| View angle (yaw) | \([-75°, 10°]\), pitch 27° | −35° | 5° |

Column heights are drawn scaled so the highest point of \(f\) (on a 21 × 21 grid) stands 1.5 units tall; readouts use the true values.

## Bounds

Fubini's theorem by slices: horizontal slices (\(dx\,dy\), outer variable \(y\)) or vertical slices (\(dy\,dx\), outer variable \(x\)), with any of the five integrands above.

| Region | Horizontal slices | Vertical slices | Area |
|---|---|---|---|
| `parabolaLine`: between \(x = y^2\) and \(x = 2 - y\), \(y \ge 0\) | \(\int_0^1 \int_{y^2}^{2-y} f\,dx\,dy\) | \(\int_0^1 \int_0^{\sqrt{x}} f\,dy\,dx + \int_1^2 \int_0^{2-x} f\,dy\,dx\) | \(7/6\) |
| `triangle`: \(0 \le y \le x \le 1\) | \(\int_0^1 \int_y^1 f\,dx\,dy\) | \(\int_0^1 \int_0^x f\,dy\,dx\) | \(1/2\) |
| `lens`: between \(y = x^2\) and \(y = \sqrt{x}\) | \(\int_0^1 \int_{y^2}^{\sqrt{y}} f\,dx\,dy\) | \(\int_0^1 \int_{x^2}^{\sqrt{x}} f\,dy\,dx\) | \(1/3\) |
| `quarterDisk`: \(x, y \ge 0\), \(x^2 + y^2 \le 1\) | \(\int_0^1 \int_0^{\sqrt{1-y^2}} f\,dx\,dy\) | \(\int_0^1 \int_0^{\sqrt{1-x^2}} f\,dy\,dx\) | \(\pi/4\) |

The parabola-and-line region needs two pieces for vertical slices, split at \(x = 1\); the iterated-integral readout writes both.

The slice sits at a fraction \(u \in [0, 1]\) of the outer range \([a, b]\), at \(t = a + u(b - a)\), so it stays inside the region when the region or direction changes. **Sweep** restarts at \(u = 0\) and crosses the region in 4 s. Readouts: the slice's bounds, the inner integral at \(t\), the integral accumulated up to \(t\) (the shaded part of the region) and the whole integral.

| Control | Range | Default | Step |
|---|---|---|---|
| Region | 4 | `parabolaLine` | — |
| Integrand | 5 | `one` | — |
| Slice direction | horizontal, vertical | horizontal | — |
| Slice position \(u\) | \([0, 1]\), shown as the outer coordinate | 0.45 | 0.01 slider; 0.05 (Shift 0.01) on the grip |

## Polar

A region \(\alpha \le \theta \le \beta\), \(r_{\text{in}}(\theta) \le r \le r_{\text{out}}(\theta)\) is cut into \(n\) equal wedges, and each wedge into \(m\) equal radial steps. The cell between \(r_1\) and \(r_2\) has area

\[
\Delta A = \tfrac{1}{2}(r_2^2 - r_1^2)\,\Delta\theta = \bar{r}\,\Delta r\,\Delta\theta, \qquad \bar{r} = \tfrac{1}{2}(r_1 + r_2).
\]

| Region | \([\alpha, \beta]\) | \([r_{\text{in}}, r_{\text{out}}]\) | Area |
|---|---|---|---|
| `sector` (default, adjustable) | \([0, \beta]\) | \([a, b]\) | \(\tfrac{1}{2}\beta(b^2 - a^2)\) |
| `disk` | \([0, 2\pi]\) | \([0, 1]\) | \(\pi\) |
| `annulus` | \([0, 2\pi]\) | \([1/2, 1]\) | \(3\pi/4\) |
| `cardioid` | \([0, 2\pi]\) | \([0, 1 + \cos\theta]\) | \(3\pi/2\) |
| `petal` | \([-\pi/4, \pi/4]\) | \([0, \cos 2\theta]\) | \(\pi/8\) |

The integrands depend on \(r\) only, so a cell's value is the same along its arc:

| Integrand | \(f(x, y)\) | \(f(r)\) | Over the unit disk |
|---|---|---|---|
| `one` (default) | \(1\) | \(1\) | \(\pi\) |
| `radiusSquared` | \(x^2 + y^2\) | \(r^2\) | \(\pi/2\) |
| `gaussian` | \(e^{-(x^2 + y^2)}\) | \(e^{-r^2}\) | \(\pi(1 - e^{-1})\) |
| `cone` | \(2 - \sqrt{x^2 + y^2}\) | \(2 - r\) | \(4\pi/3\) |

Each wedge reads its radial bounds at its middle angle \(\theta^*\) and samples \(f(\bar{r})\) at the cell centre, so curved boundaries (cardioid, petal) appear as steps. Readouts:

- the iterated integral \(\int_\alpha^\beta \int_{r_{\text{in}}}^{r_{\text{out}}} f\,r\,dr\,d\theta\);
- the polar sum \(\sum f(\bar{r})\,\bar{r}\,\Delta r\,\Delta\theta\);
- the same sum without \(r\), \(\sum f(\bar{r})\,\Delta r\,\Delta\theta\), which converges to the wrong number (\(2\pi\) instead of \(\pi\) for the unit disk with \(f = 1\)), apart from coincidences: on the sector with \(f = 1\) both sums agree whenever \(a + b = 2\);
- the exact integral;
- for the selected cell: \(\bar{r}\), \(\Delta r\), \(\Delta\theta\), its area \(\bar{r}\,\Delta r\,\Delta\theta\) and the bare product \(\Delta r\,\Delta\theta\).

With \(f = 1\) the polar sum is exact for any region with constant radial bounds (sector, disk, annulus), and also for the cardioid, because \(\tfrac{1}{2}(1 + \cos\theta)^2\) is a trigonometric polynomial that the midpoint rule integrates exactly over a full period from \(n = 3\) wedges on. With \(n = 2\) the cardioid sum is \(\pi\) instead of \(3\pi/2\), and with \(n = 1\) it is 0: the only wedge is read at \(\theta = \pi\), where \(r = 0\), so every cell collapses and the plot shows a note instead of the selected cell.

| Control | Range | Default | Step |
|---|---|---|---|
| Region | 5 | `sector` | — |
| Integrand | 4 | `one` | — |
| Radial divisions \(m\) | 1–12 | 4 | 1 |
| Angular divisions \(n\) | 1–24 | 8 | 1 |
| Sector inner radius \(a\) | \([0, 1.2]\), \(a \le b - 0.1\) | 0.4 | 0.05 (Shift 0.01) |
| Sector outer radius \(b\) | \([0.1, 1.3]\), \(b \ge a + 0.1\) | 1.2 | 0.05 (Shift 0.01) |
| Sector angle \(\beta\) | \([\pi/12, 2\pi]\) | \(2\pi/3\) | \(\pi/24\) (Shift \(\pi/180\)) |

## Numerical methods

- **Inner integrals (Bounds):** composite Simpson's rule, 64 panels.
- **Outer integrals (Bounds):** each piece separately, after the substitution \(t = t_0 + \text{span}\cdot\sin^2\phi\), \(\phi \in [0, \pi/2]\), with 128 Simpson panels. The substitution flattens the square-root behaviour of bounds such as \(\sqrt{x}\) and \(\sqrt{1 - y^2}\) at the ends of the range.
- **Exact polar integral:** nested Simpson, 64 radial panels inside 256 angular panels.
- **Exact volumes (Volume):** closed form, from the table above.

## Simplifications and assumptions

- Volume integrates over the unit square only; non-rectangular regions belong to the Bounds and Polar screens.
- "Exact" readouts on Bounds and Polar are high-order quadrature, accurate well beyond the digits shown, not closed forms.
- Polar cells take each wedge's radial bounds at its middle angle, so the cell grid does not follow a curved boundary exactly; the outline drawn over it is the true region.
- The polar integrands are radial, so the angular structure of a sum comes only from the region.

## References

- No external data. The content follows the multiple-integration chapter of a multivariable calculus course, e.g. OpenStax *Calculus Volume 3*, chapter *Multiple Integration* (double integrals over rectangular and general regions, double integrals in polar coordinates).
