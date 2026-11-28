"""`graduated-cylinder-10ml`: 10 mL glass graduated cylinder, 0.2 mL divisions (S15, decided 2026-11-16).

A 14 mm tube 137 mm tall on a hexagonal glass foot 48 mm across its corners (Eisco Labs' listed 10 mL base, the
fidelity review of S00-S20, 2026-11-27), with a pouring spout, as DURAN's 10 mL class B measuring cylinder (cat. no.
21 396 08). Made for the 3D player only: it has no 2D picture. Graduations are placed from
the bore's own inner profile: every 0.2 mL, a long numbered line every 1 mL from 1 to 10, and "mL" above.
No tolerance class is claimed. Built from its row in `_cylinders.py`.

It owns no attachment point: no filling funnel seats in its mouth, so a step that seats one keeps the 25 mL
cylinder.
"""
from equipment._cylinders import THUMB_ELEVATION_DEG, build_cylinder  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'graduated-cylinder-10ml'


def build(coll, M):
    return build_cylinder(coll, M, 10)
