"""`wooden-calorimeter-cover`: the flat cover laid on a foam cup calorimeter, with a hole for the thermometer
(S23-models-1, 2026-12-14).

The same cover as `foam-cup-calorimeter`'s, from `_foam_cups.py`: a disc 88 mm across and 5 mm thick, a little
wider than the 8 oz cup's 82 mm rim so it rests on it, with a 9 mm hole 16 mm off its centre, which keeps the
thermometer clear of a stir bar spinning in the middle of the floor. The sizes are drawn, not from a catalogue. It
takes the viewer's brown hardboard (`Hardboard cover`), the thin wood sheet such covers are cut from.

It lies flat on the bench, its origin at the centre of its underside, and is seated on a cup's rim. A thermometer
pushed through the hole (`wooden-cover-probe-hole`) stands with its tip 8 mm above the floor of the cup the cover
lies on (an 8 oz cup's floor is 79.5 mm below its rim, nested or not), so the anchor lies below the cover.
"""
from equipment._foam_cups import FLOOR, H, HOLE_R, HOLE_X, LID_R, LID_T, build_cover, probe_reach
from labeq.geometry import new_root

DEFINITION_ID = 'wooden-calorimeter-cover'
THUMB_ELEVATION_DEG = 40


def build(coll, M):
    root = new_root('Wooden_calorimeter_cover', coll)
    build_cover('Cover', coll, M, root)
    # the cover lies on the rim H mm above its cup's foot, so the tip's height in the cup, less H, is its depth here
    tip = probe_reach(-H)
    assert tip[2] < -(H - FLOOR) + 10.0 and HOLE_X + HOLE_R < LID_R
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': LID_R},
        'grip': {'heightMm': LID_T / 2},
        'graduations': None,
        'anchors': {
            'wooden-cover-probe-hole': {'positionMm': tip},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
