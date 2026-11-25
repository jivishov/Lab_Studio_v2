"""`test-tube-rack`: visual-only bench scenery (decision D9), not a catalogue definition.

A four-place polypropylene rack for 16 mm tubes: an upper plate with 17 mm holes, a lower plate
with shallow wells, and two end frames. The holes and wells are cut for real (2026-10-10). The runtime has no supported-tube state in Pack 1, so the
viewer draws this rack under a standing test tube; it is never an equipment instance, never
selectable, never listed, and Examine labels it "Scenery" (handoff G-8). Built by `_racks.py`,
which the six-place `sample-rack` shares (2026-11-25).
"""
from equipment._racks import H_UPPER, WID, build_tube_rack, rack_length

DEFINITION_ID = 'test-tube-rack'
SCENERY = True
THUMB_ELEVATION_DEG = 25
PLACES = 4


def build(coll, M):
    root, seats = build_tube_rack(coll, M, 'Test_tube_rack_4', PLACES)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': rack_length(PLACES), 'depth': WID},
        'grip': {'heightMm': H_UPPER},
        'graduations': None,
        'sceneryFor': {'definitionId': 'test-tube', 'seatsMm': seats},
        'anchors': {},
        'displays': [],
        'states': {},
    }
    return root, registry
