"""`magnet`: a school bar magnet, its two halves painted for their poles (S19 qualitative tests pack, 2026-11-25).

A steel bar 150 x 22 x 10 mm, the long school bar magnet, lying flat along the bench's width: the north half
painted in the warm pole colour, the south half in blue, each pole lettered in white near its end. The sizes are
drawn, not from a catalogue. The viewer has no true red paint, so the north half takes the nearest warm colour it
draws (`Pencil eraser`); a red would need a new viewer material.

A small blank face on the top of the south half is the one display (`teacher-prepared-reading`): the viewer draws
on it only the observation the teacher prepared for the step that reads it (such as "Attracted"). The magnet
itself shows nothing.
"""
import math

from labeq.geometry import MM, Matrix, box_mesh, make_obj, new_root, transform_mesh
from labeq.markings import print_mesh

DEFINITION_ID = 'magnet'
THUMB_ELEVATION_DEG = 30

L, W, T = 150.0, 22.0, 10.0
LETTER, LETTER_X = 9.0, 62.0
FACE_X, FACE = 33.0, (30.0, 12.0)   # the display's centre along the bar and its size


def flat(name, sx, sy, sz, x, z0, bevel, segs=2):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=segs)
    transform_mesh(me, Matrix.Translation((x * MM, 0, (z0 + sz / 2) * MM)))
    return me


def build(coll, M):
    root = new_root('Bar_magnet', coll)
    # the two painted halves, meeting at the middle where the paint changes
    make_obj('Magnet_north', flat('Magnet_north', L / 2, W, T, -L / 4, 0.0, 1.2, segs=3), coll, M['Pencil eraser'], root,
             uv='box')
    make_obj('Magnet_south', flat('Magnet_south', L / 2, W, T, L / 4, 0.0, 1.2, segs=3), coll, M['Blue PVC hose'], root,
             uv='box')
    # the pole letters, printed flat on the top, reading from the front
    for body, x in (('N', -LETTER_X), ('S', LETTER_X)):
        me = print_mesh(f'Magnet_letter_{body}', [('text', body, LETTER, 0.0, 0.0, 'CENTER')])
        transform_mesh(me, Matrix.Translation((x * MM, 0, (T + 0.05) * MM)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
        make_obj(f'Magnet_letter_{body}', me, coll, M['White enamel print'], root, sharp_deg=0)
    # the small face: a thin dark plate on the top with its glass
    make_obj('Magnet_face_bezel', flat('Magnet_face_bezel', FACE[0] + 3.0, FACE[1] + 3.0, 0.6, FACE_X, T - 0.1, 0.25),
             coll, M['Instrument housing dark grey'], root, uv='box')
    make_obj('Magnet_face', flat('Magnet_face', FACE[0], FACE[1], 0.2, FACE_X, T + 0.5, 0.0), coll, M['Display glass'],
             root, uv='box')

    registry = {
        'footprintMm': {'shape': 'rect', 'width': L, 'depth': W},
        'grip': {'heightMm': T / 2},
        'graduations': None,
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'teacher-prepared-reading', 'centreMm': [FACE_X, 0.0, T + 0.7],
                      'sizeMm': list(FACE), 'normalMm': [0.0, 0.0, 1.0]}],
        'states': {},
    }
    return root, registry
