"""`burette-50ml`: 50 mL borosilicate burette with a straight glass stopcock (S19 titration pack, decided 2026-11-23, C23).

Its measurements are DURAN's 50 mL class AS burette with straight stopcock and glass key: 750 mm tall, a line
every 0.1 mL, tolerance +/-0.05 mL (Buch & Holm item 7022044), with a scale about 500 mm long (Hirschmann's DURAN
50:0.1 mL class AS burette, part 9.270 163). A 500 mm scale for 50 mL makes the bore 100 mm^2, 11.28 mm across. The
catalogues give neither wall, stopcock nor tip: the 1.3 mm wall is the 25 mL cylinder's (_fits.CYLINDER_25), and the
stopcock, the stem below it and the tip are drawn to look like the real part, as are the 60 mm above the 0 line
and the stem below the 50 line. The catalogue's 0.05 mL precision is the reading resolution, between the lines, as
the 2D burette's scale says (src/player/BuretteReadout.tsx); the lines are 0.1 mL apart, which the model check allows
by name (READ_BETWEEN_LINES, decided 2026-11-23, C24).

Modelled upright with its origin at the tip, as the pipettes are, so the burette clamp's seat places its tip; it lies
flat on the bench at rest (`benchRest`), resting on its stopcock's handle. The 0 line is at the top of the scale and
the numbers rise downward. The runtime's reading is 50 mL less what the burette holds (titrationProcedure.ts), so the
fill profile starts at the 50 line: there the burette holds nothing, and at the 0 line it holds 50 mL. Below the
50 line the stem and tip are drawn as glass alone. The filling funnel's cone rests on the rim where its outer radius
equals the bore (`burette-funnel-seat`), its stem tip above the 0 line. The stopcock is drawn closed, its handle
across the tube.
"""
import math

from equipment._fits import BURETTE_50, FUNNEL, burette_radii, funnel_rim_contact_z
from equipment._scales import check_capacity, graduation_scale
from labeq.geometry import FRONT, MM, Matrix, box_mesh, lathe, level_for_volume_mm, make_obj, new_root, rounded, \
    set_material_index, transform_mesh
from labeq.markings import markings

DEFINITION_ID = 'burette-50ml'
THUMB_ELEVATION_DEG = 10

HEIGHT, SCALE_MM, CAPACITY_ML = BURETTE_50['height'], BURETTE_50['scale'], BURETTE_50['capacity_ml']
R_IN, R_OUT = burette_radii()
ZERO_Z = HEIGHT - 60.0              # the 0 line
FIFTY_Z = ZERO_Z - SCALE_MM         # the 50 line
STEM_R, TIP_OUT, TIP_TAPER = BURETTE_50['stem_r'], BURETTE_50['tip_r'], BURETTE_50['tip_taper']
STEM_IN, TIP_IN = 1.4, 0.6
STEM_TOP, SHOULDER = 140.0, 158.0
COCK_Z, COCK_R, COCK_HALF = 105.0, 8.0, 22.0
HANDLE_HALF_SPAN = 13.0             # the handle across the tube, closed


