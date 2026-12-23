"""Build the rigged blocky avatar (hoodie, beanie, basketball) and export it as GLB.

Run:  .venv/bin/python blender/build_character.py   (after blender/textures.py)
Out:  src/models/character.glb, blender/character.blend

Classic blocky proportions (units = studs): legs 1x1x2, torso 2x1x2, arms 1x1x2, round head.
Every part is skinned 100% to one bone, so it moves rigidly. Bones all point up with zero
roll, so in Three.js their axes are the world axes (X = character's left, Y = up, Z = forward).
The basketball is a separate, unskinned node called "Ball".
"""
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "models", "character.glb")
BLEND = os.path.join(ROOT, "blender", "character.blend")

BONES = {  # name: (pivot, parent)
    "Root": ((0, 0, 2.0), None),
    "Torso": ((0, 0, 2.0), "Root"),
    "Head": ((0, 0, 4.0), "Torso"),
    "LeftArm": ((1.5, 0, 3.55), "Torso"),
    "RightArm": ((-1.5, 0, 3.55), "Torso"),
    "LeftLeg": ((0.5, 0, 2.0), "Root"),
    "RightLeg": ((-0.5, 0, 2.0), "Root"),
}


def part(name, bm, material, bone):
    o = lib.obj_from_bm(name, bm, material)
    vg = o.vertex_groups.new(name=bone)
    vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    return o


def boxpart(name, center, size, material, bone, bevel=0.07):
    bm = lib.box_bm(center, size, bevel, 4)
    lib.uv_box_atlas(bm, center, size)
    return part(name, bm, material, bone)


# Outfits. "hero" is the star-print hoodie; the npc_* outfits come from textures.NPCS.
VARIANTS = {
    "hero": dict(prefix="", hat="beanie", strings=True),
    "npc_red": dict(prefix="npc_red_", hat="hair", hair=(92, 56, 32)),
    "npc_green": dict(prefix="npc_green_", hat="cap", hair=(24, 24, 28), cap=(30, 30, 34)),
    "npc_white": dict(prefix="npc_white_", hat="puff", hair=(22, 18, 16)),
    "npc_pink": dict(prefix="npc_pink_", hat="long", hair=(236, 196, 96)),
    "npc_yellow": dict(prefix="npc_yellow_", hat="cap", hair=(40, 26, 18), cap=(210, 50, 40)),
    "npc_orange": dict(prefix="npc_orange_", hat="hair", hair=(20, 18, 18)),
    "npc_stranger": dict(prefix="npc_stranger_", hat="hood", hair=(26, 26, 30)),
}


def headwear(v, parts):
    kind = v["hat"]
    if kind == "beanie":
        m = lib.mat("Beanie", image="beanie.png", rough=0.95)
        bb = lib.cylinder_bm((0, 0, 5.12), 0.715, 0.66, 40, bevel_top=0.3, bevel_segments=7)
        lib.uv_cylinder(bb, (0, 0), 4.79, 0.66)
        parts.append(part("Beanie", bb, m, "Head"))
        cb = lib.cylinder_bm((0, 0, 4.93), 0.745, 0.28, 40, bevel_top=0.05, bevel_bottom=0.05, bevel_segments=3)
        lib.uv_cylinder(cb, (0, 0), 4.79, 0.28)
        parts.append(part("BeanieCuff", cb, lib.mat("BeanieCuff", image="beanie_cuff.png", rough=0.95), "Head"))
        return
    hair = lib.mat("Hair", v["hair"], rough=0.8)
    if kind == "hood":  # hood up: wraps the top, sides and back, face stays visible
        hb = lib.cylinder_bm((0, 0.3, 4.66), 0.75, 1.36, 40, bevel_top=0.3, bevel_bottom=0.05, bevel_segments=6)
        lib.uv_world(hb)
        parts.append(part("Hood", hb, hair, "Head"))
        return
    # a cap of hair over the top of the head, a little lower at the back
    top = {"puff": (5.28, 0.78, 0.62), "long": (5.2, 0.71, 0.36)}.get(kind, (5.18, 0.7, 0.32))
    hb = lib.cylinder_bm((0, 0.03, top[0]), top[1], top[2], 40, bevel_top=min(0.3, top[2] * 0.8), bevel_segments=6)
    lib.uv_world(hb)
    parts.append(part("Hair", hb, hair, "Head"))
    back = lib.box_bm((0, 0.3, 4.75 if kind != "long" else 4.2), (1.3, 0.55, 0.7 if kind != "long" else 1.9), 0.2, 4)
    lib.uv_world(back)
    parts.append(part("HairBack", back, hair, "Head"))
    if kind == "cap":
        cap = lib.mat("Cap", v["cap"], rough=0.7)
        cb = lib.cylinder_bm((0, 0.02, 5.22), 0.72, 0.38, 40, bevel_top=0.3, bevel_segments=6)
        lib.uv_world(cb)
        parts.append(part("Cap", cb, cap, "Head"))
        br = lib.box_bm((0, -0.78, 5.08), (1.1, 0.75, 0.07), 0.03, 2)
        lib.uv_world(br)
        parts.append(part("Brim", br, cap, "Head"))


