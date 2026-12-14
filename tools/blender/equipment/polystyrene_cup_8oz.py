"""`polystyrene-cup-8oz`: one 8 ounce expanded polystyrene cup (catalogue capacity 237 mL; S23-models-1, 2026-12-14).

The single foam cup of the hand warmer calorimeter, before two are nested and covered: the same cup as
`foam-cup-calorimeter`'s, from `_foam_cups.py` (80 mm across the rolled rim, 54 mm across the foot, 82 mm tall,
2 mm walls), drawn after the common 8 oz cup, not from a catalogue. It holds about 250 mL to 1 mm below its rim, so
its fill profile holds the catalogue's 237 mL (8 US fluid ounces).

Its three places come from the cup's own sizes: a second cup pushed in rides NEST mm up it, where the walls meet
(`polystyrene-cup-inner-nest`); a cover lies on its rim (`polystyrene-cup-cover-seat`); and a stir bar lies in the
middle of its floor (`polystyrene-cup-stir-bar-zone`). It is emptied by tipping it over its rim.
"""
from equipment._foam_cups import CAPACITY_ML, FLOOR, H, LIP_R, NEST, build_cup, cup_fill
from equipment._scales import check_capacity
from labeq.geometry import new_root

DEFINITION_ID = 'polystyrene-cup-8oz'
THUMB_ELEVATION_DEG = 22


def build(coll, M):
    root = new_root('Polystyrene_cup_8oz', coll)
    build_cup('Cup', coll, M, root)
    fill = cup_fill()
    check_capacity(fill, CAPACITY_ML)
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': LIP_R},
        'grip': {'heightMm': round(H * 0.6, 1)},
        'pour': {'lipMm': [-LIP_R, 0.0, H], 'tiltDeg': 110.0, 'style': 'pour'},
        'graduations': None,
        'fill': {'innerProfileMm': fill, 'capacityMl': CAPACITY_ML, 'meniscus': 'concave'},
        'anchors': {
            'polystyrene-cup-inner-nest': {'positionMm': [0.0, 0.0, round(NEST, 2)]},
            'polystyrene-cup-cover-seat': {'positionMm': [0.0, 0.0, H]},
            'polystyrene-cup-stir-bar-zone': {'positionMm': [0.0, 0.0, FLOOR]},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
