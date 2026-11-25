"""`melting-point-apparatus`: a Mel-Temp style melting point apparatus (S19 qualitative tests pack, 2026-11-25).

The common school and college block apparatus: a heated metal block in a tower, capillary tubes dropped into it
through holes in a chrome top plate, a magnifying eyepiece angled up on the tower's front to watch the samples,
and a base whose sloped front panel carries the temperature window, the heating dial and the power switch. About
170 mm wide, 230 mm deep and 213 mm tall, the size of a Mel-Temp; every size is drawn, not from a catalogue. It
carries no maker's name.

Too wide for a shelf tier either way round (over 160 mm both ways), so the shelf stands it at the side station
on its own, as the balance and the spectrophotometer are, with no ability to declare.

The temperature window is the one display (`teacher-prepared-reading`): blank glass on which the viewer draws only
the temperature the teacher prepared for the step that reads it. The model never shows a reading of its own.
"""
import math

import bmesh

from labeq.geometry import (MM, Matrix, Vector, bm_to_mesh, box_mesh, cut, cylinder_mesh, lathe, make_obj, new_root,
                            rounded, transform_mesh)

DEFINITION_ID = 'melting-point-apparatus'
THUMB_ELEVATION_DEG = 20

W, D = 170.0, 230.0
PLINTH = 4.0
FRONT_Z, BASE_Z = 45.0, 70.0          # the base's height at its front edge and behind the sloped panel
PANEL_D = 72.0                        # the sloped panel's depth
Y0 = -D / 2
SLOPE = math.atan2(BASE_Z - FRONT_Z, PANEL_D)
TOWER_W, TOWER_Y, TOWER_TOP = 112.0, (-22.0, 100.0), 210.0
PLATE_T = 3.0
EYE_Z, EYE_R, EYE_LEN, EYE_TILT = 162.0, 15.0, 30.0, math.radians(25.0)
HOLE_R = 1.1                          # the three capillary holes, across the plate near the tower's front
DISP_X, DISP_Y, DISP = -32.0, Y0 + PANEL_D / 2, (56.0, 22.0)
DIAL_X, SWITCH_X = 38.0, 66.0


