"""Build the night-time suburb: street, houses, cars, lamps, trees, hills and the backyard court.

Run:  .venv/bin/python blender/build_scene.py   (after blender/textures.py)
Out:  src/models/scene.glb, blender/scene.blend

Layout (Blender coords, Z up; Three.js gets x, z, -y):
  street along Y at x=0 · houses at x=±18 · backyard court centred at (37, 0), hoop on the +X side
  · fence round the backyard · second row of houses beyond it · hills on the horizon.
Empties exported for Three.js: Lamp_* (street-lamp bulbs), PorchLight, Spot_Court.
"""
import math
import os
import random
import sys

import bpy  # must come before bmesh
import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402
from textures import HOUSE_COLORS, ROOF_COLORS  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "models", "scene.glb")
BLEND = os.path.join(ROOT, "blender", "scene.blend")
R = random.Random(7)
OBJS = []


def add(name, bm, material, smooth=False):
    o = lib.obj_from_bm(name, bm, material, smooth)
    OBJS.append(o)
    return o


def box(name, center, size, material, bevel=0.0, uv_scale=None, seg=2):
    bm = lib.box_bm(center, size, bevel, seg)
    lib.uv_world(bm, uv_scale or 4)
    return add(name, bm, material, smooth=bevel > 0)


def cyl(name, center, r, h, material, seg=16, rot=None, bevel=0.0):
    bm = lib.cylinder_bm((0, 0, 0), r, h, seg, bevel, bevel, 2)
    if rot:
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=rot)
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(center))
    lib.uv_world(bm, 2)
    return add(name, bm, material, smooth=True)


def empty(name, loc):
    e = bpy.data.objects.new(name, None)
    e.location = loc
    bpy.context.collection.objects.link(e)


