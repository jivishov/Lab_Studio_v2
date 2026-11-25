"""`conductivity-tester`: a handheld school conductivity tester (S19 qualitative tests pack, 2026-11-25).

A battery body held like a thick pen, its lamp window near the top of its front, a test button below it, and two
stainless electrodes 10 mm apart standing out of a dark foot: dipped in a sample (or touched to a solid), current
through the sample lights the lamp. Every size is drawn, not from a catalogue: a 30 x 20 mm body, 150 mm long to
the electrodes' tips. Modelled upright with its origin at the electrodes' tips, the end that goes into a sample;
off the hand it lies on its back on the bench (`benchRest`), its window facing up.

The lamp window is one display (`teacher-prepared-reading`): a blank dark face on which the viewer draws only
the reading the teacher prepared for the step that reads it (such as "Bright" or "No light"). The model never
shows a reading of its own.
"""
import math

from labeq.geometry import MM, Matrix, box_mesh, cylinder_mesh, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'conductivity-tester'
THUMB_ELEVATION_DEG = 14

W, D = 30.0, 20.0                       # the body across and front to back
ELECTRODE_R, ELECTRODE_X, ELECTRODE_TOP = 1.25, 5.0, 32.0
FOOT = (22.0, 14.0, 28.0, 40.0)         # the foot's width, depth, bottom and top
BODY_Z = (38.0, 142.0)
CAP_Z = (138.0, 150.0)
L = CAP_Z[1]
WINDOW_Z, WINDOW = 122.0, (18.0, 12.0)  # the lamp window's centre height and size
BUTTON_Z, BUTTON_R = 98.0, 4.5


def block(name, sx, sy, z0, z1, bevel, y=0.0):
    me = box_mesh(name, sx, sy, z1 - z0, bevel=bevel, segs=3)
    transform_mesh(me, Matrix.Translation((0, y * MM, (z0 + z1) / 2 * MM)))
    return me


def build(coll, M):
    root = new_root('Conductivity_tester', coll)
    light, dark = M['Instrument housing light grey'], M['Instrument housing dark grey']
    front = -D / 2
    for sx in (-1, 1):
        tip = lathe(rounded([(0.0, 0.0), (ELECTRODE_R, 0.0), (ELECTRODE_R, ELECTRODE_TOP), (0.0, ELECTRODE_TOP)],
                            [0, 0.8, 0, 0]), segs=16)
        transform_mesh(tip, Matrix.Translation((sx * ELECTRODE_X * MM, 0, 0)))
        make_obj('Tester_electrode', tip, coll, M['Brushed stainless'], root)
    fw, fd, f0, f1 = FOOT
    make_obj('Tester_foot', block('Tester_foot', fw, fd, f0, f1, 3.0), coll, dark, root, uv='box')
    make_obj('Tester_body', block('Tester_body', W, D, *BODY_Z, 4.0), coll, light, root, uv='box')
    make_obj('Tester_cap', block('Tester_cap', W + 0.6, D + 0.6, *CAP_Z, 4.0), coll, dark, root, uv='box')
    # The lamp window: a dark bezel on the front, the window's glass on it.
    bezel = block('Tester_window_bezel', WINDOW[0] + 3.0, 1.0, WINDOW_Z - WINDOW[1] / 2 - 2.0, WINDOW_Z + WINDOW[1] / 2 + 2.0,
                  0.4, y=front - 0.4)
    make_obj('Tester_window_bezel', bezel, coll, dark, root, uv='box')
    window = block('Tester_window', WINDOW[0], 0.3, WINDOW_Z - WINDOW[1] / 2, WINDOW_Z + WINDOW[1] / 2, 0.0, y=front - 1.05)
    make_obj('Tester_window', window, coll, M['Display glass'], root, uv='box')
    button = cylinder_mesh('Tester_button', BUTTON_R, 0.0, 1.6, segs=24)
    transform_mesh(button, Matrix.Translation((0, (front + 0.2) * MM, BUTTON_Z * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    make_obj('Tester_button', button, coll, M['Keypad membrane'], root)

    window_front = front - 1.2
    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': L},
        'grip': {'heightMm': 100.0},
        'graduations': None,
        # Off the hand it lies on its back along the bench's depth, its window up, lifted by half its depth.
        'benchRest': {'rollDeg': -90.0, 'liftMm': D / 2 + 0.3, 'shiftMm': [0.0, -L / 2]},
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'teacher-prepared-reading', 'centreMm': [0.0, window_front, WINDOW_Z],
                      'sizeMm': list(WINDOW), 'normalMm': [0.0, -1.0, 0.0]}],
        'states': {},
    }
    return root, registry
