"""`ph-meter`: benchtop pH meter with a glass combination electrode on its arm (S19 titration pack, decided 2026-11-23, C23).

The case is Sper Scientific's benchtop pH meter 860031: 216 x 178 x 57 mm, and 254 x 203 x 229 mm with its electrode
arm (certifiedmtp.com's listing of part 860031). The electrode is Sensorex's pH1400, a glass-body, refillable,
single-junction combination electrode with a bulb: 12 mm across and 150 mm long, 112 mm of it glass body under a blue
top cap, with a ceramic wick junction, a refill hole under a rubber sleeve, a black coaxial cable 1 m long and a BNC
connector (Sensorex's "Glass Laboratory pH Electrodes" specification sheet). Drawn, not from a catalogue: the case's
slope, display, keys and plinth, the arm's rod, bar and clip, the cable's run, the bulb, the cap's width (the body's),
and the parts inside the glass. The case carries no maker's name or marking.

Modelled in its working pose, with its origin where the 250 mL flask seats it (`erlenmeyer-ph-probe-zone`, 10 mm
above the rim, erlenmeyer_flask_250ml.py): the electrode hangs from the arm's clip into the flask, its bulb about
3 mm above the floor, and the case stands on the bench beside the burette stand, 167 mm below the origin. That is
the bench when the flask stands on the stand's base (`ring-stand-burette-receiver`), where every titration technique
puts the flask before the electrode goes in; a flask standing on the bench would put the case 12 mm into it. The
electrode leans 4 degrees and stands off the flask's axis, so it clears both the neck and the burette's tip, 10 mm
inside the neck (asserted). It rests on the bench lifted by those 167 mm (`benchRest`), its footprint taking in the
case, the arm, the electrode and the cable.

The display face is blank glass: the viewer draws only what `simulator-readout` allows, the pH the simulator works
out when the reading is taken (src/studio3d/adapters/instrumentDisplay.ts). It never shows an invented reading.
"""
import math

from equipment._fits import BURETTE_STAND, ERLENMEYER_250 as E, RING_STAND as S, burette_outer_r
from labeq.geometry import (MM, Matrix, Vector, box_mesh, curve_tube_mesh, cut, cylinder_mesh, lathe, make_obj,
                            new_root, rounded, transform_mesh)

DEFINITION_ID = 'ph-meter'
THUMB_ELEVATION_DEG = 20

# The electrode (Sensorex pH1400), modelled upright in its own frame with the bulb's end at z = 0.
EL_R, EL_LEN, GLASS_LEN = 6.0, 150.0, 112.0
BULB_R, WALL = 4.6, 0.8                     # drawn
SLEEVE_Z, SLEEVE_R = (98.0, 108.0), 6.6     # the rubber sleeve over the refill hole (drawn)
WICK_Z = 14.0                               # the ceramic wick junction (drawn)
CABLE_R = 2.2                               # drawn

# Where it hangs. The origin is the flask's probe seat; the bench is below it with the flask on the stand's base.
PROBE_ABOVE_RIM = 10.0                      # erlenmeyer_flask_250ml.py: 'erlenmeyer-ph-probe-zone' at H + 10
SEAT_Z = E['height'] + PROBE_ABOVE_RIM      # the origin, in the flask's frame
BENCH = -(S['base_h'] + SEAT_Z)
TILT = math.radians(4.0)                    # the electrode's lean, its top away from the burette
X_RIM = -8.6                                # the electrode's axis at the rim, from the flask's axis
CLEAR = 0.25                                # the least gap kept to the neck and to the burette's tip

# The case (Sper Scientific 860031), beside the stand's base.
CASE_W, CASE_D, CASE_H = 216.0, 178.0, 57.0
CASE_FRONT_H, PLINTH, GAP = 30.0, 4.0, 12.0  # drawn: the front's height, the dark plinth, the gap to the stand's base
CASE_X = -(S['base_w'] / 2 + GAP + CASE_W / 2)
SLOPE = math.atan2(CASE_H - CASE_FRONT_H, CASE_D)
DISP_X, DISP_Y, DISP_W, DISP_H = CASE_X, 22.0, 104.0, 42.0
KEYS_Y = -58.0

# The arm (drawn): a rod standing on the case's right rear corner and a bar reaching to the clip.
ROD = Vector((CASE_X + CASE_W / 2 - 16.0, CASE_D / 2 - 24.0, 0.0))
ROD_R, ROD_TOP = 5.0, 6.0
ARM_Z = -4.0                                # the bar's middle, 6 mm above the flask's rim
CLIP_IN, CLIP_OUT, CLIP_H = EL_R + 0.1, 8.6, 8.0


def axis_x(z_flask):
    """The electrode axis's x at a height in the flask's frame."""
    return X_RIM - (z_flask - E['height']) * math.tan(TILT)


