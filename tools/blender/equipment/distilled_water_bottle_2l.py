"""`distilled-water-bottle-2l`: 2000 mL narrow-neck (GL 45) borosilicate bottle of distilled water, the 2 L stock
variant of `distilled-water-bottle` (src/equipment/stockBottleVariants.json; catalogue capacity 2000 mL;
S23-models-1, 2026-12-14).

The lab bottle of `_bottles.py` at the common 2000 mL laboratory bottle's size: 136 mm across and about 250 mm to
the top of its GL 45 neck (a DURAN 2000 mL bottle is 136 by 260 mm with its cap on); the wall and floor are drawn.
Shown open as the other stock bottles are. Like the 500 mL bottle, this definition always holds distilled water, so
"Distilled water" is written on its frosted spot, and its capacity is printed.
"""
from equipment._bottles import build_lab_bottle, check_capacity, write_name

DEFINITION_ID = 'distilled-water-bottle-2l'
THUMB_ELEVATION_DEG = 12
SPEC = dict(name='Distilled_water_bottle_2000mL', R=68.0, H=184.0, shoulder=46.0, neck_r=22.5, neck_h=18.0,
            wall=3.0, floor=4.0, capacity_ml=2000, print='2000 mL', print_size=8.5, shoulder_fillet=24.0,
            pour_tilt=105.0, segs=160)


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    write_name('Distilled_water_bottle_writing', SPEC, [('Distilled', 0.445), ('water', 0.38)], 7.0, coll, M, root)
    return root, registry
