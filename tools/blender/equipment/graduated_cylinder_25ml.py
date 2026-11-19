"""`graduated-cylinder-25ml`: 25 mL glass graduated cylinder, 0.5 mL divisions (catalogue: 25 mL, 0.5 mL).

Built as the 100 mL cylinder is: a 21 mm tube (18.4 mm bore) with its rim 167 mm up, as DURAN's 25 mL
tall-form cylinder, on a hexagonal glass foot, with a pouring spout. Graduations are placed from the bore's own inner profile: every 0.5 mL, a longer tick
every 1 mL, and a numbered tick every 5 mL from 5 to 25. Only the scale and "mL" are printed; no
tolerance class is claimed. Built from its row in `_cylinders.py`.

A filling funnel seats in its mouth (`graduated-cylinder-funnel-seat`, decided 2026-09-26): the
anchor is where the funnel's origin, its stem tip, sits when the cone rests on the rim (_fits.py).
"""
from equipment._cylinders import CYLINDERS, THUMB_ELEVATION_DEG, build_cylinder  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)
from equipment._fits import funnel_rim_contact_z

DEFINITION_ID = 'graduated-cylinder-25ml'


def build(coll, M):
    seat = {'positionMm': [0.0, 0.0, round(CYLINDERS[25]['top'] - funnel_rim_contact_z(), 3)]}
    return build_cylinder(coll, M, 25, anchors={'graduated-cylinder-funnel-seat': seat})