def plane_uv(name, x0, y0, x1, y1, z, material, uv=None):
    """Flat quad; uv = (u0, v0, u1, v1) spans it, or tiles every 4 units."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z))]
    f = bm.faces.new(vs)
    layer = bm.loops.layers.uv.verify()
    for l in f.loops:
        x, y = l.vert.co.x, l.vert.co.y
        if uv:
            l[layer].uv = (uv[0] + (x - x0) / (x1 - x0) * (uv[2] - uv[0]), uv[1] + (y - y0) / (y1 - y0) * (uv[3] - uv[1]))
        else:
            l[layer].uv = (x / 4, y / 4)
    return add(name, bm, material)


# ---------------------------------------------------------------- materials
def M():
    m = {
        "grass": lib.mat("Grass", image="grass.png", rough=1),
        "asphalt": lib.mat("Asphalt", image="asphalt.png", rough=0.95),
        "sidewalk": lib.mat("Sidewalk", image="sidewalk.png", rough=0.95),
        "court": lib.mat("Court", image="court.png", rough=0.9),
        "fence": lib.mat("Fence", image="fence.png", rough=0.95),
        "fencepost": lib.mat("FencePost", (110, 74, 44), rough=0.95),
        "line": lib.mat("RoadLine", (230, 190, 60), rough=0.8),
        "trim": lib.mat("Trim", (236, 236, 230), rough=0.7),
        "door": lib.mat("Door", (92, 56, 36), rough=0.8),
        "doorhole": lib.mat("DoorHole", (14, 10, 10), rough=1.0),
        "glass_lit": lib.mat("WindowLit", (255, 214, 150), rough=0.4, emit=(255, 196, 120), strength=2.5),
        "glass_dark": lib.mat("WindowDark", (34, 44, 66), rough=0.15, metal=0.3),
        "brick": lib.mat("Chimney", (120, 62, 50), rough=0.95),
        "pole": lib.mat("LampPole", (40, 42, 46), rough=0.6, metal=0.5),
        "bulb": lib.mat("LampBulb", (255, 236, 200), emit=(255, 220, 160), strength=8),
        "bark": lib.mat("Bark", (84, 58, 40), rough=1),
        "leaf": lib.mat("Leaves", (40, 86, 44), rough=1),
        "leaf2": lib.mat("Leaves2", (52, 100, 50), rough=1),
        "hill": lib.mat("Hill", (44, 92, 46), rough=1),
        "hill2": lib.mat("HillFar", (38, 78, 44), rough=1),
        "tire": lib.mat("Tire", (26, 26, 28), rough=0.9),
        "head": lib.mat("Headlight", (255, 250, 220), emit=(255, 244, 210), strength=4),
        "tail": lib.mat("Taillight", (200, 30, 30), emit=(255, 40, 30), strength=3),
        "carglass": lib.mat("CarGlass", (30, 38, 52), rough=0.1, metal=0.4),
        "board": lib.mat("Backboard", (246, 246, 244), rough=0.5),
        "red": lib.mat("BoardRed", (210, 40, 36), rough=0.6),
        "rim": lib.mat("Rim", (232, 96, 30), rough=0.4, metal=0.4),
        "net": lib.mat("Net", (240, 240, 240), rough=0.9),
        "table": lib.mat("Table", (240, 240, 236), rough=0.8),
        "pizza": lib.mat("PizzaBox", (232, 200, 120), rough=0.9),
        "porch": lib.mat("PorchLamp", (255, 230, 180), emit=(255, 214, 150), strength=6),
        "brickwall": lib.mat("SchoolBrick", image="brick.png", rough=0.95),
        "schoolsign": lib.mat("SchoolSign", image="school_sign.png", rough=0.6),
        "schooldoor": lib.mat("SchoolDoor", (40, 70, 140), rough=0.5),
        "flag": lib.mat("Flag", (220, 60, 50), rough=0.8),
        "benchwood": lib.mat("BenchWood", (150, 96, 54), rough=0.85),
        "classfloor": lib.mat("ClassFloor", (186, 140, 96), rough=0.6),
        "classwall": lib.mat("ClassWall", (238, 228, 204), rough=0.9),
        "wainscot": lib.mat("Wainscot", (110, 160, 196), rough=0.8),
        "boardframe": lib.mat("BoardFrame", (120, 84, 52), rough=0.8),
        "chalkboard": lib.mat("Chalkboard", image="chalkboard.png", rough=0.9),
        "classsky": lib.mat("ClassSky", (200, 230, 255), emit=(210, 235, 255), strength=3.0),
        "ceillight": lib.mat("CeilLight", (255, 252, 240), emit=(255, 248, 230), strength=5.0),
        "chair": lib.mat("Chair", (230, 120, 60), rough=0.5),
        "poster_a": lib.mat("PosterA", image="poster_a.png", rough=0.8),
        "poster_b": lib.mat("PosterB", image="poster_b.png", rough=0.8),
        "poster_c": lib.mat("PosterC", image="poster_c.png", rough=0.8),
    }
    for c in HOUSE_COLORS:
        m[f"siding_{c}"] = lib.mat(f"Siding_{c}", image=f"siding_{c}.png", rough=0.85)
    for c in ROOF_COLORS:
        m[f"roof_{c}"] = lib.mat(f"Roof_{c}", image=f"roof_{c}.png", rough=0.9)
    for name, col in {"green": (60, 130, 80), "white": (230, 230, 228), "orange": (220, 110, 40), "red": (190, 40, 40),
                      "blue": (50, 90, 170), "grey": (120, 124, 130)}.items():
        m[f"car_{name}"] = lib.mat(f"Car_{name}", col, rough=0.35, metal=0.2)
    for name, col in {"pink": (255, 150, 200), "mint": (140, 230, 190), "gold": (250, 200, 70), "violet": (170, 140, 250)}.items():
        m[f"balloon_{name}"] = lib.mat(f"Balloon_{name}", col, rough=0.25)
    return m


# ---------------------------------------------------------------- props
def gable(center, width, depth, rise, material):
    bm = bmesh.new()
    cx, cy, cz = center
    w, d = width / 2, depth / 2
    tri = [(-w, cz), (0, cz + rise), (w, cz)]
    f = [bm.verts.new((cx + x, cy - d, z)) for x, z in tri]
    b = [bm.verts.new((cx + x, cy + d, z)) for x, z in tri]
    bm.faces.new(f[::-1]); bm.faces.new(b)
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new([f[i], f[j], b[j], b[i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    lib.uv_world(bm, 4)
    return add("Gable", bm, material)


def house(m, x, y, facing, color, roof, stories=1, lit=0.5, width=10.0, depth=9.0, porch=True, back_lit=None,
          k=1.0, door_w=1.4, porch_d=3.2, porch_h=0.5, hero_door=False, ws=1.0, count_w=None):
    """facing = +1: front door faces +X, -1: faces -X. Ridge runs along Y (parallel to the street).
    k scales the whole house about its centre (the hero's big house); hero_door exports an opening door."""
    first = len(OBJS)
    h = 4.6 if stories == 1 else 8.4
    siding = m[f"siding_{color}"]
    box("House", (x, y, h / 2), (depth, width, h), siding)
    rise = depth * 0.42
    gable((x, y, h), depth, width, rise, siding)
    rb = lib.prism_roof((x, y, h - 0.1), depth, width, rise + 0.1, overhang=0.6, thickness=0.3)
    lib.uv_world(rb, 4)
    add("Roof", rb, m[f"roof_{roof}"])
    if R.random() < 0.7:
        box("Chimney", (x - facing * depth * 0.18, y + width * 0.3, h + rise * 0.75), (1.0, 1.2, rise * 0.9 + 1.4), m["brick"])
    # windows on the front and back walls
    for side in (facing, -facing):
        wx = x + side * (depth / 2 + 0.05)
        is_back = side != facing
        for s in range(stories):
            zc = 2.5 + s * 3.8
            cw = count_w or width
            cols = [-3.0, 3.0] if (s == 0 and not is_back) else [-3.0, 0.0, 3.0] if cw > 9 else [-2.2, 2.2]
            for wy in [c * ws for c in cols]:
                if s == 0 and not is_back and abs(wy) < 1.5 * ws:
                    continue
                on = (back_lit if (is_back and back_lit is not None) else R.random() < lit)
                box("WinFrame", (wx, y + wy, zc), (0.2, 1.7 * ws + 0.2 * (1 - ws), 2.1), m["trim"], bevel=0.04)
                box("Glass", (wx + side * 0.06, y + wy, zc), (0.2, 1.36 * ws + 0.2 * (1 - ws), 1.76), m["glass_lit" if on else "glass_dark"])
                box("Mullion", (wx + side * 0.13, y + wy, zc), (0.06, 0.1, 1.76), m["trim"])
                box("Mullion", (wx + side * 0.13, y + wy, zc), (0.06, 1.36 * ws + 0.2 * (1 - ws), 0.1), m["trim"])
    if porch:
        fx = x + facing * (depth / 2)
        if not hero_door:
            box("Door", (fx + facing * 0.06, y, 1.6), (0.2, door_w, 3.0), m["door"])
        if not hero_door:
            box("DoorTrim", (fx + facing * 0.03, y, 1.65), (0.16, door_w + 0.4, 3.3), m["trim"])
        box("Porch", (fx + facing * porch_d / 2, y, porch_h / 2), (porch_d, 4.6, porch_h), m["sidewalk"], bevel=0.05)
        for py in (-2.0, 2.0):
            box("PorchPost", (fx + facing * (porch_d - 0.3), y + py, 2.0), (0.28, 0.28, 3.5), m["trim"], bevel=0.04)
        box("PorchRoof", (fx + facing * (porch_d / 2 + 0.1), y, 3.9), (porch_d + 0.4, 5.2, 0.35), m[f"roof_{roof}"], bevel=0.05)
        box("PorchLamp", (fx + facing * 0.15, y + door_w / 2 + 0.5, 3.0), (0.25, 0.3, 0.4), m["porch"])
    if k != 1.0:
        for o in OBJS[first:]:
            for v in o.data.vertices:
                v.co.x = x + (v.co.x - x) * k
                v.co.y = y + (v.co.y - y) * k
                v.co.z *= k
            bm = bmesh.new()
            bm.from_mesh(o.data)
            lib.uv_world(bm, 4)
            bm.to_mesh(o.data)
            bm.free()
    if porch and hero_door:
        # a real door that swings open (kept separate, hinge at its origin) and a dark doorway behind it
        fx = x + facing * depth * k / 2
        dw, dh = door_w * k, 3.0 * k
        box("DoorTrim", (fx + facing * 0.02, y, 0.1 + (dh + 0.45) / 2), (0.1, dw + 0.7, dh + 0.45), m["trim"])
        box("DoorHole", (fx + facing * 0.1, y, 0.2 + dh / 2), (0.04, dw, dh), m["doorhole"])
        bm = lib.box_bm((0, dw / 2, dh / 2), (0.2, dw - 0.04, dh - 0.04), 0.03, 2)
        lib.uv_world(bm, 4)
        d = lib.obj_from_bm("HeroDoor", bm, m["door"], smooth=False)
        d.location = (fx + facing * 0.13, y - dw / 2, 0.2)
        knob = lib.obj_from_bm("HeroDoorKnob", lib.box_bm((facing * 0.2, dw - 0.45, dh * 0.47), (0.22, 0.22, 0.22), 0.05, 2), m["trim"], smooth=True)
        knob.parent = d
    return (h + rise) * k


def tree(m, x, y, s=1.0):
    cyl("Trunk", (x, y, 1.6 * s), 0.35 * s, 3.2 * s, m["bark"], 8)
    for i, (dx, dy, dz, r) in enumerate([(0, 0, 4.2, 2.3), (0.9, 0.4, 5.4, 1.7), (-0.8, -0.5, 5.0, 1.6)]):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r * s)
        for v in bm.verts:
            v.co += Vector((R.uniform(-.15, .15), R.uniform(-.15, .15), R.uniform(-.15, .15))) * s
        bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((x + dx * s, y + dy * s, dz * s)))
        lib.uv_world(bm)
        add("Leaves", bm, m["leaf" if i % 2 == 0 else "leaf2"])


