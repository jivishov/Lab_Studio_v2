"""`reagent-bottle-1l`: 1000 mL wide-neck borosilicate laboratory bottle, the stock variant of `reagent-bottle`
(src/equipment/stockBottleVariants.json; S19, 2026-11-25).

The 250 mL reagent bottle's wide-neck family at 1 L: 101 mm across, as 1 L laboratory bottles are (the narrow-neck
`sample-bottle-1l` shares it), with an 80 mm neck and 186 mm to its top. The neck, shoulder and height are drawn
in the family's proportions, not from a catalogue. Wide-necked because the base definition also holds solids,
so it keeps a solid rest as well as a fill profile. Shown open, printed with its capacity only (see _bottles.py).
"""
from equipment._bottles import build_lab_bottle, check_capacity

DEFINITION_ID = 'reagent-bottle-1l'
THUMB_ELEVATION_DEG = 12
SPEC = dict(name='Reagent_bottle_1000mL', R=50.5, H=138.0, shoulder=26.0, neck_r=40.0, neck_h=22.0,
            wall=2.6, floor=3.5, capacity_ml=1000, print='1000 mL', print_size=7.0, shoulder_fillet=14.0,
            pour_tilt=110.0, segs=148)


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    return root, registry