def stopcock(coll, M, root):
    """The straight stopcock: a glass barrel across the stem, its key's handle at one end and a retaining nut at the
    other, all borosilicate. Its axis is the model's x axis at the stopcock's height."""
    to_x = Matrix.Translation((0, 0, COCK_Z * MM)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    barrel = lathe(rounded([(0.0, -COCK_HALF), (COCK_R - 1.5, -COCK_HALF), (COCK_R, -COCK_HALF + 4.0),
                            (COCK_R, COCK_HALF - 4.0), (COCK_R - 1.0, COCK_HALF), (0.0, COCK_HALF)],
                           [0, 0.8, 1.5, 1.5, 0.8, 0]), segs=48)
    transform_mesh(barrel, to_x)
    make_obj('Stopcock_barrel', barrel, coll, M['Borosilicate glass thick'], root)
    key_end = lathe(rounded([(0.0, COCK_HALF), (3.0, COCK_HALF), (3.0, COCK_HALF + 6.0), (0.0, COCK_HALF + 6.0)],
                            [0, 0.5, 0.8, 0]), segs=24)
    transform_mesh(key_end, to_x)
    make_obj('Stopcock_key_stem', key_end, coll, M['Borosilicate glass thick'], root)
    handle = box_mesh('Stopcock_handle', 3.0, HANDLE_HALF_SPAN * 2, 9.0, bevel=1.0, segs=2)
    transform_mesh(handle, Matrix.Translation(((COCK_HALF + 7.5) * MM, 0, COCK_Z * MM)))
    make_obj('Stopcock_handle', handle, coll, M['Borosilicate glass thick'], root, uv='box')
    nut = lathe(rounded([(0.0, -COCK_HALF - 5.0), (4.5, -COCK_HALF - 5.0), (4.5, -COCK_HALF), (0.0, -COCK_HALF)],
                        [0, 0.8, 0.5, 0]), segs=24)
    transform_mesh(nut, to_x)
    make_obj('Stopcock_nut', nut, coll, M['Borosilicate glass thick'], root)


def build(coll, M):
    root = new_root('Burette_50mL', coll)
    outer = [(TIP_IN, 0.0), (TIP_OUT, 0.2), (STEM_R, TIP_TAPER), (STEM_R, STEM_TOP), (R_OUT, SHOULDER),
             (R_OUT, HEIGHT - 0.6), (R_OUT - 0.3, HEIGHT)]
    inner = [(R_IN, HEIGHT), (R_IN, SHOULDER + 1.5), (STEM_IN, STEM_TOP + 3.0), (STEM_IN, TIP_TAPER + 1.0),
             (TIP_IN, 0.6)]
    glass = lathe(rounded(outer + inner, [0, 0.1, 4.0, 6.0, 6.0, 0.3, 0, 0, 6.0, 6.0, 4.0, 0]), segs=48)
    set_material_index(glass, lambda x, y, z: z > HEIGHT - 1.0 or z < 1.0)
    make_obj('Burette_glass', glass, coll, [M['Borosilicate glass'], M['Borosilicate glass thick']], root)
    stopcock(coll, M, root)

    fill = [[round(R_IN, 4), round(FIFTY_Z, 2)], [round(R_IN, 4), HEIGHT - 1.0]]
    check_capacity(fill, CAPACITY_ML)
    # each line where the burette holds what is left after that much has been delivered: 0 at the top, 50 at the foot
    pieces = graduation_scale(fill, range(0, CAPACITY_ML * 10 + 1), lambda tenth: CAPACITY_ML - tenth / 10,
                              lambda tenth: str(tenth // 10), 10, 5, ((4.2, 0.15, 10), (3.0, 0.12, 6), (1.9, 0.1, 4)),
                              2.6, 5.2)
    pieces.append(('text', f'{CAPACITY_ML} mL', 3.2, 0.0, ZERO_Z + 22.0, 'CENTER'))
    markings('Burette_graduations', pieces, lambda z: R_OUT, FRONT, 0.05, coll, M['Blue print ink'], root)
    assert abs(level_for_volume_mm(fill, CAPACITY_ML) - ZERO_Z) < 0.01, 'the 0 line must be where the burette holds 50 mL'

    funnel_tip_z = HEIGHT - funnel_rim_contact_z(FUNNEL, bore_r=R_IN)
    assert funnel_tip_z > ZERO_Z, 'a seated filling funnel must stop above the 0 line'
    registry = {
        'footprintMm': {'shape': 'rect', 'width': round((COCK_HALF + 9.0) * 2, 1), 'depth': HEIGHT},
        # Held by the tube, about halfway up the scale.
        'grip': {'heightMm': round((ZERO_Z + FIFTY_Z) / 2, 1)},
        'fill': {'innerProfileMm': fill, 'capacityMl': CAPACITY_ML, 'meniscus': 'concave'},
        'graduations': {'unit': 'mL', 'minor': 0.1, 'major': 1, 'maxMl': CAPACITY_ML, 'direction': 'delivered-from-top'},
        # Liquid leaves through the stopcock at the tip, straight down, while the burette stays in its clamp: the
        # receiver is brought under the tip, as for the separatory funnel (2026-12-13). The burette is never tipped.
        'pour': {'lipMm': [0.0, 0.0, 0.0], 'tiltDeg': 0.0, 'style': 'stopcock'},
        'benchRest': {'rollDeg': -90.0, 'liftMm': HANDLE_HALF_SPAN, 'shiftMm': [0.0, -HEIGHT / 2]},
        'anchors': {'burette-funnel-seat': {'positionMm': [0.0, 0.0, round(funnel_tip_z, 2)]}},
        'displays': [],
        'states': {},
    }
    return root, registry
