"""`ph-paper`: a dispenser of wide-range pH test paper, its colour chart on the lid (S19 qualitative tests pack, 2026-11-25).

A white plastic box, 101 x 51 x 22 mm, holding a roll of yellow indicator paper whose end leaves a slot in the
front, as wide-range pH paper is sold. Its lid carries the colour chart: six swatches for pH 1, 3, 5, 7, 9 and 11
with their numbers, in the nearest colours the viewer draws (red to dark blue, the wide-range paper's run; the
viewer has no true red, so pH 1 takes the warm `Pencil eraser`). The sizes are drawn, not from a catalogue.

Beside the chart a small blank face is the one display (`teacher-prepared-reading`): the viewer draws on it only
the colour or pH the teacher prepared for the step that reads it. The model shows no result of its own.
"""
import math

from labeq.geometry import MM, Matrix, box_mesh, make_obj, new_root, transform_mesh
from labeq.markings import print_mesh

DEFINITION_ID = 'ph-paper'
THUMB_ELEVATION_DEG = 40

W, D, BODY_H, LID_H = 100.0, 50.0, 16.0, 6.0
TOP = BODY_H + LID_H
SWATCH, GAP, ROW_X, ROW_Y = 7.0, 1.6, -44.0, 5.0
CHART = (('1', 'Pencil eraser'), ('3', 'Pencil cedar'), ('5', 'Pencil lacquer yellow'), ('7', 'Pipette pump green'),
         ('9', 'Blue PVC hose'), ('11', 'Blue print ink'))
FACE_X, FACE = 30.0, (24.0, 14.0)
PAPER_W, PAPER_OUT = 8.0, 6.0


def block(name, sx, sy, z0, z1, bevel, x=0.0, y=0.0, segs=2):
    me = box_mesh(name, sx, sy, z1 - z0, bevel=bevel, segs=segs)
    transform_mesh(me, Matrix.Translation((x * MM, y * MM, (z0 + z1) / 2 * MM)))
    return me


def flat_print(name, pieces, z):
    """A print laid out in the XZ plane, laid flat on a top face at height z, reading from the front."""
    me = print_mesh(name, pieces)
    transform_mesh(me, Matrix.Translation((0, 0, z * MM)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
    return me


def build(coll, M):
    root = new_root('pH_paper_dispenser', coll)
    white, dark = M['Polypropylene rack white'], M['Instrument housing dark grey']
    make_obj('Dispenser_body', block('Dispenser_body', W, D, 0.0, BODY_H + 0.5, 2.5, segs=3), coll, white, root, uv='box')
    make_obj('Dispenser_lid', block('Dispenser_lid', W + 1.0, D + 1.0, BODY_H, TOP, 2.0, segs=3), coll, white, root,
             uv='box')
    # the slot in the front and the paper's end coming out of it
    make_obj('Dispenser_slot', block('Dispenser_slot', PAPER_W + 3.0, 0.6, 7.0, 9.0, 0.2, y=-D / 2 - 0.1), coll, dark,
             root, uv='box')
    make_obj('Dispenser_paper', block('Dispenser_paper', PAPER_W, PAPER_OUT + 1.0, 7.85, 8.15, 0.0,
                                      y=-D / 2 - PAPER_OUT / 2 + 0.3), coll, M['Pencil lacquer yellow'], root, uv='box')
    # the colour chart: six swatches and their numbers
    numbers = []
    for k, (label, mat) in enumerate(CHART):
        x = ROW_X + SWATCH / 2 + k * (SWATCH + GAP)
        make_obj(f'Chart_swatch_{label}', block(f'Chart_swatch_{label}', SWATCH, SWATCH, TOP - 0.1, TOP + 0.2, 0.0,
                                                 x=x, y=ROW_Y), coll, M[mat], root, uv='box')
        numbers.append(('text', label, 3.0, x, 0.0, 'CENTER'))
    chart_numbers = flat_print('Chart_numbers', numbers, TOP + 0.05)
    transform_mesh(chart_numbers, Matrix.Translation((0, (ROW_Y - SWATCH / 2 - 3.5) * MM, 0)))
    make_obj('Chart_numbers', chart_numbers, coll, M['Black print ink'], root, sharp_deg=0)
    make_obj('Chart_ph', flat_print('Chart_ph', [('text', 'pH', 3.0, ROW_X + 1.5, 0.0, 'LEFT')], TOP + 0.05), coll,
             M['Black print ink'], root, sharp_deg=0, loc=(0.0, ROW_Y + SWATCH / 2 + 4.0, 0.0))
    # the small blank face beside the chart
    make_obj('Dispenser_face_bezel', block('Dispenser_face_bezel', FACE[0] + 3.0, FACE[1] + 3.0, TOP - 0.1, TOP + 0.5, 0.25,
                                           x=FACE_X), coll, dark, root, uv='box')
    make_obj('Dispenser_face', block('Dispenser_face', FACE[0], FACE[1], TOP + 0.5, TOP + 0.7, 0.0, x=FACE_X), coll,
             M['Display glass'], root, uv='box')

    registry = {
        'footprintMm': {'shape': 'rect', 'width': W + 1.0, 'depth': D + 1.0},
        'grip': {'heightMm': TOP / 2},
        'graduations': None,
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'teacher-prepared-reading', 'centreMm': [FACE_X, 0.0, TOP + 0.7],
                      'sizeMm': list(FACE), 'normalMm': [0.0, 0.0, 1.0]}],
        'states': {},
    }
    return root, registry
