"""Low-form (Griffin) borosilicate beakers: one builder for every size, driven by the table BEAKERS (S15).

A beaker is a lathed glass wall with a fire-polished rim, a pouring spout pulled out of the rim facing -X,
a white capacity print and, as on a real Griffin beaker, an approximate white scale beside it, 25 mL apart
(decided 2026-10-06). The scale is for looks only (`_scales.py`): the registry claims no graduations, so a
beaker is never read as a measurement.

Each catalogue definition keeps its own module (one module per definition id), which names its row here and
adds only what that definition claims beyond the glass: a place where a settled solid rests, an approved
empty mass, an anchor. A new size is a new row and a module of a few lines.

Rows are real millimetres. Never make a size by scaling another row: real glassware does not scale evenly.
"""
from equipment._scales import approximate_scale, check_capacity
from labeq.geometry import FRONT, bm_to_mesh, lathe_bmesh, make_obj, new_root, pull_spout, rounded, set_material_index
from labeq.markings import markings

# Every beaker's thumbnail is taken from this elevation.
THUMB_ELEVATION_DEG = 18

# Capacity in mL -> the beaker's dimensions in mm: R outer radius, wall, H height to the rim, floor thickness;
# spout_depth, how far down the rim the spout starts, and spout, how far out it is pulled; print_size and
# print_below_rim, the capacity print's height and where it sits; scale, the first and last mL of the
# approximate scale; grip, the height the hand holds it at.
BEAKERS = {
    # 50 x 70 mm: DURAN beaker, low form, with spout, 100 mL, cat. no. 21 106 24 (SCHOTT DURAN laboratory
    # glassware catalogue, p. 53; ISO 3819). The catalogue gives no wall, floor, spout or print; those are the
    # 150 mL beaker's, and the grip is a little over half its height, as on the other two (S15, 2026-11-16).
    100: dict(R=25.0, wall=1.5, H=70.0, floor=2.0, spout_depth=10.0, spout=5.0,
              print_size=4.0, print_below_rim=16.0, scale=(25, 75), grip=39.0),
    # 60 x 80 mm, the dimensions this model has carried since it was first built (2026-09-26); the same
    # catalogue's 150 mL low-form beaker, cat. no. 21 106 29.
    150: dict(R=30.0, wall=1.5, H=80.0, floor=2.0, spout_depth=10.0, spout=5.0,
              print_size=4.0, print_below_rim=16.0, scale=(25, 125), grip=45.0),
    # 70 x 95 mm, the dimensions this model has carried since it was first built (Pack 2, 2026-10-05); the same
    # catalogue's 250 mL low-form beaker, cat. no. 21 106 36.
    250: dict(R=35.0, wall=1.6, H=95.0, floor=2.2, spout_depth=11.0, spout=5.5,
              print_size=4.5, print_below_rim=18.0, scale=(50, 200), grip=52.0),
}


def bore(capacity_ml):
    """The beaker's inner radius (mm)."""
    size = BEAKERS[capacity_ml]
    return size['R'] - size['wall']


def build_beaker(coll, M, capacity_ml, solid_rest=False, empty_mass_g=None, anchors=None):
    """Build the beaker of `capacity_ml` from its row. `solid_rest` gives a settled solid a place on the floor;
    `empty_mass_g` is an approved empty mass for a balance reading; `anchors` are the zones the definition owns.
    Returns the root object and the registry facts."""
    size = BEAKERS[capacity_ml]
    R, H, FLOOR = size['R'], size['H'], size['floor']
    BORE = bore(capacity_ml)
    root = new_root(f'Beaker_{capacity_ml}mL', coll)
    pts = [(0, 0), (R - 3.0, 0), (R, 3.0), (R, H - 1.2), (R + 0.8, H - 0.2), (BORE + 0.2, H + 0.2),
           (BORE, H - 1.0), (BORE, FLOOR + 2.5), (BORE - 2.5, FLOOR), (0, FLOOR)]
    rad = [0, 1.5, 1.5, 0.8, 0.6, 0.6, 0.6, 1.5, 1.5, 0]
    bm = lathe_bmesh(rounded(pts, rad), segs=128)
    pull_spout(bm, H, size['spout_depth'], size['spout'], 1.0)  # the spout, facing -X
    glass = bm_to_mesh(bm, 'Beaker_glass')
    set_material_index(glass, lambda x, y, z: z > H - 1.5 or z < FLOOR + 0.3)
    make_obj('Beaker_glass', glass, coll, [M['Borosilicate glass'], M['Borosilicate glass thick']], root)
    inner = [[0.0, FLOOR], [BORE - 2.5, FLOOR], [BORE, FLOOR + 2.5], [BORE, H]]
    check_capacity(inner, capacity_ml)
    markings('Beaker_print', [('text', f'{capacity_ml} mL', size['print_size'], 0.0, H - size['print_below_rim'], 'CENTER')]
             + approximate_scale(inner, *size['scale']), lambda z: R, FRONT, 0.06, coll, M['White enamel print'], root)
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': R},
        'grip': {'heightMm': size['grip']},
        'pour': {'lipMm': [-(R + size['spout']), 0.0, H + 1.0], 'tiltDeg': 100.0, 'style': 'pour'},
        'fill': {'innerProfileMm': inner, 'capacityMl': capacity_ml, 'meniscus': 'concave'},
    }
    if solid_rest:
        registry['solidRest'] = {'centreMm': [0.0, 0.0, FLOOR], 'radiusMm': BORE - 3.0}
    if empty_mass_g is not None:
        registry['emptyMassG'] = empty_mass_g
    registry.update({'graduations': None, 'anchors': anchors or {}, 'displays': [], 'states': {}})
    return root, registry
