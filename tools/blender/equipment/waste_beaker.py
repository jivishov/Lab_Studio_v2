"""`waste-beaker`: a 250 mL Griffin beaker kept for waste (Pack 3a, decided 2026-10-10).

The organic-waste receiver: the 2-propanol trial's used solvent is poured into it, never down the sink (S-03,
S-04). The 250 mL beaker from `_beakers.py`, with "Waste" written on a frosted writing spot to the right of its
capacity print. Only the word: the same definition may receive other waste in later packs, so no stream is named.
It claims no anchors (the working beaker's stirring-rod rest is not a zone this definition owns) and no empty mass
(the approved 100 g is the working beaker's).
"""
from equipment._beakers import BEAKERS, THUMB_ELEVATION_DEG, build_beaker  # noqa: F401  (the build reads THUMB_ELEVATION_DEG)
from labeq.geometry import FRONT
from labeq.markings import markings

DEFINITION_ID = 'waste-beaker'


def build(coll, M):
    root, registry = build_beaker(coll, M, 250, solid_rest=True)
    root.name = 'Waste_beaker_250mL'
    radius = lambda z: BEAKERS[250]['R']
    markings('Waste_beaker_spot', [('rect', 9.0, 31.0, 30.0, 47.0, 16)], radius, FRONT, 0.06, coll, M['Frosted marking spot'], root)
    markings('Waste_beaker_writing', [('text', 'Waste', 4.4, 20.0, 38.5, 'CENTER')], radius, FRONT, 0.1, coll,
             M['Blue print ink'], root)
    return root, registry
