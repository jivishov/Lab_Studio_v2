"""`ring-stand-clamp`: support stand with a burette clamp (S19 titration pack, decided 2026-11-23, C23).

The ring stand's cast base and rod (_stand.py), the rod 750 mm long, the longest Wikipedia's "Clamp stand" article
gives, since a 50 mL burette is 750 mm tall. A burette clamp on a boss near the rod's top reaches forward to hold the
burette over the middle of the base, where the ring stand holds its ring: two plated prongs with rubber pads grip
the burette's tube at its sides, so its scale stays in view from the front. The receiving flask stands on the base
under the burette (`ring-stand-burette-receiver`); the burette's tip, its origin, stands 10 mm inside the neck of a
250 mL flask there (`ring-stand-burette-clamp`). Numbers are in _fits.BURETTE_STAND; the clamp's own sizes are
drawn, not from a catalogue.
"""
from equipment._fits import BURETTE_50, BURETTE_STAND as B, RING_STAND as S, burette_radii, burette_tip_z
from equipment._stand import build_base_and_rod, build_boss, stand_registry_base
from labeq.geometry import MM, Matrix, Vector, box_mesh, curve_tube_mesh, make_obj, new_root, transform_mesh

DEFINITION_ID = 'ring-stand-clamp'
THUMB_ELEVATION_DEG = 18

BURETTE_Y = S['ring_y']                          # the burette's axis: over the middle of the base
CLAMP_Z = S['base_h'] + B['rod_h'] - B['clamp_below_top']
TIP_Z = burette_tip_z()
_, BURETTE_R = burette_radii()
PAD, PRONG, JAW_H = 2.5, 4.0, 16.0               # rubber pad and plated prong thickness, jaw height
YOKE_Y = BURETTE_Y + 15.0                         # the cross-piece joining the prongs, behind the burette


def box(name, sx, sy, sz, centre, mat, coll, root):
    me = box_mesh(name, sx, sy, sz, bevel=0.8, segs=2)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    make_obj(name, me, coll, mat, root, uv='box')


def build_clamp(coll, M, root):
    build_boss(coll, M, root, CLAMP_Z, 'Clamp_boss', 'Clamp_thumbscrew')
    arm = curve_tube_mesh('Clamp_arm', [Vector((0, S['rod_y'] - 11.0, CLAMP_Z)), Vector((0, YOKE_Y + 3.0, CLAMP_Z))], 4.0,
                          resolution=4)
    make_obj('Clamp_arm', arm, coll, M['Cast clamp chrome'], root, uv='box')
    inner = BURETTE_R + PAD
    box('Clamp_yoke', 2 * (inner + PRONG), 6.0, JAW_H, (0.0, YOKE_Y, CLAMP_Z), M['Cast clamp chrome'], coll, root)
    front, back = BURETTE_Y - 6.0, YOKE_Y - 3.0
    for side, name in ((-1, 'left'), (1, 'right')):
        box(f'Clamp_prong_{name}', PRONG, back - front, JAW_H, (side * (inner + PRONG / 2), (front + back) / 2, CLAMP_Z),
            M['Cast clamp chrome'], coll, root)
        box(f'Clamp_pad_{name}', PAD, back - front - 2.0, JAW_H - 2.0,
            (side * (BURETTE_R + PAD / 2), (front + back) / 2 - 1.0, CLAMP_Z), M['Black rubber'], coll, root)


def build(coll, M):
    root = new_root('Ring_stand_clamp', coll)
    build_base_and_rod(coll, M, root, rod_h=B['rod_h'])
    build_clamp(coll, M, root)
    # The jaws grip the burette's straight tube, above its shoulder and below its rim.
    assert 170.0 < CLAMP_Z - TIP_Z < BURETTE_50['height'] - JAW_H, 'the clamp must grip the burette tube'
    registry = stand_registry_base()
    # Lifted by the rod, about halfway up.
    registry['grip'] = {'heightMm': round(S['base_h'] + B['rod_h'] / 2, 1)}
    # A large station, kept at the side station and set down at the back of the bench, as the ring stand is (S14).
    registry['abilities'] = ['side-station', 'back-of-bench']
    registry['anchors'] = {
        'ring-stand-burette-clamp': {'positionMm': [0.0, BURETTE_Y, round(TIP_Z, 2)]},
        'ring-stand-burette-receiver': {'positionMm': [0.0, BURETTE_Y, S['base_h']]},
    }
    return root, registry
