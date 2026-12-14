"""Real dimensions shared between parts that fit together (mm).

A parent's zone anchor is computed from these numbers, never placed by eye, so a seated child
sits where the real part would: a stopper wedges where its taper meets the bore, a funnel's cone
rests on a mouth, a cuvette rests on the slot floor, a vessel stands on the pan.
"""

# #0 rubber stopper: small end 13 mm, large end 17 mm, 25 mm long. Its origin is the centre of
# the small end, which is the end that enters a neck.
STOPPER = dict(small_d=13.0, large_d=17.0, height=25.0)

# 100 mL volumetric flask neck bore at the mouth (NS 14/23 size), and the neck top height.
FLASK_BORE_D = 14.5
FLASK_NECK_TOP_Z = 170.0


def stopper_seat_depth(bore_d=FLASK_BORE_D, s=STOPPER):
    """How far the stopper's small end sits below the mouth: where its diameter equals the bore."""
    return s['height'] * (bore_d - s['small_d']) / (s['large_d'] - s['small_d'])


# Standard macro cuvette: 12.5 mm square, 45 mm tall, 10 mm light path, 1.5 mm floor.
CUVETTE = dict(outer=12.5, height=45.0, inner=10.0, floor=1.5)
# Spectrophotometer sample well: clearance round the cuvette, and its depth below the deck.
CUVETTE_WELL = dict(side=12.9, depth=30.0)

# 16 x 150 mm test tube with a round bottom; its origin is the lowest point of the bottom.
TEST_TUBE = dict(od=16.0, length=150.0, wall=1.2)

# 25 mL graduated cylinder: bore radius and rim height (its own script builds from these). The 21 mm tube and the
# 167 mm rim are DURAN's 25 mL measuring cylinder, tall form (cat. no. 21 396 14; the rim was 150 mm until
# 2026-11-18); the 1.3 mm wall is not in the catalogue.
CYLINDER_25 = dict(bore_r=9.2, outer_r=10.5, top=167.0)
# 60 degree glass filling funnel: the cone meets the stem at the stem's outer radius. Its origin is
# the stem tip; seated, the cone rests on a mouth (the 25 mL cylinder's rim, the 100 mL volumetric
# flask's neck) where its outer radius equals the bore.
FUNNEL = dict(top_r=27.5, half_angle_deg=30.0, stem_od=7.0, stem_id=5.0, stem_len=45.0, wall=1.4)


def funnel_rim_contact_z(f=FUNNEL, bore_r=CYLINDER_25['bore_r']):
    """Height above the funnel's stem tip where its cone's outer radius equals the bore."""
    import math
    return f['stem_len'] + (bore_r - f['stem_od'] / 2) / math.tan(math.radians(f['half_angle_deg']))


def flask_funnel_seat_depth(f=FUNNEL):
    """How far the funnel's stem tip sits below the volumetric flask's mouth: the cone rests on the
    mouth where its outer radius equals the 14.5 mm bore, and the 7 mm stem hangs free in the neck."""
    return funnel_rim_contact_z(f, bore_r=FLASK_BORE_D / 2)


# Pack 2 (decided 2026-10-05). The support stand: a cast base, a rod at the back, and a 48 mm iron ring
# clamped over the middle of the base, so the ring's axis is the stand's origin (a vessel's fill profile
# and a funnel's cone share it). The ring takes the 55 mm funnel for gravity filtration (its cone
# rests where its outer radius equals the ring's inner radius) and a clay triangle for heating a crucible.
RING_STAND = dict(base_w=130.0, base_d=210.0, base_h=12.0, rod_d=12.7, rod_h=500.0, rod_y=80.0,
                  ring_y=0.0, ring_z=220.0, ring_id=48.0, ring_wire=6.0)
