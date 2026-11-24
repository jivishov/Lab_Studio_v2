"""`phenolphthalein-dropper`: a 30 mL LDPE dropping bottle with its spouted cap (catalogue capacity 30 mL; S19, C23).

The indicator is added a few drops at a time by tipping the bottle over the flask, so the tip of its spout is
where the liquid leaves (`pour.lipMm`), and the bench's pour holds the bottle tipped there. A glass bottle with
a separate rubber-bulb dropper, as the 2D picture shows, would need the dropper lifted out to give drops, which
no model can show on its own.

Sizes follow Thermo Scientific's Nalgene 2411-0030 LDPE drop-dispensing bottle, 30 mL:
- 34.29 mm across and 99.06 mm tall, with a 20 mm spouted cap (thermofisher.com, the product's listing). The
  99.06 mm is drawn to the open spout's tip.
- 76.2 mm tall for the bottle up to its neck's top (US Plastic Corp.'s listing of the same bottle: 3 in).
The shoulder, neck and the cap's and spout's proportions between those heights are drawn, not listed. The cap
is captive: its small overcap is drawn open, hanging from its strap at the back.

Nothing is printed: the maker lists it ungraduated, and the same bottle holds whichever indicator the teacher
chooses (`indicatorChoiceIsTeacherConfigured`), so a contents label could be false.
"""
import math

from equipment._scales import check_capacity
import bmesh

from labeq.geometry import MM, Vector, bm_to_mesh, lathe, lathe_bmesh, make_obj, new_root, rounded

DEFINITION_ID = 'phenolphthalein-dropper'
THUMB_ELEVATION_DEG = 15

R, HEIGHT, BOTTLE_H = 34.29 / 2, 99.06, 76.2
WALL = 1.0
BODY_TOP, NECK_R, NECK_BASE = 52.0, 10.0, 62.5
CAP_R, CAP_BOTTOM, CAP_TOP = 11.5, 63.5, BOTTLE_H + 1.3
SPOUT_BASE_R, TIP_R, BORE_R = 7.6, 0.55, 0.35
OVERCAP_R, OVERCAP_H = 3.6, 9.0


def strap_mesh(y_from, z_from, y_to, z_to, width=3.0, thick=0.8, steps=14):
    """The overcap's flat strap: a band `width` across x and `thick` deep, arcing up from the cap's top edge
    (y_from, z_from) and over to the overcap's top (y_to, z_to)."""
    rise = 1.6
    pts = []
    for i in range(steps + 1):
        t = i / steps
        a = math.pi * t
        pts.append(Vector((0.0, y_from + (y_to - y_from) * (1 - math.cos(a)) / 2,
                           z_from + (z_to - z_from) * t + rise * math.sin(a))))
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, steps)] - pts[max(i - 1, 0)]).normalized()
        n = Vector((0.0, -d.z, d.y))  # the band's normal in the y-z plane
        rings.append([bm.verts.new(((p + Vector((sx * width / 2, 0, 0)) + n * (sn * thick / 2)) * MM))
                      for sx, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for a, b in zip(rings, rings[1:]):
        for k in range(4):
            bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_to_mesh(bm, 'Bottle_overcap_strap')


def build(coll, M):
    w = WALL
    root = new_root('Dropping_bottle_30mL', coll)
    body = [(0, 0.6), (R - 3, 0), (R, 3), (R, BODY_TOP), (NECK_R, NECK_BASE), (NECK_R, BOTTLE_H),
            (NECK_R - w, BOTTLE_H), (NECK_R - w, NECK_BASE + 0.5), (R - w, BODY_TOP + 0.6), (R - w, 3.4), (R - 3.4, w), (0, w)]
    rad = [0, 2, 2.5, 8, 3, 0.3, 0.3, 2.5, 7, 2, 1.5, 0]
    make_obj('Bottle_body', lathe(rounded(body, rad), segs=128), coll, M['LDPE natural'], root)

    # The 20 mm screw cap, ribbed round its skirt, over the neck.
    cap_bm = lathe_bmesh(rounded([(0, CAP_BOTTOM), (CAP_R, CAP_BOTTOM), (CAP_R, CAP_TOP), (0, CAP_TOP)], [0, 0.5, 1.2, 0]), segs=240)
    for v in cap_bm.verts:  # 60 grip ribs round the skirt
        z = v.co.z / MM
        r = math.hypot(v.co.x, v.co.y)
        if CAP_BOTTOM + 1.0 < z < CAP_TOP - 1.2 and r > (CAP_R - 0.4) * MM:
            a = math.atan2(v.co.y, v.co.x)
            k = 1.0 + 0.3 * MM / r * max(-1.0, min(1.0, 2.5 * math.cos(60 * a)))
            v.co.x *= k
            v.co.y *= k
    make_obj('Bottle_cap', bm_to_mesh(cap_bm, 'Bottle_cap'), coll, M['PP cap'], root)

    # The spout: a cone from the cap's top to a rounded tip, with the drop orifice bored into it.
    spout = [(0, CAP_TOP - 0.5), (SPOUT_BASE_R, CAP_TOP - 0.5), (SPOUT_BASE_R, CAP_TOP + 1.2), (4.2, 87.0), (2.4, 95.5),
             (1.3, HEIGHT - 0.5), (TIP_R, HEIGHT), (BORE_R, HEIGHT), (BORE_R, HEIGHT - 3.0), (0, HEIGHT - 3.0)]
    srad = [0, 0, 1.0, 3.0, 2.0, 0.6, 0.2, 0.1, 0.1, 0]
    make_obj('Bottle_spout', lathe(rounded(spout, srad), segs=64), coll, M['PP cap'], root)

    # The captive overcap, open: hanging upside down at the back on a strap from the cap's top edge.
    y0 = CAP_R + 0.3 + OVERCAP_R
    top = CAP_TOP - 2.0
    over = [(0, top), (OVERCAP_R, top), (OVERCAP_R, top - OVERCAP_H), (OVERCAP_R - 0.7, top - OVERCAP_H),
            (OVERCAP_R - 0.7, top - 1.0), (0, top - 1.0)]
    over_mesh = lathe(rounded(over, [0, 0.8, 0.3, 0.3, 0.4, 0]), segs=40)
    for v in over_mesh.vertices:
        v.co.y += y0 * MM
    over_mesh.update()
    make_obj('Bottle_overcap', over_mesh, coll, M['PP cap'], root)
    make_obj('Bottle_overcap_strap', strap_mesh(CAP_R - 1.0, CAP_TOP - 0.3, y0, top + 0.2), coll, M['PP cap'], root,
             uv='box')

    # Inner cavity, floor to the neck's mouth (fillets ignored, which overstates capacity by well under 1 %).
    inner = [[0.0, w], [R - 3.4, w], [R - w, 3.4], [R - w, BODY_TOP + 0.6], [NECK_R - w, NECK_BASE + 0.5], [NECK_R - w, BOTTLE_H]]
    check_capacity(inner, 30)
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': round(R, 3)},
        'grip': {'heightMm': 32.0},
        # Drops leave the spout's tip, on the bottle's axis: the bench tips the bottle until the liquid reaches it.
        'pour': {'lipMm': [0.0, 0.0, HEIGHT], 'tiltDeg': 135.0, 'style': 'pour'},
        'fill': {'innerProfileMm': inner, 'capacityMl': 30, 'meniscus': 'flat'},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
