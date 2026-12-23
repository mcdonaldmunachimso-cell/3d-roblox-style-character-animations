"""Guardian angel: little blocky figure, halo, 2 feathered wings + 2 (hidden) demon wings.

Run:  .venv/bin/python blender/build_angel.py   ->  src/models/angel.glb
Nodes for Three.js: Angel (root) > AngelBody, Halo, WingL, WingR, DemonL, DemonR.
Each wing's origin is its shoulder joint, so rotating the node flaps the wing.
Blender coords: Z up, the angel faces -Y; left wings extend +X.
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "models", "angel.glb")


def ellipsoid(bm, center, radii, rot_y=0.0, seg=12):
    tmp = bmesh.new()
    bmesh.ops.create_uvsphere(tmp, u_segments=seg, v_segments=8, radius=1)
    m = Matrix.Translation(Vector(center)) @ Matrix.Rotation(rot_y, 4, "Y") @ Matrix.Diagonal((*radii, 1))
    bmesh.ops.transform(tmp, matrix=m, verts=tmp.verts)
    me = bpy.data.meshes.new("tmp")
    tmp.to_mesh(me)
    tmp.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def feather_wing(side):
    """Fan of rounded feathers from the shoulder (origin), extending toward side*X."""
    bm = bmesh.new()
    feathers = [(70, 1.05), (52, 1.35), (34, 1.5), (16, 1.45), (-2, 1.3), (-20, 1.05), (-36, 0.8)]
    for ang, L in feathers:
        a = math.radians(ang)
        d = Vector((math.cos(a) * side, 0, math.sin(a)))
        c = d * (0.12 + L / 2)
        ellipsoid(bm, (c.x, 0.02, c.z), (L / 2, 0.035, 0.13), rot_y=-a if side > 0 else a - math.pi)
    for ang, L in [(55, 0.6), (30, 0.7), (5, 0.62), (-18, 0.5)]:  # coverts: short, plump
        a = math.radians(ang)
        d = Vector((math.cos(a) * side, 0, math.sin(a)))
        c = d * (0.1 + L / 2)
        ellipsoid(bm, (c.x, -0.03, c.z), (L / 2, 0.05, 0.16), rot_y=-a if side > 0 else a - math.pi)
    lib.uv_world(bm)
    return bm


def demon_wing(side, mem, bone):
    """Bat wing: finger bones from the shoulder with a scalloped membrane between them."""
    fingers = [(48, 1.55), (18, 1.8), (-10, 1.6), (-38, 1.2)]
    tips = [Vector((math.cos(math.radians(a)) * L * side, 0.0, math.sin(math.radians(a)) * L)) for a, L in fingers]
    # membrane: root -> tip -> scallop -> tip ...
    bm = bmesh.new()
    root = bm.verts.new((0, 0, 0))
    ring = []
    for i, t in enumerate(tips):
        ring.append(bm.verts.new(t))
        if i < len(tips) - 1:
            mid = (t + tips[i + 1]) * 0.5 * 0.68
            ring.append(bm.verts.new(mid))
    for i in range(len(ring) - 1):
        bm.faces.new([root, ring[i], ring[i + 1]] if side > 0 else [root, ring[i + 1], ring[i]])
    lib.uv_world(bm)
    mem_bm = bm
    bones = bmesh.new()
    for t in tips:
        L = t.length
        cyl = lib.cylinder_bm((0, 0, 0), 0.035, L, 8)
        rot = Vector((0, 0, 1)).rotation_difference(t.normalized()).to_matrix().to_4x4()
        bmesh.ops.transform(cyl, matrix=Matrix.Translation(t / 2) @ rot, verts=cyl.verts)
        me = bpy.data.meshes.new("tmp"); cyl.to_mesh(me); cyl.free(); bones.from_mesh(me); bpy.data.meshes.remove(me)
    # claw at the top joint
    claw = bmesh.new()
    bmesh.ops.create_cone(claw, cap_ends=True, segments=8, radius1=0.07, radius2=0.0, depth=0.28)
    t0 = tips[0]
    rot = Vector((0, 0, 1)).rotation_difference(Vector((0.3 * side, 0, 1)).normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(claw, matrix=Matrix.Translation(t0 + Vector((0.05 * side, 0, 0.12))) @ rot, verts=claw.verts)
    me = bpy.data.meshes.new("tmp"); claw.to_mesh(me); claw.free(); bones.from_mesh(me); bpy.data.meshes.remove(me)
    lib.uv_world(bones)
    a = lib.obj_from_bm("m", mem_bm, mem, smooth=False)
    b = lib.obj_from_bm("b", bones, bone, smooth=True)
    bpy.ops.object.select_all(action="DESELECT")
    a.select_set(True); b.select_set(True)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.join()
    return a


def main():
    lib.reset()
    white = lib.mat("AngelRobe", (250, 250, 255), rough=0.6, emit=(220, 230, 255), strength=0.35)
    skin = lib.mat("AngelSkin", (250, 220, 190), rough=0.6, emit=(255, 230, 200), strength=0.15)
    ink = lib.mat("AngelEyes", (15, 15, 20), rough=0.4)
    feather = lib.mat("Feather", (255, 255, 255), rough=0.7, emit=(225, 235, 255), strength=0.6)
    gold = lib.mat("Halo", (255, 214, 90), rough=0.3, metal=0.3, emit=(255, 205, 90), strength=4)
    mem = lib.mat("DemonMembrane", (60, 8, 22), rough=0.6, emit=(200, 10, 40), strength=0.8)
    bone = lib.mat("DemonBone", (24, 10, 14), rough=0.5, emit=(120, 0, 20), strength=0.3)

    root = bpy.data.objects.new("Angel", None)
    bpy.context.collection.objects.link(root)

    parts = []
    robe = lib.box_bm((0, 0, 0.62), (0.72, 0.5, 0.8), 0.12, 3); lib.uv_world(robe)
    parts.append(lib.obj_from_bm("Robe", robe, white))
    hem = lib.cylinder_bm((0, 0, 0.24), 0.42, 0.16, 24, bevel_bottom=0.05); lib.uv_world(hem)
    parts.append(lib.obj_from_bm("Hem", hem, white))
    for x in (0.47, -0.47):
        arm = lib.box_bm((x, 0, 0.72), (0.22, 0.22, 0.56), 0.08, 2); lib.uv_world(arm)
        parts.append(lib.obj_from_bm("Arm", arm, white))
        hand = lib.box_bm((x, 0, 0.39), (0.2, 0.2, 0.14), 0.06, 2); lib.uv_world(hand)
        parts.append(lib.obj_from_bm("Hand", hand, skin))
    head = lib.cylinder_bm((0, 0, 1.33), 0.3, 0.52, 24, bevel_top=0.09, bevel_bottom=0.06); lib.uv_world(head)
    parts.append(lib.obj_from_bm("Head", head, skin))
    for x in (0.1, -0.1):
        eye = lib.box_bm((x, -0.29, 1.37), (0.06, 0.04, 0.11), 0.02, 2); lib.uv_world(eye)
        parts.append(lib.obj_from_bm("Eye", eye, ink))
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    body.name = "AngelBody"
    body.parent = root

    halo = bmesh.new()
    bmesh.ops.create_cone(halo, cap_ends=False, segments=32, radius1=0.3, radius2=0.3, depth=0.01)
    lib.uv_world(halo)
    h = lib.obj_from_bm("Halo", halo, gold)
    h.modifiers.new("ring", "WIREFRAME").thickness = 0.07
    h.location = (0, 0, 1.8)
    h.parent = root

    for name, side in (("WingL", 1), ("WingR", -1)):
        w = lib.obj_from_bm(name, feather_wing(side), feather, smooth=True)
        w.location = (0.2 * side, 0.3, 0.95)
        w.parent = root
    for name, side in (("DemonL", 1), ("DemonR", -1)):
        d = demon_wing(side, mem, bone)
        d.name = name
        d.location = (0.18 * side, 0.36, 0.7)
        d.parent = root

    lib.export_glb(OUT, export_apply=True)


if __name__ == "__main__":
    main()
