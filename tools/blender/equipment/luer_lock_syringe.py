"""`luer-lock-syringe`: a 60 mL clear Luer-lock syringe, its tip capped, its plunger drawn back to 60 mL and
drilled for a locking nail (catalogue capacity 60 mL, precision 1 mL; S19, 2026-11-25).

The common 60 mL syringe: a 26.6 mm bore (about 107 mm of barrel a 60 mL), a clear barrel with a black scale every
1 mL numbered every 10 in mL and its oval finger flange, a Luer-lock collar at its tip closed by a screw cap, and a
cross-ribbed plunger rod with a black rubber seal and a thumb disc. The rod is drilled across, just above the
flange with the seal at the 60 mL line, so a nail pushed through the hole rests on the flange and holds the
plunger out: the sealed-syringe pressure and boiling demonstration. The bore is a 60 mL syringe's; the other
sizes are drawn, not from a catalogue.

Modelled upright, tip down, with its origin at the bottom of the cap; carried by its tip, as the pipettes are.
Off the hand it lies on its back on the bench (`benchRest`), resting on its flange and thumb disc. The fill
profile is the barrel's bore from the tip to the seal's face, so the liquid shows in the barrel; the scale is
claimed (`graduations`), each line where the bore holds that volume. The nail seats in the hole along the rod's
cross-axis (`luer-lock-syringe-plunger-hole`), its point to the left, lying on the flange. Drawn by `_syringes.py`
(moved there unchanged, S23-models-1, 2026-12-14), which the locked syringe shares.
"""
from equipment._syringes import build_luer_lock_syringe

DEFINITION_ID = 'luer-lock-syringe'
THUMB_ELEVATION_DEG = 15


def build(coll, M):
    return build_luer_lock_syringe(coll, M, 'Luer_lock_syringe_60mL')
