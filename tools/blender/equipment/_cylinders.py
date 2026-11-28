"""Glass graduated cylinders: one builder for every size, driven by the table CYLINDERS (S15).

A cylinder is a lathed glass tube with a pouring spout pulled out of its rim facing -X, standing on a hexagonal
glass foot with rounded edges. Its graduations are claimed: each line sits where the bore's own inner profile
holds that volume (`_scales.graduation_scale`), the minor step is the catalogue precision (decision U9, which
the validator checks), every line on the major step is numbered, and "mL" is printed above the top number. No
tolerance class is printed or claimed.

Each catalogue definition keeps its own module (one module per definition id), which names its row here and adds
only the anchors that definition owns. A new size is a new row and a module of a few lines.

Rows are real millimetres. Never make a size by scaling another row: real glassware does not scale evenly.
"""
import math

import bmesh

from equipment._fits import CYLINDER_25
from equipment._scales import check_capacity, graduation_scale
from labeq.geometry import FRONT, MM, bm_to_mesh, lathe_bmesh, level_for_volume_mm, make_obj, new_root, pull_spout, rounded, set_material_index
from labeq.markings import markings

# Every cylinder's thumbnail is taken from this elevation.
THUMB_ELEVATION_DEG = 8

# Capacity in mL -> the cylinder in mm. Tube: R outer radius, bore inner radius, top rim height, lip how far the
# fire-polished rim flares out, floor thickness above the foot, floor_chamfer the inner floor's corner; fillets
# (base, rim, floor), the corner radii of the tube's profile; segs the most lathe segments. Foot: foot_r the
# hexagon's corner radius, foot_h its thickness, foot_bevel its rounded edges. Spout: how far down the rim it
# starts, how far out and how far up it is pulled. Pour lip: pour_up above the rim. Scale: minor, mid and major
# steps in mL (minor is the catalogue precision); ticks the half length, half height and segments of the long,
# medium and short lines; text_size and text_x the numbers' height and offset; unit_above where "mL" sits above
# the top line. grip: the height the hand holds it at.
CYLINDERS = {
    # 10 mL, 0.2 mL divisions: a 14 mm tube with its rim 137 mm up, as DURAN's 10 mL measuring cylinder, tall form,
    # hexagonal base, class B (cat. no. 21 396 08; SCHOTT DURAN laboratory glassware catalogue, p. 110). The
    # catalogue gives neither wall nor foot: the wall is the 25 mL cylinder's 1.3 mm, and the rim, floor and spout
    # are the 25 mL cylinder's. Its print is narrower than the 25 mL cylinder's, so the numbers stay on the front of
    # the thinner tube, and every 1 mL line is long and numbered, since 0.5 mL is not on a 0.2 mL scale (S15,
    # 2026-11-16). The foot was the 25 mL cylinder's, 52 mm across its corners, until the fidelity review of S00-S20
    # found it oversized (2026-11-27). It is now 48 mm across its corners: Eisco Labs lists its 10 mL class B
    # hexagonal-base cylinder (CH0345A10) with a 1.9 in (48 mm) base, the one 10 mL foot size found in a catalogue.
    10: dict(R=7.0, bore=7.0 - 1.3, top=137.0, lip=0.5, floor=3.0,
             floor_chamfer=1.2, fillets=(1.6, 0.6, 0.8), segs=112, foot_r=24.0, foot_h=5.0, foot_bevel=1.0,
             spout=(9.0, 3.5, 0.9), pour_up=0.8, minor=0.2, mid=1, major=1,
             ticks=((2.6, 0.2, 4), (1.9, 0.16, 3), (1.2, 0.13, 2)), text_size=2.2, text_x=3.3, unit_above=6.5,
             grip=85.0),
    # 25 mL, 0.5 mL divisions: a 21 mm tube with an 18.4 mm bore and its rim 167 mm up, as DURAN's 25 mL measuring
    # cylinder, tall form, hexagonal base, class B (cat. no. 21 396 14; the same catalogue page). The tube, bore and
    # rim are shared with the funnel that seats in its mouth (_fits.CYLINDER_25). The catalogue gives neither wall
    # nor foot: they, the scale and the spout are what this model has carried since it was first built (2026-09-26).
    # Its rim was 150 mm, from no source, until it was moved to DURAN's height with the 100 mL cylinder (you,
    # 2026-11-18), so the three sizes are one set; the grip rose with it.
    25: dict(R=CYLINDER_25['outer_r'], bore=CYLINDER_25['bore_r'], top=CYLINDER_25['top'], lip=0.5, floor=3.0,
             floor_chamfer=1.2, fillets=(1.6, 0.6, 0.8), segs=112, foot_r=26.0, foot_h=5.0, foot_bevel=1.0,
             spout=(9.0, 3.5, 0.9), pour_up=0.8, minor=0.5, mid=1, major=5,
             ticks=((4.5, 0.24, 5), (3.2, 0.18, 3), (1.8, 0.15, 2)), text_size=2.8, text_x=5.8, unit_above=8.0,
             grip=106.0),
    # 100 mL, 1 mL divisions: a 29 mm tube with its rim 256 mm up, as DURAN's 100 mL measuring cylinder, tall form,
    # hexagonal base, class B (cat. no. 21 396 24; the same catalogue page). The catalogue gives neither wall nor
    # foot: the 1.6 mm wall, the hexagonal foot 76 mm across its corners, the scale and the spout are what this
    # model has carried since it was first built. It was a 30 mm tube with its rim 212 mm up, from no source, until
    # you moved it to DURAN's size (2026-11-18); the grip rose with it.
    100: dict(R=14.5, bore=14.5 - 1.6, top=256.0, lip=0.6, floor=3.0,
              floor_chamfer=1.5, fillets=(2.0, 0.8, 1.0), segs=128, foot_r=38.0, foot_h=6.0, foot_bevel=1.2,
              spout=(12.0, 5.0, 1.2), pour_up=1.0, minor=1, mid=5, major=10,
              ticks=((6.0, 0.28, 6), (4.5, 0.22, 4), (2.5, 0.18, 2)), text_size=3.4, text_x=7.5, unit_above=9.0,
              grip=157.0),
}