def car(m, x, y, heading, color):
    """heading +1 drives toward +Y."""
    c = m[f"car_{color}"]
    box("CarBody", (x, y, 0.95), (2.3, 4.8, 1.0), c, bevel=0.18, seg=3)
    box("CarCabin", (x, y - heading * 0.3, 1.85), (2.0, 2.6, 0.95), c, bevel=0.15, seg=3)
    box("CarGlass", (x, y - heading * 0.3, 1.85), (2.04, 2.3, 0.7), m["carglass"], bevel=0.08)
    for dx in (-1.05, 1.05):
        for dy in (-1.55, 1.55):
            cyl("Wheel", (x + dx, y + dy, 0.5), 0.5, 0.42, m["tire"], 14, rot=_rot_y(90), bevel=0.06)
        box("Headlight", (x + dx * 0.75, y + heading * 2.41, 1.05), (0.45, 0.06, 0.25), m["head"])
        box("Taillight", (x + dx * 0.8, y - heading * 2.41, 1.05), (0.4, 0.06, 0.22), m["tail"])


def _rot_y(deg):
    from mathutils import Matrix
    return Matrix.Rotation(math.radians(deg), 3, "Y")


def lamp(m, x, y, side, i):
    """side = direction toward the street (+1 or -1 in X)."""
    cyl("LampPole", (x, y, 3.6), 0.14, 7.2, m["pole"], 10)
    box("LampArm", (x + side * 1.0, y, 7.1), (2.1, 0.18, 0.18), m["pole"])
    box("LampHead", (x + side * 2.0, y, 7.0), (1.1, 0.6, 0.3), m["pole"], bevel=0.06)
    box("LampBulb", (x + side * 2.0, y, 6.83), (0.8, 0.4, 0.06), m["bulb"])
    empty(f"Lamp_{i}", (x + side * 2.0, y, 6.6))


