"""`reagent-tray`: a shallow white polypropylene laboratory tray (S19, 2026-11-25).

The moulded tray reagent bottles and droppers are carried and stood in: 240 x 155 mm and 40 mm deep, with
2.5 mm walls and floor and rounded corners. The sizes are drawn, not from a catalogue, the
size of a small laboratory utility tray, so it fits a shelf tier lengthwise. Nothing is printed on it.
"""
from labeq.geometry import MM, Matrix, box_mesh, cut, make_obj, new_root, transform_mesh

DEFINITION_ID = 'reagent-tray'
THUMB_ELEVATION_DEG = 35

W, D, H = 240.0, 155.0, 40.0
WALL, CORNER = 2.5, 9.0


def build(coll, M):
    root = new_root('Reagent_tray', coll)
    # built taller and cut level at H, so the walls stand straight up to a flat rim
    outer = box_mesh('Tray', W, D, H + CORNER, bevel=CORNER, segs=4)
    transform_mesh(outer, Matrix.Translation((0, 0, (H + CORNER) / 2 * MM)))
    inner = box_mesh('well', W - 2 * WALL, D - 2 * WALL, H + 10.0, bevel=CORNER - WALL, segs=4)
    transform_mesh(inner, Matrix.Translation((0, 0, (WALL + (H + 10.0) / 2) * MM)))
    above = box_mesh('above', W + 20.0, D + 20.0, 40.0)
    transform_mesh(above, Matrix.Translation((0, 0, (H + 20.0) * MM)))
    tray = cut(outer, [inner, above], 'Tray')
    make_obj('Tray', tray, coll, M['Polypropylene rack white'], root, uv='box', sharp_deg=50)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': D},
        'grip': {'heightMm': H * 0.6},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
