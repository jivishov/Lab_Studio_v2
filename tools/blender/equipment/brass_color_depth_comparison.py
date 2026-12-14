"""`brass-color-depth-comparison`: the white comparator stand for the brass lab's paired colour-depth comparison
(S23-models-1, 2026-12-14).

The brass lab matches the colour of its unknown copper solution against a 0.400 M standard by looking down two
tubes side by side and taking solution out of the standard until the two look alike, then reads each solution's
depth on a millimetre scale ("Unknown solution depth beside the scale", in mm). The two tubes are their own test
tube instances in the lab (`color-depth-unknown-tube`, `color-depth-standard-tube`), so this model is the stand
they are compared in, without tubes: a white base to look down at, a white backboard, a rack across it with two
holes for 16 mm tubes 40 mm apart, and a scale printed on the backboard beside them, a line every millimetre from
the base's top (0) to 150 mm, longer every 5 and numbered every 10. A millimetre scale is true of the stand
whatever the solutions are, and it is a length, not a volume, so the registry claims no graduations.

The sizes are drawn after a school colour comparator, not from a catalogue. It stands on the bench, its origin at
the centre of its footprint, the backboard at the back.
"""
import math

from equipment._fits import TEST_TUBE
from labeq.geometry import MM, Matrix, box_mesh, cut, cylinder_mesh, make_obj, new_root, transform_mesh
from labeq.markings import print_mesh

DEFINITION_ID = 'brass-color-depth-comparison'
THUMB_ELEVATION_DEG = 20

W, D, BASE_T = 150.0, 80.0, 8.0         # the base plate
BOARD_T, BOARD_H = 4.0, 200.0           # the backboard's thickness and height above the base
RACK_T, RACK_D, RACK_Z = 6.0, 34.0, 110.0   # the rack: thickness, reach from the board, height of its top above the base
TUBE_X = 20.0                           # the two tubes either side of the middle
HOLE_R = TEST_TUBE['od'] / 2 + 1.0
SCALE_MM, SCALE_X = 150, -55.0          # the scale's length and its lines' left end


def box(name, sx, sy, sz, centre, mat, coll, root, bevel=0.8):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=2)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    return make_obj(name, me, coll, mat, root, uv='box')


def build(coll, M):
    root = new_root('Colour_depth_comparator', coll)
    white = M['Polypropylene rack white']
    box('Base', W, D, BASE_T, (0.0, 0.0, BASE_T / 2), white, coll, root, bevel=1.5)
    board_y = D / 2 - BOARD_T / 2
    box('Backboard', W, BOARD_T, BOARD_H, (0.0, board_y, BASE_T + BOARD_H / 2), white, coll, root)
    rack_y = board_y - BOARD_T / 2 - RACK_D / 2
    hole_y = rack_y - 2.0
    rack = box_mesh('Rack', W - 20.0, RACK_D, RACK_T, bevel=0.8, segs=2)
    transform_mesh(rack, Matrix.Translation((0, rack_y * MM, (BASE_T + RACK_Z - RACK_T / 2) * MM)))
    holes = [cylinder_mesh(f'hole_{k}', HOLE_R, BASE_T + RACK_Z - RACK_T - 1.0, BASE_T + RACK_Z + 1.0, x=x, y=hole_y)
             for k, x in enumerate((-TUBE_X, TUBE_X))]
    make_obj('Rack', cut(rack, holes, 'Rack'), coll, white, root, uv='box', sharp_deg=50)
    # the millimetre scale on the backboard's front face, its zero at the base's top
    pieces = []
    for mm in range(0, SCALE_MM + 1):
        z = BASE_T + mm
        if mm % 10 == 0:
            pieces.append(('rect', SCALE_X, SCALE_X + 8.0, z - 0.15, z + 0.15, 2))
            pieces.append(('text', str(mm), 3.0, SCALE_X + 9.5, z, 'LEFT'))
        elif mm % 5 == 0:
            pieces.append(('rect', SCALE_X, SCALE_X + 5.5, z - 0.12, z + 0.12, 2))
        else:
            pieces.append(('rect', SCALE_X, SCALE_X + 3.5, z - 0.1, z + 0.1, 2))
    pieces.append(('text', 'mm', 3.0, SCALE_X + 1.0, BASE_T + SCALE_MM + 6.0, 'LEFT'))
    scale = print_mesh('Scale', pieces)
    transform_mesh(scale, Matrix.Translation((0, (board_y - BOARD_T / 2 - 0.05) * MM, 0)))
    make_obj('Scale', scale, coll, M['Black print ink'], root, sharp_deg=0)
    assert SCALE_X + 20.0 < -TUBE_X - HOLE_R and HOLE_R < RACK_D / 2 - 2.0 and math.isclose(TEST_TUBE['od'], 16.0)

    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': D},
        'grip': {'heightMm': 60.0},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
