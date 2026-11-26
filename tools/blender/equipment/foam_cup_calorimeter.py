"""`foam-cup-calorimeter`: two nested 8 oz foam cups under a hardboard cover with a hole for the thermometer
(S19 pack 9, temperature and time, 2026-11-26, C56).

The hand warmer experiment's calorimeter, the common school "coffee-cup" calorimeter: one expanded polystyrene cup
pushed into another, the water in the inner one, and a flat cover laid on its rim with a hole the thermometer goes
through. Drawn after the common 8 oz cup: 80 mm across the rim, 54 mm across the foot, 82 mm tall, with 2 mm foam
walls, so the inner cup holds about 250 mL to its rim (8 oz is 237 mL). The cup's sizes and the cover's are drawn,
not from a catalogue. The inner cup rides 12.6 mm up the outer one, where their walls meet.

It is one item, as the 2D lab's nested cups and cover are put together once and never taken apart in its trials. It
stands on the bench or on the hot plate stirrer's top (the stirrer stirs it from below; the stir bar is a step on
the card, not drawn). The thermometer goes through the cover's hole (`foam-cup-calorimeter-probe-hole`), its bulb
8 mm above the inner cup's floor. The cup is emptied by tipping it, cover and all, over its rim.
"""
from labeq.geometry import MM, Matrix, cut, cylinder_mesh, lathe, make_obj, new_root, rounded, transform_mesh
from equipment._scales import check_capacity

DEFINITION_ID = 'foam-cup-calorimeter'
THUMB_ELEVATION_DEG = 28

CAPACITY_ML = 237
RIM_R, FOOT_R, H = 40.0, 27.0, 82.0     # one cup's outside: across the rim and the foot, and its height
WALL, FLOOR = 2.0, 2.5
NEST = WALL * H / (RIM_R - FOOT_R)       # how far the inner cup rides up the outer one, where the walls meet
LID_R, LID_T = 44.0, 5.0
HOLE_X, HOLE_R = 16.0, 4.5               # the thermometer's hole in the cover (the thermometer is 7 mm across)
BULB_UP = 8.0                            # the thermometer's bulb above the inner cup's floor


def cup_profile():
    """One cup, from the foot's centre out and up the outside, over the rolled rim, and down the inside."""
    return rounded([(0.0, 0.0), (FOOT_R, 0.0), (RIM_R, H - 3.0), (RIM_R + 1.2, H - 1.5), (RIM_R + 0.6, H),
                    (RIM_R - WALL, H), (FOOT_R - WALL + WALL * FLOOR / H, FLOOR), (0.0, FLOOR)],
                   [0, 1.5, 1.0, 0.8, 0.6, 0.4, 1.5, 0])


def inner_r(z):
    """The inner cup's inside radius at height z above the bench."""
    return FOOT_R - WALL + (RIM_R - FOOT_R) * (z - NEST) / H


def build(coll, M):
    root = new_root('Foam_cup_calorimeter', coll)
    make_obj('Cup_outer', lathe(cup_profile(), segs=96), coll, M['Expanded polystyrene foam'], root)
    inner = lathe(cup_profile(), segs=96)
    transform_mesh(inner, Matrix.Translation((0, 0, NEST * MM)))
    make_obj('Cup_inner', inner, coll, M['Expanded polystyrene foam'], root)
    lid_z = NEST + H
    lid = lathe(rounded([(0.0, lid_z), (LID_R, lid_z), (LID_R, lid_z + LID_T), (0.0, lid_z + LID_T)], [0, 1.0, 1.0, 0]),
                segs=96)
    lid = cut(lid, [cylinder_mesh('Lid_hole', HOLE_R, lid_z - 1.0, lid_z + LID_T + 1.0, x=HOLE_X)], 'Cover')
    make_obj('Cover', lid, coll, M['Hardboard cover'], root, uv='box')

    floor_z = NEST + FLOOR
    top_z = NEST + H - 1.0
    fill = [[0.0, round(floor_z, 2)], [round(inner_r(floor_z), 2), round(floor_z, 2)], [round(inner_r(top_z), 2), round(top_z, 2)]]
    check_capacity(fill, CAPACITY_ML)
    assert HOLE_X + 3.5 < inner_r(floor_z + BULB_UP), 'the thermometer must clear the inner wall'
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': RIM_R + 1.2},
        'grip': {'heightMm': round(NEST + H * 0.6, 1)},
        # Tipped over the rim, cover and all.
        'pour': {'lipMm': [-(RIM_R + 1.2), 0.0, round(lid_z, 2)], 'tiltDeg': 110.0, 'style': 'pour'},
        'graduations': None,
        'fill': {'innerProfileMm': fill, 'capacityMl': CAPACITY_ML, 'meniscus': 'concave'},
        'anchors': {
            'foam-cup-calorimeter-probe-hole': {'positionMm': [HOLE_X, 0.0, round(floor_z + BULB_UP, 2)]},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
