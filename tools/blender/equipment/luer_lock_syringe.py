"""`luer-lock-syringe`: a 60 mL clear Luer-lock syringe, its tip capped, its plunger drawn back to 60 mL and
drilled for a locking nail (catalogue capacity 60 mL, precision 1 mL; S19, 2026-11-25).

The common 60 mL syringe: a 26.6 mm bore (about 107 mm of barrel a 60 mL), a clear barrel with a black scale every
1 mL numbered every 10 in mL and its oval finger flange, a Luer-lock collar at its tip closed by a screw cap, and a
cross-ribbed plunger rod with a black rubber seal and a thumb disc. The rod is drilled across, just above the
flange with the seal at the 60 mL line, so a nail pushed through the hole rests on the flange and holds the
plunger out: the sealed-syringe pressure and boiling demonstration. The bore is a 60 mL syringe's; the other
sizes are drawn, not from a catalogue.

Modelled upright, tip down, with its origin at the bottom of the cap; carried by its tip, as the pipettes are.
Off the hand it lies on its back on the bench (`benchRest`), resting on its flange and thumb disc. The fill
profile is the barrel's bore from the tip to the seal's face, so the liquid shows in the barrel; the scale is
claimed (`graduations`), each line where the bore holds that volume. The nail seats in the hole along the rod's
cross-axis (`luer-lock-syringe-plunger-hole`), its point to the left, lying on the flange.
"""
import math

from equipment._scales import check_capacity, graduation_scale
from labeq.geometry import (MM, Matrix, box_mesh, cut, cylinder_mesh, lathe, level_for_volume_mm, make_obj, new_root,
                            rounded, transform_mesh)
from labeq.markings import markings

DEFINITION_ID = 'luer-lock-syringe'
THUMB_ELEVATION_DEG = 15

CAPACITY = 60
BORE, OD = 13.3, 14.8                 # the barrel's inner and outer radius
TIP_BORE = 1.0
FLOOR_LOW, FLOOR_TOP = 19.0, 21.5     # the bore's conical floor, from the nozzle's bore out to the full bore
COLLAR_R, COLLAR_IN, COLLAR_Z = 5.8, 4.7, (6.0, 18.0)
BARREL_TOP = 150.0
FLANGE = (56.0, 34.0, 2.5)            # the finger flange's width, depth and thickness
FLANGE_TOP = BARREL_TOP + FLANGE[2]
NAIL_R = 1.67                         # locking_nail.py's shank
HOLE_R = 2.0
RIB, RIB_T = 24.0, 2.2                # the plunger rod's cross ribs: span and thickness
THUMB_R, THUMB_T = 15.0, 2.5
CLEAR = 10.0                          # the thumb disc's height above the flange with the plunger pushed home

INNER = [(0.0, FLOOR_LOW), (TIP_BORE, FLOOR_LOW), (BORE, FLOOR_TOP), (BORE, BARREL_TOP - 1.0)]
LEVEL = level_for_volume_mm(INNER, CAPACITY)
SEAL = LEVEL + 1.0                    # the seal's face, 1 mm past the 60 mL line
SEAL_H = 10.0
NAIL_Z = FLANGE_TOP + NAIL_R          # the nail's axis, lying on the flange
THUMB_Z = FLANGE_TOP + CLEAR + (SEAL - FLOOR_TOP)
L = THUMB_Z + THUMB_T


def radius_at(z):
    return OD


