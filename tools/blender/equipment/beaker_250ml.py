"""`beaker-250ml`: 250 mL low-form (Griffin) borosilicate beaker, 70 x 95 mm, with a spout.

Pack 2's working beaker (decided 2026-10-05): the hard-water sample is poured into it and rinsed in,
the calcium carbonate is precipitated in it, and it is poured and rinsed into the filter funnel. As
for a real Griffin beaker, an approximate white scale is printed beside the "250 mL" capacity print
(50 to 200 mL in 25 mL steps; decided 2026-10-06). It is for looks only: the registry claims no
graduations, so it is never read as a measurement, and the catalogue's 5 mL precision is not its own.
Built from its row in `_beakers.py`.
"""
from equipment._beakers import BEAKERS, THUMB_ELEVATION_DEG, bore, build_beaker  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)

DEFINITION_ID = 'beaker-250ml'


def build(coll, M):
    # A settled precipitate lies on the floor (Precipitation's drop test). The approved empty mass a balance
    # reading starts from was decided 2026-09-25 (S14 moved it here). The stirring rod stands in the beaker
    # with its tip on the floor on the spout's side and leans across to rest against the far rim (30 degrees
    # from upright), seen side-on from the front.
    rod_rest = {'positionMm': [-(bore(250) - 9.0), 0.0, BEAKERS[250]['floor']], 'yawDeg': -90.0, 'leanDeg': 30.0}
    return build_beaker(coll, M, 250, solid_rest=True, empty_mass_g=100,
                        anchors={'beaker-250ml-stirring-rod-rest': rod_rest})
