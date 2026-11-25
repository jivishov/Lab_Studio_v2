"""`locking-nail`: a steel common nail that locks a syringe's plunger (S19, 2026-11-25).

An 8d common nail: 63.5 mm long, a 3.3 mm shank and a 7.1 mm flat head, drawn to a short point (the 8d common
nail's sizes). Pushed across through the hole in the 60 mL syringe's plunger rod, it rests on
the flange and holds the plunger out (luer_lock_syringe.py, `luer-lock-syringe-plunger-hole`).

Modelled upright with its origin at the point, so it seats point first along the hole; off the hand it lies on
the bench (`benchRest`), along the bench's depth, as the stirring rod lies.
"""
from labeq.geometry import lathe, make_obj, new_root, rounded

DEFINITION_ID = 'locking-nail'
THUMB_ELEVATION_DEG = 35

L, SHANK_R, HEAD_R, HEAD_T, POINT = 63.5, 1.67, 3.55, 1.2, 4.5


def build(coll, M):
    root = new_root('Locking_nail_8d', coll)
    prof = rounded([(0.0, 0.0), (0.25, 0.0), (SHANK_R, POINT), (SHANK_R, L - HEAD_T - 0.8), (SHANK_R + 0.35, L - HEAD_T),
                    (HEAD_R, L - HEAD_T), (HEAD_R, L), (0.0, L)], [0, 0, 0.6, 0.4, 0.2, 0.25, 0.4, 0])
    make_obj('Nail', lathe(prof, segs=24), coll, M['Brushed stainless'], root, uv='box')
    registry = {
        'footprintMm': {'shape': 'rect', 'width': 2 * HEAD_R, 'depth': L},
        'grip': {'heightMm': L * 0.7},
        'graduations': None,
        'benchRest': {'rollDeg': -90.0, 'liftMm': HEAD_R, 'shiftMm': [0.0, -L / 2]},
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