def prism_x(name, yz, width, bevel):
    """A solid from a convex side profile (y, z points in mm), `width` across x, every edge softened by `bevel`."""
    bm = bmesh.new()
    left, right = ([bm.verts.new((sx * width / 2 * MM, y * MM, z * MM)) for y, z in yz] for sx in (-1, 1))
    bm.faces.new(left)
    bm.faces.new(right)
    n = len(yz)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((left[i], left[j], right[j], right[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel * MM, offset_type='OFFSET', profile_type='SUPERELLIPSE',
                    segments=3, profile=0.5, affect='EDGES', clamp_overlap=True)
    return bm_to_mesh(bm, name)


def panel_top(y):
    return FRONT_Z + (BASE_Z - FRONT_Z) * (y - Y0) / PANEL_D


def on_slope(me, x, y, lift):
    """Lay a mesh built flat about the origin (its underside at z = 0) on the sloped panel at (x, y), `lift` mm off it."""
    n = Vector((0.0, -math.sin(SLOPE), math.cos(SLOPE)))
    at = Vector((x, y, panel_top(y))) + n * lift
    transform_mesh(me, Matrix.Translation(at * MM) @ Matrix.Rotation(SLOPE, 4, 'X'))
    return me


def flat_box(name, sx, sy, sz, bevel):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=2)
    transform_mesh(me, Matrix.Translation((0, 0, sz / 2 * MM)))
    return me


def build(coll, M):
    root = new_root('Melting_point_apparatus', coll)
    light, dark = M['Instrument housing light grey'], M['Instrument housing dark grey']
    plinth = box_mesh('Apparatus_plinth', W - 10.0, D - 10.0, PLINTH + 1.0, bevel=1.5, segs=2)
    transform_mesh(plinth, Matrix.Translation((0, 0, (PLINTH + 1.0) / 2 * MM)))
    make_obj('Apparatus_plinth', plinth, coll, dark, root, uv='box')
    # the base: its sloped front panel and the flat deck behind it, one moulding
    base = prism_x('Apparatus_base', [(Y0, PLINTH), (D / 2, PLINTH), (D / 2, BASE_Z), (Y0 + PANEL_D, BASE_Z),
                                      (Y0, FRONT_Z)], W, 4.0)
    make_obj('Apparatus_base', base, coll, light, root, uv='box', sharp_deg=30)
    # the tower over the heating block, its top holed for the capillaries under the chrome plate
    ty0, ty1 = TOWER_Y
    tower = box_mesh('Apparatus_tower', TOWER_W, ty1 - ty0, TOWER_TOP - BASE_Z + 2.0, bevel=6.0, segs=3)
    transform_mesh(tower, Matrix.Translation((0, (ty0 + ty1) / 2 * MM, (BASE_Z - 2.0 + TOWER_TOP) / 2 * MM)))
    holes_x = (-6.0, 0.0, 6.0)
    tower = cut(tower, [cylinder_mesh('hole', HOLE_R, TOWER_TOP - 14.0, TOWER_TOP + 1.0, x=x, y=ty0 + 26.0, segs=12)
                        for x in holes_x], 'Apparatus_tower')
    make_obj('Apparatus_tower', tower, coll, light, root, uv='box', sharp_deg=30)
    plate = box_mesh('Apparatus_top_plate', TOWER_W - 16.0, ty1 - ty0 - 16.0, PLATE_T, bevel=0.8, segs=2)
    transform_mesh(plate, Matrix.Translation((0, (ty0 + ty1) / 2 * MM, (TOWER_TOP + PLATE_T / 2 - 0.4) * MM)))
    plate = cut(plate, [cylinder_mesh('hole', HOLE_R, TOWER_TOP - 2.0, TOWER_TOP + PLATE_T + 1.0, x=x, y=ty0 + 26.0,
                                      segs=12) for x in holes_x], 'Apparatus_top_plate')
    make_obj('Apparatus_top_plate', plate, coll, M['Cast clamp chrome'], root, uv='box')
    # the eyepiece: a black barrel angled up out of the tower's front, its lens at the end
    eye = Matrix.Translation((0, (ty0 + 10.0) * MM, EYE_Z * MM)) @ Matrix.Rotation(math.pi / 2 - EYE_TILT, 4, 'X')
    barrel = lathe(rounded([(EYE_R - 3.0, 0.0), (EYE_R, 0.0), (EYE_R, EYE_LEN + 6.0), (EYE_R - 2.5, EYE_LEN + 6.0),
                            (EYE_R - 2.5, EYE_LEN + 4.0)], [0, 0.6, 1.2, 0.4, 0]), segs=48)
    transform_mesh(barrel, eye)
    make_obj('Apparatus_eyepiece', barrel, coll, M['Black phenolic knob'], root)
    lens = lathe([(0.0, EYE_LEN + 3.6), (EYE_R - 2.4, EYE_LEN + 3.6), (EYE_R - 2.4, EYE_LEN + 4.6), (0.0, EYE_LEN + 5.2)],
                 segs=48)
    transform_mesh(lens, eye)
    make_obj('Apparatus_eyepiece_lens', lens, coll, M['Borosilicate glass thick'], root)
    # the sloped panel: the temperature window in its bezel, the heating dial and the power switch
    make_obj('Apparatus_window_bezel', on_slope(flat_box('bezel', DISP[0] + 10.0, DISP[1] + 10.0, 1.2, 0.5),
                                                DISP_X, DISP_Y, -0.2), coll, dark, root, uv='box')
    make_obj('Apparatus_window', on_slope(flat_box('window', DISP[0] + 2.0, DISP[1] + 2.0, 0.4, 0.0), DISP_X, DISP_Y, 1.0),
             coll, M['Display glass'], root, uv='box')
    dial = lathe(rounded([(0.0, 0.0), (13.0, 0.0), (12.0, 11.0), (0.0, 11.0)], [0, 0.4, 1.5, 0]), segs=40)
    make_obj('Apparatus_dial', on_slope(dial, DIAL_X, DISP_Y, -0.5), coll, M['Black phenolic knob'], root)
    mark = flat_box('mark', 1.4, 7.0, 0.4, 0.0)
    transform_mesh(mark, Matrix.Translation((0, 3.5 * MM, 11.0 * MM)))
    make_obj('Apparatus_dial_mark', on_slope(mark, DIAL_X, DISP_Y, -0.5), coll, M['White enamel print'], root, uv='box')
    make_obj('Apparatus_switch_bezel', on_slope(flat_box('switch_bezel', 14.0, 20.0, 1.0, 0.4), SWITCH_X, DISP_Y, -0.2),
             coll, dark, root, uv='box')
    rocker = flat_box('rocker', 10.0, 16.0, 3.2, 1.0)
    for v in rocker.vertices:                          # the rocker's face tilts, pressed in at one end
        if v.co.z > 1.6 * MM and v.co.y > 0:
            v.co.z -= 1.4 * MM
    rocker.update()
    make_obj('Apparatus_switch', on_slope(rocker, SWITCH_X, DISP_Y, 0.6), coll, M['Black phenolic knob'], root, uv='box')

    n = Vector((0.0, -math.sin(SLOPE), math.cos(SLOPE)))
    disp = Vector((DISP_X, DISP_Y, panel_top(DISP_Y))) + n * 1.4
    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': D},
        'grip': {'heightMm': round(BASE_Z / 2, 1)},
        'graduations': None,
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'teacher-prepared-reading', 'centreMm': [round(c, 2) for c in disp],
                      'sizeMm': list(DISP), 'normalMm': [0.0, round(n.y, 4), round(n.z, 4)]}],
        'states': {},
    }
    return root, registry
