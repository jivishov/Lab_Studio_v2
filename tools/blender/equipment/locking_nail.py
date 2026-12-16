"""`locking-nail`: a steel common nail that locks a syringe's plunger (S19, 2026-11-25).

An 8d common nail: 63.5 mm long, a 3.3 mm shank and a 7.1 mm flat head, drawn to a short point (the 8d common
nail's sizes). Pushed across through the hole in the 60 mL syringe's plunger rod, it rests on
the flange and holds the plunger out (luer_lock_syringe.py, `luer-lock-syringe-plunger-hole`).

Modelled upright with its origin at the point, so it seats point first along the hole; off the hand it lies on
the bench (`benchRest`), along the bench's depth, as the stirring rod lies. Its sizes and shape are in `_syringes.py`
(moved there unchanged, S23-models-1, 2026-12-14), which the locked syringe shares.
"""
from equipment._syringes import NAIL, nail_mesh
from labeq.geometry import make_obj, new_root

DEFINITION_ID = 'locking-nail'
THUMB_ELEVATION_DEG = 35


def build(coll, M):
    root = new_root('Locking_nail_8d', coll)
    make_obj('Nail', nail_mesh(), coll, M['Brushed stainless'], root, uv='box')
    L, head_r = NAIL['L'], NAIL['head_r']
    registry = {
        'footprintMm': {'shape': 'rect', 'width': 2 * head_r, 'depth': L},
        'grip': {'heightMm': L * 0.7},
        'graduations': None,
        'benchRest': {'rollDeg': -90.0, 'liftMm': head_r, 'shiftMm': [0.0, -L / 2]},
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
