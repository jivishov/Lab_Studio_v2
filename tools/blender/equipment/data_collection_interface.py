"""`data-collection-interface`: a handheld data collection interface with a colour screen, lying face up on the bench
(S23-models-1, 2026-12-14).

The handheld logger a school lab plugs its sensors into: a dark grey case with rounded corners, a large screen above
a row of four round buttons, sensor sockets along its top edge and a power button at the side. Drawn after the common
school handheld interface, about 190 mm wide, 125 mm tall and 26 mm thick with a 130 by 76 mm screen; those sizes are
drawn, not from a catalogue. No maker's name is printed.

The screen is the one display (`teacher-prepared-reading`): blank glass on which the viewer draws only a reading the
teacher prepared for the step that reads it. The interface itself never draws a graph or an invented value. It lies
on its back on the bench, the screen up, its origin at the centre of its footprint.
"""
import math

from labeq.geometry import MM, Matrix, box_mesh, cylinder_mesh, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'data-collection-interface'
THUMB_ELEVATION_DEG = 50

W, D, T = 190.0, 125.0, 26.0         # the case: across, along (y, the screen's height), thick
SCREEN = (130.0, 76.0)
SCREEN_Y = 12.0                      # the screen's centre, above the case's centre (toward the sockets)
BUTTON_Y, BUTTON_R = -42.0, 7.0      # the row of four buttons below the screen
SOCKETS = 4


def box(name, sx, sy, sz, centre, mat, coll, root, bevel=1.0, segs=3):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=segs)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    return make_obj(name, me, coll, mat, root, uv='box')


def build(coll, M):
    root = new_root('Data_collection_interface', coll)
    dark = M['Instrument housing dark grey']
    box('Case', W, D, T, (0.0, 0.0, T / 2), dark, coll, root, bevel=6.0, segs=4)
    # the black bezel round the screen, a little proud of the case, and the blank screen in it
    box('Screen_bezel', SCREEN[0] + 12.0, SCREEN[1] + 12.0, 1.0, (0.0, SCREEN_Y, T + 0.2), M['Black phenolic knob'], coll,
        root, bevel=0.5)
    box('Screen', SCREEN[0], SCREEN[1], 0.3, (0.0, SCREEN_Y, T + 0.85), M['Display glass'], coll, root, bevel=0.0)
    for k in range(4):
        x = (k - 1.5) * 26.0
        button = lathe(rounded([(0.0, 0.0), (BUTTON_R, 0.0), (BUTTON_R, 2.0), (BUTTON_R - 1.2, 3.0), (0.0, 3.0)],
                               [0, 0.2, 0.6, 1.0, 0]), segs=32)
        transform_mesh(button, Matrix.Translation((x * MM, BUTTON_Y * MM, (T - 0.6) * MM)))
        make_obj(f'Button_{k + 1}', button, coll, M['Keypad membrane'], root)
    # sensor sockets along the top edge (+y), each a dark recess with a moulded surround
    for k in range(SOCKETS):
        x = (k - (SOCKETS - 1) / 2) * 34.0
        box(f'Socket_{k + 1}', 22.0, 3.0, 11.0, (x, D / 2 - 0.4, T / 2), M['Black rubber'], coll, root, bevel=0.8)
    power = cylinder_mesh('Power_button', 3.5, 0.0, 2.0, segs=24)
    transform_mesh(power, Matrix.Translation(((W / 2 - 0.5) * MM, 30.0 * MM, T / 2 * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    make_obj('Power_button', power, coll, M['Keypad membrane'], root, uv='box')

    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': D},
        'grip': {'heightMm': T / 2},
        'graduations': None,
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'teacher-prepared-reading', 'centreMm': [0.0, SCREEN_Y, T + 1.0],
                      'sizeMm': list(SCREEN), 'normalMm': [0.0, 0.0, 1.0]}],
        'states': {},
    }
    return root, registry
