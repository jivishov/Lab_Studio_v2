"""`permanent-marker`: a black chisel-tip permanent marker, shown uncapped (S23-models-1, 2026-12-14).

The marker a student labels glassware and cups with: a round black barrel about 13 mm across with a white label
band, a tapered black front and a black felt chisel nib, its end closed by a plug. Drawn after the common chisel-tip
permanent marker (a 13 mm barrel, 136 mm long without its cap); the nib's 5 by 2.6 mm section and the label band's
length are drawn, not from a catalogue. The label band is blank: a brand or an ink colour printed on it would be a
claim the catalogue does not make.

Modelled upright with its origin at the nib's point, the end that writes, as the pencil is (`tipMm` is the chisel's
edge); lying on its side at rest (`benchRest`), its label band up.
"""
import math

import bmesh

from labeq.geometry import FRONT, MM, bm_to_mesh, lathe, make_obj, new_root, rounded
from labeq.markings import markings

DEFINITION_ID = 'permanent-marker'
THUMB_ELEVATION_DEG = 35

R = 6.5                                 # the barrel's radius
NIB_W, NIB_T, NIB_L = 5.0, 2.6, 7.0     # the chisel nib: width, thickness, how far it stands out
CHISEL = 3.0                            # how much longer one face of the nib is than the other
FRONT_Z = NIB_L + 1.0                   # the tapered front's small end, where the nib comes out
BARREL_Z = FRONT_Z + 14.0               # where the front meets the barrel
TOP = 136.0
LABEL = (BARREL_Z + 22.0, BARREL_Z + 86.0)


def nib_mesh(name):
    """The felt nib: a rectangular bar cut across at a slant, its point at the origin."""
    bm = bmesh.new()
    w, t = NIB_W / 2, NIB_T / 2
    for x in (-w, w):
        for y, z0 in ((-t, 0.0), (t, CHISEL)):
            bm.verts.new((x * MM, y * MM, z0 * MM))
            bm.verts.new((x * MM, y * MM, (FRONT_Z + 1.0) * MM))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    return bm_to_mesh(bm, name)


def build(coll, M):
    root = new_root('Permanent_marker', coll)
    black = M['Black phenolic knob']
    make_obj('Marker_nib', nib_mesh('Marker_nib'), coll, M['Black rubber'], root, sharp_deg=30, uv='box')
    front = lathe(rounded([(0.0, FRONT_Z), (3.4, FRONT_Z), (4.2, FRONT_Z + 4.0), (R - 0.4, BARREL_Z - 1.0),
                           (R - 0.4, BARREL_Z + 0.5), (0.0, BARREL_Z + 0.5)], [0, 0.4, 3.0, 2.0, 0, 0]), segs=48)
    make_obj('Marker_front', front, coll, black, root)
    barrel = lathe(rounded([(0.0, BARREL_Z), (R, BARREL_Z), (R, TOP - 3.0), (R - 0.8, TOP), (0.0, TOP)],
                           [0, 0.5, 1.5, 1.0, 0]), segs=56)
    make_obj('Marker_barrel', barrel, coll, black, root)
    # the blank white label band on the side that faces up when it lies at rest
    markings('Marker_label', [('rect', -R * 1.1, R * 1.1, LABEL[0], LABEL[1], 16)], lambda z: R, FRONT, 0.05, coll,
             M['White enamel print'], root)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': 2 * R, 'depth': TOP},
        'grip': {'heightMm': 70.0},
        'graduations': None,
        'tipMm': [0.0, -NIB_T / 2, 0.0],   # the chisel's writing edge
        'benchRest': {'rollDeg': -90.0, 'liftMm': R, 'shiftMm': [0.0, -TOP / 2]},
        'anchors': {},
        'displays': [],
        'states': {},
    }
    assert math.hypot(NIB_W / 2, NIB_T / 2) < 3.4, 'the nib must come out of the front, not through its wall'
    return root, registry
