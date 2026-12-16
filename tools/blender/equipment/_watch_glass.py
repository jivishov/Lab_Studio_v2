"""The 100 mm borosilicate watch glass, a spherical cap 10 mm deep, shared by `watch-glass` and the watch glass that
covers the beaker in `brass-fume-hood-digestion` (S23-models-1, 2026-12-14). Moved here unchanged from
`watch_glass.py`.
"""
import math

from labeq.geometry import lathe, make_obj, rounded, set_material_index

A, SAG, T = 50.0, 10.0, 1.6
RS = (A * A + SAG * SAG) / (2 * SAG)  # sphere radius of the cap
SEAT_Z = round(RS - math.sqrt((RS - T) ** 2), 3)  # the top of the dish's floor, at its centre


def build_watch_glass(name, coll, M, root):
    """The watch glass resting on its convex underside, its lowest point at the origin."""
    n = 24
    outer = [(A * i / n, RS - math.sqrt(RS * RS - (A * i / n) ** 2)) for i in range(n + 1)]
    ri_max = A - 0.8
    inner = [(ri_max * i / n, RS - math.sqrt((RS - T) ** 2 - (ri_max * i / n) ** 2)) for i in range(n, -1, -1)]
    rim = [(A + 0.5, outer[-1][1] + 0.8)]
    pts = outer + rim + inner
    rad = [0] * len(outer) + [0.8] + [0] * len(inner)
    rad[len(outer) - 1] = 0.8
    glass = lathe(rounded(pts, rad), segs=160)
    set_material_index(glass, lambda x, y, z: math.hypot(x, y) > A - 1.2, 1)
    return make_obj(name, glass, coll, [M['Borosilicate glass'], M['Borosilicate glass thick']], root)
