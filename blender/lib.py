"""Shared Blender helpers: bevelled boxes/cylinders with UVs, materials, export."""
import math
import os

import bpy  # must come before bmesh
import bmesh
from mathutils import Vector

TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), "textures")
_mats = {}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()


def mat(name, color=(0.8, 0.8, 0.8), image=None, rough=0.8, metal=0.0, emit=None, strength=1.0):
    """Principled material; colours are sRGB 0-255 or 0-1 tuples."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    if image:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(os.path.join(TEX, image), check_existing=True)
        nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = (*srgb(color), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    _mats[name] = m
    return m


def srgb(c):
    c = [v / 255 if max(c) > 1 else v for v in c]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def obj_from_bm(name, bm, material, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if material:
        o.data.materials.append(material)
    return o


def box_bm(center, size, bevel=0.06, segments=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.45),
                        segments=segments, affect="EDGES", profile=0.5)
    for v in bm.verts:
        v.co += Vector(center)
    return bm


def _dominant(n):
    a = [abs(n.x), abs(n.y), abs(n.z)]
    i = a.index(max(a))
    return i, (n.x, n.y, n.z)[i] > 0


def uv_box_atlas(bm, center, size):
    """3x2 atlas: front(-Y), back(+Y), left(+X) / right(-X), top(+Z), bottom(-Z). Matches textures.box_atlas."""
    uv = bm.loops.layers.uv.verify()
    cx, cy, cz = center
    w, d, h = size
    cells = {(1, False): (0, 0), (1, True): (1, 0), (0, True): (2, 0), (0, False): (0, 1), (2, True): (1, 1), (2, False): (2, 1)}
    for f in bm.faces:
        axis, pos = _dominant(f.normal)
        col, row = cells[(axis, pos)]
        for l in f.loops:
            x, y, z = (l.vert.co.x - cx) / w + 0.5, (l.vert.co.y - cy) / d + 0.5, (l.vert.co.z - cz) / h + 0.5
            u, v = {
                (1, False): (x, z), (1, True): (1 - x, z), (0, True): (y, z), (0, False): (1 - y, z),
                (2, True): (x, y), (2, False): (x, 1 - y)}[(axis, pos)]
            u, v = min(max(u, 0.004), 0.996), min(max(v, 0.004), 0.996)
            l[uv].uv = ((col + u) / 3, (row + v) / 2)


def uv_world(bm, scale=1.0):
    """Planar projection per face on its dominant axis, tiled every `scale` units."""
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        axis, pos = _dominant(f.normal)
        for l in f.loops:
            c = l.vert.co
            u, v = {0: (c.y if pos else -c.y, c.z), 1: (-c.x if pos else c.x, c.z), 2: (c.x, c.y)}[axis]
            l[uv].uv = (u / scale, v / scale)


def uv_cylinder(bm, center, zmin, height):
    """u around the Z axis with the front (-Y) at u=0.5; v up the height."""
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        us = []
        for l in f.loops:
            x, y = l.vert.co.x - center[0], l.vert.co.y - center[1]
            us.append(0.5 + math.atan2(x, -y) / (2 * math.pi) if abs(x) + abs(y) > 1e-5 else None)
        known = [u for u in us if u is not None] or [0.5]
        if max(known) - min(known) > 0.5:  # face crosses the seam at the back
            us = [u + 1 if u is not None and u < 0.5 else u for u in us]
        mean = sum(u for u in us if u is not None) / len(known)
        for l, u in zip(f.loops, us):
            l[uv].uv = (mean if u is None else u, (l.vert.co.z - zmin) / height)


def cylinder_bm(center, radius, depth, segments=32, bevel_top=0.0, bevel_bottom=0.0, bevel_segments=4):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=radius, radius2=radius, depth=depth)
    for z, off in ((depth / 2, bevel_top), (-depth / 2, bevel_bottom)):
        if off > 0:
            rim = [e for e in bm.edges if all(abs(v.co.z - z) < 1e-4 for v in e.verts)
                   and any(abs(v.co.z - z) > 1e-4 for f in e.link_faces for v in f.verts)]
            bmesh.ops.bevel(bm, geom=rim, offset=off, segments=bevel_segments, affect="EDGES", profile=0.5)
    for v in bm.verts:
        v.co += Vector(center)
    return bm


def prism_roof(center, width, depth, rise, overhang=0.5, thickness=0.25):
    """Gable roof along Y: returns bmesh of a triangular prism slab."""
    bm = bmesh.new()
    w, d = width / 2 + overhang, depth / 2 + overhang
    cx, cy, cz = center
    pts = [(-w, cz), (0, cz + rise), (w, cz)]
    inner = [(-w + thickness * 1.6, cz - thickness * 0.0 - thickness), (0, cz + rise - thickness * 1.4), (w - thickness * 1.6, cz - thickness)]
    front, back = [], []
    for ys, lst in ((-d, front), (d, back)):
        lst += [bm.verts.new((cx + x, cy + ys, z)) for x, z in pts + inner[::-1]]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    n = len(front)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([front[i], front[j], back[j], back[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def join_by_material(objs):
    """Merge static meshes that share a material: far fewer draw calls in Three.js."""
    groups = {}
    for o in objs:
        if o.type == "MESH" and len(o.data.materials) == 1:
            groups.setdefault(o.data.materials[0].name, []).append(o)
    for name, group in groups.items():
        if len(group) < 2:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for o in group:
            o.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        bpy.ops.object.join()
        group[0].name = f"M_{name}"


def export_glb(path, **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    opts = dict(filepath=path, export_format="GLB", export_yup=True, export_apply=True)
    opts.update(kw)
    bpy.ops.export_scene.gltf(**opts)
    print(f"Exported {path}  ({os.path.getsize(path) // 1024} KB)")
