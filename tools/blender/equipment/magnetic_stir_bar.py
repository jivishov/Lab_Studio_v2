"""`magnetic-stir-bar`: a PTFE-coated magnetic stir bar with a pivot ring, 25 by 8 mm (S23-models-1, 2026-12-14).

The common 1 inch by 5/16 inch stir bar of school calorimetry: a magnet sealed in white PTFE, round in section with
rounded ends, and a raised pivot ring round its middle so it spins on a point rather than dragging its length on
the cup's floor. The sizes are the common catalogue size (25.4 mm long, 7.9 mm across); the ring's height and width
are drawn. PTFE is matte white, so it takes the viewer's white moulded plastic (`Polypropylene rack white`).

It lies on the bench along the bench's width, its origin at the centre of its footprint, and drops into a cup's
stir bar place (`polystyrene-cup-stir-bar-zone`, `hand-warmer-stir-bar-well`) the same way up.
"""
import math

from labeq.geometry import MM, Matrix, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'magnetic-stir-bar'
THUMB_ELEVATION_DEG = 30

L, D = 25.4, 7.9            # length and diameter
RING_R, RING_W = 0.35, 3.0  # the pivot ring's rise over the bar and its width
R = D / 2


def build(coll, M):
    root = new_root('Magnetic_stir_bar_25mm', coll)
    half = L / 2
    # the bar drawn along z, ends domed, the pivot ring proud of the middle; then laid along x
    prof = rounded([(0.0, -half), (R, -half), (R, -RING_W / 2 - 0.3), (R + RING_R, -RING_W / 2), (R + RING_R, RING_W / 2),
                    (R, RING_W / 2 + 0.3), (R, half), (0.0, half)],
                   [0, 2.6, 0.2, 0.25, 0.25, 0.2, 2.6, 0])
    bar = lathe(prof, segs=48)
    transform_mesh(bar, Matrix.Translation((0, 0, (R + RING_R) * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    make_obj('Stir_bar', bar, coll, M['Polypropylene rack white'], root)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': L, 'depth': D + 2 * RING_R},
        'grip': {'heightMm': R},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