# S19 pack 9 (2026-11-26, C56): the bench hot plate stirrer, a 180 by 270 mm housing 100 mm tall with a 175 mm square
# ceramic top at its back (hot_plate_stirrer.py); moved here for the hand warmer stand, which stands it under its ring
# (S23-models-1, 2026-12-14). Drawn, not from a catalogue.
HOT_PLATE_STIRRER = dict(w=180.0, d=270.0, ht=100.0, top=175.0, top_t=4.0)
HOT_PLATE_STIRRER['top_y'] = HOT_PLATE_STIRRER['d'] / 2 - 2.5 - HOT_PLATE_STIRRER['top'] / 2
# 250 mL narrow-neck Erlenmeyer flask; its origin is the centre of its base.
ERLENMEYER_250 = dict(base_r=42.5, height=145.0, neck_od=34.0, neck_id=30.0, neck_h=25.0, wall=1.6, floor=2.2)
# S19 pack 5 (2026-11-24). The 250 mL side-arm filter flask: the 250 mL Erlenmeyer's shape with the heavy wall a
# filtering flask needs under vacuum, and a glass hose olive on its neck. Drawn, not from a catalogue: the 2.6 mm
# wall, the 3.5 mm floor, and the olive's height, size and length.
FILTER_FLASK_250 = dict(ERLENMEYER_250, wall=2.6, floor=3.5, arm_z=131.0, arm_od=10.0, arm_id=6.5, arm_len=30.0)
# The porcelain Buchner funnel for 90 mm filter paper, standing in the filter flask's neck on a conical rubber filter
# adapter. The adapter wedges where its outside equals the neck's 30 mm bore, so the funnel's height above the bench
# follows from the flask (`buchner_heights`). Drawn, not from a catalogue: every size below, chosen so a 90 mm paper
# lies flat on the plate inside the wall.
BUCHNER = dict(inner_r=46.0, wall=4.5, bottom=5.0, gap=9.0, plate_t=3.5, depth=38.0, stem_od=15.0, stem_id=8.0,
               stem_len=50.0, hole_r=0.75, hole_pitch=6.5, holes_r=39.0)
FILTER_ADAPTER = dict(top_od=40.0, bottom_od=26.0, height=30.0)


def buchner_heights(f=FILTER_FLASK_250, b=BUCHNER, a=FILTER_ADAPTER):
    """Heights above the bench (mm) of the funnel standing in the flask: the adapter's bottom and top, the bowl's
    underside, the plate's top (where the paper lies) and the rim."""
    wedge = a['height'] * (a['top_od'] - f['neck_id']) / (a['top_od'] - a['bottom_od'])
    adapter_top = f['height'] + wedge
    adapter_bottom = adapter_top - a['height']
    bowl = adapter_top + 0.5
    plate = bowl + b['bottom'] + b['gap'] + b['plate_t']
    return dict(adapter_bottom=adapter_bottom, adapter_top=adapter_top, bowl=bowl, plate=plate, rim=plate + b['depth'])
# S19 (decided 2026-11-23, C23). The 50 mL burette, DURAN's class AS burette with straight stopcock: 750 mm tall
# (Buch & Holm item 7022044), its scale about 500 mm long (Hirschmann's DURAN 50:0.1 mL class AS, part 9.270 163),
# so its bore is 100 mm^2; the 1.3 mm wall is the 25 mL cylinder's, not in the catalogue. Its origin is the tip. The
# stem's and the tip's outer radii and the taper between them are drawn; the pH meter's electrode must clear them.
BURETTE_50 = dict(height=750.0, scale=500.0, capacity_ml=50, wall=1.3, tip_r=1.6, stem_r=3.5, tip_taper=28.0)
# The burette stand (S19): the support stand's base with a 750 mm rod, the longest Wikipedia's "Clamp stand" article
# gives, and a burette clamp on a boss below the rod's top holding the burette over the middle of the base, its tip
# inside the neck of a 250 mL flask standing on the base. The clamp's height and the tip's depth are drawn, not from
# a catalogue.
BURETTE_STAND = dict(rod_h=750.0, clamp_below_top=120.0, tip_into_neck=10.0)


