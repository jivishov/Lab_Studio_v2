"""`erlenmeyer-flask-125ml`: 125 mL narrow-neck borosilicate Erlenmeyer flask (S15, decided 2026-11-16).

67 mm across the base and 114 mm tall, as Corning's PYREX 125 mL narrow-mouth flask (cat. no. 4980-125), with
a 28 mm neck and a beaded rim. Made for the 3D player only: it has no 2D picture. As on the 250 mL flask, the
white "125 mL" capacity print and the approximate scale beside it, 50 to 125 mL in 25 mL steps as Corning's flask
has it (the fidelity review of S00-S20, 2026-11-27), are for looks only; the
registry claims no graduations, so it is never read as a measurement. It owns no anchors: the stopper and pH
probe seats stay the 250 mL flask's. Built from its row in `_erlenmeyer_flasks.py`.
"""
from equipment._erlenmeyer_flasks import THUMB_ELEVATION_DEG, build_erlenmeyer  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'erlenmeyer-flask-125ml'


def build(coll, M):
    return build_erlenmeyer(coll, M, 125)