def build(coll, M):
    root = new_root('Luer_lock_syringe_60mL', coll)
    clear = M['Polystyrene clear']
    # the barrel: Luer-lock collar round the nozzle, conical floor, the barrel, open at the top
    outer = [(TIP_BORE, 2.0), (2.1, 2.0), (2.1, COLLAR_Z[1] - 3.0), (COLLAR_IN, COLLAR_Z[1] - 3.0), (COLLAR_IN, COLLAR_Z[0]),
             (COLLAR_R, COLLAR_Z[0]), (COLLAR_R, COLLAR_Z[1]), (OD, FLOOR_TOP - 1.0), (OD, BARREL_TOP)]
    inner = [(BORE, BARREL_TOP), (BORE, FLOOR_TOP), (TIP_BORE, FLOOR_LOW)]
    barrel = lathe(rounded(outer + inner, [0.2, 0.3, 0.5, 0.5, 0.3, 0.3, 1.5, 2.5, 0.4, 0.4, 1.0, 0.5], closed=True),
                   segs=96, closed=True)
    make_obj('Syringe_barrel', barrel, coll, clear, root)
    # the oval finger flange at the barrel's top
    flange = cylinder_mesh('Syringe_flange', FLANGE[1] / 2, BARREL_TOP, FLANGE_TOP, segs=72)
    transform_mesh(flange, Matrix.Diagonal((FLANGE[0] / FLANGE[1], 1.0, 1.0, 1.0)))
    flange = cut(flange, [cylinder_mesh('bore', BORE, BARREL_TOP - 1.0, FLANGE_TOP + 1.0, segs=72)], 'Syringe_flange')
    make_obj('Syringe_flange', flange, coll, clear, root, uv='box', sharp_deg=50)
    # the Luer-lock cap closing the tip, with its two grip wings
    cap = rounded([(0.0, 0.0), (COLLAR_R, 0.0), (COLLAR_R, COLLAR_Z[0] - 0.2), (COLLAR_IN - 0.1, COLLAR_Z[0] - 0.2),
                   (COLLAR_IN - 0.1, COLLAR_Z[0] + 5.0), (2.1, COLLAR_Z[0] + 5.0), (2.1, 2.0), (0.0, 2.0)],
                  [0, 0.8, 0.4, 0, 0.3, 0, 0, 0], closed=True)
    make_obj('Syringe_cap', lathe(cap, segs=40, closed=True), coll, M['PP cap'], root)
    wings = box_mesh('Syringe_cap_wings', 16.0, 1.6, 5.0, bevel=0.5, segs=2)
    transform_mesh(wings, Matrix.Translation((0, 0, 3.0 * MM)))
    make_obj('Syringe_cap_wings', wings, coll, M['PP cap'], root, uv='box')
    # the plunger: the rubber seal at the 60 mL line, the cross-ribbed rod drilled for the nail, the thumb disc
    seal = rounded([(0.0, SEAL - 1.0), (9.0, SEAL), (BORE - 0.05, SEAL + 1.0), (BORE - 0.05, SEAL + 2.6),
                    (BORE - 0.7, SEAL + 3.6), (BORE - 0.7, SEAL + 6.4), (BORE - 0.05, SEAL + 7.4),
                    (BORE - 0.05, SEAL + 9.0), (BORE - 1.5, SEAL_H + SEAL), (0.0, SEAL_H + SEAL)],
                   [0, 1.0, 0.5, 0.4, 0.3, 0.3, 0.4, 0.5, 0.5, 0])
    make_obj('Syringe_seal', lathe(seal, segs=72), coll, M['Black rubber'], root)
    rod_mat = M['Polypropylene rack white']
    rod0 = SEAL + SEAL_H
    hole = Matrix.Translation((0, 0, NAIL_Z * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    for k, angle in enumerate((math.pi / 4, -math.pi / 4)):
        rib = box_mesh(f'Syringe_rod_{k}', RIB, RIB_T, THUMB_Z - rod0 + 1.0, bevel=0.3, segs=1)
        transform_mesh(rib, Matrix.Translation((0, 0, (rod0 + THUMB_Z + 1.0) / 2 * MM - 0.5 * MM))
                       @ Matrix.Rotation(angle, 4, 'Z'))
        drill = cylinder_mesh('drill', HOLE_R, -RIB, RIB, segs=20)
        transform_mesh(drill, hole)
        make_obj(f'Syringe_rod_{k}', cut(rib, [drill], f'Syringe_rod_{k}'), coll, rod_mat, root, uv='box', sharp_deg=50)
    foot = cylinder_mesh('Syringe_rod_foot', BORE - 1.6, rod0 - 0.5, rod0 + 1.5, segs=48)
    make_obj('Syringe_rod_foot', foot, coll, rod_mat, root, uv='box')
    thumb = lathe(rounded([(0.0, THUMB_Z), (THUMB_R, THUMB_Z), (THUMB_R, THUMB_Z + THUMB_T), (0.0, THUMB_Z + THUMB_T)],
                          [0, 0.8, 0.8, 0]), segs=72)
    make_obj('Syringe_thumb', thumb, coll, rod_mat, root, uv='box')
    # the scale: a line every mL where the bore holds it, longer every 5, numbered every 10, and "mL" over it
    fill = [[round(r, 3), round(z, 3)] for r, z in INNER[:-1]] + [[BORE, round(SEAL, 3)]]
    check_capacity(fill, CAPACITY)
    pieces = graduation_scale(fill, range(1, CAPACITY + 1), lambda i: i, str, 10, 5,
                              ((2.6, 0.16, 4), (2.0, 0.13, 3), (1.3, 0.11, 2)), 2.8, 3.4)
    pieces.append(('text', 'mL', 2.6, -3.4, level_for_volume_mm(fill, CAPACITY), 'RIGHT'))
    markings('Syringe_scale', pieces, radius_at, -math.pi / 2, 0.03, coll, M['Black print ink'], root)

    registry = {
        'footprintMm': {'shape': 'rect', 'width': FLANGE[0], 'depth': round(L, 2)},
        'grip': {'heightMm': round(BARREL_TOP * 0.6, 1)},
        'fill': {'innerProfileMm': fill, 'capacityMl': CAPACITY, 'meniscus': 'flat'},
        'graduations': {'unit': 'mL', 'minor': 1, 'major': 10, 'maxMl': CAPACITY},
        'carriedByTip': True,
        # Lies on its back, its scale up, resting on its flange and thumb disc.
        'benchRest': {'rollDeg': -90.0, 'liftMm': FLANGE[1] / 2, 'shiftMm': [0.0, round(-L / 2, 2)]},
        'anchors': {
            # The locking nail through the rod's hole: its point to the left, its shank along +x, lying on the flange.
            'luer-lock-syringe-plunger-hole': {'positionMm': [-31.75, 0.0, round(NAIL_Z, 2)], 'yawDeg': -90.0,
                                               'leanDeg': 90.0},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
