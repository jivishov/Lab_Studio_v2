"""`separatory-funnel`: a 250 mL pear-shaped separatory funnel standing in the iron ring of its support stand
(S19 pack 7, extraction and recovery, 2026-11-26, C41).

Drawn after the common 250 mL Squibb funnel: a pear-shaped borosilicate bulb about 82 mm across, a 29/32 neck closed
by a white polyethylene stopper, a glass stopcock barrel with a white PTFE key below the bulb, and a stem about 80 mm
long. The catalogues give the capacity, the joint and the overall shape, not the wall, the bulb's curve or the stem;
those are drawn to look like the real part. The stand is the shared support stand (_stand.py) with its ring clamped
higher than the ring stand's, so a 250 mL Erlenmeyer flask stands on the base under the stem with the tip 8 mm over
its mouth: the bulb's cone rests in the ring where its outside equals the ring's 48 mm bore.

It is one item, as the funnel stand is: the funnel is never taken out of its ring on the bench (mixing and venting
are steps the learner records). Its liquid leaves through the stopcock at the stem's tip while it stands where it is
(`pour.style` "stopcock"): the receiving flask is carried under the tip, and back, as the layer drains.
"""
import math

from equipment._fits import ERLENMEYER_250 as F, RING_STAND as S
from equipment._scales import check_capacity
from equipment._stand import build_stand, stand_registry_base
from labeq.geometry import MM, Matrix, box_mesh, lathe, make_obj, new_root, rounded, set_material_index, transform_mesh

DEFINITION_ID = 'separatory-funnel'
THUMB_ELEVATION_DEG = 14

CAPACITY_ML = 250
# The stem's tip above the bench: 8 mm over the mouth of a 250 mL flask standing on the stand's base.
TIP_Z = S['base_h'] + F['height'] + 8.0
# Heights above the tip (mm): the stopcock's axis, where the cone starts, its widest point, and the neck's top.
COCK_Z, CONE_Z, WIDE_Z, NECK_TOP = 82.0, 100.0, 190.0, 268.0
CONE_R, WIDE_R = 5.0, 41.0
COCK_R, COCK_HALF = 7.0, 18.0


def ring_contact_z():
    """Height above the tip where the cone's outside equals the ring's bore: the funnel rests there."""
    bore_r = S['ring_id'] / 2
    return CONE_Z + (bore_r - CONE_R) / (WIDE_R - CONE_R) * (WIDE_Z - CONE_Z)


# The ring's top (its wire's top less 1 mm of seating) meets the cone where it rests.
RING_Z = TIP_Z + ring_contact_z() - S['ring_wire'] / 2 + 1.0


