"""`beaker-150ml`: 150 mL low-form (Griffin) borosilicate beaker, 60 x 80 mm, with a spout.

It holds a working portion of a liquid so a pipette never enters a stock bottle (transmittance-dilution's
blank, decided 2026-09-26). As on a real Griffin beaker, an approximate white scale is printed beside the
"150 mL" capacity print (25 to 125 mL in 25 mL steps, matching the 250 mL beaker; decided 2026-10-06). It
is for looks only (`_scales.py`): the registry claims no graduations, so it is never read as a measurement.
Built from its row in `_beakers.py`.
"""
from equipment._beakers import THUMB_ELEVATION_DEG, build_beaker  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'beaker-150ml'


def build(coll, M):
    return build_beaker(coll, M, 150)
