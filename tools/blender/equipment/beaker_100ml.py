"""`beaker-100ml`: 100 mL low-form (Griffin) borosilicate beaker with a spout (S15, decided 2026-11-16).

50 mm across and 70 mm tall, as DURAN's 100 mL low-form beaker (cat. no. 21 106 24). Made for the 3D
player only: it has no 2D picture. As on the other beakers, the white "100 mL" capacity print and the
approximate scale beside it, 25 mL apart, are for looks only; the registry claims no graduations, so it
is never read as a measurement. Built from its row in `_beakers.py`.
"""
from equipment._beakers import THUMB_ELEVATION_DEG, build_beaker  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'beaker-100ml'


def build(coll, M):
    return build_beaker(coll, M, 100)
