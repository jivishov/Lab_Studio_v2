"""Build Lab Studio 3D equipment: model, meta and thumbnail per definition (plan §6).

    blender -b --factory-startup -P tools/blender/build_equipment3d.py -- [--only wash-bottle,cuvette]
        [--no-render] [--review] [--preview]

For each module in tools/blender/equipment/ (one per catalogue definition id):
- builds it in a fresh, empty scene at real scale;
- exports the raw GLB to tools/blender/.build/models/<id>.glb (packed later by pack_models.py);
- writes public/assets/equipment-3d/v1/<id>.meta.json: the registry facts the module derives
  from its own geometry, build facts, and provenance (Blender version, generator path, source
  hash, marking font);
- renders the Cycles thumbnail public/assets/equipment-3d/v1/thumbs/<id>.png (256 x 256, enough for the largest UI use at 2x), and with
  --review a 1200 x 1500 review render into tools/blender/.build/review/.
"""
import argparse
import importlib
import json
import math
import os
import sys

import bpy

TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)

from labeq.export import REPO, blender_version, export_glb, rel, source_hash  # noqa: E402
from labeq.geometry import MM, bounds_mm  # noqa: E402
from labeq.markings import MARKING_FONT  # noqa: E402
from labeq.materials import Materials  # noqa: E402
from labeq.render import build_studio, render_item, studio_world  # noqa: E402

ASSETS = os.path.join(REPO, 'public', 'assets', 'equipment-3d', 'v1')
BUILD = os.path.join(TOOLS, '.build')


def equipment_modules():
    mods = {}
    folder = os.path.join(TOOLS, 'equipment')
    for f in sorted(os.listdir(folder)):
        if f.endswith('.py') and not f.startswith('_'):
            mod = importlib.import_module(f'equipment.{f[:-3]}')
            mods[mod.DEFINITION_ID] = mod
    return mods


def fresh_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    return scene


def triangle_count(coll):
    dg = bpy.context.evaluated_depsgraph_get()
    total = 0
    for ob in coll.all_objects:
        if ob.type == 'MESH':
            me = ob.evaluated_get(dg).to_mesh()
            me.calc_loop_triangles()
            total += len(me.loop_triangles)
            ob.evaluated_get(dg).to_mesh_clear()
    return total


def material_names(coll):
    names = set()
    for ob in coll.all_objects:
        if ob.type == 'MESH':
            names.update(m.name for m in ob.data.materials if m is not None)
    return sorted(names)


def apply_states(coll, registry, chosen=()):
    """Hide the parts drawn for states not shown (a crucible's askew lid, a burner's flames): each
    state group shows the variant named in `chosen` if it has one, else its default. Returns the
    hidden object names."""
    hidden = set()
    for group in registry.get('stateObjects') or []:
        variants = group['objects']
        pick = next((c for c in chosen if c in variants), group.get('default', ''))
        shown_now = set(variants.get(pick, []))
        hidden |= {name for names in variants.values() for name in names} - shown_now
    for ob in coll.all_objects:
        if ob.name in hidden:
            ob.hide_render = True
    return hidden


# An upright item more than this many times as tall as it is wide (a 10 mL pipette, a stirring rod)
# leans in its thumbnail, so it reads across the square tile rather than as a hairline (2026-10-10).
THUMB_LEAN_ASPECT, THUMB_LEAN_DEG = 8.0, 38.0


