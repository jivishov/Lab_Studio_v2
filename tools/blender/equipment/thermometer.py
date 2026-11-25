"""`thermometer`: a 305 mm glass laboratory thermometer, red spirit filled, -10 to 110 C (S19, 2026-11-25).

The common 12 inch partial-immersion school thermometer: a 7 mm solid glass stem with a fine bore, a slim bulb at
its foot, a white enamel stripe behind the bore, a black scale from -10 to 110 C in 1 degree lines numbered every
10 on the front, and the 76 mm immersion line round the stem. The scale's length and the bulb's size are drawn,
not from a catalogue. Modelled upright with its origin at the bulb's tip, the end that goes into a liquid; off
the hand it lies on the bench (`benchRest`), its scale facing up, as the stirring rod lies.

The spirit is drawn in the nearest warm colour the viewer has (`Pencil eraser`, as the magnet's north pole): it
fills the bulb and stops in the bore just below the scale's first line, so the model shows no temperature of its
own. A thermometer shows its reading by the column alone, so the reading belongs to the step that reads it, not
to the model.
"""
from labeq.geometry import cylinder_mesh, lathe, make_obj, new_root, rounded
from labeq.markings import markings

DEFINITION_ID = 'thermometer'
THUMB_ELEVATION_DEG = 30

L, RR = 305.0, 3.5                    # the length and the stem's radius
BULB_R, BULB_TOP = 2.9, 15.0
BORE_R = 0.35
LOW_C, HIGH_C, LOW_Z, HIGH_Z = -10, 110, 46.0, 276.0
IMMERSION_Z = 76.0
FRONT, BACK = -1.5707963267948966, 1.5707963267948966


def z_of(c):
    return LOW_Z + (HIGH_Z - LOW_Z) * (c - LOW_C) / (HIGH_C - LOW_C)


def radius_at(z):
    return RR


def build(coll, M):
    root = new_root('Thermometer_305mm', coll)
    # the glass: bulb, a short neck, the stem, and a rounded top
    prof = rounded([(0.0, 0.0), (BULB_R, 0.0), (BULB_R, BULB_TOP - 2.0), (2.4, BULB_TOP), (2.4, BULB_TOP + 2.0),
                    (RR, BULB_TOP + 6.0), (RR, L), (0.0, L)], [0, 2.6, 1.5, 1.0, 1.0, 2.0, 3.0, 0])
    make_obj('Thermometer_glass', lathe(prof, segs=32), coll, M['Borosilicate glass thick'], root, uv='box')
    # the spirit: filling the bulb, and in the bore up to just below the scale's first line
    bulb = rounded([(0.0, 0.7), (BULB_R - 0.7, 0.7), (BULB_R - 0.7, BULB_TOP - 2.2), (BORE_R, BULB_TOP), (0.0, BULB_TOP)],
                   [0, 1.8, 1.4, 0, 0])
    make_obj('Thermometer_spirit_bulb', lathe(bulb, segs=24), coll, M['Pencil eraser'], root)
    column = cylinder_mesh('Thermometer_spirit_column', BORE_R, BULB_TOP - 0.5, LOW_Z - 3.0, segs=8)
    make_obj('Thermometer_spirit_column', column, coll, M['Pencil eraser'], root)
    # the white enamel stripe in the glass, behind the bore
    stripe = [('rect', -1.6, 1.6, BULB_TOP + 8.0, L - 8.0, 4)]
    markings('Thermometer_enamel', stripe, radius_at, BACK, -1.4, coll, M['White enamel print'], root)
    # the scale on the front: 1 degree lines, longer every 5, longest and numbered every 10; the immersion line
    pieces = []
    for c in range(LOW_C, HIGH_C + 1):
        z = z_of(c)
        if c % 10 == 0:
            pieces.append(('rect', -2.2, 0.0, z - 0.14, z + 0.14, 3))
            pieces.append(('text', str(c), 1.7, 0.45, z, 'LEFT'))
        elif c % 5 == 0:
            pieces.append(('rect', -1.7, 0.0, z - 0.12, z + 0.12, 2))
        else:
            pieces.append(('rect', -1.2, 0.0, z - 0.1, z + 0.1, 2))
    pieces.append(('text', '°C', 1.9, -1.0, HIGH_Z + 6.0, 'CENTER'))
    pieces.append(('rect', -10.6, 10.6, IMMERSION_Z - 0.15, IMMERSION_Z + 0.15, 28))  # round the stem
    markings('Thermometer_scale', pieces, radius_at, FRONT, 0.03, coll, M['Black print ink'], root)

    registry = {
        'footprintMm': {'shape': 'rect', 'width': 2 * RR, 'depth': L},
        'grip': {'heightMm': L * 0.7},
        'graduations': None,
        'benchRest': {'rollDeg': -90.0, 'liftMm': RR, 'shiftMm': [0.0, -L / 2]},
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
