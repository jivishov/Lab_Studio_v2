"""`foam-cup-calorimeter`: two nested 8 oz foam cups under a hardboard cover with a hole for the thermometer
(S19 pack 9, temperature and time, 2026-11-26, C56).

The hand warmer experiment's calorimeter, the common school "coffee-cup" calorimeter: one expanded polystyrene cup
pushed into another, the water in the inner one, and a flat cover laid on its rim with a hole the thermometer goes
through. Drawn after the common 8 oz cup: 80 mm across the rim, 54 mm across the foot, 82 mm tall, with 2 mm foam
walls, so the inner cup holds about 250 mL to its rim (8 oz is 237 mL). The cup's sizes and the cover's are drawn,
not from a catalogue, and shared with the separate cup and cover in `_foam_cups.py` (S23-models-1, 2026-12-14). The
inner cup rides 12.6 mm up the outer one, where their walls meet.

It is one item, as the 2D lab's nested cups and cover are put together once and never taken apart in its trials. It
stands on the bench or on the hot plate stirrer's top (the stirrer stirs it from below; the stir bar is a step on
the card, not drawn). The thermometer goes through the cover's hole (`foam-cup-calorimeter-probe-hole`), its bulb
8 mm above the inner cup's floor. The cup is emptied by tipping it, cover and all, over its rim.
"""
from equipment._foam_cups import (CAPACITY_ML, H, HOLE_X, LIP_R, NEST, build_cover, build_cup, cup_fill, inner_r,
                                  probe_reach)
from equipment._scales import check_capacity
from labeq.geometry import new_root

DEFINITION_ID = 'foam-cup-calorimeter'
THUMB_ELEVATION_DEG = 28


def build(coll, M):
    root = new_root('Foam_cup_calorimeter', coll)
    build_cup('Cup_outer', coll, M, root)
    build_cup('Cup_inner', coll, M, root, base=NEST)
    lid_z = NEST + H
    build_cover('Cover', coll, M, root, lid_z)

    fill = cup_fill(NEST)
    check_capacity(fill, CAPACITY_ML)
    probe = probe_reach(NEST)
    assert HOLE_X + 3.5 < inner_r(probe[2], NEST), 'the thermometer must clear the inner wall'
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': LIP_R},
        'grip': {'heightMm': round(NEST + H * 0.6, 1)},
        # Tipped over the rim, cover and all.
        'pour': {'lipMm': [-LIP_R, 0.0, round(lid_z, 2)], 'tiltDeg': 110.0, 'style': 'pour'},
        'graduations': None,
        'fill': {'innerProfileMm': fill, 'capacityMl': CAPACITY_ML, 'meniscus': 'concave'},
        'anchors': {
            'foam-cup-calorimeter-probe-hole': {'positionMm': probe},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
