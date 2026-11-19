"""`graduated-cylinder`: 100 mL glass graduated cylinder, 1 mL divisions (catalogue: 100 mL, 1 mL).

A 29 mm tube (25.8 mm bore) with its rim 256 mm up, as DURAN's 100 mL tall-form cylinder, on a
hexagonal glass foot, with a pouring spout. Graduations are placed from the bore's own inner profile: every 1 mL, a longer tick every 5 mL, and a numbered
tick every 10 mL from 10 to 100. The catalogue precision (1 mL, a volume unit) sets the minor step,
as the validator checks. Only the scale and "mL" are printed; no tolerance class is claimed.
Built from its row in `_cylinders.py`.
"""
from equipment._cylinders import THUMB_ELEVATION_DEG, build_cylinder  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'graduated-cylinder'


def build(coll, M):
    return build_cylinder(coll, M, 100)
