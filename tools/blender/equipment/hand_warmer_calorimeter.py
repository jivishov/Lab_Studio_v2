"""`hand-warmer-calorimeter`: the hand warmer lab's calorimeter stand, a support stand whose ring holds the foam cups
over a magnetic stirrer (catalogue capacity 237 mL; S23-models-1, 2026-12-14).

The 2D lab builds its calorimeter on this one item, step by step (CAL-00 to CAL-05): the stand with its empty ring,
then a magnetic stirrer set on the base under the ring, an 8 oz cup put through the ring, a second cup nested in
it, the wooden cover on top, the thermometer through the cover and a stir bar in the inner cup. Here the model is
what CAL-00 shows, the stand and its ring, and each of those parts is its own model seated at this item's places,
which follow from the parts' sizes:

- `hand-warmer-stirrer-base`: the hot plate stirrer (`_fits.HOT_PLATE_STIRRER`) on the base, its ceramic top centred
  under the ring;
- `hand-warmer-cup-support-ring`: an 8 oz foam cup (`_foam_cups.py`) through the ring, held where its tapered wall
  meets the ring's 70 mm opening, its foot 5 mm above the stirrer's top;
- `hand-warmer-inner-cup-nest`, `hand-warmer-cover-seat`, `hand-warmer-stir-bar-well` and `hand-warmer-probe-hole`:
  the second cup NEST mm up the first, the cover on its rim, the stir bar on its floor and the thermometer's tip 8 mm
  above that floor, through the cover's hole.

The stand is the shared support stand of `_stand.py` with a larger base, 210 by 380 mm, so the 180 by 270 mm
stirrer stands on it in front of the rod, and a 70 mm ring (the 48 mm ring of `ring-stand` would not take an 8 oz
cup). Those sizes are drawn, not from a catalogue. The fill profile is the inner cup's, where the cups sit once
nested, so the water the runtime records is drawn inside them; the runtime fills this item only after the cups are
in (CAL-03 before any water). It is a fixed station, not carried, so it has no pour lip.
"""
import math

from equipment._fits import HOT_PLATE_STIRRER as HPS, RING_STAND
from equipment._foam_cups import CAPACITY_ML, FLOOR, H, NEST, cup_fill, outer_r, probe_reach
from equipment._scales import check_capacity
from equipment._stand import build_base_and_rod, build_boss, stand_registry_base
from labeq.geometry import MM, Matrix, Vector, curve_tube_mesh, lathe, make_obj, new_root, transform_mesh

DEFINITION_ID = 'hand-warmer-calorimeter'
THUMB_ELEVATION_DEG = 18

RING_IN = 35.0                       # the ring's inner radius: a 70 mm opening, between the cup's foot and its rim
GAP = 5.0                            # the outer cup's foot above the stirrer's top
STIRRER_Y = -HPS['top_y']            # the stirrer's centre, so its top is centred under the ring (the origin)
# the stand's sizes: RING_STAND's rod and wire, a base deep enough for the stirrer in front of the rod
STAND = dict(RING_STAND, base_w=210.0, base_d=380.0, rod_y=STIRRER_Y + HPS['d'] / 2 + 10.0, ring_id=2 * RING_IN)


def heights():
    """The stirrer's top, the outer cup's foot and the ring's centre, above the bench (mm)."""
    stirrer_top = STAND['base_h'] + HPS['ht'] + HPS['top_t']
    cup_z = stirrer_top + GAP
    # where the cup's outside reaches the ring's opening
    rise = (RING_IN - outer_r(0.0)) / (outer_r(1.0) - outer_r(0.0))
    return stirrer_top, cup_z, cup_z + rise


def build(coll, M):
    root = new_root('Hand_warmer_calorimeter_stand', coll)
    stirrer_top, cup_z, ring_z = heights()
    build_base_and_rod(coll, M, root, s=STAND)
    build_boss(coll, M, root, ring_z, 'Stand_ring_boss', 'Stand_thumbscrew', s=STAND)
    w = STAND['ring_wire'] / 2
    ring_r = RING_IN + w
    arm = curve_tube_mesh('Stand_ring_arm', [Vector((0, STAND['rod_y'] - 11.0, ring_z)), Vector((0, ring_r, ring_z))],
                          w, resolution=4)
    make_obj('Stand_ring_arm', arm, coll, M['Black powder coat'], root, uv='box')
    torus = lathe([(ring_r + w * math.cos(a), w * math.sin(a)) for a in [i * math.tau / 16 for i in range(17)]], segs=96)
    transform_mesh(torus, Matrix.Translation((0, 0, ring_z * MM)))
    make_obj('Stand_ring', torus, coll, M['Black powder coat'], root, uv='box')

    inner_z = cup_z + NEST
    fill = cup_fill(inner_z)
    check_capacity(fill, CAPACITY_ML)
    assert STAND['rod_y'] - STAND['rod_d'] / 2 > STIRRER_Y + HPS['d'] / 2, 'the stirrer must stand clear of the rod'
    assert STAND['base_d'] / 2 >= max(STAND['rod_y'] + 12.0, -(STIRRER_Y - HPS['d'] / 2)), 'the base must hold both'
    registry = stand_registry_base()
    registry['footprintMm'] = {'shape': 'rect', 'width': STAND['base_w'], 'depth': STAND['base_d']}
    registry['abilities'] = ['side-station']
    registry['fill'] = {'innerProfileMm': fill, 'capacityMl': CAPACITY_ML, 'meniscus': 'concave'}
    registry['anchors'] = {
        'hand-warmer-stirrer-base': {'positionMm': [0.0, round(STIRRER_Y, 2), STAND['base_h']]},
        'hand-warmer-cup-support-ring': {'positionMm': [0.0, 0.0, round(cup_z, 2)]},
        'hand-warmer-inner-cup-nest': {'positionMm': [0.0, 0.0, round(inner_z, 2)]},
        'hand-warmer-cover-seat': {'positionMm': [0.0, 0.0, round(inner_z + H, 2)]},
        'hand-warmer-probe-hole': {'positionMm': probe_reach(inner_z)},
        'hand-warmer-stir-bar-well': {'positionMm': [0.0, 0.0, round(inner_z + FLOOR, 2)]},
    }
    return root, registry