def hill(m, x, y, sx, sy, sz, mat):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * sx + x, v.co.y * sy + y, v.co.z * sz - sz * 0.15))
    lib.uv_world(bm, 20)
    add("Hill", bm, m[mat], smooth=True)


def fence_run(m, a, b, height=4.6):
    a, b = Vector(a), Vector(b)
    d = b - a
    L = d.length
    ang = math.atan2(d.y, d.x)
    mid = (a + b) / 2
    bm = lib.box_bm((0, 0, 0), (L, 0.18, height), 0)
    from mathutils import Matrix
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(ang, 3, "Z"))
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((mid.x, mid.y, height / 2)))
    lib.uv_world(bm, 4)
    add("Fence", bm, m["fence"])
    n = int(L // 6) + 1
    for i in range(n + 1):
        p = a + d * (i / n)
        box("FencePost", (p.x, p.y, height / 2 + 0.1), (0.4, 0.4, height + 0.2), m["fencepost"])


def hoop(m, x, y):
    cyl("HoopPole", (x + 1.6, y, 5.2), 0.2, 10.4, m["pole"], 14)
    box("HoopArm", (x + 0.8, y, 9.6), (1.6, 0.3, 0.3), m["pole"])
    box("Backboard", (x, y, 10.0), (0.16, 6.0, 3.6), m["board"], bevel=0.05)
    for (cy, cz, sy, sz) in ((0, 10.75, 2.2, 0.14), (0, 9.15, 2.2, 0.14), (-1.05, 9.95, 0.14, 1.74), (1.05, 9.95, 0.14, 1.74)):
        box("BoardSquare", (x - 0.1, y + cy, cz), (0.04, sy, sz), m["red"])
    for (cy, cz, sy, sz) in ((0, 11.8, 6.0, 0.12), (0, 8.2, 6.0, 0.12), (-3.0, 10, 0.12, 3.6), (3.0, 10, 0.12, 3.6)):
        box("BoardEdge", (x - 0.1, y + cy, cz), (0.06, sy, sz), m["red"])
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=24, radius1=0.95, radius2=0.95, depth=0.12)
    rim = bm.edges[:]
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((x - 1.15, y, 9.0)))
    lib.uv_world(bm)
    o = add("Rim", bm, m["rim"])
    o.modifiers.new("solid", "WIREFRAME").thickness = 0.09
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=12, radius1=0.6, radius2=0.92, depth=1.5)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 0.1], cuts=2)
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((x - 1.15, y, 8.2)))
    lib.uv_world(bm)
    o = add("Net", bm, m["net"])
    o.modifiers.new("wire", "WIREFRAME").thickness = 0.035


