"""`stopwatch`: a handheld digital stopwatch with a lanyard, lying face up (S23-models-1, 2026-12-14).

The school stopwatch: a black rounded case about 68 mm wide, 78 mm long and 18 mm thick, a dark grey face panel round a
dark reading window, two buttons on the top edge either side of a larger start and stop button, and a lanyard loop
from a lug at the bottom. The sizes are drawn after the common school stopwatch, not from a catalogue.

The window is the one display (`teacher-prepared-reading`): blank glass on which the viewer draws only a time the
teacher prepared for the step that reads it. The stopwatch itself never runs or shows an invented time. It lies on
its back on the bench, the window up, its origin at the centre of its footprint (case and lanyard).
"""
import math

from labeq.geometry import MM, Matrix, Vector, box_mesh, curve_tube_mesh, lathe, make_obj, new_root, rounded, \
    transform_mesh

DEFINITION_ID = 'stopwatch'
THUMB_ELEVATION_DEG = 55

W, LEN, T = 68.0, 78.0, 18.0         # the case: across, along (y), thick
FACE = (56.0, 64.0)                  # the grey face panel
WIN = (42.0, 17.0)                   # the reading window
WIN_DY = 10.0                        # the window's centre above the case's centre (toward the buttons)
LOOP = 30.0                          # how far the lanyard loop reaches past the case
BODY_Y = LOOP / 2                    # the case's centre, so the footprint (case and loop) centres on the origin


def box(name, sx, sy, sz, centre, mat, coll, root, bevel=1.0, segs=3):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=segs)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    return make_obj(name, me, coll, mat, root, uv='box')


def edge_button(name, r, h, x, mat, coll, root, tilt_deg=0.0):
    """A round button standing out of the case's top edge (+y), turned `tilt_deg` toward the side it sits on."""
    me = lathe(rounded([(0.0, 0.0), (r, 0.0), (r, h - 1.0), (r - 1.0, h), (0.0, h)], [0, 0.2, 0.8, 0.6, 0]), segs=32)
    transform_mesh(me, Matrix.Rotation(-math.pi / 2, 4, 'X'))
    transform_mesh(me, Matrix.Translation((x * MM, (BODY_Y + LEN / 2 - 3.0) * MM, T / 2 * MM))
                   @ Matrix.Rotation(math.radians(tilt_deg), 4, 'Z'))
    return make_obj(name, me, coll, mat, root)


def build(coll, M):
    root = new_root('Stopwatch', coll)
    dark = M['Black phenolic knob']
    box('Case', W, LEN, T, (0.0, BODY_Y, T / 2), dark, coll, root, bevel=8.0, segs=5)
    top = T
    box('Face_panel', FACE[0], FACE[1], 1.2, (0.0, BODY_Y - 2.0, top - 0.2), M['Instrument housing dark grey'], coll,
        root, bevel=0.5)
    box('Window_bezel', WIN[0] + 5.0, WIN[1] + 5.0, 0.8, (0.0, BODY_Y + WIN_DY, top + 0.6), dark, coll, root, bevel=0.4)
    box('Window', WIN[0], WIN[1], 0.3, (0.0, BODY_Y + WIN_DY, top + 1.05), M['Display glass'], coll, root, bevel=0.0)
    # the start and stop button in the middle of the top edge, a smaller one each side
    edge_button('Button_start_stop', 6.0, 7.0, 0.0, M['Instrument housing dark grey'], coll, root)
    for side, name in ((-1, 'Button_mode'), (1, 'Button_split')):
        edge_button(name, 4.0, 6.0, side * 22.0, M['Keypad membrane'], coll, root, tilt_deg=side * -25.0)
    # the lanyard: a lug at the bottom edge and a loop of cord lying on the bench
    lug_y = BODY_Y - LEN / 2
    box('Lanyard_lug', 10.0, 6.0, 8.0, (0.0, lug_y - 2.0, 4.5), dark, coll, root, bevel=2.0)
    cord_r = 1.4
    pts = [Vector((0.0, lug_y - 4.0, cord_r))]
    for k in range(25):
        a = math.pi / 2 + k * 2 * math.pi / 24
        pts.append(Vector((9.0 * math.cos(a), lug_y - 4.0 - (LOOP - 4.0) / 2 * (1.0 - math.sin(a)), cord_r)))
    make_obj('Lanyard', curve_tube_mesh('Lanyard', pts, cord_r, resolution=3), coll, M['Black rubber'], root, uv='box')

    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': LEN + LOOP},
        'grip': {'heightMm': T / 2},
        'graduations': None,
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'teacher-prepared-reading', 'centreMm': [0.0, BODY_Y + WIN_DY, top + 1.2],
                      'sizeMm': list(WIN), 'normalMm': [0.0, 0.0, 1.0]}],
        'states': {},
    }
    return root, registry
