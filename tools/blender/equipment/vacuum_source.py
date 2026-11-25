"""`vacuum-source`: a compact benchtop diaphragm vacuum pump with its vacuum hose (S19 pack 5, 2026-11-24).

A light grey case on rubber feet with a dark grey carrying handle, a black rocker switch and a vacuum gauge on its
front, and a stainless hose barb on its right side carrying a length of thick-walled black rubber vacuum hose, which
drops to the bench and runs back along the case. Drawn, not from a catalogue: a 200 x 140 x 150 mm case, the size of
a small teaching-lab pump, and the gauge, switch, barb and hose. The case carries no maker's name; the gauge face is
blank but for its needle at rest, since no step reads it.

The hose's free end is not drawn on the flask's olive: the steps confirm the connection on the step card, as the
shipped technique does. The model is shifted so its footprint, case and hose together, centres on its origin.
"""
import math

from labeq.geometry import MM, Matrix, Vector, box_mesh, curve_tube_mesh, cylinder_mesh, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'vacuum-source'
THUMB_ELEVATION_DEG = 25

W, D, HT, FEET = 200.0, 140.0, 150.0, 6.0
SHIFT = -24.0  # centres the case and the hose beside it on the origin


def _at(me, x, y, z):
    transform_mesh(me, Matrix.Translation(((x + SHIFT) * MM, y * MM, z * MM)))
    return me


def _facing(me):
    """A disc built about z, turned to face the front (-y): z0..z1 becomes -z0..-z1 in y."""
    transform_mesh(me, Matrix.Rotation(math.pi / 2, 4, 'X'))
    return me


def build(coll, M):
    root = new_root('Vacuum_pump', coll)
    top = FEET + HT
    make_obj('Pump_case', _at(box_mesh('Pump_case', W, D, HT, bevel=7.0, segs=3), 0, 0, FEET + HT / 2), coll,
             M['Instrument housing light grey'], root, uv='box')
    for k, (x, y) in enumerate([(-80, -52), (80, -52), (-80, 52), (80, 52)]):
        make_obj(f'Pump_foot_{k}', _at(cylinder_mesh(f'Pump_foot_{k}', 9.0, 0.0, FEET + 1.0, segs=24), x, y, 0), coll,
                 M['Black rubber'], root)
    # The carrying handle across the top.
    handle = [Vector((x + SHIFT, 0.0, z)) for x, z in [(-62, top - 2), (-60, top + 18), (-48, top + 28), (48, top + 28),
                                                       (60, top + 18), (62, top - 2)]]
    make_obj('Pump_handle', curve_tube_mesh('Pump_handle', handle, 6.0), coll, M['Instrument housing dark grey'], root)
    # The front panel: rocker switch and vacuum gauge, facing -y.
    face = -D / 2
    make_obj('Pump_switch', _at(box_mesh('Pump_switch', 22.0, 8.0, 30.0, bevel=2.0, segs=2), 62, face - 3.0, 70), coll,
             M['Black phenolic knob'], root, uv='box')
    for name, r, z0, z1, mat in [('Pump_gauge_bezel', 30.0, 0.0, 9.0, 'Brushed stainless'),
                                 ('Pump_gauge_face', 26.0, 9.0, 9.6, 'Socket plate white')]:
        make_obj(name, _at(_facing(cylinder_mesh(name, r, z0, z1, segs=64)), -32, face, 92), coll, M[mat], root)
    # The needle at rest, from the dial's centre down to the left (zero vacuum).
    needle = box_mesh('Pump_gauge_needle', 1.6, 0.8, 20.0)
    transform_mesh(needle, Matrix.Rotation(math.radians(50), 4, 'Y'))
    make_obj('Pump_gauge_needle', _at(needle, -32 - 6.9, face - 10.2, 92 - 5.8), coll, M['Black print ink'], root, uv='box')
    make_obj('Pump_gauge_pivot', _at(_facing(cylinder_mesh('Pump_gauge_pivot', 2.2, 0.0, 1.6, segs=16)), -32, face - 9.6, 92),
             coll, M['Black print ink'], root)
    # The hose barb on the right side, along +x, with two ridges.
    bz, bx = 118.0, W / 2
    bpts = [(0.0, 0.0), (6.0, 0.0), (6.0, 4.0), (4.2, 5.0), (4.2, 9.0), (5.4, 12.0), (4.2, 13.0), (4.2, 16.0), (5.4, 19.0),
            (4.2, 20.0), (3.0, 21.0), (0.0, 21.0)]
    barb = lathe(rounded(bpts, [0] * len(bpts)), segs=32, closed=True)
    transform_mesh(barb, Matrix.Rotation(math.pi / 2, 4, 'Y'))
    make_obj('Pump_barb', _at(barb, bx, 0, bz), coll, M['Brushed stainless'], root)
    # The hose: over the barb, down the side to the bench, and back along the case.
    hose = [Vector((x + SHIFT, y, z)) for x, y, z in [(bx + 8, 0, bz), (bx + 22, 0, bz - 4), (bx + 34, 0, bz - 22),
                                                      (bx + 38, 2, bz - 60), (bx + 37, 8, 30), (bx + 33, 20, 9),
                                                      (bx + 24, 42, 8), (bx + 12, 62, 8)]]
    make_obj('Pump_hose', curve_tube_mesh('Pump_hose', hose, 7.5, resolution=8), coll, M['Black rubber'], root)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': round(2 * (W / 2 + 46 + SHIFT), 1), 'depth': D + 4.0},
        'grip': {'heightMm': top + 24.0},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
