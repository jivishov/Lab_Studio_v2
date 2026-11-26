"""`rubber-stopper-delivery-tube`: a one-hole No. 6 rubber stopper with a glass tube and a length of polyethylene
delivery tubing (S19 pack 9, temperature and time, 2026-11-26, C52).

The No. 6 size fits the 250 mL Erlenmeyer flask's 30 mm neck: 26 mm across its small end, 32 mm across its wide end
and 25 mm long, as rubber stopper size charts give. A 6 mm glass tube runs through its hole, and polyethylene tubing
slipped over the glass rises from it and bends over to run level, so that with the stopper seated in a flask standing
at the gas syringe's flask seat (gas_syringe.py) its end slips over the syringe's nozzle. The tube's sizes and its
bend are drawn, not from a catalogue.

Its origin is the centre of the small end, the end that enters a neck, so the flask's stopper-neck anchor places it.
It stands on that end off a flask, the tube arching over to one side. The tubing's end is where it meets the gas
syringe's nozzle (`delivery-tube-gas-syringe-port`).
"""
import math

from labeq.geometry import MM, Vector, curve_tube_mesh, lathe, make_obj, new_root, rounded

DEFINITION_ID = 'rubber-stopper-delivery-tube'
THUMB_ELEVATION_DEG = 20

SMALL_R, WIDE_R, HEIGHT = 13.0, 16.0, 25.0
GLASS_R, GLASS_TOP = 3.0, 36.0
TUBE_R = 4.5                           # the polyethylene tubing's outside, over the 6 mm glass and the syringe's nozzle
# Where the tubing meets the gas syringe's nozzle (mm, model-local): 40 mm to the side and 82 mm up, which with the
# flask's stopper-neck anchor (133 mm) and its seat 120 mm left of the syringe's nozzle line puts it on the nozzle's
# tip, 215 mm above the bench (gas_syringe.TIP_X, AXIS_Z). The tubing runs 8 mm on along the nozzle.
PORT = (40.0, 0.0, 82.0)
OVERLAP = 8.0
BEND = 30.0


def build(coll, M):
    root = new_root('Rubber_stopper_delivery_tube', coll)
    stopper = lathe(rounded([(0.0, 0.0), (SMALL_R, 0.0), (WIDE_R, HEIGHT), (0.0, HEIGHT)], [0, 1.0, 1.4, 0]), segs=64)
    make_obj('Stopper', stopper, coll, M['Black rubber'], root)
    glass = lathe(rounded([(0.0, 0.5), (GLASS_R, 0.5), (GLASS_R, GLASS_TOP), (0.0, GLASS_TOP)], [0, 0.6, 0.8, 0]), segs=32)
    make_obj('Delivery_glass', glass, coll, M['Borosilicate glass thick'], root)
    px, _, pz = PORT
    # Up from the glass, a quarter-circle bend of radius BEND over to level, then on to the nozzle.
    path = [Vector((0, 0, HEIGHT + 4.0))]
    path += [Vector((BEND - BEND * math.cos(a), 0, pz - BEND + BEND * math.sin(a)))
             for a in [k * math.pi / 24 for k in range(13)]]
    path.append(Vector((px + OVERLAP, 0, pz)))
    tube = curve_tube_mesh('Delivery_tubing', path, TUBE_R, resolution=12)
    make_obj('Delivery_tubing', tube, coll, M['LDPE delivery tube'], root)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': round(2 * (px + OVERLAP + TUBE_R), 2), 'depth': 2 * WIDE_R},
        'grip': {'heightMm': HEIGHT * 0.7},
        'graduations': None,
        'anchors': {
            'delivery-tube-gas-syringe-port': {'positionMm': list(PORT)},
        },
        'displays': [],
        'states': {},
    }
    return root, registry