UP = Vector((-math.sin(TILT), 0.0, math.cos(TILT)))     # along the electrode, toward its top
TOP = Vector((axis_x(SEAT_Z), 0.0, 0.0))
BULB = TOP - EL_LEN * UP
ELECTRODE = Matrix.Translation(BULB * MM) @ Matrix.Rotation(-TILT, 4, 'Y')


def check_clearances():
    """The electrode clears the neck's glass and, where both are in the neck or above it, the burette's tip."""
    half = EL_R / math.cos(TILT)            # the electrode's half-width across a level cut
    tip_z = E['height'] - BURETTE_STAND['tip_into_neck']
    shoulder = E['height'] - E['neck_h']
    for i in range(0, 101):
        z = shoulder + (SEAT_Z - shoulder) * i / 100
        x = axis_x(z)
        if z <= E['height']:
            assert -x + half <= E['neck_id'] / 2 - CLEAR, f'the electrode touches the neck at {z:.1f} mm'
        if z >= tip_z:
            assert -x - half >= burette_outer_r(z - tip_z) + CLEAR, f'the electrode touches the burette at {z:.1f} mm'
    bulb_low = SEAT_Z + BULB.z - BULB_R * (1 - math.cos(TILT))
    assert bulb_low >= E['floor'] + 2.0, 'the bulb must stand clear of the floor'
    # the wider rubber sleeve stays below the neck
    assert SEAT_Z + BULB.z + SLEEVE_Z[1] * math.cos(TILT) + SLEEVE_R * math.sin(TILT) < shoulder, 'the sleeve meets the neck'


def on_electrode(me):
    transform_mesh(me, ELECTRODE)
    return me


