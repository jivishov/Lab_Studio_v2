"""`wire-gauze`: a 125 mm square of galvanised steel wire gauze with a ceramic centre (S23-models-1, 2026-12-14).

The gauze a beaker stands on over a Bunsen flame: a square of steel wire mesh, its edges folded over a binding
wire, with a round pad of white ceramic pressed into its middle to spread the heat. Drawn after the common 125 by
125 mm (5 inch) school gauze with a 75 mm ceramic centre; the wire's thickness (0.4 mm) and the mesh's pitch
(2.5 mm, about 10 wires to the inch) are drawn, not from a catalogue. The wires are drawn straight, one layer
across the other, not woven over and under: at bench size the weave is not seen, and straight wires keep the model
small. Galvanised steel takes the viewer's zinc (`Cast clamp chrome`); the ceramic pad its ceramic fibre board.

It lies flat on the bench, its origin at the centre of its footprint.
"""
import math

import bmesh

from labeq.geometry import MM, Vector, bm_to_mesh, curve_tube_mesh, lathe, make_obj, new_root, rounded

DEFINITION_ID = 'wire-gauze'
THUMB_ELEVATION_DEG = 50

SIDE = 125.0                # the square's side
WIRE_R = 0.2                # the mesh wire's radius
PITCH = 2.5                 # wire spacing
HEM_R = 0.9                 # the folded edge round its binding wire
CENTRE_R, CENTRE_T = 37.5, 1.8


def wire_grid(name):
    """Straight round wires, open-ended: one layer along x, the next along y laid on it."""
    bm = bmesh.new()
    half = SIDE / 2 - HEM_R
    n = int(half // PITCH)
    sides = 6
    for layer, z in ((0, WIRE_R), (1, 3 * WIRE_R)):
        for k in range(-n, n + 1):
            off = k * PITCH
            rings = []
            for end in (-half, half):
                ring = []
                for s in range(sides):
                    a = s * 2 * math.pi / sides
                    u, w = WIRE_R * math.cos(a), WIRE_R * math.sin(a)
                    p = (end, off + u, z + w) if layer == 0 else (off + u, end, z + w)
                    ring.append(bm.verts.new([c * MM for c in p]))
                rings.append(ring)
            for s in range(sides):
                t = (s + 1) % sides
                bm.faces.new((rings[0][s], rings[0][t], rings[1][t], rings[1][s]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm_to_mesh(bm, name)


def build(coll, M):
    root = new_root('Wire_gauze_125mm', coll)
    zinc = M['Cast clamp chrome']
    make_obj('Gauze_mesh', wire_grid('Gauze_mesh'), coll, zinc, root, sharp_deg=0)
    # the folded hem round the four edges
    h = SIDE / 2 - HEM_R
    pts = [Vector((-h, -h, HEM_R)), Vector((h, -h, HEM_R)), Vector((h, h, HEM_R)), Vector((-h, h, HEM_R)),
           Vector((-h, -h, HEM_R))]
    make_obj('Gauze_hem', curve_tube_mesh('Gauze_hem', pts, HEM_R, resolution=2), coll, zinc, root, uv='box')
    # the ceramic pad, pressed through the mesh, its edge rounded
    pad = lathe(rounded([(0.0, 0.0), (CENTRE_R, 0.0), (CENTRE_R, CENTRE_T), (0.0, CENTRE_T)], [0, 0.6, 0.6, 0]), segs=96)
    make_obj('Gauze_ceramic_centre', pad, coll, M['Ceramic fibre board'], root, uv='box')
    registry = {
        'footprintMm': {'shape': 'rect', 'width': SIDE, 'depth': SIDE},
        'grip': {'heightMm': 1.0},
        'graduations': None,
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
