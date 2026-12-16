"""`unknown-acid-bottle`: the acid of unknown concentration, in the 250 mL borosilicate reagent bottle (catalogue
capacity 250 mL; S23-models-1, 2026-12-14).

The 2D lab draws this definition with the reagent bottle's body ("One reagent-bottle body serves the generic bottle,
the 0.100 M NaOH stock, and the unknown acid. The contents differ; the glassware does not",
`src/equipment/imageAliasRegistry.json`), and an acid is kept in glass, so this is `reagent-bottle`'s 250 mL
wide-neck bottle of `_bottles.py` with the same sizes, shown open as the other stock bottles are. That alias asks
that the bottles' labels stay distinct, and this definition is always the unknown acid, so "Unknown acid" is written
on the frosted spot, as a teacher labels a stock bottle; no acid's name or concentration is written, since which acid
and how strong is what the student finds out. It holds a liquid only (the catalogue allows no solid), so it has no
solid rest.
"""
from equipment._bottles import build_lab_bottle, check_capacity, write_name

DEFINITION_ID = 'unknown-acid-bottle'
THUMB_ELEVATION_DEG = 12
SPEC = dict(name='Unknown_acid_bottle_250mL', R=35.0, H=80.0, shoulder=14.0, neck_r=28.5, neck_h=16.0,
            wall=2.0, floor=3.0, capacity_ml=250, print='250 mL', shoulder_fillet=8.0, pour_tilt=110.0)


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    del registry['solidRest']
    write_name('Unknown_acid_bottle_writing', SPEC, [('Unknown acid', 0.41)], 3.3, coll, M, root)
    return root, registry