def build_body(v):
    pre = v["prefix"]
    m = {
        "torso": lib.mat("Shirt", image=f"{pre}torso.png", rough=0.9),
        "arm": lib.mat("Sleeve", image=f"{pre}arm.png", rough=0.8),
        "leg_l": lib.mat("PantsL", image=f"{pre}leg_l.png" if not pre else f"{pre}leg.png", rough=0.9),
        "leg_r": lib.mat("PantsR", image=f"{pre}leg_r.png" if not pre else f"{pre}leg.png", rough=0.9),
        "head": lib.mat("Skin", image=f"{pre}head.png", rough=0.55),
    }
    parts = [
        boxpart("Torso", (0, 0, 3.0), (2.0, 1.0, 2.0), m["torso"], "Torso"),
        boxpart("LeftArm", (1.5, 0, 3.0), (0.98, 0.98, 2.0), m["arm"], "LeftArm"),
        boxpart("RightArm", (-1.5, 0, 3.0), (0.98, 0.98, 2.0), m["arm"], "RightArm"),
        boxpart("LeftLeg", (0.505, 0, 1.0), (0.98, 0.98, 2.0), m["leg_l"], "LeftLeg"),
        boxpart("RightLeg", (-0.505, 0, 1.0), (0.98, 0.98, 2.0), m["leg_r"], "RightLeg"),
    ]
    # head: rounded cylinder sitting right on the torso, face wrapped around it
    hb = lib.cylinder_bm((0, 0, 4.6), 0.66, 1.2, 40, bevel_top=0.16, bevel_bottom=0.08)
    lib.uv_cylinder(hb, (0, 0), 4.0, 1.2)
    parts.append(part("Head", hb, m["head"], "Head"))
    headwear(v, parts)
    if v.get("strings"):  # hoodie drawstrings
        sm, am = lib.mat("Drawstring", (244, 196, 48), rough=0.6), lib.mat("Aglet", (200, 160, 40), rough=0.3, metal=0.6)
        for x, length in ((0.24, 0.62), (-0.24, 0.55)):
            s = lib.cylinder_bm((x, -0.535, 3.98 - length / 2), 0.04, length, 10)
            lib.uv_world(s)
            parts.append(part("String", s, sm, "Torso"))
            a = lib.cylinder_bm((x, -0.535, 3.98 - length - 0.06), 0.055, 0.14, 10, bevel_bottom=0.03, bevel_top=0.02)
            lib.uv_world(a)
            parts.append(part("Aglet", a, am, "Torso"))

    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    body.name = body.data.name = "Body"
    return body


def build_rig():
    data = bpy.data.armatures.new("Rig")
    rig = bpy.data.objects.new("Rig", data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (head, parent) in BONES.items():
        b = data.edit_bones.new(name)
        b.head, b.tail, b.roll = head, Vector(head) + Vector((0, 0, 0.5)), 0
        if parent:
            b.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def build_ball():
    import bmesh
    bm = bmesh.new()
    bm.loops.layers.uv.verify()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=0.58, calc_uvs=True)
    return lib.obj_from_bm("Ball", bm, lib.mat("Basketball", image="ball.png", rough=0.7))


def main():
    only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else list(VARIANTS)
    for name in only:
        lib.reset()
        body = build_body(VARIANTS[name])
        rig = build_rig()
        body.parent = rig
        body.modifiers.new("Armature", "ARMATURE").object = rig
        if name == "hero":
            ball = build_ball()
            ball.location = (2.4, -1.2, 0.58)  # parked beside the character; the animation moves it
            bpy.ops.wm.save_as_mainfile(filepath=BLEND)
            out = OUT
        else:
            out = os.path.join(ROOT, "src", "models", f"{name}.glb")
        lib.export_glb(out, export_skins=True, export_animations=False, export_apply=False,
                       export_image_format="JPEG", export_jpeg_quality=92)


if __name__ == "__main__":
    main()
