"""`hot-plate-stirrer`: a bench hot plate with a magnetic stirrer, a white ceramic top and two knobs (S19 pack 9,
temperature and time, 2026-11-26, C56).

The hand warmer experiment heats its calibration water in a 150 mL beaker on it, and stirs the foam cup calorimeter
standing on it. Drawn after the common school hot plate stirrer: a grey cast housing with a square white ceramic top
at the back and, on the front face, a heat knob and a stir knob either side of a pilot lamp. The sizes (a 175 mm top
on a 180 by 270 mm housing, 100 mm tall) are drawn, not from a catalogue. The knobs and the lamp do not move or
light: whether it is heating or stirring is the step's, written on the card.

A vessel stands in the middle of the top (`hot-plate-stirrer-deck`).
"""
import math

from equipment._fits import HOT_PLATE_STIRRER as HPS
from labeq.geometry import MM, Matrix, box_mesh, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'hot-plate-stirrer'
THUMB_ELEVATION_DEG = 24

W, D, HT = HPS['w'], HPS['d'], HPS['ht']   # the housing (sizes in _fits.py, shared with the hand warmer stand)
TOP, TOP_T = HPS['top'], HPS['top_t']      # the ceramic top's side and thickness
TOP_Y = HPS['top_y']                       # the top sits to the back, the knobs' panel in front
KNOB_X, KNOB_Z = 45.0, 52.0


def box(name, sx, sy, sz, centre, mat, coll, root, bevel=1.0):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=3)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    return make_obj(name, me, coll, mat, root, uv='box')


def front(me, x, z):
    """Turn a part drawn up its z axis to face the front (-y) and set it on the front face at (x, z)."""
    transform_mesh(me, Matrix.Translation((x * MM, -D / 2 * MM, z * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    return me


def build(coll, M):
    root = new_root('Hot_plate_stirrer', coll)
    box('Housing', W, D, HT, (0.0, 0.0, HT / 2), M['Instrument housing light grey'], coll, root, bevel=6.0)
    box('Top_plate', TOP, TOP, TOP_T, (0.0, TOP_Y, HT + TOP_T / 2), M['Glazed tile white'], coll, root, bevel=1.5)
    # The front face's dark panel, a little proud of the housing, carrying the knobs and the lamp.
    box('Front_panel', W - 24.0, 2.0, HT - 30.0, (0.0, -D / 2 - 0.6, HT / 2 + 2.0), M['Instrument housing dark grey'],
        coll, root, bevel=0.6)
    for side, name in ((-1, 'Heat_knob'), (1, 'Stir_knob')):
        knob = lathe(rounded([(0.0, 0.0), (15.0, 0.0), (14.0, 12.0), (11.0, 15.0), (0.0, 15.5)], [0, 0.8, 2.0, 2.0, 0]), segs=48)
        make_obj(name, front(knob, side * KNOB_X, KNOB_Z), coll, M['Black phenolic knob'], root)
        pointer = box_mesh(f'{name}_pointer', 2.0, 1.0, 10.0, bevel=0.3, segs=1)
        transform_mesh(pointer, Matrix.Translation((side * KNOB_X * MM, (-D / 2 - 16.0) * MM, (KNOB_Z + 6.0) * MM)))
        make_obj(f'{name}_pointer', pointer, coll, M['White enamel print'], root, uv='box')
    lamp = lathe(rounded([(0.0, 0.0), (4.0, 0.0), (4.0, 3.0), (0.0, 4.5)], [0, 0.3, 1.5, 0]), segs=24)
    make_obj('Pilot_lamp', front(lamp, 0.0, KNOB_Z + 4.0), coll, M['Pencil eraser'], root)

    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': D},
        'grip': {'heightMm': round(HT * 0.6, 1)},
        'graduations': None,
        'anchors': {
            'hot-plate-stirrer-deck': {'positionMm': [0.0, round(TOP_Y, 2), HT + TOP_T]},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
