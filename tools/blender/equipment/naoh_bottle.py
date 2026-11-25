"""`naoh-bottle`: the 0.100 M sodium hydroxide stock, in a 250 mL narrow-mouth polyethylene bottle (catalogue
capacity 250 mL; S19 qualitative tests pack, 2026-11-25).

Sodium hydroxide solution is kept in polyethylene, not glass: it etches glass and seizes ground or threaded glass
closures. So this is the laboratory bottle of `_bottles.py` in milky polyethylene (`LDPE natural`, which the viewer
draws translucent, so the solution inside shows as a soft shape), with a 24 mm screw neck and a square-shouldered
body about 62 mm across and 122 mm tall to the neck's top, the size of a common 250 mL narrow-mouth HDPE bottle.
Those sizes are drawn, not from a catalogue. Shown open, as the other stock bottles are (see _bottles.py), with its
capacity printed in blue: a contents name or concentration would be a label the runtime does not own. It holds a
solution only (the catalogue allows no solid), so it has no solid rest.
"""
from equipment._bottles import build_lab_bottle, check_capacity

DEFINITION_ID = 'naoh-bottle'
THUMB_ELEVATION_DEG = 12
SPEC = dict(name='NaOH_bottle_250mL', R=31.0, H=90.0, shoulder=18.0, neck_r=12.5, neck_h=14.0,
            wall=1.2, floor=1.5, capacity_ml=250, print='250 mL', print_size=6.0, shoulder_fillet=6.0,
            pour_tilt=110.0, thread_pitch=3.2, materials=('LDPE natural',), body_suffix='_body',
            print_material='Blue print ink', spot=False)


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    del registry['solidRest']
    return root, registry
