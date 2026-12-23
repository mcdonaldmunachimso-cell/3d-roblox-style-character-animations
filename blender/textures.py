"""Paint every texture the character and scene use (PNG, generated with Pillow).

Run: .venv/bin/python blender/textures.py      -> blender/textures/*.png

Box parts use a 3x2 atlas (see box_atlas): front, back, left / right, top, bottom.
Each cell is painted at the face's true aspect, then squeezed into a 512px square,
so prints are never stretched on the model.
"""
import math
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "textures")
FONTS = os.path.join(os.path.dirname(ROOT), "assets", "fonts")
U = 384  # pixels per unit when painting a face
CELL = 1024

BLUE = (36, 66, 196)
BLUE_DK = (26, 48, 150)
BLUE_RIB = (30, 56, 170)
YELLOW = (244, 196, 48)
SKIN = (238, 196, 150)
STAR_COLS = [(255, 255, 255), (255, 255, 255), (250, 210, 70), (255, 150, 190), (140, 235, 200), (150, 200, 255)]


def font_serif(size):
    f = ImageFont.truetype(os.path.join(FONTS, "Fraunces.ttf"), size)
    try:
        f.set_variation_by_axes([72, 900, 100, 0])  # opsz, wght, SOFT, WONK -> heavy, soft, rounded serif
    except Exception:
        pass
    return f


def font_sans(size):
    f = ImageFont.truetype(os.path.join(FONTS, "Montserrat.ttf"), size)
    try:
        f.set_variation_by_axes([700])
    except Exception:
        pass
    return f


def _overlay(img, n):
    """Add a grey noise map (128 = no change) to an RGB image."""
    return ImageChops.add(img.convert("RGB"), Image.merge("RGB", (n, n, n)), scale=1.0, offset=-128)


def star(d, cx, cy, r, col, points=5, inner=0.45, rot=-math.pi / 2):
    pts = []
    for i in range(points * 2):
        rr = r if i % 2 == 0 else r * inner
        a = rot + i * math.pi / points
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=col)


def scatter_stars(img, seed, density=26, box=None):
    rnd = random.Random(seed)
    d = ImageDraw.Draw(img)
    w, h = img.size
    x0, y0, x1, y1 = box or (0, 0, w, h)
    n = int(density * (x1 - x0) * (y1 - y0) / (U * U))
    for _ in range(n):
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        r = rnd.choice([5, 6, 7, 8, 10, 12]) * U / 256
        col = rnd.choice(STAR_COLS)
        if rnd.random() < 0.25:
            d.ellipse([x - 2.5, y - 2.5, x + 2.5, y + 2.5], fill=col)
        else:
            star(d, x, y, r, col, points=rnd.choice([4, 5, 5]), rot=rnd.uniform(0, 6.28))


def fabric(w, h, col, seed):
    img = Image.new("RGB", (w, h), col)
    return _overlay(img, _noise_map(w, h, 7, seed))


