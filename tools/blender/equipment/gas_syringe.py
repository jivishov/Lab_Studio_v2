"""`gas-syringe`: a 100 mL glass gas syringe clamped level on a support stand, the reaction flask's place beside it
(catalogue capacity 100 mL, precision 1 mL; S19 pack 9, temperature and time, 2026-11-26, C51).

The marble statue experiment collects carbon dioxide in a 100 mL gas syringe: the flask's stopper carries a tube to
the syringe's nozzle, and the gas pushes the plunger out along the scale. Drawn after the common school apparatus: a
borosilicate barrel with a 28 mm bore (100 mL in about 162 mm), a black scale every 1 mL numbered every 10, a short
nozzle the tubing slips over, and a ground-glass plunger, here pushed home at zero. The bore follows from the
capacity; the barrel's length, the wall, the nozzle and the clamp are drawn, not from a catalogue.

It is one item, as the funnel stand and the separatory funnel are: the syringe is never unclamped on the bench. The
stand is the shared support stand's base and rod (_stand.py) with a boss and a two-jaw clamp gripping the barrel
from behind, its scale to the front. The 250 mL reaction flask stands on the bench to the syringe's left
(`gas-syringe-flask-seat`), where the delivery tube of its stopper (rubber_stopper_delivery_tube.py) ends on the
nozzle. The plunger is not animated, so the readings are read from the run's series and written in the notebook.
It holds gas, not liquid: no fill profile (the validator's GAS_ONLY).
"""
import math

import bmesh
import bpy

from equipment._fits import ERLENMEYER_250 as F, RING_STAND as S
from equipment._scales import graduation_scale
from equipment._stand import build_base_and_rod, build_boss
from labeq.geometry import MM, Matrix, Vector, bm_to_mesh, box_mesh, curve_tube_mesh, lathe, level_for_volume_mm, make_obj, new_root, rounded, transform_mesh
from labeq.markings import markings, text_mesh, wrap_on_surface

DEFINITION_ID = 'gas-syringe'
THUMB_ELEVATION_DEG = 16

CAPACITY = 100
BORE, OD = 14.0, 16.5                  # the barrel's inner and outer radius
NOZ_R, NOZ_BORE, NOZ_L = 3.0, 1.0, 15.0
FLOOR = 22.0                           # the bore's flat end, where the plunger's face rests at zero
TOP = 200.0                            # the barrel's open end
# Laid level along +x: the nozzle's tip, and the axis's height. The tip is where the stopper's tube ends
# (rubber_stopper_delivery_tube.PORT, seated in the flask's neck at the flask's stopper-neck anchor).
TIP_X, AXIS_Z = -80.0, 215.0
FLASK_X = -120.0                       # the flask's place on the bench, to the syringe's left
STAND_X = 25.0                         # the stand's base and rod, under the barrel's middle
ROD_H = 300.0
PAD, PRONG, JAW_W = 2.5, 4.0, 16.0     # the clamp: rubber pad and plated prong thickness, jaw width along the barrel
YOKE_Y = OD + PAD + 4.0                # the cross-piece joining the jaws, behind the barrel

