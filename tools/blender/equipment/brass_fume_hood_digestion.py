"""`brass-fume-hood-digestion`: a benchtop fume hood with the brass digestion beaker in it, covered by a watch glass
(S23-models-1, 2026-12-14).

The brass lab dissolves its brass in nitric acid in the fume hood, the beaker covered by a watch glass, and the 2D
lab draws this definition as that scene: a hood, its glass sash raised, and a covered beaker on its work surface. It
is drawn here after a compact two-foot benchtop fume hood: a light grey steel cabinet 610 mm wide, 560 mm deep and
900 mm tall, a white liner, a black epoxy work surface with a rounded steel sill at its front, a back baffle with
three slots, a glass sash raised to a 300 mm opening under the front panel, and a 200 mm exhaust collar on top. The
hood's sizes are drawn, not from a catalogue.

On its work surface stands `beaker-250ml`'s 250 mL beaker (`_beakers.py`) with `watch-glass`'s 100 mm watch glass
(`_watch_glass.py`) resting in its mouth. Both are empty: the brass, the acid, the solution and its fumes are
runtime state, and this definition holds none (the catalogue gives it no capacity), so nothing is drawn in them.
No hazard sign or contents label is printed. It stands at the side of the bench, at the back; its origin is the
centre of its footprint.
"""
import math

from equipment._beakers import BEAKERS, bore, build_beaker
from equipment._watch_glass import RS, build_watch_glass
from labeq.geometry import MM, Matrix, box_mesh, cylinder_mesh, lathe, make_obj, new_root, rounded, transform_mesh

DEFINITION_ID = 'brass-fume-hood-digestion'
THUMB_ELEVATION_DEG = 15

W, D, H = 610.0, 560.0, 900.0     # outside
SIDE, BACK, TOP = 45.0, 40.0, 70.0  # wall thicknesses (double-skinned steel)
DECK = 30.0                       # the work surface's top above the bench
FASCIA = 220.0                    # the front panel above the opening
OPENING = 300.0                   # the sash's lower edge above the work surface
COLLAR_R, COLLAR_H = 100.0, 80.0
BEAKER_Y = 30.0                   # the beaker's centre, a little behind the middle of the work surface


def box(name, sx, sy, sz, centre, mat, coll, root, bevel=2.0):
    me = box_mesh(name, sx, sy, sz, bevel=bevel, segs=2)
    transform_mesh(me, Matrix.Translation([c * MM for c in centre]))
    return make_obj(name, me, coll, mat, root, uv='box')


def build(coll, M):
    root = new_root('Fume_hood_benchtop', coll)
    steel, liner = M['Instrument housing light grey'], M['Polypropylene rack white']
    front, back = -D / 2, D / 2
    inner_w = W - 2 * SIDE
    for side in (-1, 1):
        box(f'Side_{"left" if side < 0 else "right"}', SIDE, D, H, (side * (W - SIDE) / 2, 0.0, H / 2), steel, coll, root)
        box(f'Liner_{"left" if side < 0 else "right"}', 2.0, D - BACK - 20.0, H - TOP - DECK,
            (side * (inner_w / 2 - 1.0), -BACK / 2 + 10.0, DECK + (H - TOP - DECK) / 2), liner, coll, root, bevel=0.3)
    box('Back', inner_w, BACK, H, (0.0, back - BACK / 2, H / 2), steel, coll, root)
    box('Top', inner_w, D, TOP, (0.0, 0.0, H - TOP / 2), steel, coll, root)
    box('Front_fascia', inner_w, 30.0, FASCIA, (0.0, front + 15.0, H - FASCIA / 2), steel, coll, root)
    # the back baffle: a white liner panel with three dark exhaust slots
    baffle_y = back - BACK - 30.0
    box('Baffle', inner_w - 4.0, 3.0, H - TOP - DECK, (0.0, baffle_y, DECK + (H - TOP - DECK) / 2), liner, coll, root,
        bevel=0.5)
    for k, z in enumerate((DECK + 60.0, DECK + 330.0, H - TOP - 60.0)):
        box(f'Baffle_slot_{k + 1}', inner_w - 120.0, 1.0, 14.0, (0.0, baffle_y - 1.6, z), M['Black powder coat'], coll,
            root, bevel=0.2)
    # the work surface, a shallow dished epoxy top, and the rounded steel sill along its front
    box('Work_surface', inner_w, D - BACK, DECK, (0.0, -BACK / 2, DECK / 2), M['Black epoxy resin'], coll, root, bevel=3.0)
    sill = lathe(rounded([(0.0, 0.0), (12.0, 0.0), (12.0, inner_w), (0.0, inner_w)], [0, 3.0, 3.0, 0]), segs=24)
    transform_mesh(sill, Matrix.Translation((-inner_w / 2 * MM, (front + 14.0) * MM, (DECK - 4.0) * MM))
                   @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    make_obj('Airfoil_sill', sill, coll, M['Brushed stainless'], root)
    # the sash: a glass pane in side channels, raised so its handle rail is OPENING above the work surface
    sash_y = front + 34.0
    sash_lo = DECK + OPENING
    pane_top = H - TOP - 10.0
    box('Sash_glass', inner_w - 20.0, 6.0, pane_top - sash_lo, (0.0, sash_y, (sash_lo + pane_top) / 2),
        M['Borosilicate glass'], coll, root, bevel=0.5)
    box('Sash_handle', inner_w - 10.0, 26.0, 24.0, (0.0, sash_y - 4.0, sash_lo + 6.0), M['Brushed stainless'], coll, root,
        bevel=4.0)
    for side in (-1, 1):
        box(f'Sash_channel_{"left" if side < 0 else "right"}', 12.0, 20.0, pane_top - DECK,
            (side * (inner_w / 2 - 6.0), sash_y, DECK + (pane_top - DECK) / 2), M['Brushed stainless'], coll, root,
            bevel=1.0)
    collar = cylinder_mesh('Exhaust_collar', COLLAR_R, H, H + COLLAR_H, y=40.0)
    make_obj('Exhaust_collar', collar, coll, steel, root, uv='cyl')

    # the digestion beaker on the work surface, a watch glass resting in its mouth; both empty
    beaker_root, _ = build_beaker(coll, M, 250)
    beaker_root.parent = root
    beaker_root.location = (0.0, BEAKER_Y * MM, DECK * MM)
    rim = BEAKERS[250]['H'] + 0.2
    r = bore(250) + 0.2
    sag_at_rim = RS - math.sqrt(RS * RS - r * r)
    wg = build_watch_glass('Watch_glass_cover', coll, M, root)
    wg.location = (0.0, BEAKER_Y * MM, (DECK + rim - sag_at_rim) * MM)

    registry = {
        'footprintMm': {'shape': 'rect', 'width': W, 'depth': D},
        'grip': {'heightMm': 450.0},
        'graduations': None,
        # A large station kept to the side of the shelf's rows, set down at the back of the bench.
        'abilities': ['side-station', 'back-of-bench'],
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