def stopcock(coll, M, root):
    """The glass barrel across the stem, the PTFE key's paddle at one end and its retaining nut at the other."""
    to_x = Matrix.Translation((0, 0, (TIP_Z + COCK_Z) * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    barrel = lathe(rounded([(0.0, -COCK_HALF), (COCK_R - 1.5, -COCK_HALF), (COCK_R, -COCK_HALF + 4.0),
                            (COCK_R, COCK_HALF - 4.0), (COCK_R - 1.0, COCK_HALF), (0.0, COCK_HALF)],
                           [0, 0.8, 1.5, 1.5, 0.8, 0]), segs=48)
    transform_mesh(barrel, to_x)
    make_obj('Stopcock_barrel', barrel, coll, M['Borosilicate glass thick'], root)
    key = lathe(rounded([(0.0, COCK_HALF), (3.5, COCK_HALF), (3.5, COCK_HALF + 7.0), (0.0, COCK_HALF + 7.0)],
                        [0, 0.5, 0.8, 0]), segs=24)
    transform_mesh(key, to_x)
    make_obj('Stopcock_key', key, coll, M['PP cap'], root)
    paddle = box_mesh('Stopcock_paddle', 4.0, 22.0, 10.0, bevel=1.2, segs=2)
    transform_mesh(paddle, Matrix.Translation(((COCK_HALF + 9.0) * MM, 0, (TIP_Z + COCK_Z) * MM)))
    make_obj('Stopcock_paddle', paddle, coll, M['PP cap'], root, uv='box')
    nut = lathe(rounded([(0.0, -COCK_HALF - 6.0), (5.5, -COCK_HALF - 6.0), (5.5, -COCK_HALF), (0.0, -COCK_HALF)],
                        [0, 0.8, 0.5, 0]), segs=24)
    transform_mesh(nut, to_x)
    make_obj('Stopcock_nut', nut, coll, M['PP cap'], root)


def build(coll, M):
    root = new_root('Separatory_funnel', coll)
    build_stand(coll, M, root, ring_z=RING_Z)

    # The glass, from the tip up the outside, over the neck's rim and down the inside to the bore (mm above the tip).
    outer = [(1.5, 0.0), (3.5, 0.3), (3.5, 92.0), (CONE_R, CONE_Z), (WIDE_R, WIDE_Z), (37.5, 214.0), (27.0, 232.0),
             (17.5, 242.0), (17.5, NECK_TOP - 0.6), (17.2, NECK_TOP)]
    inner = [(15.4, NECK_TOP), (15.4, 243.0), (25.6, 231.0), (35.8, 213.5), (39.2, WIDE_Z), (3.0, 101.0), (1.5, 97.0),
             (1.5, 0.6)]
    glass = lathe(rounded(outer + inner, [0, 0.1, 3.0, 5.0, 12.0, 10.0, 8.0, 3.0, 0.3, 0, 0, 3.0, 8.0, 10.0, 12.0, 5.0, 2.0, 0]),
                  segs=72)
    transform_mesh(glass, Matrix.Translation((0, 0, TIP_Z * MM)))
    set_material_index(glass, lambda x, y, z: z > TIP_Z + NECK_TOP - 1.0 or z < TIP_Z + 1.0)
    make_obj('Funnel_glass', glass, coll, [M['Borosilicate glass'], M['Borosilicate glass thick']], root)
    stopcock(coll, M, root)

    # The stopper: its taper in the neck and an octagon-like head, drawn round.
    stopper = lathe(rounded([(0.0, 247.0), (14.6, 247.0), (15.3, NECK_TOP), (16.0, NECK_TOP + 0.5), (16.0, NECK_TOP + 3.0),
                             (14.0, NECK_TOP + 5.0), (14.0, NECK_TOP + 17.0), (0.0, NECK_TOP + 19.0)],
                            [0, 0.5, 0.3, 0.5, 0.8, 1.0, 3.0, 0]), segs=48)
    transform_mesh(stopper, Matrix.Translation((0, 0, TIP_Z * MM)))
    make_obj('Funnel_stopper', stopper, coll, M['PP cap'], root)

    # The liquid sits above the closed stopcock: the bore at the cone's foot, up the cone and the bulb to the stopper.
    fill = [[1.5, round(TIP_Z + 97.0, 2)], [3.0, round(TIP_Z + 101.0, 2)], [39.2, round(TIP_Z + WIDE_Z, 2)],
            [35.8, round(TIP_Z + 213.5, 2)], [25.6, round(TIP_Z + 231.0, 2)], [15.4, round(TIP_Z + 243.0, 2)],
            [15.4, round(TIP_Z + 247.0, 2)]]
    check_capacity(fill, CAPACITY_ML)
    registry = stand_registry_base()
    registry['fill'] = {'innerProfileMm': fill, 'capacityMl': CAPACITY_ML, 'meniscus': 'concave'}
    # Liquid leaves through the stopcock at the tip, straight down, while the funnel stands in its ring.
    registry['pour'] = {'lipMm': [0.0, 0.0, round(TIP_Z, 2)], 'tiltDeg': 0.0, 'style': 'stopcock'}
    registry['anchors'] = {}
    assert RING_Z + S['ring_wire'] < TIP_Z + WIDE_Z, 'the ring must sit below the bulb'
    return root, registry
