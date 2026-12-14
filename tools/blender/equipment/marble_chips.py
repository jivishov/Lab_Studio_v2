"""`marble-chips`: a small heap of white marble chips (S23-models-1, 2026-12-14).

The calcium carbonate of the marble statue kinetics lab: crushed white marble, the chips about 8 to 15 mm across,
broken with flat faces and sharp edges, as the 2D lab draws them. The definition is the sample itself, not a
container (the catalogue gives it no capacity), so the model is the chips: twenty-two of them in a low heap about
50 mm across. Each chip is the convex hull of points scattered over a squashed ball, from a fixed seed, so every
build gives the same heap. The chip sizes are drawn after the common school "marble chips, medium" grade, not from a
catalogue. They take the viewer's marble (`Marble calcite`), white calcite with a faint warm grey.

The heap is a picture of the sample, not a measure of it: the model is the same however much the runtime says is
left, and the mass is read only from the balance. It stands on the bench, its origin at the centre of its footprint.
"""
import math
import random

import bmesh

from labeq.geometry import MM, bm_to_mesh, make_obj, new_root

DEFINITION_ID = 'marble-chips'
THUMB_ELEVATION_DEG = 30

SEED = 23
# (count, heap radius, height of the layer's floor): chips scattered in each layer of the heap (mm), each layer
# sunk into the gaps of the one below, as chips settle
LAYERS = [(12, 19.0, 0.0), (7, 11.0, 4.0), (3, 5.0, 8.0)]
SIZES = (9.0, 15.0)


def chip_points(rng, size):
    """Points scattered over a ball squashed to about half its size in one direction, as a broken chip lies flat."""
    r = size / 2
    squash = rng.uniform(0.45, 0.65)
    pts = []
    for _ in range(28):
        z = rng.uniform(-1.0, 1.0)
        a = rng.uniform(0.0, 2 * math.pi)
        s = math.sqrt(1 - z * z)
        k = rng.uniform(0.65, 1.05)
        pts.append((r * k * s * math.cos(a), r * k * s * math.sin(a) * rng.uniform(0.7, 1.0), r * k * z * squash))
    return pts


def build(coll, M):
    root = new_root('Marble_chips', coll)
    rng = random.Random(SEED)
    bm = bmesh.new()
    chips = []
    for count, spread, floor in LAYERS:
        for k in range(count):
            # spread evenly round the layer, at a varied distance from its middle
            a = (k + rng.uniform(-0.3, 0.3)) * 2 * math.pi / count
            d = spread * math.sqrt(rng.uniform(0.25, 1.0)) if count > 3 else spread * rng.uniform(0.0, 1.0)
            chips.append((d * math.cos(a), d * math.sin(a), rng.uniform(*SIZES), floor))
    for x, y, size, base in chips:
        pts = chip_points(rng, size)
        turn = rng.uniform(0.0, 2 * math.pi)
        c, s = math.cos(turn), math.sin(turn)
        pts = [(px * c - py * s, px * s + py * c, pz) for px, py, pz in pts]
        low = min(p[2] for p in pts)
        verts = [bm.verts.new(((x + px) * MM, (y + py) * MM, (base + pz - low) * MM)) for px, py, pz in pts]
        hull = bmesh.ops.convex_hull(bm, input=verts)
        loose = list({v for v in hull['geom_interior'] + hull['geom_unused'] if isinstance(v, bmesh.types.BMVert)})
        bmesh.ops.delete(bm, geom=loose, context='VERTS')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bm_to_mesh(bm, 'Marble_chips')
    make_obj('Marble_chips', me, coll, M['Marble calcite'], root, sharp_deg=25, uv='box')

    reach = max(math.hypot(x, y) + size / 2 for x, y, size, _ in chips)
    registry = {
        'footprintMm': {'shape': 'circle', 'radius': round(reach, 1)},
        'grip': {'heightMm': 8.0},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
