"""`distilled-water-bottle-1l`: 1000 mL narrow-neck (GL 45) borosilicate bottle of distilled water, the 1 L stock
variant of `distilled-water-bottle` (src/equipment/stockBottleVariants.json; catalogue capacity 1000 mL;
S23-models-1, 2026-12-14).

The lab bottle of `_bottles.py` at `sample-bottle-1l`'s 1000 mL size (the same real bottle), shown open as the other
stock bottles are. Like the 500 mL bottle, this definition always holds distilled water, so "Distilled water" is
written on its frosted spot, and its capacity is printed.
"""
from equipment._bottles import build_lab_bottle, check_capacity, write_name

DEFINITION_ID = 'distilled-water-bottle-1l'
THUMB_ELEVATION_DEG = 12
SPEC = dict(name='Distilled_water_bottle_1000mL', R=50.5, H=152.0, shoulder=34.0, neck_r=22.5, neck_h=18.0,
            wall=2.6, floor=3.5, capacity_ml=1000, print='1000 mL', print_size=7.0, shoulder_fillet=18.0,
            pour_tilt=105.0, segs=148)


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    write_name('Distilled_water_bottle_writing', SPEC, [('Distilled', 0.445), ('water', 0.38)], 5.6, coll, M, root)
    return root, registry