def _noise_map(w, h, amt, seed):
    rnd = random.Random(seed)
    n = Image.new("L", (max(1, w // 3), max(1, h // 3)))
    n.putdata([128 + rnd.randint(-amt, amt) for _ in range(n.size[0] * n.size[1])])
    return n.resize((w, h), Image.BILINEAR)


def ribs(img, box, col, vertical=True, step=10):
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    d.rectangle(box, fill=col)
    if vertical:
        for x in range(int(x0), int(x1), step):
            d.line([(x, y0), (x, y1)], fill=tuple(max(0, c - 18) for c in col), width=3)
    else:
        for y in range(int(y0), int(y1), step):
            d.line([(x0, y), (x1, y)], fill=tuple(max(0, c - 18) for c in col), width=3)
    d.line([(x0, y0), (x1, y0)], fill=tuple(max(0, c - 35) for c in col), width=4)


def shade_edges(img, strength=38, width=0.18):
    """Darken towards the cell edges: fake ambient occlusion baked into the fabric."""
    w, h = img.size
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    bw = int(min(w, h) * width)
    for i in range(bw):
        v = int(strength * (1 - i / bw) ** 2)
        d.rectangle([i, i, w - 1 - i, h - 1 - i], outline=v)
    return Image.composite(Image.new("RGB", (w, h), (0, 0, 0)), img, m)


def box_atlas(name, size, painters):
    """size = (w, d, h) in units. painters: dict face -> fn(img) for front/back/left/right/top/bottom."""
    w, dpt, h = size
    dims = {"front": (w, h), "back": (w, h), "left": (dpt, h), "right": (dpt, h), "top": (w, dpt), "bottom": (w, dpt)}
    pos = {"front": (0, 0), "back": (1, 0), "left": (2, 0), "right": (0, 1), "top": (1, 1), "bottom": (2, 1)}
    atlas = Image.new("RGB", (CELL * 3, CELL * 2))
    for face, (fw, fh) in dims.items():
        img = painters[face](int(fw * U), int(fh * U))
        cx, cy = pos[face]
        atlas.paste(img.resize((CELL, CELL), Image.LANCZOS), (cx * CELL, (1 - cy) * CELL))
    atlas.save(os.path.join(OUT, name))


# ---------------- character ----------------
def hoodie_front(w, h):
    img = fabric(w, h, BLUE, 1)
    scatter_stars(img, 11)
    d = ImageDraw.Draw(img)
    # kangaroo pocket
    px0, py0, px1, py1 = w * 0.2, h * 0.63, w * 0.8, h * 0.88
    d.rounded_rectangle([px0 + 4, py0 + 6, px1 + 4, py1 + 6], 18, fill=(22, 40, 130))
    d.rounded_rectangle([px0, py0, px1, py1], 18, fill=(40, 72, 204))
    d.line([(px0 + 14, py0 + 12), (px1 - 14, py0 + 12)], fill=(28, 52, 160), width=3)
    scatter_stars(img, 12, 20, (int(px0) + 10, int(py0) + 20, int(px1) - 10, int(py1) - 10))
    # neckline
    d.ellipse([w * 0.32, -h * 0.1, w * 0.68, h * 0.1], fill=BLUE_DK)
    d.arc([w * 0.32, -h * 0.1, w * 0.68, h * 0.1], 0, 180, fill=(20, 36, 120), width=6)
    # print
    f = font_serif(int(h * 0.155))
    txt = "after dark!"
    tw = d.textlength(txt, font=f)
    d.text(((w - tw) / 2 + 4, h * 0.29 + 5), txt, font=f, fill=(150, 110, 20))
    d.text(((w - tw) / 2, h * 0.29), txt, font=f, fill=YELLOW)
    f2 = font_sans(int(h * 0.05))
    sub = "night league club"
    sw = d.textlength(sub, font=f2)
    d.text(((w - sw) / 2, h * 0.5), sub, font=f2, fill=(230, 232, 245))
    ribs(img, (0, h * 0.93, w, h), BLUE_RIB)
    return shade_edges(img)


def hoodie_back(w, h):
    img = fabric(w, h, BLUE, 2)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([w * 0.18, -h * 0.2, w * 0.82, h * 0.34], 120, fill=(30, 56, 176))
    d.rounded_rectangle([w * 0.18, -h * 0.2, w * 0.82, h * 0.34], 120, outline=(22, 42, 140), width=6)
    scatter_stars(img, 13)
    ribs(img, (0, h * 0.93, w, h), BLUE_RIB)
    return shade_edges(img)


def hoodie_side(seed):
    def p(w, h):
        img = fabric(w, h, BLUE, seed)
        scatter_stars(img, seed + 20)
        ribs(img, (0, h * 0.93, w, h), BLUE_RIB)
        return shade_edges(img)
    return p


def plain(col, seed=0, stars=False, edge=30):
    def p(w, h):
        img = fabric(w, h, col, seed)
        if stars:
            scatter_stars(img, seed + 50)
        return shade_edges(img, edge)
    return p


def arm_face(seed):
    def p(w, h):
        img = fabric(w, h, BLUE, seed)
        scatter_stars(img, seed + 30, box=(0, 0, w, int(h * 0.56)))
        d = ImageDraw.Draw(img)
        d.rectangle([0, h * 0.62, w, h], fill=SKIN)
        # soft shadow under the cuff
        for i in range(24):
            c = tuple(int(v * (0.78 + 0.22 * i / 24)) for v in SKIN)
            d.line([(0, h * 0.62 + i), (w, h * 0.62 + i)], fill=c)
        ribs(img, (0, h * 0.53, w, h * 0.62), BLUE_RIB)
        return shade_edges(img, 30)
    return p


def leg_face(seed, text=False):
    def p(w, h):
        img = fabric(w, h, BLUE, seed)
        scatter_stars(img, seed + 40)
        if text:
            f = font_serif(int(w * 0.3))
            t = Image.new("RGBA", (int(h * 0.85), int(w * 0.6)), (0, 0, 0, 0))
            dt = ImageDraw.Draw(t)
            dt.text((6, 4), "after dark!", font=f, fill=(150, 110, 20, 255))
            dt.text((0, 0), "after dark!", font=f, fill=YELLOW + (255,))
            t = t.rotate(-90, expand=True)
            img.paste(t, (int(w * 0.52), int(h * 0.06)), t)
        ribs(img, (0, h * 0.94, w, h), BLUE_RIB, vertical=True)
        return shade_edges(img, 34)
    return p


def head_tex(name="head.png", skin=SKIN, face="grin", seed=5, size=(3072, 1024), out_dir=None):
    """face: grin/smile/open/happy/flat (base looks) or a mood for the story faces:
    talk, sad, sadtalk, shock, angry, angrytalk, cry."""
    w, h = size  # cylinder: u = around, v = up; front of face at u=0.5
    img = fabric(w, h, skin, seed)
    d = ImageDraw.Draw(img)
    ppu_x, ppu_y = w / (2 * math.pi * 0.66), h / 1.2
    cx = w / 2
    ink = (18, 18, 22)
    ey = h - 0.62 * ppu_y  # eye centre, measured from the bottom of the head
    lw = int(0.024 * ppu_y)
    mood = face
    for s in (-1, 1):
        ex = cx + s * 0.2 * ppu_x
        ew, eh = 0.075 * ppu_x, 0.12 * ppu_y
        if mood == "shock":
            ew, eh = ew * 1.25, eh * 1.2
        # eyebrows tell the mood
        inner, outer = ex - s * ew * 1.1, ex + s * ew * 1.3
        brow = {"sad": (2.15, 1.55), "sadtalk": (2.15, 1.55), "cry": (2.15, 1.55), "angry": (1.35, 2.0), "angrytalk": (1.35, 2.0),
                "shock": (2.3, 2.2)}.get(mood)
        if brow:
            d.line([(inner, ey - eh * brow[0]), (outer, ey - eh * brow[1])], fill=ink, width=int(lw * 1.25))
        if mood in ("sadtalk", "cry") or (mood == "sad" and s == 1):  # tears
            tx, ty = ex + s * ew * 0.2, ey + eh * 1.05
            d.ellipse([tx - ew * 0.32, ty, tx + ew * 0.32, ty + eh * 0.75], fill=(120, 190, 255))
            d.rectangle([tx - ew * 0.16, ty + eh * 0.5, tx + ew * 0.16, ty + eh * (1.9 if mood == "cry" else 1.3)], fill=(140, 200, 255))
        if face == "happy":  # closed, upturned eyes
            d.arc([ex - ew * 1.3, ey - eh * 0.5, ex + ew * 1.3, ey + eh * 1.4], 200, 340, fill=ink, width=lw)
        else:
            d.ellipse([ex - ew, ey - eh, ex + ew, ey + eh], fill=ink)
            d.ellipse([ex - ew * 0.35 + ew * 0.2, ey - eh * 0.75, ex + ew * 0.35 + ew * 0.2, ey - eh * 0.2], fill=(255, 255, 255))
    my = h - 0.38 * ppu_y
    if mood in ("talk", "sadtalk", "angrytalk", "shock", "cry"):  # open mouth (speaking / shouting / gasping)
        mw, mh = {"talk": (0.085, 0.075), "sadtalk": (0.075, 0.065), "angrytalk": (0.12, 0.08), "shock": (0.08, 0.11), "cry": (0.11, 0.07)}[mood]
        mw, mh = mw * ppu_x, mh * ppu_y
        d.ellipse([cx - mw, my - mh * 0.6, cx + mw, my + mh * 1.2], fill=(40, 16, 20))
        d.ellipse([cx - mw * 0.55, my + mh * 0.35, cx + mw * 0.55, my + mh * 1.1], fill=(220, 90, 100))
    elif mood in ("sad", "angry"):  # frown
        pts = [(cx + (t / 30 - 0.5) * 0.36 * ppu_x, my + 0.06 * ppu_y - math.sin(t / 30 * math.pi) * 0.06 * ppu_y) for t in range(31)]
        d.line(pts, fill=ink, width=lw, joint="curve")
    elif face in ("open", "happy"):  # open smile
        mw, mh = 0.22 * ppu_x, 0.15 * ppu_y
        d.chord([cx - mw, my - mh * 1.2, cx + mw, my + mh], 0, 180, fill=(40, 16, 20))
        d.chord([cx - mw * 0.55, my + mh * 0.25, cx + mw * 0.55, my + mh * 0.95], 0, 180, fill=(220, 90, 100))
    elif face == "flat":
        d.line([(cx - 0.12 * ppu_x, my + 0.02 * ppu_y), (cx + 0.12 * ppu_x, my + 0.02 * ppu_y)], fill=ink, width=lw)
    else:
        tilt = 0.06 if face == "grin" else 0.0
        pts = []
        for i in range(61):
            t = i / 60
            x = cx + (t - 0.5) * 0.46 * ppu_x
            y = my + math.sin(t * math.pi) * 0.07 * ppu_y - t * tilt * ppu_y
            pts.append((x, y))
        d.line(pts, fill=ink, width=lw, joint="curve")
        for p in (pts[0], pts[-1]):
            d.ellipse([p[0] - lw / 2, p[1] - lw / 2, p[0] + lw / 2, p[1] + lw / 2], fill=ink)
    # soft shading: darker towards the back of the head
    m = Image.new("L", (w, h))
    md = ImageDraw.Draw(m)
    for x in range(w):
        a = abs((x / w) - 0.5) * 2
        md.line([(x, 0), (x, h)], fill=int(40 * a ** 1.5))
    img = Image.composite(Image.new("RGB", (w, h), tuple(int(c * 0.5) for c in skin)), img, m)
    if name.endswith(".jpg"):
        img.save(os.path.join(out_dir or OUT, name), quality=88)
    else:
        img.save(os.path.join(out_dir or OUT, name))


MOODS = ["talk", "sad", "sadtalk", "shock", "angry", "angrytalk", "happy", "cry"]


def face_set():
    """Story faces for every character -> src/models/faces/{id}_{mood}.jpg (+ {id}_base.jpg)."""
    out = os.path.join(os.path.dirname(ROOT), "src", "models", "faces")
    os.makedirs(out, exist_ok=True)
    cast = {"hero": (SKIN, "grin", 5)}
    cast.update({n: (o["skin"], o["face"], hash(n) % 50) for n, o in NPCS.items()})
    for n, (skin, base, seed) in cast.items():
        for mood in ["base"] + MOODS:
            head_tex(f"{n}_{mood}.jpg", skin, base if mood == "base" else mood, seed, size=(1536, 512), out_dir=out)
    print("faces ->", out)


# ---------------- other avatars (the neighbourhood cast) ----------------
NPCS = {  # name: shirt colour, print, sleeves, pants colour, shoes, shorts, skin, face
    "npc_red":    dict(shirt=(200, 40, 44), prt="stripe", sleeve="short", pants=(52, 78, 128), shoes=(30, 30, 34), shorts=False, skin=(232, 190, 150), face="smile"),
    "npc_green":  dict(shirt=(46, 140, 84), prt="circle", sleeve="long", pants=(120, 122, 130), shoes=(236, 236, 236), shorts=False, skin=(250, 214, 180), face="open"),
    "npc_white":  dict(shirt=(236, 236, 232), prt="heart", sleeve="short", pants=(34, 34, 40), shoes=(200, 40, 44), shorts=False, skin=(124, 80, 52), face="grin"),
    "npc_pink":   dict(shirt=(240, 140, 180), prt="none", sleeve="long", pants=(240, 240, 236), shoes=(240, 140, 180), shorts=False, skin=(246, 206, 170), face="happy"),
    "npc_yellow": dict(shirt=(246, 196, 40), prt="zip", sleeve="long", pants=(30, 40, 80), shoes=(30, 30, 34), shorts=False, skin=(198, 140, 96), face="smile"),
    "npc_stranger": dict(shirt=(30, 30, 36), prt="none", sleeve="long", pants=(46, 46, 52), shoes=(18, 18, 20), shorts=False, skin=(226, 216, 204), face="flat"),
    "npc_orange": dict(shirt=(232, 110, 36), prt="number", sleeve="short", pants=(190, 170, 120), shoes=(240, 240, 240), shorts=True, skin=(92, 60, 40), face="open"),
}


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


def tee_front(o, back=False):
    def p(w, h):
        img = fabric(w, h, o["shirt"], 41)
        d = ImageDraw.Draw(img)
        dk = shade(o["shirt"], 0.75)
        if not back:
            d.ellipse([w * 0.34, -h * 0.08, w * 0.66, h * 0.08], fill=shade(o["shirt"], 0.6))
            k = o["prt"]
            if k == "stripe":
                d.rectangle([0, h * 0.36, w, h * 0.46], fill=(245, 245, 240))
            elif k == "circle":
                d.ellipse([w * 0.36, h * 0.28, w * 0.64, h * 0.56], outline=(245, 245, 240), width=int(w * 0.035))
            elif k == "heart":
                cx, cy, r = w * 0.5, h * 0.38, w * 0.07
                d.ellipse([cx - 2 * r, cy - r, cx, cy + r], fill=(230, 60, 110))
                d.ellipse([cx, cy - r, cx + 2 * r, cy + r], fill=(230, 60, 110))
                d.polygon([(cx - 2 * r + 4, cy + r * 0.3), (cx + 2 * r - 4, cy + r * 0.3), (cx, cy + 2.4 * r)], fill=(230, 60, 110))
            elif k == "zip":
                d.line([(w / 2, 0), (w / 2, h)], fill=shade(o["shirt"], 0.55), width=int(w * 0.02))
                d.rectangle([w * 0.06, h * 0.62, w * 0.3, h * 0.66], fill=dk)
                d.rectangle([w * 0.7, h * 0.62, w * 0.94, h * 0.66], fill=dk)
            elif k == "number":
                f = font_sans(int(h * 0.4))
                tw = d.textlength("23", font=f)
                d.text(((w - tw) / 2, h * 0.2), "23", font=f, fill=(250, 250, 245))
        d.rectangle([0, h * 0.95, w, h], fill=dk)
        return shade_edges(img, 34)
    return p


def npc_arm(o):
    def p(w, h):
        cut = 0.38 if o["sleeve"] == "short" else 0.62
        img = fabric(w, h, o["skin"], 42)
        d = ImageDraw.Draw(img)
        d.rectangle([0, 0, w, h * cut], fill=o["shirt"])
        d.rectangle([0, h * (cut - 0.04), w, h * cut], fill=shade(o["shirt"], 0.75))
        for i in range(int(h * 0.05)):
            d.line([(0, h * cut + i), (w, h * cut + i)], fill=shade(o["skin"], 0.8 + 0.2 * i / (h * 0.05)))
        return shade_edges(img, 30)
    return p


def npc_leg(o):
    def p(w, h):
        img = fabric(w, h, o["pants"], 43)
        d = ImageDraw.Draw(img)
        if o["shorts"]:
            d.rectangle([0, h * 0.42, w, h], fill=o["skin"])
            d.rectangle([0, h * 0.38, w, h * 0.42], fill=shade(o["pants"], 0.8))
        d.rectangle([0, h * 0.88, w, h], fill=o["shoes"])
        d.line([(0, h * 0.88), (w, h * 0.88)], fill=shade(o["shoes"], 0.7), width=6)
        return shade_edges(img, 34)
    return p


def npc_textures():
    for name, o in NPCS.items():
        box_atlas(f"{name}_torso.png", (2, 1, 2), {
            "front": tee_front(o), "back": tee_front(o, True), "left": tee_front(o, True), "right": tee_front(o, True),
            "top": plain(o["shirt"], 44, edge=50), "bottom": plain(shade(o["shirt"], 0.7), 45)})
        arm = {f: npc_arm(o) for f in ["front", "back", "left", "right"]}
        arm.update(top=plain(o["shirt"], 46), bottom=plain(o["skin"], 47))
        box_atlas(f"{name}_arm.png", (1, 1, 2), arm)
        leg = {f: npc_leg(o) for f in ["front", "back", "left", "right"]}
        leg.update(top=plain(o["pants"], 48), bottom=plain(o["shoes"], 49))
        box_atlas(f"{name}_leg.png", (1, 1, 2), leg)
        head_tex(f"{name}_head.png", o["skin"], o["face"], seed=hash(name) % 50)


def beanie_tex():
    w, h = 1024, 512
    img = fabric(w, h, (34, 58, 170), 6)
    d = ImageDraw.Draw(img)
    for x in range(0, w, 12):
        d.line([(x, 0), (x, h)], fill=(26, 46, 144), width=4)
    img.save(os.path.join(OUT, "beanie.png"))
    cuff = fabric(w, 256, (40, 66, 186), 7)
    d = ImageDraw.Draw(cuff)
    for x in range(0, w, 10):
        d.line([(x, 0), (x, 256)], fill=(30, 52, 156), width=4)
    star(d, w / 2 + 4, 132, 64, (150, 110, 20))
    star(d, w / 2, 126, 64, YELLOW)
    cuff.save(os.path.join(OUT, "beanie_cuff.png"))


def ball_tex():
    w, h = 1024, 512
    img = fabric(w, h, (226, 128, 46), 8)
    img = _overlay(img, _noise_map(w, h, 16, 9).filter(ImageFilter.GaussianBlur(0.5)))
    d = ImageDraw.Draw(img)
    lc, lw = (40, 22, 14), 9
    d.line([(0, h / 2), (w, h / 2)], fill=lc, width=lw)
    for u in (0, 0.5):
        d.line([(u * w + 2, 0), (u * w + 2, h)], fill=lc, width=lw)
    for u in (0.25, 0.75):  # curved panel seams
        pts = [(u * w + math.sin(v / h * math.pi) * 0 + 70 * math.cos(v / h * math.pi * 2) * (1 if u < .5 else -1) * 0.6, v) for v in range(0, h + 1, 4)]
        d.line(pts, fill=lc, width=lw)
    img.save(os.path.join(OUT, "ball.png"))


# ---------------- environment ----------------
def tile(name, w, h, fn, seed):
    img = Image.new("RGB", (w, h))
    fn(img, random.Random(seed))
    img.save(os.path.join(OUT, name))


def concrete(img, r):
    w, h = img.size
    base = _overlay(Image.new("RGB", (w, h), (150, 150, 146)), _noise_map(w, h, 14, 3))
    d = ImageDraw.Draw(base)
    for _ in range(140):
        x, y = r.uniform(0, w), r.uniform(0, h)
        c = r.randint(118, 140)
        d.ellipse([x, y, x + r.uniform(1, 5), y + r.uniform(1, 5)], fill=(c, c, c - 3))
    for _ in range(4):  # hairline cracks
        x, y = r.uniform(0, w), r.uniform(0, h)
        pts = [(x, y)]
        for _ in range(12):
            x += r.uniform(-14, 14); y += r.uniform(4, 16); pts.append((x, y))
        d.line(pts, fill=(118, 118, 114), width=1)
    d.line([(0, 0), (w, 0)], fill=(125, 125, 121), width=3)  # slab joints
    d.line([(0, 0), (0, h)], fill=(125, 125, 121), width=3)
    img.paste(base)


def asphalt(img, r):
    w, h = img.size
    base = _overlay(Image.new("RGB", (w, h), (46, 47, 52)), _noise_map(w, h, 12, 4))
    d = ImageDraw.Draw(base)
    for _ in range(500):
        x, y = r.uniform(0, w), r.uniform(0, h)
        c = r.randint(58, 78)
        d.point((x, y), fill=(c, c, c))
    img.paste(base)


def sidewalk(img, r):
    w, h = img.size
    base = _overlay(Image.new("RGB", (w, h), (178, 176, 170)), _noise_map(w, h, 10, 5))
    d = ImageDraw.Draw(base)
    d.line([(0, 0), (w, 0)], fill=(140, 138, 132), width=4)
    img.paste(base)


def grass(img, r):
    w, h = img.size
    base = _overlay(Image.new("RGB", (w, h), (64, 112, 50)), _noise_map(w, h, 16, 6))
    d = ImageDraw.Draw(base)
    for _ in range(1400):
        x, y = r.uniform(0, w), r.uniform(0, h)
        g = r.randint(85, 140)
        d.line([(x, y), (x + r.uniform(-1, 1), y - r.uniform(2, 5))], fill=(int(g * 0.55), g, int(g * 0.4)))
    img.paste(base)


def wood_fence(img, r):
    w, h = img.size  # one tile = 4 boards
    d = ImageDraw.Draw(img)
    bw = w // 4
    for i in range(4):
        tone = r.randint(-12, 12)
        col = (150 + tone, 104 + tone, 64 + tone)
        board = _overlay(Image.new("RGB", (bw, h), col), _noise_map(bw, h, 10, i))
        bd = ImageDraw.Draw(board)
        for _ in range(9):  # grain
            x = r.uniform(4, bw - 4)
            bd.line([(x, 0), (x + r.uniform(-3, 3), h)], fill=(col[0] - 22, col[1] - 18, col[2] - 12), width=1)
        img.paste(board, (i * bw, 0))
        d.line([(i * bw, 0), (i * bw, h)], fill=(70, 46, 28), width=4)


def siding(col, seed):
    def fn(img, r):
        w, h = img.size
        base = _overlay(Image.new("RGB", (w, h), col), _noise_map(w, h, 6, seed))
        d = ImageDraw.Draw(base)
        step = h // 8
        for y in range(0, h, step):
            d.line([(0, y), (w, y)], fill=tuple(int(c * 0.72) for c in col), width=3)
            d.line([(0, y + 3), (w, y + 3)], fill=tuple(min(255, int(c * 1.06)) for c in col), width=1)
        img.paste(base)
    return fn


def shingles(col, seed):
    def fn(img, r):
        w, h = img.size
        base = _overlay(Image.new("RGB", (w, h), col), _noise_map(w, h, 10, seed))
        d = ImageDraw.Draw(base)
        step = h // 8
        for i, y in enumerate(range(0, h, step)):
            d.line([(0, y), (w, y)], fill=tuple(int(c * 0.6) for c in col), width=3)
            off = (step // 2) * (i % 2)
            for x in range(off, w, step):
                d.line([(x, y), (x, y + step)], fill=tuple(int(c * 0.75) for c in col), width=2)
        img.paste(base)
    return fn


def court_lines(img, r):
    """Half-court markings over concrete, whole texture spans the slab."""
    concrete_img = Image.new("RGB", img.size)
    concrete(concrete_img, r)
    tiled = Image.new("RGB", img.size)
    w, h = img.size
    t = concrete_img.resize((w // 4, h // 4))
    for x in range(0, w, w // 4):
        for y in range(0, h, h // 4):
            tiled.paste(t, (x, y))
    d = ImageDraw.Draw(tiled)
    lc, lw = (232, 232, 226), 8
    # hoop on the right edge (u=1), centre line v=.5
    d.rectangle([w * 0.70, h * 0.36, w * 0.995, h * 0.64], outline=lc, width=lw)
    d.ellipse([w * 0.6, h * 0.36, w * 0.8, h * 0.64], outline=lc, width=lw)
    d.arc([w * 0.32, h * 0.06, w * 1.32, h * 0.94], 90, 270, fill=lc, width=lw)
    d.rectangle([w * 0.005, h * 0.005, w * 0.995, h * 0.995], outline=lc, width=lw)
    img.paste(_overlay(tiled, _noise_map(w, h, 6, 9)))


def main():
    os.makedirs(OUT, exist_ok=True)
    box_atlas("torso.png", (2, 1, 2), {
        "front": hoodie_front, "back": hoodie_back, "left": hoodie_side(3), "right": hoodie_side(4),
        "top": plain(BLUE_DK, 5, edge=50), "bottom": plain(BLUE_DK, 6)})
    arm = {f: arm_face(i + 10) for i, f in enumerate(["front", "back", "left", "right"])}
    arm.update(top=plain(BLUE, 15, True), bottom=plain(SKIN, 16))
    box_atlas("arm.png", (1, 1, 2), arm)
    for side, txt in (("leg_l.png", True), ("leg_r.png", False)):
        leg = {f: leg_face(i + 20 + (5 if txt else 0), txt and f == "front") for i, f in enumerate(["front", "back", "left", "right"])}
        leg.update(top=plain(BLUE, 30), bottom=plain(BLUE_DK, 31))
        box_atlas(side, (1, 1, 2), leg)
    head_tex()
    npc_textures()
    beanie_tex()
    ball_tex()
    tile("concrete.png", 512, 512, concrete, 1)
    tile("court.png", 2048, 2048, court_lines, 2)
    tile("asphalt.png", 512, 512, asphalt, 3)
    tile("sidewalk.png", 256, 256, sidewalk, 4)
    tile("grass.png", 512, 512, grass, 5)
    tile("fence.png", 512, 512, wood_fence, 6)
    for name, col in HOUSE_COLORS.items():
        tile(f"siding_{name}.png", 256, 256, siding(col, hash(name) % 99), 7)
    for name, col in ROOF_COLORS.items():
        tile(f"roof_{name}.png", 256, 256, shingles(col, hash(name) % 99), 8)
    print("textures ->", OUT, len(os.listdir(OUT)), "files")


HOUSE_COLORS = {"yellow": (214, 178, 84), "blue": (52, 84, 190), "white": (226, 226, 222), "pink": (214, 160, 170),
                "red": (150, 48, 40), "brown": (176, 120, 72), "sage": (140, 160, 130), "grey": (150, 152, 158)}
ROOF_COLORS = {"dark": (52, 52, 60), "brown": (96, 52, 40), "red": (130, 44, 36)}



# ---------------------------------------------------------------- the school (story: "You are not alone")
def bricks(img, r):
    w, h = img.size
    base = _overlay(Image.new("RGB", (w, h), (196, 196, 190)), _noise_map(w, h, 8, 12))
    d = ImageDraw.Draw(base)
    bh, bw = h // 16, w // 8
    for row in range(16):
        off = (bw // 2) * (row % 2)
        for col in range(-1, 9):
            x0, y0 = col * bw + off + 2, row * bh + 2
            c = (r.randint(150, 176), r.randint(66, 80), r.randint(52, 62))
            d.rectangle([x0, y0, x0 + bw - 4, y0 + bh - 4], fill=c)
    img.paste(_overlay(base, _noise_map(w, h, 10, 13)))


def school_sign(img, r):
    w, h = img.size
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, h], fill=(26, 46, 104))
    d.rectangle([14, 14, w - 14, h - 14], outline=(250, 214, 90), width=10)
    f = font_sans(int(h * 0.5))
    txt = "MAPLE HILL SCHOOL"
    tw = d.textlength(txt, font=f)
    if tw > w * 0.9:
        f = font_sans(int(h * 0.5 * w * 0.9 / tw)); tw = d.textlength(txt, font=f)
    d.text(((w - tw) / 2, h * 0.2), txt, font=f, fill=(255, 255, 255))


def school_textures():
    tile("brick.png", 512, 512, bricks, 21)
    tile("school_sign.png", 2048, 256, school_sign, 22)
    print("school textures ->", OUT)


def chalkboard(img, r):
    w, h = img.size
    base = _overlay(Image.new("RGB", (w, h), (38, 74, 58)), _noise_map(w, h, 10, 31))
    d = ImageDraw.Draw(base)
    for _ in range(40):  # old chalk smudges
        x, y = r.uniform(0, w), r.uniform(0, h)
        d.ellipse([x, y, x + r.uniform(40, 160), y + r.uniform(10, 40)], fill=(54, 92, 74))
    chalk = (236, 240, 232)
    f = font_sans(int(h * 0.2))
    for txt, y in (("Welcome back, class!", 0.12), ("Be kind to everyone :)", 0.42)):
        tw = d.textlength(txt, font=f)
        d.text(((w - tw) / 2, h * y), txt, font=f, fill=chalk)
    f2 = font_sans(int(h * 0.13))
    d.text((w * 0.08, h * 0.74), "2 + 3 = 5", font=f2, fill=(250, 226, 120))
    d.text((w * 0.62, h * 0.74), "Mon 17 Dec", font=f2, fill=chalk)
    img.paste(base.filter(ImageFilter.GaussianBlur(0.8)))


def poster(col, txt, seed):
    def fn(img, r):
        w, h = img.size
        d = ImageDraw.Draw(img)
        d.rectangle([0, 0, w, h], fill=col)
        d.rectangle([10, 10, w - 10, h - 10], outline=(255, 255, 255), width=8)
        f = font_sans(int(h * 0.16))
        for i, line in enumerate(txt.split("|")):
            tw = d.textlength(line, font=f)
            d.text(((w - tw) / 2, h * (0.22 + i * 0.26)), line, font=f, fill=(255, 255, 255))
    return fn


def classroom_textures():
    tile("chalkboard.png", 2048, 640, chalkboard, 30)
    tile("poster_a.png", 512, 640, poster((230, 90, 80), "READ|EVERY|DAY", 1), 32)
    tile("poster_b.png", 512, 640, poster((60, 140, 210), "YOU|CAN DO|IT!", 2), 33)
    tile("poster_c.png", 512, 640, poster((90, 170, 90), "BE A|GOOD|FRIEND", 3), 34)
    print("classroom textures ->", OUT)


if __name__ == "__main__":
    import sys
    if "--faces" in sys.argv:
        face_set()
    elif "--school" in sys.argv:
        school_textures()
        classroom_textures()
    else:
        main()
