"""Narrow-neck borosilicate Erlenmeyer (conical) flasks: one builder for every size, driven by the table
ERLENMEYERS (S15).

A flask is a lathed glass cone on a flat base, rising through a rounded shoulder into a straight neck with a
beaded rim. As on a real flask, a white capacity print and an approximate white scale, 25 mL apart, sit on the
cone (decided 2026-10-06). The scale is for looks only (`_scales.py`): the registry claims no graduations, so a
flask is never read as a measurement.

Each catalogue definition keeps its own module (one module per definition id), which names its row here and adds
only the anchors that definition owns. A new size is a new row and a module of a few lines.

Rows are real millimetres. Never make a size by scaling another row: real glassware does not scale evenly. The
corner radii and the base's heel below are the 250 mL flask's; a size far from it may need its own.
"""
from equipment._fits import ERLENMEYER_250
from equipment._scales import approximate_scale, check_capacity
from labeq.geometry import FRONT, lathe, make_obj, new_root, rounded, set_material_index
from labeq.markings import markings

# Every flask's thumbnail is taken from this elevation.
THUMB_ELEVATION_DEG = 15

# Capacity in mL -> the flask in mm: base_r the base's radius, height to the rim, neck_od and neck_id the neck's
# outer and inner diameters, neck_h the straight neck's length, wall and floor thicknesses; print_size and
# print_z, the capacity print's height and where it sits; scale, the first and last mL of the approximate scale.
ERLENMEYERS = {
    # 67 mm across the base, 114 mm tall: Corning's PYREX 125 mL narrow-mouth Erlenmeyer flask with heavy-duty rim,
    # cat. no. 4980-125 (Corning online catalogue), which takes a No. 5 stopper. DURAN makes no 125 mL flask, and
    # neither catalogue gives this neck: its 28 mm outside is DURAN's 150 mL narrow-neck flask's (cat. no. 21 990 27,
    # SCHOTT DURAN laboratory glassware catalogue, p. 56), the nearest size listed there, and its 2 mm neck wall,
    # the neck's length, the wall and the floor are the 250 mL flask's. The scale runs 50 to 125 mL in 25 mL steps,
    # as Corning's page for cat. no. 4980-125 gives it; it stopped a step below the capacity, as on the beakers, until
    # the fidelity review of S00-S20 (2026-11-27).
    125: dict(base_r=33.5, height=114.0, neck_od=28.0, neck_id=24.0, neck_h=25.0, wall=1.6, floor=2.2,
              print_size=4.0, print_z=25.0, scale=(50, 125)),
    # 85 mm across the base, 145 mm tall, a 34 mm neck (Pack 2, 2026-10-05), as DURAN's 250 mL narrow-neck
    # Erlenmeyer flask, cat. no. 21 216 36, which a distributor lists at 85 x 85 x 145 mm (Effective Lab). No
    # catalogue found gives its neck; the 34 mm is the model's own. The scale, 50 to 200 mL in 25 mL steps, is the one
    # Corning gives for its 250 mL flask, cat. no. 4980-250. Sources named by the fidelity review of S00-S20
    # (2026-11-27). The glass dimensions are shared with the funnel stand that the flask stands under
    # (_fits.ERLENMEYER_250).
    250: dict(**ERLENMEYER_250, print_size=4.5, print_z=30.0, scale=(50, 200)),
}


def shoulder(capacity_ml):
    """Where the cone meets the straight neck, above the bench (mm)."""
    size = ERLENMEYERS[capacity_ml]
    return size['height'] - size['neck_h']


def build_erlenmeyer(coll, M, capacity_ml, anchors=None, size=None, name=None):
    """Build the Erlenmeyer flask of `capacity_ml` from its row, with the zones its definition owns as `anchors`.
    A flask of the same shape with other glass (the side-arm filter flask's heavy wall) gives its own `size` row
    and root `name`. Returns the root object and the registry facts."""
    size = size or ERLENMEYERS[capacity_ml]
    R, H, T, FL = size['base_r'], size['height'], size['wall'], size['floor']
    NO, NI = size['neck_od'] / 2, size['neck_id'] / 2
    SHOULDER = H - size['neck_h']
    root = new_root(name or f'Erlenmeyer_{capacity_ml}mL', coll)
    pts = [(0, 0.4), (R - 5.0, 0), (R, 4.0), (NO, SHOULDER), (NO, H - 1.5), (NO + 1.0, H - 0.6), (NI + 0.3, H),
           (NI, H - 1.2), (NI, SHOULDER + 1.0), (R - T, 4.5), (R - T - 5.0, FL), (0, FL)]
    rad = [0, 3.0, 4.0, 8.0, 0.6, 0.8, 0.5, 0.5, 6.0, 3.5, 3.0, 0]
    glass = lathe(rounded(pts, rad), segs=128)
    set_material_index(glass, lambda x, y, z: z > H - 2.0 or z < FL + 0.3)
    make_obj('Erlenmeyer_glass', glass, coll, [M['Borosilicate glass'], M['Borosilicate glass thick']], root)
    inner = [[0.0, FL], [R - T - 5.0, FL], [R - T, 4.5], [NI, SHOULDER + 1.0], [NI, H]]
    check_capacity(inner, capacity_ml)
    markings('Erlenmeyer_print', [('text', f'{capacity_ml} mL', size['print_size'], 0.0, size['print_z'], 'CENTER')]
             + approximate_scale(inner, *size['scale']),
             lambda z: R - (R - NO) * (z - 4.0) / (SHOULDER - 4.0) + 0.05, FRONT, 0.06, coll, M['White enamel print'], root)
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': R},
        'grip': {'heightMm': SHOULDER - 5.0},
        'pour': {'lipMm': [-(NO + 1.0), 0.0, H], 'tiltDeg': 115.0, 'style': 'pour'},
        'fill': {'innerProfileMm': inner, 'capacityMl': capacity_ml, 'meniscus': 'concave'},
        'graduations': None,
        'anchors': anchors or {},
        'displays': [],
        'states': {},
    }
    return root, registry
