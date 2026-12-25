"""`ph-paper-strip`: one strip of universal indicator paper, 8 x 65 mm (the pH paper atom, approved by Emil on 2026-12-24).

Torn off the roll before the lab, as the chromatography strip is cut before its lab (tearing is not a student step).
Its width is the roll's in the repository's own `ph-paper` dispenser (`ph_paper.py`, `PAPER_W` 8 mm), so the strip is
the paper torn off that roll; its length, 65 mm, leaves a dry end of about 45 mm to hold while the other end is dipped
(the brief of 2026-12-24 asked for about 7 x 65 mm). Its thickness, 0.18 mm, is the chromatography strip's paper's
(`_fits.CHROMATOGRAPHY_STRIP`). The paper is drawn matt, in the yellow the dispenser's roll is drawn in
('Universal indicator paper'), as the dry paper is.

Modelled upright, as it is held to dip, with its origin at the centre of its lower edge and its face toward the viewer
(-Y); off the hand it lies flat on the bench, face up, its lower edge nearest the student (`benchRest`), on a white tile
the viewer draws as scenery (`restsOn`), where its colour is read against white. The lower 20 mm, the end that is
dipped, is its own part (`Strip_pad`); nothing about a result is in the model. The viewer draws the pad in the chart's
colour for the pH the runtime records on the strip (`indicatorPad`, `src/domain/universalIndicator.ts`).
"""
from equipment._fits import CHROMATOGRAPHY_STRIP
from labeq.geometry import MM, Matrix, box_mesh, make_obj, new_root, transform_mesh

DEFINITION_ID = 'ph-paper-strip'
THUMB_ELEVATION_DEG = 20

W, L, T = 8.0, 65.0, CHROMATOGRAPHY_STRIP['thickness']
PAD = 20.0


def build(coll, M):
    root = new_root('PH_paper_strip', coll)
    paper = M['Universal indicator paper']
    pad = box_mesh('Strip_pad', W, T, PAD)
    transform_mesh(pad, Matrix.Translation((0, 0, PAD / 2 * MM)))
    make_obj('Strip_pad', pad, coll, paper, root, sharp_deg=60, uv='box')
    held = box_mesh('Strip_paper', W, T, L - PAD)
    transform_mesh(held, Matrix.Translation((0, 0, (PAD + (L - PAD) / 2) * MM)))
    make_obj('Strip_paper', held, coll, paper, root, sharp_deg=60, uv='box')
    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': L},
        'grip': {'heightMm': L - 10.0},
        'graduations': None,
        'benchRest': {'rollDeg': -90.0, 'liftMm': T / 2, 'shiftMm': [0.0, -L / 2]},
        'restsOn': 'white-tile',
        'indicatorPad': {'stateKey': 'phPaperReading', 'objects': ['Strip_pad']},
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
