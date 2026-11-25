"""`dropper-bottle`: a 30 mL glass indicator dropper bottle, closed by its dropper (catalogue capacity 30 mL; S19, 2026-11-25).

A 30 mL Boston-round glass bottle, 33 mm across and 72 mm to its neck's top, as 1 oz dropper bottles are, built
by the laboratory bottle of `_bottles.py` with no print, spot or thread (the cap hides the thread). Over its neck
sits the dropper: a black screw cap, a black rubber bulb on the cap, and a glass dropper pipette through the cap
reaching to 12 mm above the floor, its tip drawn down. The cap's, bulb's and pipette's sizes are drawn, not from
a catalogue. Nothing is printed: the same bottle holds whichever indicator or reagent the teacher chooses.

The bench gives drops by tipping the source over the target (`pour`, as the phenolphthalein dropper's spout).
A real dropper is lifted out of the bottle and squeezed, which a single model cannot show, so the drops leave
from the top of the dropper's bulb, on the bottle's axis, with the bottle tipped well over. The phenolphthalein
dropper (phenolphthalein_dropper.py) is an LDPE dropping bottle for that reason; this definition is drawn as
the glass bottle with a bulb dropper that its 2D picture shows.
"""
from equipment._bottles import build_lab_bottle, check_capacity
from labeq.geometry import lathe, make_obj, rounded

DEFINITION_ID = 'dropper-bottle'
THUMB_ELEVATION_DEG = 15
SPEC = dict(name='Dropper_bottle_30mL', R=16.5, H=50.0, shoulder=12.0, neck_r=9.5, neck_h=10.0,
            wall=1.8, floor=3.0, capacity_ml=30, print=None, spot=False, thread=False, shoulder_fillet=7.0,
            segs=96)
TOP = SPEC['H'] + SPEC['shoulder'] + SPEC['neck_h']
CAP_R, CAP_BOTTOM, CAP_TOP = SPEC['neck_r'] + 2.0, TOP - 9.0, TOP + 3.0
BULB_R, BULB_TOP = 7.0, TOP + 30.0
PIPE_R, PIPE_BORE, TIP_R, TIP_BORE = 3.5, 2.5, 1.3, 0.6
TIP_Z = SPEC['floor'] + 12.0


def build(coll, M):
    root, registry, inner = build_lab_bottle(coll, M, SPEC)
    check_capacity(inner, SPEC['capacity_ml'])
    # The screw cap over the neck, with a raised boss the bulb's skirt grips.
    cap = [(PIPE_R + 0.2, CAP_TOP + 2.5), (6.0, CAP_TOP + 2.5), (6.0, CAP_TOP), (CAP_R, CAP_TOP), (CAP_R, CAP_BOTTOM),
           (SPEC['neck_r'] + 0.3, CAP_BOTTOM), (SPEC['neck_r'] + 0.3, TOP + 0.5), (PIPE_R + 0.2, TOP + 0.5)]
    make_obj('Dropper_cap', lathe(rounded(cap, [0, 0.4, 0.4, 0.8, 0.5, 0.2, 0.2, 0], closed=True), segs=64, closed=True),
             coll, M['Black phenolic knob'], root)
    # The rubber bulb: a skirt over the boss, a waist, and the rounded bulb above.
    bulb = [(0.0, BULB_TOP), (4.0, BULB_TOP - 0.8), (BULB_R, BULB_TOP - 7.0), (BULB_R, BULB_TOP - 15.0),
            (5.0, CAP_TOP + 8.0), (6.6, CAP_TOP + 5.0), (6.6, CAP_TOP), (0.0, CAP_TOP)]
    make_obj('Dropper_bulb', lathe(rounded(bulb, [0, 2.5, 4.0, 3.0, 1.5, 0.8, 0.3, 0]), segs=48), coll,
             M['Black rubber'], root)
    # The glass dropper pipette, through the cap, its tip drawn down to a fine bore.
    pipe = [(TIP_BORE, TIP_Z), (TIP_R, TIP_Z), (PIPE_R, TIP_Z + 14.0), (PIPE_R, CAP_TOP + 1.0), (PIPE_BORE, CAP_TOP + 1.0),
            (PIPE_BORE, TIP_Z + 14.5), (TIP_BORE, TIP_Z + 1.0)]
    make_obj('Dropper_pipette', lathe(rounded(pipe, [0, 0.3, 3.0, 0, 0, 2.5, 0], closed=True), segs=32, closed=True),
             coll, M['Borosilicate glass'], root)
    registry['grip'] = {'heightMm': 35.0}
    # Drops leave the top of the bulb, on the axis: the bench tips the bottle until the liquid reaches it.
    registry['pour'] = {'lipMm': [0.0, 0.0, BULB_TOP], 'tiltDeg': 135.0, 'style': 'pour'}
    del registry['solidRest']
    registry['states'] = {}
    return root, registry
