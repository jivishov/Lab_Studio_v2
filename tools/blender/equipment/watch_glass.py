"""`watch-glass`: 100 mm borosilicate watch glass, a spherical cap 10 mm deep.

It rests on its convex underside, as a real watch glass does. Solids heap at the centre of the
dish (solidRest), and the `watch-glass-paper-seat` anchor (filter paper, Pack 2) is the same point.
Drawn by `_watch_glass.py` (moved there unchanged, S23-models-1, 2026-12-14), which the fume hood's
covered beaker shares.
"""
from equipment._watch_glass import A, SEAT_Z, build_watch_glass
from labeq.geometry import new_root

DEFINITION_ID = 'watch-glass'
THUMB_ELEVATION_DEG = 35


def build(coll, M):
    root = new_root('Watch_glass_100mm', coll)
    build_watch_glass('Watch_glass', coll, M, root)
    seat_z = SEAT_Z  # the top of the dish's floor, where a solid heaps
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': A},
        'grip': {'heightMm': 6.0},
        'graduations': None,
        'solidRest': {'centreMm': [0.0, 0.0, seat_z], 'radiusMm': 18.0},
        # The approved empty mass a balance reading starts from (decided 2026-09-25; S14 moved it here).
        'emptyMassG': 30,
        'anchors': {'watch-glass-paper-seat': {'positionMm': [0.0, 0.0, seat_z]}},
        'displays': [],
        'states': {},
    }
    return root, registry
