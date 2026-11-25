"""Polypropylene racks for 16 mm test tubes, in a single row of places (shared 2026-11-25, S19).

An upper plate with 17 mm holes a tube stands through, a lower plate with a shallow well under each
hole whose floor is the tube's seat, and two end frames. The holes and wells are cut for real. Used by
the four-place `test-tube-rack` scenery and the six-place `sample-rack`: the same moulding, longer by
one 22 mm pitch a place, as real single-row racks come.
"""
from labeq.geometry import MM, Matrix, box_mesh, cut, cylinder_mesh, make_obj, new_root, transform_mesh

WID, H_UPPER, H_LOWER, PLATE = 32.0, 62.0, 6.0, 3.0
PITCH = 22.0
END_ROOM = 12.0  # the rack's length beyond its places' pitches: 6 mm at each end
HOLE_R = 8.5     # 17 mm holes for 16 mm tubes
WELL = 2.0       # the lower plate's wells: their floors stay at H_LOWER, the seats


def rack_length(places):
    return places * PITCH + END_ROOM


def build_tube_rack(coll, M, name, places):
    """Build a rack of `places` in a row along x, centred on the origin. Returns the root and each place's
    seat (x, y, z in mm): the well floor a standing tube's lowest point rests on."""
    root = new_root(name, coll)
    mat = M['Polypropylene rack white']
    length = rack_length(places)
    xs = [(-(places - 1) / 2 + k) * PITCH for k in range(places)]
    # the upper plate, with a real 17 mm hole a standing tube passes through at each place
    upper = box_mesh('Rack_upper_plate', length, WID, PLATE, bevel=0.6, segs=2)
    transform_mesh(upper, Matrix.Translation((0, 0, (H_UPPER + PLATE / 2) * MM)))
    upper = cut(upper, [cylinder_mesh('hole', HOLE_R, H_UPPER - 1, H_UPPER + PLATE + 1, x) for x in xs], 'Rack_upper_plate')
    make_obj('Rack_upper_plate', upper, coll, mat, root, uv='box', sharp_deg=50)
    # the lower plate, with a shallow well under each hole whose floor is the tube's seat
    lower = box_mesh('Rack_lower_plate', length, WID, PLATE + WELL, bevel=0.6, segs=2)
    transform_mesh(lower, Matrix.Translation((0, 0, (H_LOWER + WELL - (PLATE + WELL) / 2) * MM)))
    lower = cut(lower, [cylinder_mesh('well', HOLE_R, H_LOWER, H_LOWER + WELL + 1, x) for x in xs], 'Rack_lower_plate')
    make_obj('Rack_lower_plate', lower, coll, mat, root, uv='box', sharp_deg=50)
    for sx in (-1, 1):
        end = box_mesh('Rack_end', PLATE, WID, H_UPPER + PLATE, bevel=0.6, segs=2)
        transform_mesh(end, Matrix.Translation((sx * (length / 2 - PLATE / 2) * MM, 0, (H_UPPER + PLATE) / 2 * MM)))
        make_obj('Rack_end', end, coll, mat, root, uv='box')
    seats = [[round((-(places - 1) / 2 + k) * PITCH, 2), 0.0, H_LOWER] for k in range(places)]
    return root, seats
