"""`side-arm-filter-flask`: 250 mL heavy-wall borosilicate filtering flask with a glass hose olive (S19 pack 5, 2026-11-24).

It receives the filtrate under the Buchner funnel (Filter by Suction): the funnel stands in its neck on a rubber
filter adapter (`buchner_funnel.py`), and the olive on the neck takes the vacuum hose. The glass is the 250 mL
Erlenmeyer's shape (`_erlenmeyer_flasks.py`) with a heavier wall and floor (`_fits.FILTER_FLASK_250`), the white
"250 mL" print and approximate scale of the Erlenmeyers, and the olive pointing right, away from the lip it pours
from. The registry claims no graduations, so the scale is never read as a measurement.
"""
import math

from equipment._erlenmeyer_flasks import build_erlenmeyer
from equipment._fits import FILTER_FLASK_250 as F
from labeq.geometry import MM, Matrix, lathe, make_obj, rounded

DEFINITION_ID = 'side-arm-filter-flask'
THUMB_ELEVATION_DEG = 15

SIZE = dict(F, print_size=4.5, print_z=30.0, scale=(50, 200))


def build(coll, M):
    root, registry = build_erlenmeyer(coll, M, 250, size=SIZE, name='Filter_flask_250mL')
    # The olive: a glass tube out of the neck with three ridges near its end, lathed along z, then laid along +x.
    ro, ri, ln = F['arm_od'] / 2, F['arm_id'] / 2, F['arm_len']
    start = F['neck_od'] / 2 - F['wall']  # inside the neck wall, so the tube grows out of the glass
    pts = [(ri, 0.0), (ro, 0.0), (ro, ln * 0.45)]
    for k in range(3):
        z = ln * 0.45 + k * ln * 0.18
        pts += [(ro + 1.1, z + ln * 0.12), (ro, z + ln * 0.18)]
    pts += [(ro, ln - 0.6), (ro - 0.4, ln), (ri + 0.3, ln), (ri, ln - 0.6), (ri, 0.0)]
    rad = [0] * len(pts)
    arm = lathe(rounded(pts, rad), segs=48)
    arm.transform(Matrix.Rotation(math.pi / 2, 4, 'Y'))
    arm.transform(Matrix.Translation((start * MM, 0.0, F['arm_z'] * MM)))
    arm.update()
    make_obj('Filter_flask_olive', arm, coll, M['Borosilicate glass thick'], root)
    # The neck no longer takes a stopper or a probe: only the funnel's adapter, which the funnel carries.
    registry['anchors'] = {}
    return root, registry
