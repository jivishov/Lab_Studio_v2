"""`sample-rack`: a six-place polypropylene rack for 16 mm test tubes (S19, 2026-11-25).

The single-row rack of `_racks.py`, as the four-place `test-tube-rack` scenery, at six places: 144 mm long, 32 mm
deep and 65 mm tall, with 17 mm holes on a 22 mm pitch. Unlike that scenery it is a catalogue definition, and
each place is a semantic zone the rack owns: `sample-rack-slot-1` to `-6`, left to right, each anchored at its
well's floor, where a standing tube's lowest point rests, upright.
"""
from equipment._racks import H_UPPER, WID, build_tube_rack, rack_length

DEFINITION_ID = 'sample-rack'
THUMB_ELEVATION_DEG = 25
PLACES = 6


def build(coll, M):
    root, seats = build_tube_rack(coll, M, 'Sample_rack_6', PLACES)
    registry = {
        'footprintMm': {'shape': 'rect', 'width': rack_length(PLACES), 'depth': WID},
        'grip': {'heightMm': H_UPPER},
        'graduations': None,
        'anchors': {f'sample-rack-slot-{k + 1}': {'positionMm': seat} for k, seat in enumerate(seats)},
        'displays': [],
        'states': {},
    }
    return root, registry