def build_one(def_id, mod, args):
    scene = fresh_scene()
    coll = bpy.data.collections.new(def_id)
    scene.collection.children.link(coll)
    root, registry = mod.build(coll, Materials())
    bpy.context.view_layer.update()
    raw = os.path.join(BUILD, 'models', f'{def_id}.glb')
    export_glb(coll, raw)
    lo, hi = bounds_mm(coll.all_objects)
    module_path = os.path.abspath(mod.__file__)
    meta = {
        'schema': 'lab-studio-3d/equipment-meta@1',
        'definitionId': def_id,
        'model': f'{def_id}.glb',
        'thumbnail': f'thumbs/{def_id}.png',
        'registry': registry,
        'build': {
            'boundsMm': {'min': lo, 'max': hi},
            'triangles': triangle_count(coll),
            'materials': material_names(coll),
            'scenery': bool(getattr(mod, 'SCENERY', False)),
        },
        'provenance': {
            'blender': blender_version(),
            'generator': rel(module_path),
            'library': 'tools/blender/labeq',
            'sourceHash': source_hash(module_path),
            'markingFont': MARKING_FONT,
        },
    }
    os.makedirs(ASSETS, exist_ok=True)
    with open(os.path.join(ASSETS, f'{def_id}.meta.json'), 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(meta, fh, indent=2)
        fh.write('\n')
    print(f'built {def_id}: {meta["build"]["triangles"]} triangles, materials {meta["build"]["materials"]}')

    if args.no_render:
        return
    # An item drawn in forms (a filter paper) renders its default form; the GLB keeps them all.
    forms = registry.get('forms')
    if forms:
        shown = set(forms[registry.get('defaultForm', next(iter(forms)))])
        formed = {name for names in forms.values() for name in names}
        for ob in coll.all_objects:
            if ob.name in formed:
                ob.hide_render = ob.name not in shown
        lo, hi = bounds_mm([ob for ob in coll.all_objects if ob.name not in formed or ob.name in shown])
    # Parts drawn by apparatus state (a crucible's lid askew, a burner's flames) render in their default state.
    if registry.get('stateObjects'):
        hidden = apply_states(coll, registry)
        lo, hi = bounds_mm([ob for ob in coll.all_objects if ob.name not in hidden])
    # An item modelled in its working pose above where it rests (the pH meter, hanging from its seat with its case
    # below) stands on the studio floor as it rests on the bench: lifted by its rest's lift (`benchRest`, unturned).
    rest = registry.get('benchRest')
    if rest and abs(rest['rollDeg']) < 1:
        root.location.z += rest['liftMm'] * MM
        bpy.context.view_layer.update()
        lo, hi = [lo[0], lo[1], lo[2] + rest['liftMm']], [hi[0], hi[1], hi[2] + rest['liftMm']]
    studio = bpy.data.collections.new('studio')
    scene.collection.children.link(studio)
    build_studio(studio)
    studio_world(scene, strength=0.3)
    scene.view_settings.exposure = -0.75
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    lo_m = [v * MM for v in lo]
    hi_m = [v * MM for v in hi]
    elev = getattr(mod, 'THUMB_ELEVATION_DEG', 10)
    width = min(hi[0] - lo[0], hi[1] - lo[1])
    lean = (hi[2] - lo[2]) > THUMB_LEAN_ASPECT * max(width, 0.1)
    if lean:  # thumbnail only: the GLB is already exported, and the review render stays upright
        root.rotation_euler.y = math.radians(THUMB_LEAN_DEG)
        bpy.context.view_layer.update()
        t_lo, t_hi = bounds_mm([ob for ob in coll.all_objects if not ob.hide_render])
        t_lo_m, t_hi_m = [v * MM for v in t_lo], [v * MM for v in t_hi]
    else:
        t_lo_m, t_hi_m = lo_m, hi_m
    render_item(scene, cam, t_lo_m, t_hi_m, os.path.join(ASSETS, 'thumbs', f'{def_id}.png'),
                (256, 256), elev, 48 if args.preview else 160)
    if lean:
        root.rotation_euler.y = 0.0
        bpy.context.view_layer.update()
    if args.review:
        render_item(scene, cam, lo_m, hi_m, os.path.join(BUILD, 'review', f'{def_id}.png'),
                    (1200, 1500), elev, 64 if args.preview else 384)


# Composite review states (M2 exit): a child seated at its parent's anchor, or a tube in its
# scenery rack. Anchor positions come from the registry the parent module derives, so these
# renders check the anchors themselves.
COMPOSITES = [
    ('balance-with-watch-glass', 'analytical-balance', 'analytical-balance-pan', 'watch-glass'),
    ('spectrophotometer-with-cuvette', 'spectrophotometer', 'spectrophotometer-cuvette-slot', 'cuvette'),
    ('volumetric-flask-with-stopper', 'volumetric-flask', 'volumetric-flask-stopper-seat', 'rubber-stopper-set'),
    ('test-tube-in-rack', 'test-tube-rack', 'seat:1', 'test-tube'),
    ('test-tube-with-stopper', 'test-tube', 'test-tube-stopper-seat', 'rubber-stopper-set'),
    ('beaker-with-stirring-rod', 'beaker-250ml', 'beaker-250ml-stirring-rod-rest', 'stirring-rod'),
    ('ring-stand-with-funnel', 'ring-stand', 'ring-stand-funnel-seat', 'funnel'),
    ('funnel-stand-with-paper', 'funnel-stand', 'funnel-stand-paper-seat', 'filter-paper'),
    ('funnel-stand-with-flask', 'funnel-stand', 'funnel-receiving-vessel-zone', 'erlenmeyer-flask-250ml'),
    ('graduated-cylinder-25ml-with-funnel', 'graduated-cylinder-25ml', 'graduated-cylinder-funnel-seat', 'funnel'),
    ('ring-stand-with-clay-triangle', 'ring-stand', 'ring-stand-clay-triangle-seat', 'clay-triangle'),
    ('ring-stand-with-crucible', 'ring-stand', 'ring-stand-crucible-seat', 'crucible-with-lid'),
    ('ring-stand-with-burner', 'ring-stand', 'ring-stand-burner-bay', 'bunsen-burner'),
    ('ring-stand-clamp-with-flask', 'ring-stand-clamp', 'ring-stand-burette-receiver', 'erlenmeyer-flask-250ml'),
    ('ring-stand-clamp-with-burette', 'ring-stand-clamp', 'ring-stand-burette-clamp', 'burette-50ml'),
]
# States a composite shows other than the defaults (a burner heating under the ring): composite name ->
# the state variants to show; every other group shows its default, as in the thumbnails (2026-10-10).
COMPOSITE_STATES = {
    'ring-stand-with-burner': ('blue', 'open'),
}


def build_composite(name, parent_id, anchor, child_id, mods, args):
    from mathutils import Euler
    scene = fresh_scene()
    colls = {}
    registries = {}
    for def_id in (parent_id, child_id):
        coll = bpy.data.collections.new(def_id)
        scene.collection.children.link(coll)
        root, registry = mods[def_id].build(coll, Materials())
        colls[def_id], registries[def_id] = (coll, root), registry
    if anchor.startswith('seat:'):
        pos = registries[parent_id]['sceneryFor']['seatsMm'][int(anchor.split(':')[1])]
        yaw, lean = 0.0, 0.0
    else:
        a = registries[parent_id]['anchors'][anchor]
        pos, yaw, lean = a['positionMm'], a.get('yawDeg', 0.0), a.get('leanDeg', 0.0)
    child_root = colls[child_id][1]
    # A child drawn in forms (a filter paper flat, folded or as a cone) shows the form its seat takes.
    form = registries[child_id].get('formBySeat', {}).get(anchor)
    if form:
        shown = set(registries[child_id]['forms'][form])
        for ob in colls[child_id][0].all_objects:
            if ob.type == 'MESH' and any(ob.name in names for names in registries[child_id]['forms'].values()):
                ob.hide_render = ob.name not in shown
    for def_id in (parent_id, child_id):
        apply_states(colls[def_id][0], registries[def_id], COMPOSITE_STATES.get(name, ()))
    child_root.location = [v * MM for v in pos]
    # A lean tips the child's top toward its +y (a rod resting against a beaker's rim), then the yaw turns it.
    deg = 3.141592653589793 / 180.0
    child_root.rotation_euler = Euler((-lean * deg, 0.0, yaw * deg))
    bpy.context.view_layer.update()
    objs = list(colls[parent_id][0].all_objects) + list(colls[child_id][0].all_objects)
    lo, hi = bounds_mm([ob for ob in objs if not ob.hide_render])
    studio = bpy.data.collections.new('studio')
    scene.collection.children.link(studio)
    build_studio(studio)
    studio_world(scene, strength=0.3)
    scene.view_settings.exposure = -0.75
    cam = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    render_item(scene, cam, [v * MM for v in lo], [v * MM for v in hi],
                os.path.join(BUILD, 'review', f'composite-{name}.png'), (1200, 1200), 16,
                64 if args.preview else 256)
    print(f'composite {name}: {child_id} at {anchor} of {parent_id}, position {pos}, yaw {yaw}')


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--no-render', action='store_true')
    ap.add_argument('--review', action='store_true')
    ap.add_argument('--preview', action='store_true')
    ap.add_argument('--composites', action='store_true', help='also render the composite review states')
    args = ap.parse_args(argv)
    only = set(filter(None, args.only.split(',')))
    mods = equipment_modules()
    unknown = only - set(mods)
    if unknown:
        raise SystemExit(f'No equipment module for: {", ".join(sorted(unknown))}')
    for def_id, mod in mods.items():
        if only and def_id not in only:
            continue
        build_one(def_id, mod, args)
    if args.composites:
        for name, parent_id, anchor, child_id in COMPOSITES:
            # With --only, just the composites that involve a rebuilt part.
            if only and parent_id not in only and child_id not in only:
                continue
            build_composite(name, parent_id, anchor, child_id, mods, args)


if __name__ == '__main__':
    main()