INNER = [(0.0, FLOOR), (BORE, FLOOR), (BORE, TOP - 1.0)]
LEVEL_FULL = level_for_volume_mm(INNER, CAPACITY)
TO_LEVEL = Matrix.Translation((TIP_X * MM, 0, AXIS_Z * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')


def radius_at(z):
    return OD


def box(name, sx, sy, sz, centre, mat, coll, root):
    me = box_mesh(name, sx, sy, sz, bevel=0.8, segs=2)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    make_obj(name, me, coll, mat, root, uv='box')


def build_stand_and_clamp(coll, M, root):
    """The base, the rod, the boss and the clamp, drawn round x = 0 and moved under the barrel afterwards."""
    build_base_and_rod(coll, M, root, rod_h=ROD_H)
    build_boss(coll, M, root, AXIS_Z, 'Clamp_boss', 'Clamp_thumbscrew')
    arm = curve_tube_mesh('Clamp_arm', [Vector((0, S['rod_y'] - 11.0, AXIS_Z)), Vector((0, YOKE_Y + 3.0, AXIS_Z))], 4.0,
                          resolution=4)
    make_obj('Clamp_arm', arm, coll, M['Cast clamp chrome'], root, uv='box')
    reach = OD + PAD + PRONG
    box('Clamp_yoke', JAW_W, 6.0, 2 * reach, (0.0, YOKE_Y, AXIS_Z), M['Cast clamp chrome'], coll, root)
    front, back = -6.0, YOKE_Y - 3.0
    for side, name in ((1, 'upper'), (-1, 'lower')):
        box(f'Clamp_jaw_{name}', JAW_W, back - front, PRONG, (0.0, (front + back) / 2, AXIS_Z + side * (OD + PAD + PRONG / 2)),
            M['Cast clamp chrome'], coll, root)
        box(f'Clamp_pad_{name}', JAW_W - 2.0, back - front - 2.0, PAD, (0.0, (front + back) / 2 - 1.0, AXIS_Z + side * (OD + PAD / 2)),
            M['Black rubber'], coll, root)


def upright_numbers(name, items, coll, mat, root):
    """Numbers that read upright with the barrel level: each turned a quarter turn in the flat print, then wrapped
    onto the barrel at the front (as `markings`) and laid level with the rest."""
    bm = bmesh.new()
    for body, size, across, along in items:
        tm = text_mesh(body, size, 0.0, 0.0, 'CENTER')
        for v in tm.vertices:
            u, w = v.co.x, v.co.z
            v.co = (-w + across * MM, 0.0, u + along * MM)
        bm.from_mesh(tm)
        bpy.data.meshes.remove(tm)
    me = bm_to_mesh(bm, name)
    wrap_on_surface(me, radius_at, -math.pi / 2, 0.03)
    me.transform(TO_LEVEL)
    return make_obj(name, me, coll, mat, root, sharp_deg=0)


def build(coll, M):
    root = new_root('Gas_syringe_100mL', coll)
    build_stand_and_clamp(coll, M, root)
    for ob in root.children:
        ob.data.transform(Matrix.Translation((STAND_X * MM, 0, 0)))

    # The barrel, drawn upright with its nozzle's tip at the origin, then laid level: the nozzle, the shoulder, the
    # barrel with a slight flare at its open end, and the flat end of the bore.
    barrel = lathe(rounded([(NOZ_BORE, 0.0), (NOZ_R, 0.0), (NOZ_R, NOZ_L), (OD - 1.5, 19.0), (OD, 21.5), (OD, TOP - 2.0),
                            (OD + 0.8, TOP), (BORE, TOP), (BORE, FLOOR), (NOZ_BORE, FLOOR)],
                           [0.2, 0.4, 1.5, 2.0, 2.0, 0.8, 0.5, 0.4, 1.0, 0.3], closed=True), segs=96, closed=True)
    transform_mesh(barrel, TO_LEVEL)
    make_obj('Syringe_barrel', barrel, coll, M['Borosilicate glass'], root)
    # The ground-glass plunger, its face on the bore's end (zero), its knob out past the barrel's end.
    plunger = lathe(rounded([(0.0, FLOOR + 0.1), (BORE - 0.1, FLOOR + 0.1), (BORE - 0.1, TOP + 8.0), (6.0, TOP + 11.0),
                             (6.0, TOP + 16.0), (11.0, TOP + 18.0), (11.0, TOP + 26.0), (0.0, TOP + 28.0)],
                            [0, 0.5, 2.0, 1.0, 1.0, 1.0, 2.0, 0]), segs=72)
    transform_mesh(plunger, TO_LEVEL)
    make_obj('Syringe_plunger', plunger, coll, M['Borosilicate glass thick'], root)

    # The scale on the front: a line every mL where the bore holds it, longer every 5 and every 10, the tens numbered
    # below the lines and "mL" after the 100.
    lines = [p for p in graduation_scale(INNER, range(0, CAPACITY + 1), lambda i: i, str, 10, 5,
                                         ((4.5, 0.17, 4), (3.3, 0.14, 3), (2.2, 0.12, 2)), 3.2, 0.0) if p[0] == 'rect']
    scale = markings('Syringe_scale', lines, radius_at, -math.pi / 2, 0.03, coll, M['Black print ink'], root)
    scale.data.transform(TO_LEVEL)
    numbers = [(str(i), 3.2, 8.0, level_for_volume_mm(INNER, i)) for i in range(0, CAPACITY + 1, 10)]
    numbers.append(('mL', 3.2, 8.0, LEVEL_FULL + 10.0))
    upright_numbers('Syringe_numbers', numbers, coll, M['Black print ink'], root)

    # The flask stands clear of the stand's base, and its tube reaches the nozzle over the bench.
    assert FLASK_X + F['base_r'] < STAND_X - S['base_w'] / 2 + 10.0, 'the flask must stand clear of the base'
    width = 2 * max(-FLASK_X + F['base_r'], TIP_X + TOP + 28.0, STAND_X + S['base_w'] / 2)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': round(width, 2), 'depth': S['base_d']},
        # Lifted by the rod, about halfway up.
        'grip': {'heightMm': round(S['base_h'] + ROD_H / 2, 1)},
        'graduations': {'unit': 'mL', 'minor': 1, 'major': 10, 'maxMl': CAPACITY},
        # A large station, kept at the side station and set down at the back of the bench, as the ring stand is.
        'abilities': ['side-station', 'back-of-bench'],
        'anchors': {
            'gas-syringe-flask-seat': {'positionMm': [FLASK_X, 0.0, 0.0]},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
