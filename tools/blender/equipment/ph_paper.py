"""`ph-paper`: a dispenser of wide-range pH test paper, its colour chart on the lid (S19 qualitative tests pack, 2026-11-25;
the chart remade 2026-12-25).

A white plastic box, 101 x 51 x 22 mm, holding a roll of yellow indicator paper whose end leaves a slot in the
front, as wide-range pH paper is sold. Its lid carries the colour chart the paper is read against: a swatch for each
whole pH from 0 to 14 with its number, each in its band's shade from the repository's universal indicator chart
(`UNIVERSAL_INDICATOR_BANDS` in `src/domain/universalIndicator.ts`, its sources in
`planning/2026-09-23_lab-studio-3d/plan/designs/gap-ph-paper-atom.md`). It is the chart the 3D step card shows and a
dipped strip takes its colour from, laid out as the step card lays it out. The chart is a printed fact of the
dispenser, as a maker prints its own chart on the box, not contents. Until 2026-12-25 the lid had six swatches for
pH 1, 3, 5, 7, 9 and 11 in the nearest colours the viewer's materials had, which showed pH 9 blue, not blue-green
(the verifiers' C4). The sizes are drawn, not from a catalogue.

Beside the chart a small blank face is the one display (`teacher-prepared-reading`): the viewer draws on it only
the colour or pH the teacher prepared for the step that reads it. The model shows no result of its own.
"""
import math

import bmesh
import bpy

from labeq.geometry import MM, Matrix, bm_to_mesh, box_mesh, make_obj, new_root, transform_mesh
from labeq.markings import print_mesh
from labeq.materials import chart_swatch

DEFINITION_ID = 'ph-paper'
THUMB_ELEVATION_DEG = 40

W, D, BODY_H, LID_H = 100.0, 50.0, 16.0, 6.0
TOP = BODY_H + LID_H
# The chart's bands, copied from `UNIVERSAL_INDICATOR_BANDS` (src/domain/universalIndicator.ts): each band's lowest
# and highest whole pH, its colour's name and its sRGB shade. src/studio3d/__tests__/phPaperLid.test.ts checks that
# they match that chart, and that the packed model's swatches carry them.
BANDS = (
    (0, 2, 'red', '#cd1e33'),
    (3, 4, 'orange', '#ec740c'),
    (5, 6, 'yellow', '#f4c40c'),
    (7, 7, 'green', '#4fa92b'),
    (8, 9, 'blue-green', '#3c7f61'),
    (10, 12, 'blue', '#295497'),
    (13, 14, 'purple', '#663e76'),
)
# 15 swatches, 3.6 mm wide on a 4 mm pitch, from 4.5 mm inside the lid's left edge to 2.9 mm short of the face's bezel
SWATCH_W, SWATCH_H, PITCH, ROW_X, ROW_Y, NUMBER_MM = 3.6, 8.0, 4.0, -46.0, 5.0, 2.2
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
    # the colour chart: a swatch for each whole pH from 0 to 14 in its band's shade, and its number below it; a band's
    # swatches are one mesh in its one material, so the chart costs a draw per band, not per pH
    numbers = []
    for low, high, colour, shade in BANDS:
        bm = bmesh.new()
        for ph in range(low, high + 1):
            x = ROW_X + SWATCH_W / 2 + ph * PITCH
            swatch = block(f'Chart_swatch_{ph}', SWATCH_W, SWATCH_H, TOP - 0.1, TOP + 0.2, 0.0, x=x, y=ROW_Y)
            bm.from_mesh(swatch)
            bpy.data.meshes.remove(swatch)
            numbers.append(('text', str(ph), NUMBER_MM, x, 0.0, 'CENTER'))
        name = f'Chart_band_{low}_{high}'
        make_obj(name, bm_to_mesh(bm, name), coll, chart_swatch(f'pH chart {colour}', shade), root, uv='box')
    chart_numbers = flat_print('Chart_numbers', numbers, TOP + 0.05)
    transform_mesh(chart_numbers, Matrix.Translation((0, (ROW_Y - SWATCH_H / 2 - 2.6) * MM, 0)))
    make_obj('Chart_numbers', chart_numbers, coll, M['Black print ink'], root, sharp_deg=0)
    make_obj('Chart_ph', flat_print('Chart_ph', [('text', 'pH', 3.0, ROW_X, 0.0, 'LEFT')], TOP + 0.05), coll,
             M['Black print ink'], root, sharp_deg=0, loc=(0.0, ROW_Y + SWATCH_H / 2 + 3.0, 0.0))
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