def burette_radii(b=BURETTE_50):
    """The burette's bore and outer radius (mm): the bore that spreads `capacity_ml` along `scale` mm."""
    import math
    r_in = math.sqrt(b['capacity_ml'] * 1000.0 / b['scale'] / math.pi)
    return r_in, r_in + b['wall']


def burette_tip_z(stand=RING_STAND, flask=ERLENMEYER_250, b=BURETTE_STAND):
    """The clamped burette's tip height above the bench: inside the neck of a 250 mL flask on the stand's base."""
    return stand['base_h'] + flask['height'] - b['tip_into_neck']


def burette_outer_r(dz, b=BURETTE_50):
    """The burette's outer radius `dz` mm above its tip: the tip's radius widening along the taper to the stem's.
    An upper bound, since the drawn taper's rounded shoulder only narrows it."""
    if dz >= b['tip_taper']:
        return b['stem_r']
    return b['tip_r'] + (b['stem_r'] - b['tip_r']) * max(dz, 0.0) / b['tip_taper']


# 9 cm filter paper, folded in quarters and opened into a 60 degree cone, as the funnel is.
FILTER_PAPER = dict(radius=45.0, thickness=0.2)
# The porcelain crucible: rim and foot radii and height; its origin is the centre of its foot.
CRUCIBLE = dict(r_top=22.5, r_foot=12.5, height=39.0)
# 2 inch pipe-clay triangle: the tube axes' inscribed circle and the tubes' radius. Its tubes cross the
# 48 mm ring and rest on it; its origin is the centre, at the tubes' underside.
CLAY_TRIANGLE = dict(inradius=20.5, tube_r=3.25)


def crucible_foot_below_triangle(c=CRUCIBLE, t=CLAY_TRIANGLE):
    """How far a crucible's foot sits below the clay triangle's origin: its tapered wall touches the
    three tubes at their midpoints, where the tube is the inscribed radius from the axis."""
    import math
    k = (c['r_top'] - c['r_foot']) / c['height']
    tube_axis_above_foot = (t['inradius'] - c['r_foot'] - t['tube_r'] * math.sqrt(1 + k * k)) / k
    return tube_axis_above_foot - t['tube_r']


def ring_funnel_tip_z(stand=RING_STAND, f=FUNNEL):
    """The funnel's stem tip height above the bench when its cone rests in the ring."""
    ring_top = stand['ring_z'] + stand['ring_wire'] / 2 - 1.0
    return ring_top - funnel_rim_contact_z(f, bore_r=stand['ring_id'] / 2)


def funnel_paper_apex_above_tip(f=FUNNEL):
    """Where a filter paper cone's apex sits above the funnel's stem tip: the inner glass surface,
    extrapolated down the cone to the axis (the paper lies against the glass all the way up)."""
    import math
    tan = math.tan(math.radians(f['half_angle_deg']))
    si, ls, w = f['stem_id'] / 2, f['stem_len'], f['wall']
    z_inner_start = ls + w / tan * 0.5
    return z_inner_start - si / tan


# Pack 3a's paper chromatography (decided 2026-10-10): the strip hangs from a wire hook under the chamber's lid,
# through a hole punched near its top, its lower edge in the shallow solvent just above the floor.
CHROMATOGRAPHY_STRIP = {'width': 15.0, 'length': 110.0, 'thickness': 0.18, 'hole_r': 1.0, 'hole_below_top': 5.0}
CHROMATOGRAPHY_CHAMBER = {'r': 15.0, 'wall': 1.4, 'height': 120.0, 'floor': 2.4, 'strip_above_floor': 2.0, 'hook_wire_r': 0.5}


def strip_hole_z(chamber=CHROMATOGRAPHY_CHAMBER, strip=CHROMATOGRAPHY_STRIP):
    """The hung strip's hole centre above the bench, where the hook's wire passes through it."""
    return chamber['floor'] + chamber['strip_above_floor'] + strip['length'] - strip['hole_below_top']
