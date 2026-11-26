"""`probe-thermometer`: a pocket digital thermometer, a steel probe under a plastic head with a reading window
(S19 pack 9, temperature and time, 2026-11-26, C58).

The shipped Hand Warmer reads its calorimeter with a probe thermometer to 0.1 °C (`public/techniques/
hand-warmer-calorimetry.json`), which a glass thermometer's 1 degree scale cannot give; this is that probe, drawn
after the common school pocket thermometer: a 4 mm stainless probe with a pointed tip, and a light grey head with a
dark bezel round its reading window and one grey button. The sizes (a 130 mm probe, a 32 by 16 by 72 mm head, a
24 by 12 mm window) are drawn, not from a catalogue.

The window is the one display (`probe-temperature`): blank glass on which the viewer draws the temperature the
runtime recorded at the last read step done with this probe. Modelled upright with its origin at the probe's tip, the
end that goes into a liquid; off the hand it lies on the bench (`benchRest`), its window facing up, as the glass
thermometer lies. It goes through the foam cup calorimeter's cover (`foam-cup-calorimeter-probe-hole`, 9 mm across).
"""
from labeq.geometry import MM, Matrix, box_mesh, cylinder_mesh, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'probe-thermometer'
THUMB_ELEVATION_DEG = 24

PROBE_R, PROBE_L, TIP = 2.0, 130.0, 5.0        # the probe's radius and length, and its pointed tip
HEAD_W, HEAD_D, HEAD_H = 32.0, 16.0, 72.0       # the head
L = PROBE_L + HEAD_H
WIN = (24.0, 12.0)                              # the reading window
WIN_Z = L - 20.0                                # the window's centre, up the head
BUTTON_Z = PROBE_L + 22.0


def box(name, sx, sy, sz, centre, mat, coll, root, bevel=1.0):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=3)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    return make_obj(name, me, coll, mat, root, uv='box')


def build(coll, M):
    root = new_root('Probe_thermometer', coll)
    # the probe: a point at its foot, the steel rod, and a short collar where it enters the head
    probe = rounded([(0.0, 0.0), (0.4, 0.0), (PROBE_R, TIP), (PROBE_R, PROBE_L - 6.0), (3.6, PROBE_L - 2.0),
                     (3.6, PROBE_L + 1.0), (0.0, PROBE_L + 1.0)], [0, 0, 0.6, 1.5, 0.5, 0.4, 0])
    make_obj('Probe_rod', lathe(probe, segs=24), coll, M['Brushed stainless'], root)
    # the head, its window in a dark bezel on the front (-y), and the button below the window
    box('Head', HEAD_W, HEAD_D, HEAD_H, (0.0, 0.0, PROBE_L + HEAD_H / 2), M['Instrument housing light grey'], coll, root,
        bevel=5.0)
    front = -HEAD_D / 2
    box('Window_bezel', WIN[0] + 5.0, 1.2, WIN[1] + 5.0, (0.0, front - 0.4, WIN_Z), M['Instrument housing dark grey'],
        coll, root, bevel=0.5)
    box('Window', WIN[0], 0.6, WIN[1], (0.0, front - 1.1, WIN_Z), M['Display glass'], coll, root, bevel=0.0)
    button = cylinder_mesh('Button', 4.0, 0.0, 1.6, segs=24)
    transform_mesh(button, Matrix.Translation((0.0, front * MM, BUTTON_Z * MM)) @ Matrix.Rotation(1.5707963267948966, 4, 'X'))
    make_obj('Button', button, coll, M['Keypad membrane'], root)

    registry = {
        'footprintMm': {'shape': 'rect', 'width': HEAD_W, 'depth': L},
        'grip': {'heightMm': round(PROBE_L + HEAD_H / 2, 1)},
        'graduations': None,
        'benchRest': {'rollDeg': -90.0, 'liftMm': HEAD_D / 2, 'shiftMm': [0.0, -L / 2]},
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'probe-temperature', 'centreMm': [0.0, round(front - 1.5, 2), WIN_Z],
                      'sizeMm': list(WIN), 'normalMm': [0.0, -1.0, 0.0]}],
        'states': {},
    }
    return root, registry
