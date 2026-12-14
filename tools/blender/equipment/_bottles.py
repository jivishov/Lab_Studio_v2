"""Parametric borosilicate laboratory bottle with a threaded GL neck, shown uncapped.

Used by reagent-bottle (wide neck, 250 mL), sample-bottle (125 mL) and sample-bottle-1l (1000 mL):
the same real object at three sizes (plan §6.1, "parametric where only sizes differ"). Since S19
(2026-11-25) also by reagent-bottle-1l (wide neck, 1000 mL), naoh-bottle (the shape in polyethylene)
and dropper-bottle (a 30 mL glass bottle under a dropper cap).
`write_name` writes the reagent's name on the bottles whose definition always holds one reagent (S23-models-1).

Bottles are shown open. The runtime has no closure state for these definitions, and their
Pack 1 roles (a pour source, or the solid poured in dissolve) need an open mouth, so a cap would
show a state the runtime does not have. Only the capacity is printed: the same definitions hold
different reagents in different techniques, so a contents label would be false for some.
"""
from equipment._scales import check_capacity  # noqa: F401  (the bottle modules import it from here)
from labeq.geometry import FRONT, helix_thread_mesh, lathe, make_obj, new_root, rounded, set_material_index
from labeq.markings import markings


def build_lab_bottle(coll, M, spec):
    """spec: name, R (body radius), H (body height to shoulder start), shoulder (height of the
    shoulder), neck_r (outer), neck_h, wall, floor, capacity_ml, print.

    Optional, for the same shape in another material or dress (S19, 2026-11-25): `materials`, the body's
    material names (glass and its thick rims by default; one name for a plastic bottle, whose rims are not
    set apart), the last of which the thread takes; `body_suffix` (default '_glass'); `thread` (False where
    a cap hides it); `print` None for no print, and `print_material`; `spot` False for no writing spot."""
    R, H, sh, nr, nh = spec['R'], spec['H'], spec['shoulder'], spec['neck_r'], spec['neck_h']
    t, fl = spec['wall'], spec['floor']
    top = H + sh + nh
    root = new_root(spec['name'], coll)
    # outer wall up, fire-polished lip, inner wall down
    pts = [(0, 0.4), (R - 4, 0), (R, 2.5), (R, H), (nr, H + sh), (nr, top - 1.2), (nr - 0.4, top),
           (nr - t + 0.2, top), (nr - t, top - 1.0), (nr - t, H + sh + 0.8), (R - t, H + 1.2),
           (R - t, fl + 2.0), (R - t - 3.0, fl), (0, fl)]
    rad = [0, 2.5, 3.0, spec.get('shoulder_fillet', 10.0), 4.0, 0.6, 0.5, 0.5, 0.6, 3.5,
           spec.get('shoulder_fillet', 10.0) - 1.5, 2.5, 2.0, 0]
    glass = lathe(rounded(pts, rad), segs=spec.get('segs', 160))
    body_materials = spec.get('materials', ('Borosilicate glass', 'Borosilicate glass thick'))
    if len(body_materials) > 1:
        set_material_index(glass, lambda x, y, z: z > top - 1.5 or z < fl + 0.3)
    make_obj(spec['name'] + spec.get('body_suffix', '_glass'), glass, coll, [M[m] for m in body_materials], root)
    # GL thread: one moulded helix of two turns, faded in and out at its ends, rising `thread_pitch` a
    # turn to 3 mm below the lip (the span the three stacked rings it replaced covered, clear of the shoulder)
    if spec.get('thread', True):
        turns = spec.get('thread_turns', 2)
        pitch = spec.get('thread_pitch', 4.0)
        thread = helix_thread_mesh(spec['name'] + '_thread', nr, 1.1, top - 3.0 - turns * pitch, pitch, turns, 2.0)
        make_obj(spec['name'] + '_thread', thread, coll, M[body_materials[-1]], root)
    # capacity print and a frosted writing spot, in white enamel as on real bottles
    body_r = lambda z: R
    if spec['print']:
        markings(spec['name'] + '_print', [('text', spec['print'], spec.get('print_size', 5.0), 0.0, H * 0.72, 'CENTER')],
                 body_r, FRONT, 0.1, coll, M[spec.get('print_material', 'White enamel print')], root)
    if spec.get('spot', True):
        markings(spec['name'] + '_spot', [('rect', -R * 0.28, R * 0.28, H * 0.3, H * 0.52, 20)],
                 body_r, FRONT, 0.08, coll, M['Frosted marking spot'], root)

    inner = [[0.0, fl], [R - t - 3.0, fl], [R - t, fl + 2.0], [R - t, H + 1.2], [nr - t, H + sh + 0.8], [nr - t, top]]
    lip = [-(nr - 0.2), 0.0, top]
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': R},
        'grip': {'heightMm': round(H * 0.55, 1)},
        'pour': {'lipMm': lip, 'tiltDeg': spec.get('pour_tilt', 105.0), 'style': 'pour'},
        'fill': {'innerProfileMm': inner, 'capacityMl': spec['capacity_ml'], 'meniscus': 'concave'},
        'graduations': None,
        'solidRest': {'centreMm': [0.0, 0.0, fl], 'radiusMm': round((R - t) * 0.8, 1)},
        'anchors': {},
        'displays': [],
        'states': {'closure': 'open'},
    }
    return root, registry, inner


def write_name(name, spec, lines, size, coll, M, root, offset=0.12):
    """A stock bottle's reagent name in blue, as a teacher labels it, for a definition that always holds that reagent:
    `lines` of (text, height as a fraction of the body's height H), each centred on the front (S23-models-1,
    2026-12-14, shared by the stock bottles that write their name)."""
    markings(name, [('text', text, size, 0.0, spec['H'] * frac, 'CENTER') for text, frac in lines],
             lambda z: spec['R'], FRONT, offset, coll, M['Blue print ink'], root)