def build_electrode(coll, M, root):
    arc = [(BULB_R * math.sin(a * math.pi / 16), BULB_R - BULB_R * math.cos(a * math.pi / 16)) for a in range(9)]
    r_in = BULB_R - 0.4
    arc_in = [(r_in * math.sin(a * math.pi / 16), BULB_R - r_in * math.cos(a * math.pi / 16)) for a in range(8, -1, -1)]
    # the glass runs on, a little narrower, into the cap, so no glass face lies on the cap's
    outer = arc + [(BULB_R, BULB_R + 1.5), (EL_R, BULB_R + 6.5), (EL_R, GLASS_LEN - 0.4), (EL_R - 0.3, GLASS_LEN - 0.4),
                   (EL_R - 0.3, GLASS_LEN + 4.0)]
    inner = [(EL_R - WALL, GLASS_LEN + 4.0), (EL_R - WALL, BULB_R + 7.0), (r_in, BULB_R + 2.0)] + arc_in
    make_obj('Electrode_glass', on_electrode(lathe(outer + inner, segs=48)), coll, M['Borosilicate glass'], root)
    # inside: the pH stem, closed at its foot, with its wire, and the Ag/AgCl reference wire beside it
    stem = lathe([(0.0, BULB_R + 0.5), (2.2, BULB_R + 2.5), (2.2, GLASS_LEN - 4.0), (1.7, GLASS_LEN - 4.0),
                  (1.7, BULB_R + 3.0), (0.0, BULB_R + 1.2)], segs=24)
    make_obj('Electrode_stem', on_electrode(stem), coll, M['Borosilicate glass'], root)
    for name, x, z0 in (('Electrode_ph_wire', 0.0, BULB_R + 2.0), ('Electrode_reference_wire', 3.6, 20.0)):
        make_obj(name, on_electrode(cylinder_mesh(name, 0.35, z0, GLASS_LEN - 1.0, x=x, segs=8)), coll,
                 M['Nichrome wire'], root)
    cap = lathe(rounded([(0.0, GLASS_LEN - 0.3), (EL_R, GLASS_LEN - 0.3), (EL_R, EL_LEN), (0.0, EL_LEN)],
                        [0, 0.3, 1.6, 0]), segs=48)
    make_obj('Electrode_cap', on_electrode(cap), coll, M['Blue PVC hose'], root)
    gland = cylinder_mesh('Electrode_gland', CABLE_R + 0.9, EL_LEN - 1.0, EL_LEN + 3.0, segs=16)
    make_obj('Electrode_gland', on_electrode(gland), coll, M['Black rubber'], root)
    sleeve = lathe(rounded([(EL_R - 0.2, SLEEVE_Z[0]), (SLEEVE_R, SLEEVE_Z[0]), (SLEEVE_R, SLEEVE_Z[1]),
                            (EL_R - 0.2, SLEEVE_Z[1])], [0, 0.5, 0.5, 0]), segs=48, closed=True)
    make_obj('Electrode_sleeve', on_electrode(sleeve), coll, M['Black rubber'], root)
    wick = cylinder_mesh('Electrode_wick', 0.6, EL_R - 1.0, EL_R + 0.15, segs=8)
    transform_mesh(wick, Matrix.Translation((0, 0, WICK_Z * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    make_obj('Electrode_wick', on_electrode(wick), coll, M['Pipe clay'], root)


def case_top(y):
    return BENCH + CASE_FRONT_H + (CASE_H - CASE_FRONT_H) * (y + CASE_D / 2) / CASE_D


def on_slope(me, x, y, lift):
    """Lay a mesh built flat about the origin (its underside at z = 0) on the sloped top at (x, y), `lift` mm off it."""
    n = Vector((0.0, -math.sin(SLOPE), math.cos(SLOPE)))
    at = Vector((x, y, case_top(y))) + n * lift
    transform_mesh(me, Matrix.Translation(at * MM) @ Matrix.Rotation(SLOPE, 4, 'X'))
    return me


def flat_box(name, sx, sy, sz, bevel):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=2)
    transform_mesh(me, Matrix.Translation((0, 0, sz / 2 * MM)))
    return me


def build_case(coll, M, root):
    light, dark = M['Instrument housing light grey'], M['Instrument housing dark grey']
    plinth = box_mesh('Meter_plinth', CASE_W - 12.0, CASE_D - 12.0, PLINTH + 1.0, bevel=1.5, segs=2)
    transform_mesh(plinth, Matrix.Translation((CASE_X * MM, 0, (BENCH + (PLINTH + 1.0) / 2) * MM)))
    make_obj('Meter_plinth', plinth, coll, dark, root, uv='box')
    body = box_mesh('Meter_case', CASE_W, CASE_D, CASE_H - PLINTH, bevel=4.0, segs=3)
    transform_mesh(body, Matrix.Translation((CASE_X * MM, 0, (BENCH + PLINTH + (CASE_H - PLINTH) / 2) * MM)))
    mid = BENCH + PLINTH + (CASE_H - PLINTH) / 2
    for v in body.vertices:
        z, y = v.co.z / MM, v.co.y / MM
        if z > mid:
            v.co.z = (z - (BENCH + CASE_H) + case_top(y)) * MM
    body.update()
    make_obj('Meter_case', body, coll, light, root, uv='box', sharp_deg=30)
    make_obj('Meter_display_bezel', on_slope(flat_box('bezel', DISP_W + 18.0, DISP_H + 18.0, 1.2, 0.5), DISP_X, DISP_Y, -0.2),
             coll, dark, root, uv='box')
    make_obj('Meter_display', on_slope(flat_box('display', DISP_W + 4.0, DISP_H + 4.0, 0.4, 0.0), DISP_X, DISP_Y, 1.0),
             coll, M['Display glass'], root, uv='box')
    make_obj('Meter_key_field', on_slope(flat_box('keys', 124.0, 22.0, 0.6, 0.2), CASE_X, KEYS_Y, -0.2), coll, dark, root,
             uv='box')
    for k in range(4):
        key = on_slope(flat_box(f'key_{k}', 24.0, 13.0, 2.2, 0.8), CASE_X - 45.0 + 30.0 * k, KEYS_Y, 0.3)
        make_obj(f'Meter_key_{k}', key, coll, M['Keypad membrane'], root, uv='box')
    return dark


def catmull_rom(points, per=6):
    """A smooth run through `points` (Vectors), `per` samples between each pair."""
    pts = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for s in range(per):
            t = s / per
            out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(points[-1])
    return out


def build_arm_and_cable(coll, M, root, dark):
    steel = M['Brushed stainless']
    foot_z = case_top(ROD.y)
    make_obj('Arm_foot', cylinder_mesh('Arm_foot', 11.0, foot_z - 2.0, foot_z + 6.0, x=ROD.x, y=ROD.y), coll, dark, root)
    make_obj('Arm_rod', cylinder_mesh('Arm_rod', ROD_R, foot_z, ROD_TOP, x=ROD.x, y=ROD.y), coll, steel, root)
    collar = box_mesh('Arm_collar', 17.0, 17.0, 14.0, bevel=1.5, segs=2)
    transform_mesh(collar, Matrix.Translation((ROD.x * MM, ROD.y * MM, ARM_Z * MM)))
    make_obj('Arm_collar', collar, coll, dark, root, uv='box')
    knob = cylinder_mesh('Arm_knob', 5.0, 8.0, 15.0, segs=24)
    transform_mesh(knob, Matrix.Translation((ROD.x * MM, ROD.y * MM, ARM_Z * MM)) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
    make_obj('Arm_knob', knob, coll, M['Black phenolic knob'], root)
    # the bar, level, from the clip to the collar
    clip_at = Vector((axis_x(SEAT_Z + ARM_Z), 0.0, ARM_Z))
    run = (ROD - clip_at).to_2d()
    start = CLIP_OUT - 1.0
    bar = box_mesh('Arm_bar', run.length - start, 9.0, 7.0, bevel=1.5, segs=2)
    mid = clip_at.to_2d() + run.normalized() * (start + (run.length - start) / 2)
    transform_mesh(bar, Matrix.Translation((mid.x * MM, mid.y * MM, ARM_Z * MM))
                   @ Matrix.Rotation(math.atan2(run.y, run.x), 4, 'Z'))
    make_obj('Arm_bar', bar, coll, dark, root, uv='box')
    # the clip round the electrode's cap, open toward the burette
    along = EL_LEN - (-ARM_Z) / math.cos(TILT)
    ring = cylinder_mesh('Arm_clip', CLIP_OUT, along - CLIP_H / 2, along + CLIP_H / 2, segs=40)
    hole = cylinder_mesh('hole', CLIP_IN, along - CLIP_H, along + CLIP_H, segs=40)
    mouth = box_mesh('mouth', 20.0, 2 * CLIP_OUT * math.sin(math.radians(68.0)), 2 * CLIP_H)
    transform_mesh(mouth, Matrix.Translation(((3.0 + 10.0) * MM, 0, along * MM)))
    make_obj('Arm_clip', on_electrode(cut(ring, [hole, mouth], 'Arm_clip')), coll, dark, root, uv='box')
    # the cable, from the cap's top over to the BNC plug on the case's back
    bnc = Vector((CASE_X + 65.0, CASE_D / 2, BENCH + 24.0))
    plug_len = 13.0
    path = [TOP + UP * 1.0, TOP + UP * 12.0, Vector((-16.0, 4.0, 30.0)), Vector((-32.0, 22.0, 42.0)),
            Vector((-58.0, 55.0, 42.0)), Vector((-84.0, 90.0, 26.0)), Vector((bnc.x + 16.0, 108.0, -10.0)),
            Vector((bnc.x + 6.0, 113.0, -70.0)), Vector((bnc.x + 2.0, 112.0, -118.0)),
            Vector((bnc.x, bnc.y + plug_len + 5.0, bnc.z + 1.5)), Vector((bnc.x, bnc.y + plug_len - 1.0, bnc.z))]
    cable = curve_tube_mesh('Electrode_cable', catmull_rom(path), CABLE_R, resolution=3)
    make_obj('Electrode_cable', cable, coll, M['Black rubber'], root)
    plug = cylinder_mesh('Meter_bnc_plug', 4.6, 0.0, plug_len, segs=24)
    transform_mesh(plug, Matrix.Translation(bnc * MM) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
    make_obj('Meter_bnc_plug', plug, coll, steel, root)
    socket = cylinder_mesh('Meter_bnc_socket', 7.0, -1.0, 1.5, segs=24)
    transform_mesh(socket, Matrix.Translation(bnc * MM) @ Matrix.Rotation(-math.pi / 2, 4, 'X'))
    make_obj('Meter_bnc_socket', socket, coll, dark, root)
    return path


def build(coll, M):
    check_clearances()
    root = new_root('pH_meter', coll)
    build_electrode(coll, M, root)
    dark = build_case(coll, M, root)
    path = build_arm_and_cable(coll, M, root, dark)
    # the cable stays clear of the burette above the electrode's top
    assert all(Vector((p.x, p.y)).length - CABLE_R >= burette_outer_r(1e9) + 3.0 for p in path[1:]), 'cable meets burette'
    lo = Vector((1e9, 1e9, 1e9))
    hi = -lo
    for ob in coll.objects:
        if ob.type == 'MESH':
            for v in ob.data.vertices:
                lo, hi = Vector(map(min, lo, v.co / MM)), Vector(map(max, hi, v.co / MM))
    assert abs(lo.z - BENCH) < 0.01, 'the case stands on the bench'
    centre = (lo + hi) / 2
    n = Vector((0.0, -math.sin(SLOPE), math.cos(SLOPE)))
    disp = Vector((DISP_X, DISP_Y, case_top(DISP_Y))) + n * 1.4
    registry = {
        'footprintMm': {'shape': 'rect', 'width': round(hi.x - lo.x, 1), 'depth': round(hi.y - lo.y, 1)},
        'grip': {'heightMm': round(CASE_H / 2, 1)},
        'graduations': None,
        'anchors': {},
        'displays': [{'id': 'main', 'policy': 'simulator-readout', 'centreMm': [round(c, 2) for c in disp],
                      'sizeMm': [DISP_W, DISP_H], 'normalMm': [0.0, round(n.y, 4), round(n.z, 4)]}],
        'states': {},
        # Rests on its case: lifted by the drop from the seat to the bench, and centred on its footprint.
        'benchRest': {'rollDeg': 0.0, 'liftMm': round(-BENCH, 2), 'shiftMm': [round(-centre.x, 2), round(-centre.y, 2)]},
    }
    return root, registry