def party(m, x, y):
    box("PartyTable", (x, y, 1.4), (2.4, 5.0, 0.15), m["table"], bevel=0.04)
    for dy in (-2.2, 2.2):
        for dx in (-1.0, 1.0):
            box("TableLeg", (x + dx, y + dy, 0.7), (0.12, 0.12, 1.4), m["table"])
    for dy in (-1.4, 0, 1.4):
        box("PizzaBox", (x, y + dy, 1.56), (1.3, 1.3, 0.18), m["pizza"], bevel=0.02)
    for i, (dx, dy, dz) in enumerate([(-1.4, -2.6, 4.6), (-1.0, -2.9, 5.3), (-1.6, -2.2, 5.0), (1.2, 2.7, 4.8), (1.5, 2.3, 5.4)]):
        col = ["pink", "mint", "gold", "violet"][i % 4]
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=0.42)
        for v in bm.verts:
            v.co.z *= 1.2
        bmesh.ops.translate(bm, verts=bm.verts, vec=Vector((x + dx, y + dy, dz)))
        lib.uv_world(bm)
        add("Balloon", bm, m[f"balloon_{col}"], smooth=True)
        box("String", (x + dx * 0.95, y + dy * 0.95, (dz + 1.5) / 2), (0.03, 0.03, dz - 1.9), m["trim"])


def vquad(name, y0, y1, z0, z1, x, material):
    """Upright quad facing -X (toward the street from the east side); the texture reads left to right."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((x, y1, z0), (x, y0, z0), (x, y0, z1), (x, y1, z1))]
    f = bm.faces.new(vs)
    layer = bm.loops.layers.uv.verify()
    for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[layer].uv = uv
    return add(name, bm, material)


def school(m, fx=15.0, y0=146.0, y1=192.0):
    """A big two-storey brick school beside the street (east side, front faces the street at x=fx)."""
    depth, fh = 16.0, 7.0                    # characters are ~5.5 tall, so the floors are tall
    cx, cy, H = fx + depth / 2, (y0 + y1) / 2, 2 * fh
    w = y1 - y0
    box("School", (cx, cy, H / 2), (depth, w, H), m["brickwall"], uv_scale=6)
    box("SchoolParapet", (cx, cy, H + 0.5), (depth + 0.6, w + 0.6, 1.0), m["trim"])
    box("SchoolRoof", (cx, cy, H + 0.3), (depth - 0.4, w - 0.4, 0.4), m["roof_dark"])
    box("SchoolBand", (fx - 0.05, cy, fh), (0.3, w, 0.5), m["trim"])
    box("SchoolBase", (fx - 0.05, cy, 0.4), (0.4, w + 0.2, 0.8), m["trim"])
    # windows: two rows along the front, a gap for the entrance in the middle
    for f in range(2):
        zc = f * fh + 3.6
        for wy in [y0 + 3.5 + i * 5.2 for i in range(9)]:
            if f == 0 and abs(wy - cy) < 5.5:
                continue
            box("SchoolWinFrame", (fx - 0.1, wy, zc), (0.25, 3.8, 4.0), m["trim"], bevel=0.05)
            box("Glass", (fx - 0.18, wy, zc), (0.2, 3.3, 3.5), m["glass_lit" if R.random() < 0.25 else "glass_dark"])
            box("Mullion", (fx - 0.27, wy, zc), (0.08, 0.14, 3.5), m["trim"])
            box("Mullion", (fx - 0.27, wy, zc + 0.4), (0.08, 3.3, 0.14), m["trim"])
    # entrance: double doors, frame, canopy on posts, steps
    box("SchoolDoorFrame", (fx - 0.1, cy, 3.5), (0.3, 6.6, 7.0 - 0.2), m["trim"])
    for dy in (-1.55, 1.55):
        box("SchoolDoor", (fx - 0.2, cy + dy, 3.1), (0.2, 3.0, 6.0), m["schooldoor"], bevel=0.04)
        box("SchoolDoorGlass", (fx - 0.32, cy + dy, 4.2), (0.06, 1.6, 2.4), m["glass_dark"])
    box("Canopy", (fx - 2.6, cy, 7.6), (5.6, 9.0, 0.45), m["trim"], bevel=0.06)
    for dy in (-4.0, 4.0):
        box("CanopyPost", (fx - 5.0, cy + dy, 3.8), (0.4, 0.4, 7.6), m["trim"], bevel=0.05)
    for i in range(3):
        box("Step", (fx - 1.0 - i * 0.9, cy, 0.15 + (2 - i) * 0.12), (1.0 + i * 0.0 + 0.9 * (2 - i), 8.0, 0.3 + (2 - i) * 0.24), m["sidewalk"])
    # the sign over the canopy
    box("SignBack", (fx - 0.15, cy, 10.0), (0.2, 18.4, 2.6), m["trim"])
    vquad("SchoolSign", cy - 9.0, cy + 9.0, 8.85, 11.15, fx - 0.3, m["schoolsign"])
    # schoolyard between the sidewalk and the school, a flagpole, benches
    plane_uv("Schoolyard", 8.2, y0 - 2, fx, y1 + 2, 0.06, m["sidewalk"])
    cyl("Flagpole", (11.0, cy + 11.0, 7.0), 0.12, 14.0, m["pole"], 10)
    box("Flag", (11.0, cy + 12.4, 12.9), (0.06, 2.6, 1.7), m["flag"])
    for by in (y0 + 4.0, y1 - 4.0):
        bench(m, 12.6, by)
    empty("SchoolBench", (12.6, y0 + 4.0, 0))


def bench(m, x, y):
    """Bench along Y, seat facing -X (toward the street)."""
    box("BenchSeat", (x, y, 1.25), (1.2, 7.0, 0.2), m["benchwood"], bevel=0.04)
    box("BenchBack", (x + 0.55, y, 2.1), (0.18, 7.0, 1.1), m["benchwood"], bevel=0.04)
    for dy in (-3.1, 3.1):
        box("BenchLeg", (x, y + dy, 0.62), (1.0, 0.18, 1.25), m["pole"])


# ---------------------------------------------------------------- classroom (a closed set below the town)
# Written in Three.js coordinates (x, y up, z) and converted: Blender = (x, -z, y).
ROOM = dict(x0=-15.0, x1=15.0, z0=47.0, z1=73.0, floor=-40.0, h=11.0)
DESKS = [(-8, 56), (0, 56), (8, 56), (-8, 62), (0, 62), (8, 62), (-8, 68), (0, 68), (8, 68)]


def tbox(name, c, size, material, bevel=0.0, uv_scale=None):
    return box(name, (c[0], -c[2], c[1]), (size[0], size[2], size[1]), material, bevel, uv_scale)


def zquad(name, x0, x1, y0, y1, z, material):
    """Upright quad at Three z, facing +z (into the room from the front wall); texture reads left to right."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((x0, -z, y0), (x1, -z, y0), (x1, -z, y1), (x0, -z, y1))]
    f = bm.faces.new(vs)
    layer = bm.loops.layers.uv.verify()
    for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[layer].uv = uv
    return add(name, bm, material)


