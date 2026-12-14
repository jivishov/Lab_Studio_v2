"""`luer-lock-syringe-locked`: the 60 mL Luer-lock syringe with its plunger locked out by a nail (catalogue capacity
60 mL, precision 1 mL; S23-models-1, 2026-12-14).

The sealed-syringe pressure demonstration's syringe once it is locked: `luer-lock-syringe`'s 60 mL syringe, its tip
capped and its plunger drawn back to the 60 mL line, with `locking-nail`'s 8d nail pushed across through the hole in
the plunger rod and resting on the finger flange, so the plunger cannot be pushed in. Both parts come unchanged from
`_syringes.py`, and the nail lies where the syringe's own nail seat puts it (`luer-lock-syringe-plunger-hole`: its
point to the left, its shank along +x, on the flange). Their sizes are the 60 mL syringe's bore and the 8d common
nail's; the rest are drawn, as those modules say.

The fill profile and the claimed 1 mL scale are the syringe's. This definition owns no attachment spot (the nail is
part of it), so the syringe's nail seat is not an anchor here. Modelled upright, tip down, with its origin at the
bottom of the cap, carried by its tip; off the hand it lies on its back (`benchRest`), as the syringe does.
"""
import math

from equipment._syringes import NAIL, build_luer_lock_syringe, nail_mesh
from labeq.geometry import MM, Matrix, make_obj, transform_mesh

DEFINITION_ID = 'luer-lock-syringe-locked'
THUMB_ELEVATION_DEG = 15


def build(coll, M):
    root, registry = build_luer_lock_syringe(coll, M, 'Luer_lock_syringe_60mL_locked')
    seat = registry['anchors'].pop('luer-lock-syringe-plunger-hole')
    # seated as a child at its parent's anchor is: tipped by the lean about x, then turned by the yaw about z
    nail = nail_mesh()
    transform_mesh(nail, Matrix.Translation([c * MM for c in seat['positionMm']])
                   @ Matrix.Rotation(math.radians(seat['yawDeg']), 4, 'Z')
                   @ Matrix.Rotation(math.radians(-seat['leanDeg']), 4, 'X'))
    make_obj('Locking_nail', nail, coll, M['Brushed stainless'], root, uv='box')
    fp = registry['footprintMm']
    fp['width'] = max(fp['width'], NAIL['L'])
    return root, registry
