"""`rubbing-alcohol-bottle`: a 250 mL white polyethylene bottle of rubbing alcohol (catalogue capacity 250 mL;
S23-models-1, 2026-12-14).

Rubbing alcohol is sold in an opaque white plastic bottle with a screw neck, as the 2D lab draws it. This is the
laboratory bottle of `_bottles.py` in milky polyethylene (`LDPE natural`, which the viewer draws translucent, so the
liquid inside shows as a soft shape) with a 28 mm screw neck and a body about 64 mm across and 120 mm tall to the
neck's top, the size of a common 250 mL narrow-mouth bottle; those sizes are drawn, not from a catalogue. Shown
open, as the other stock bottles are (no closure state in the runtime), with its capacity and the words "Rubbing
alcohol" printed in blue: this definition always holds rubbing alcohol, so its name is true of it. No strength is
printed, since the definition does not fix one. It holds a liquid only (the catalogue allows no solid), so it has
no solid rest.
"""
from equipment._bottles import build_lab_bottle, check_capacity, write_name

DEFINITION_ID = 'rubbing-alcohol-bottle'
THUMB_ELEVATION_DEG = 12
SPEC = dict(name='Rubbing_alcohol_bottle_250mL', R=32.0, H=88.0, shoulder=16.0, neck_r=14.0, neck_h=14.0,
            wall=1.2, floor=1.5, capacity_ml=250, print='250 mL', print_size=5.0, shoulder_fillet=6.0,
            pour_tilt=110.0, thread_pitch=3.2, materials=('LDPE natural',), body_suffix='_body',
            print_material='Blue print ink', spot=False)


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    del registry['solidRest']
    write_name('Rubbing_alcohol_bottle_label', SPEC, [('RUBBING', 0.47), ('ALCOHOL', 0.38)], 6.4, coll, M, root,
               offset=0.1)
    return root, registry