def xquad(name, z0, z1, y0, y1, x, material):
    """Upright quad on the back wall side (Three x), facing +x or -x; used for posters."""
    bm = bmesh.new()
    vs = [bm.verts.new(p) for p in ((x, -z0, y0), (x, -z1, y0), (x, -z1, y1), (x, -z0, y1))]
    f = bm.faces.new(vs)
    layer = bm.loops.layers.uv.verify()
    for l, uv in zip(f.loops, ((1, 0), (0, 0), (0, 1), (1, 1))):
        l[layer].uv = uv
    return add(name, bm, material)


def classroom(m):
    r = ROOM
    x0, x1, z0, z1, fl, h = r["x0"], r["x1"], r["z0"], r["z1"], r["floor"], r["h"]
    cx, cz, w, d = (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0
    tbox("ClassFloor", (cx, fl - 0.2, cz), (w + 1, 0.4, d + 1), m["classfloor"], uv_scale=3)
    tbox("ClassCeiling", (cx, fl + h + 0.2, cz), (w + 1, 0.4, d + 1), m["trim"])
    tbox("ClassWall", (cx, fl + h / 2, z0 - 0.2), (w + 1, h, 0.4), m["classwall"])      # front (board)
    tbox("ClassWall", (cx, fl + h / 2, z1 + 0.2), (w + 1, h, 0.4), m["classwall"])      # back
    tbox("ClassWall", (x0 - 0.2, fl + h / 2, cz), (0.4, h, d + 1), m["classwall"])      # windows side
    tbox("ClassWall", (x1 + 0.2, fl + h / 2, cz), (0.4, h, d + 1), m["classwall"])      # door side
    for (xx, zz, sx, sz) in ((cx, z0 + 0.05, w, 0.12), (cx, z1 - 0.05, w, 0.12), (x0 + 0.05, cz, 0.12, d), (x1 - 0.05, cz, 0.12, d)):
        tbox("Wainscot", (xx, fl + 1.6, zz), (sx, 3.2, sz), m["wainscot"])
    # chalkboard
    tbox("BoardFrame", (cx, fl + 5.6, z0 + 0.1), (19.0, 5.6, 0.2), m["boardframe"])
    zquad("Chalkboard", cx - 9.0, cx + 9.0, fl + 3.1, fl + 8.1, z0 + 0.22, m["chalkboard"])
    tbox("ChalkTray", (cx, fl + 2.85, z0 + 0.4), (18.0, 0.15, 0.5), m["boardframe"])
    # windows: bright daylight
    for zz in (51.5, 60.0, 68.5):
        tbox("ClassWinFrame", (x0 + 0.05, fl + 6.0, zz), (0.3, 5.0, 5.4), m["trim"])
        tbox("ClassSky", (x0 + 0.12, fl + 6.0, zz), (0.2, 4.4, 4.8), m["classsky"])
        tbox("Mullion", (x0 + 0.25, fl + 6.0, zz), (0.1, 4.4, 0.16), m["trim"])
        tbox("Mullion", (x0 + 0.25, fl + 6.0, zz), (0.1, 0.16, 4.8), m["trim"])
    # door and posters
    tbox("ClassDoor", (x1 - 0.12, fl + 3.4, 52.0), (0.2, 6.8, 3.6), m["schooldoor"], bevel=0.04)
    for i, (zz, mat) in enumerate(((60.0, "poster_a"), (64.5, "poster_b"), (69.0, "poster_c"))):
        xquad("Poster", zz + 1.6, zz - 1.6, fl + 4.6, fl + 8.6, x1 - 0.06, m[mat])
    # ceiling lights
    for lx in (-7.5, 7.5):
        for lz in (54.0, 66.0):
            tbox("CeilLight", (lx, fl + h - 0.1, lz), (4.0, 0.2, 1.4), m["ceillight"])
    # teacher desk
    tbox("TeacherDesk", (-8.0, fl + 1.5, 50.6), (5.0, 3.0, 2.4), m["benchwood"], bevel=0.05)
    tbox("Apple", (-6.8, fl + 3.25, 50.4), (0.5, 0.5, 0.5), m["flag"], bevel=0.2)
    # student desks: kid sits at (x, z) facing -z, desk top in front
    for (dx, dz) in DESKS:
        tbox("DeskTop", (dx, fl + 2.85, dz - 2.4), (3.4, 0.2, 2.0), m["benchwood"], bevel=0.04)
        tbox("DeskBox", (dx, fl + 2.45, dz - 2.4), (3.0, 0.6, 1.8), m["pole"])
        for ox in (-1.45, 1.45):
            tbox("DeskLeg", (dx + ox, fl + 1.2, dz - 2.4), (0.18, 2.4, 1.6), m["pole"])
        tbox("ChairSeat", (dx, fl + 1.25, dz), (2.4, 0.2, 2.0), m["chair"], bevel=0.04)
        tbox("ChairBack", (dx, fl + 2.4, dz + 1.0), (2.4, 2.0, 0.2), m["chair"], bevel=0.04)
        for ox in (-1.0, 1.0):
            for oz in (-0.8, 0.8):
                tbox("ChairLeg", (dx + ox, fl + 0.6, dz + oz), (0.14, 1.2, 0.14), m["pole"])


# ---------------------------------------------------------------- layout
def main():
    lib.reset()
    m = M()
    plane_uv("Ground", -300, -300, 300, 300, 0, m["grass"])
    # street, centre dashes, sidewalks, curbs
    plane_uv("Street", -5, -220, 5, 220, 0.03, m["asphalt"])
    for y in range(-216, 220, 7):
        box("Dash", (0, y, 0.045), (0.22, 3.2, 0.03), m["line"])
    for s in (-1, 1):
        box("Sidewalk", (s * 6.6, 0, 0.12), (3.2, 440, 0.24), m["sidewalk"], uv_scale=3)
    houses_w = [("yellow", "red"), ("pink", "dark"), ("blue", "dark"), ("white", "dark"), ("sage", "brown"), ("red", "dark"),
                ("brown", "dark"), ("grey", "red"), ("white", "brown"), ("yellow", "dark")]
    lamp_i = 0
    for k, y in enumerate(range(-128, 140, 16)):
        for side in (-1, 1):
            if side == 1 and y == 0:
                # the court house: its back windows glow onto the backyard
                house(m, 20.1, 0, -1, "blue", "dark", stories=2, back_lit=True, width=8.6, depth=6.6,
                      k=2.0, door_w=2.25, porch_d=2.2, porch_h=0.25, hero_door=True)
                continue
            col, roof = houses_w[(k * 3 + (side + 1) * 2) % len(houses_w)]
            # every house is built at the same scale as the hero's house (k=2), so doors and walls
            # are taller than the 5.4-unit characters; the front wall stays 13.6 from the street centre
            jx, jy = R.uniform(-1, 1), R.uniform(-1.5, 1.5)
            st = 1 if R.random() < 0.55 else 2
            w, d = R.uniform(9, 11), R.uniform(8.5, 10)
            bw, bd = w * 0.58, d * 0.6
            house(m, side * (13.6 + bd + jx * 0.3), y + jy * 0.6, -side, col, roof, stories=st, lit=0.45,
                  width=bw, depth=bd, k=2.0, ws=0.58, count_w=w, door_w=1.2, porch_d=2.0, porch_h=0.25)
            if R.random() < 0.7:
                tx, ty, ts = R.uniform(10, 12), R.uniform(5, 7), R.uniform(0.8, 1.2)
                lamp_here = k % 2 == 0 and side == (1 if k % 4 == 0 else -1)
                if not lamp_here:   # a tree on the lawn between two porches
                    tree(m, side * (9.9 + (tx - 10) * 0.3), y + 8 + (ty - 6) * 0.8, ts * 1.15)
        if k % 2 == 0:
            lamp(m, 8.6 * (1 if k % 4 == 0 else -1), y + 8, -1 if k % 4 == 0 else 1, lamp_i)
            lamp_i += 1
    party(m, -11, 24)
    # parked and moving cars
    for y, side, col in [(-70, 1, "green"), (-46, 1, "green"), (-20, -1, "white"), (-12, 1, "red"), (30, -1, "orange"),
                         (52, 1, "grey"), (-96, -1, "blue"), (80, -1, "white"), (110, 1, "orange")]:
        car(m, side * 3.4, y, side, col)

    # backyard court behind the blue house
    plane_uv("Court", 28, -8, 46, 8, 0.05, m["court"], uv=(0, 0, 1, 1))
    plane_uv("Yard", 23, -18, 50, 18, 0.02, m["sidewalk"])
    hoop(m, 45.6, 0)
    fence_run(m, (50, -18), (50, 18))
    fence_run(m, (23, -18), (50, -18))
    fence_run(m, (23, 18), (50, 18))
    # red shed (left of the hoop from the court)
    box("Shed", (43, -13.5, 2.8), (7, 6, 5.6), m["siding_red"])
    gable((43, -13.5, 5.6), 7, 6, 2.4, m["siding_red"])
    rb = lib.prism_roof((43, -13.5, 5.5), 7, 6, 2.5, overhang=0.5, thickness=0.3)
    lib.uv_world(rb, 4)
    add("ShedRoof", rb, m["roof_dark"])
    box("ShedDoor", (39.45, -13.5, 1.8), (0.15, 2.6, 3.4), m["trim"], bevel=0.03)
    empty("PorchLight", (27.1, 0, 8.0))  # on the back of the (big) blue house
    box("Floodlight", (23.25, 0, 6.6), (0.4, 0.8, 0.4), m["porch"], bevel=0.05)
    empty("Spot_Court", (37, 0, 0))
    # second row of houses beyond the fence (backs to us)
    for y in range(-56, 60, 15):
        col, roof = houses_w[(y // 15 + 5) % len(houses_w)]
        house(m, 63 + R.uniform(-1, 1), y + R.uniform(-1, 1), 1, col, roof, stories=2 if R.random() < 0.5 else 1, lit=0.5, porch=False,
              width=5.6, depth=5.0, k=2.0, ws=0.58, count_w=10.0)
    for x, y, s in [(53, -24, 1.3), (54, 20, 1.2), (27, -24, 1.0), (56, 4, 1.4), (75, -10, 1.5), (74, 30, 1.6), (-30, -40, 1.5)]:
        tree(m, x, y, s)
    for i in range(40):  # scattered trees on the far lawns
        side = R.choice([-1, 1])
        tree(m, side * R.uniform(30, 90), R.uniform(-200, 200), R.uniform(1.0, 1.8))
    # hills ring
    for x, y, sx, sy, sz, mt in [(-150, 0, 80, 160, 38, "hill"), (170, 40, 90, 120, 44, "hill"), (150, -160, 110, 90, 50, "hill2"),
                                 (-140, -230, 120, 90, 46, "hill2"), (0, -290, 160, 80, 60, "hill2"), (0, 300, 160, 80, 55, "hill2"),
                                 (140, 230, 100, 90, 48, "hill"), (-160, 220, 100, 90, 42, "hill")]:
        hill(m, x, y, sx, sy, sz, mt)

    school(m)  # last, so the random layout above stays the same
    classroom(m)
    lib.join_by_material(OBJS)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    lib.export_glb(OUT, export_image_format="JPEG", export_jpeg_quality=88)


if __name__ == "__main__":
    main()
