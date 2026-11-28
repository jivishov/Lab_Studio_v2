"""`erlenmeyer-flask-250ml`: 250 mL narrow-neck borosilicate Erlenmeyer flask (Pack 2, decided 2026-10-05).

It receives the filtrate under the funnel (Filter a Precipitate), standing on the stand's base with the
funnel's stem against the inside of its neck. 85 mm across the base, 145 mm tall, as DURAN's 250 mL narrow-neck
flask (cat. no. 21 216 36), with a 34 mm neck and a beaded rim. As on a real flask, an approximate white scale is printed on the cone beside the "250 mL"
capacity print (50 to 200 mL in 25 mL steps, as on Corning's cat. no. 4980-250; decided 2026-10-06). It is for looks only: the registry
claims no graduations, so it is never read as a measurement. Built from its row in `_erlenmeyer_flasks.py`.
"""
from equipment._erlenmeyer_flasks import ERLENMEYERS, THUMB_ELEVATION_DEG, build_erlenmeyer  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'erlenmeyer-flask-250ml'


def build(coll, M):
    H = ERLENMEYERS[250]['height']
    return build_erlenmeyer(coll, M, 250, anchors={
        'erlenmeyer-stopper-neck': {'positionMm': [0.0, 0.0, H - 12.0]},
        'erlenmeyer-ph-probe-zone': {'positionMm': [0.0, 0.0, H + 10.0]},
    })
