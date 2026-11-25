"""`buchner-funnel`: glazed porcelain Buchner funnel for 90 mm filter paper, on its rubber filter adapter (S19 pack 5,
2026-11-24).

A thick-walled bowl with a perforated plate 9 mm above its floor, a stem below, and a conical black rubber filter
adapter on the stem (`_fits.BUCHNER`, `_fits.FILTER_ADAPTER`). A 90 mm paper lies flat on the plate, covering every
hole, inside the wall (`buchner-funnel-paper-seat`, the plate's top).

Modelled in its working pose, with its origin on the bench where the 250 mL side-arm filter flask stands beneath it
(`buchner-funnel-receiver-neck`): the adapter wedges in the flask's neck where its outside equals the 30 mm bore
(`buchner_heights`), and the stem reaches into the neck. Off the flask it rests rim-down on the bench, as a funnel is
set down (`benchRest`: turned over and lifted by its height); with the flask seated beneath it the bench draws it
upright (`SceneItem.inUse`).
"""
import math

from equipment._fits import BUCHNER as B, FILTER_ADAPTER as A, buchner_heights
from labeq.geometry import cut, cylinder_mesh, lathe, make_obj, new_root, rounded

DEFINITION_ID = 'buchner-funnel'
THUMB_ELEVATION_DEG = 30


def build(coll, M):
    h = buchner_heights()
    root = new_root('Buchner_funnel_90mm', coll)
    ri, ro = B['inner_r'], B['inner_r'] + B['wall']
    so, si = B['stem_od'] / 2, B['stem_id'] / 2
    bowl, rim = h['bowl'], h['rim']
    floor = bowl + B['bottom']
    tip = bowl - B['stem_len']
    # The bowl and stem in one glazed piece: up the stem's outside, out under the bowl, up the wall, over the rolled
    # rim, down the inside to the floor, and back down the stem's bore.
    pts = [(si, tip), (so, tip), (so, bowl - 6.0), (so + 6.0, bowl), (ro - 6.0, bowl), (ro, bowl + 6.0), (ro, rim - 1.0),
           (ro - 0.8, rim + 1.0), (ri + 0.6, rim + 1.0), (ri, rim - 0.5), (ri, floor + 3.0), (ri - 3.0, floor),
           (si + 2.0, floor), (si, floor - 2.0), (si, tip)]
    rad = [0, 0.6, 4.0, 3.0, 3.0, 5.0, 1.0, 1.0, 0.8, 0.8, 3.0, 2.0, 1.5, 1.0, 0]
    make_obj('Buchner_bowl', lathe(rounded(pts, rad), segs=128), coll, M['Glazed porcelain'], root)
    # The perforated plate, fused to the wall: holes on a hexagonal grid inside `holes_r`.
    top = h['plate']
    plate = cylinder_mesh('Buchner_plate', ri + 0.3, top - B['plate_t'], top, segs=128)
    holes = []
    pitch = B['hole_pitch']
    rows = int(B['holes_r'] / (pitch * math.sqrt(3) / 2)) + 1
    for j in range(-rows, rows + 1):
        y = j * pitch * math.sqrt(3) / 2
        for i in range(-rows - 1, rows + 2):
            x = (i + (0.5 if j % 2 else 0.0)) * pitch
            if math.hypot(x, y) <= B['holes_r']:
                holes.append(cylinder_mesh(f'hole_{i}_{j}', B['hole_r'], top - B['plate_t'] - 1.0, top + 1.0, x=x, y=y, segs=10))
    make_obj('Buchner_plate', cut(plate, holes), coll, M['Glazed porcelain'], root, uv='box')
    # The rubber filter adapter round the stem, wedged in the flask's neck.
    a0, a1 = h['adapter_bottom'], h['adapter_top']
    apts = [(so + 0.2, a0), (A['bottom_od'] / 2, a0), (A['top_od'] / 2, a1), (so + 0.2, a1)]
    make_obj('Buchner_adapter', lathe(rounded(apts, [0, 1.2, 1.2, 0]), segs=96, closed=True), coll, M['Black rubber'], root)
    height = round(rim + 1.0, 2)
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': round(ro, 2)},
        'grip': {'heightMm': round(bowl + 20.0, 1)},
        'graduations': None,
        'fill': {'innerProfileMm': [[0.0, round(top, 2)], [ri, round(top, 2)], [ri, round(rim - 1.0, 2)]],
                 'capacityMl': 100, 'meniscus': 'flat'},
        'benchRest': {'rollDeg': 180.0, 'liftMm': height, 'shiftMm': [0.0, 0.0]},
        'anchors': {
            'buchner-funnel-paper-seat': {'positionMm': [0.0, 0.0, round(top, 2)]},
            'buchner-funnel-receiver-neck': {'positionMm': [0.0, 0.0, 0.0]},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
