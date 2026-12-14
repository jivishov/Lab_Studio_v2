"""The 8 oz expanded polystyrene cup and the flat cover laid on it, shared by `foam-cup-calorimeter`,
`polystyrene-cup-8oz`, `wooden-calorimeter-cover` and `hand-warmer-calorimeter` (S23-models-1, 2026-12-14).

Drawn after the common 8 oz foam cup (S19 pack 9, C56): 80 mm across the rim, 54 mm across the foot, 82 mm tall,
with 2 mm foam walls, so one cup holds about 250 mL to its rim (8 oz is 237 mL). A second cup pushed into the first
rides NEST mm up it, where their walls meet. The cover is a 5 mm disc 88 mm across with a 9 mm hole 16 mm off its
centre for the thermometer, clear of a stir bar spinning in the middle of the floor; the thermometer's bulb stands
BULB_UP mm above the inner cup's floor. These sizes are drawn, not from a catalogue. They were written in
`foam_cup_calorimeter.py` until the separate cup and cover were modelled, and moved here unchanged.
"""
from labeq.geometry import MM, Matrix, cut, cylinder_mesh, lathe, make_obj, rounded, transform_mesh

CAPACITY_ML = 237
RIM_R, FOOT_R, H = 40.0, 27.0, 82.0     # one cup's outside: across the rim and the foot, and its height
WALL, FLOOR = 2.0, 2.5
NEST = WALL * H / (RIM_R - FOOT_R)       # how far the inner cup rides up the outer one, where the walls meet
LIP_R = RIM_R + 1.2                      # the rolled rim's outside
LID_R, LID_T = 44.0, 5.0
HOLE_X, HOLE_R = 16.0, 4.5               # the thermometer's hole in the cover (the thermometer is 7 mm across)
BULB_UP = 8.0                            # the thermometer's bulb above the inner cup's floor


def cup_profile():
    """One cup, from the foot's centre out and up the outside, over the rolled rim, and down the inside."""
    return rounded([(0.0, 0.0), (FOOT_R, 0.0), (RIM_R, H - 3.0), (RIM_R + 1.2, H - 1.5), (RIM_R + 0.6, H),
                    (RIM_R - WALL, H), (FOOT_R - WALL + WALL * FLOOR / H, FLOOR), (0.0, FLOOR)],
                   [0, 1.5, 1.0, 0.8, 0.6, 0.4, 1.5, 0])


def outer_r(z):
    """A cup's outside radius at height z above its foot, up its straight wall."""
    return FOOT_R + (RIM_R - FOOT_R) * z / (H - 3.0)


def inner_r(z, base=0.0):
    """The inside radius, at height z above the bench, of a cup whose foot stands `base` mm above it."""
    return FOOT_R - WALL + (RIM_R - FOOT_R) * (z - base) / H


def cup_fill(base=0.0):
    """The fill profile of a cup whose foot stands `base` mm up: its floor to 1 mm below its rim."""
    floor_z, top_z = base + FLOOR, base + H - 1.0
    return [[0.0, round(floor_z, 2)], [round(inner_r(floor_z, base), 2), round(floor_z, 2)],
            [round(inner_r(top_z, base), 2), round(top_z, 2)]]


def build_cup(name, coll, M, root, base=0.0):
    """One foam cup, its foot `base` mm up."""
    me = lathe(cup_profile(), segs=96)
    if base:
        transform_mesh(me, Matrix.Translation((0, 0, base * MM)))
    return make_obj(name, me, coll, M['Expanded polystyrene foam'], root)


def build_cover(name, coll, M, root, z0=0.0):
    """The flat cover with its thermometer hole, its underside `z0` mm up."""
    lid = lathe(rounded([(0.0, z0), (LID_R, z0), (LID_R, z0 + LID_T), (0.0, z0 + LID_T)], [0, 1.0, 1.0, 0]), segs=96)
    lid = cut(lid, [cylinder_mesh('Lid_hole', HOLE_R, z0 - 1.0, z0 + LID_T + 1.0, x=HOLE_X)], name)
    return make_obj(name, lid, coll, M['Hardboard cover'], root, uv='box')


def probe_reach(cup_base):
    """Where the thermometer's tip stands, from the hole, in a cup whose foot is `cup_base` mm up."""
    return [HOLE_X, 0.0, round(cup_base + FLOOR + BULB_UP, 2)]