def hexagonal_foot(foot_r, foot_h, bevel):
    """The cylinder's hexagonal glass foot, `foot_h` thick, its edges rounded by `bevel` (mm)."""
    fb = bmesh.new()
    ring_lo, ring_hi = [], []
    for i in range(6):
        a = math.pi / 6 + i * math.pi / 3
        ring_lo.append(fb.verts.new((foot_r * math.cos(a) * MM, foot_r * math.sin(a) * MM, 0)))
        ring_hi.append(fb.verts.new((foot_r * math.cos(a) * MM, foot_r * math.sin(a) * MM, foot_h * MM)))
    fb.faces.new(list(reversed(ring_lo)))
    fb.faces.new(ring_hi)
    for i in range(6):
        j = (i + 1) % 6
        fb.faces.new((ring_lo[i], ring_lo[j], ring_hi[j], ring_hi[i]))
    bmesh.ops.bevel(fb, geom=list(fb.edges), offset=bevel * MM, segments=3, affect='EDGES', clamp_overlap=True)
    return bm_to_mesh(fb, 'Cylinder_foot')


def build_cylinder(coll, M, capacity_ml, anchors=None):
    """Build the graduated cylinder of `capacity_ml` from its row, with the zones its definition owns as
    `anchors`. Returns the root object and the registry facts."""
    size = CYLINDERS[capacity_ml]
    R, BORE, TOP, FOOT_H, lip, fc = size['R'], size['bore'], size['top'], size['foot_h'], size['lip'], size['floor_chamfer']
    base_fillet, rim_fillet, floor_fillet = size['fillets']
    root = new_root(f'Graduated_cylinder_{capacity_ml}mL', coll)
    z_floor = FOOT_H + size['floor']
    pts = [(0, FOOT_H), (R, FOOT_H), (R, TOP - 1.2), (R + lip, TOP - 0.2), (BORE + 0.2, TOP + 0.2),
           (BORE, TOP - 1.0), (BORE, z_floor + fc), (BORE - fc, z_floor), (0, z_floor)]
    rad = [0, base_fillet, rim_fillet, lip, lip, lip, floor_fillet, floor_fillet, 0]
    bm = lathe_bmesh(rounded(pts, rad), segs=size['segs'])
    pull_spout(bm, TOP, *size['spout'], width=0.32)  # a pouring spout, facing -X
    glass = bm_to_mesh(bm, 'Cylinder_glass')
    set_material_index(glass, lambda x, y, z: z > TOP - 1.5 or z < z_floor + 0.3)
    make_obj('Cylinder_glass', glass, coll, [M['Borosilicate glass'], M['Borosilicate glass thick']], root)
    make_obj('Cylinder_foot', hexagonal_foot(size['foot_r'], FOOT_H, size['foot_bevel']), coll,
             M['Borosilicate glass thick'], root, uv='box')

    inner = [[0.0, z_floor], [BORE - fc, z_floor], [BORE, z_floor + fc], [BORE, TOP]]
    check_capacity(inner, capacity_ml)
    minor = size['minor']
    pieces = graduation_scale(inner, range(1, round(capacity_ml / minor) + 1), lambda i: i * minor,
                              lambda i: f'{i * minor:g}', round(size['major'] / minor), round(size['mid'] / minor),
                              size['ticks'], size['text_size'], size['text_x'])
    pieces.append(('text', 'mL', size['text_size'], 0.0, level_for_volume_mm(inner, capacity_ml) + size['unit_above'], 'CENTER'))
    markings('Cylinder_graduations', pieces, lambda z: R, FRONT, 0.06, coll, M['Blue print ink'], root)

    registry = {
        'footprintMm': {'shape': 'circle', 'radius': size['foot_r']},
        'grip': {'heightMm': size['grip']},
        'pour': {'lipMm': [-(R + size['spout'][1]), 0.0, TOP + size['pour_up']], 'tiltDeg': 105.0, 'style': 'pour'},
        'fill': {'innerProfileMm': inner, 'capacityMl': capacity_ml, 'meniscus': 'concave'},
        'graduations': {'unit': 'mL', 'minor': minor, 'major': size['major'], 'maxMl': capacity_ml},
        'anchors': anchors or {},
        'displays': [],
        'states': {},
    }
    return root, registry
