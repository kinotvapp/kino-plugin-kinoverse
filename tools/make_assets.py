"""Generates every Kino Salta asset (sprites, sounds, level1.tmj, level preview). Deterministic; re-run any time.
Usage: python tools/make_assets.py   (needs Pillow)"""
import sys
import json, math, os, random, struct, wave
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SPR, AUD, ASSETS = (os.path.join(ROOT, "game", d) for d in ("sprites", "audio", "assets"))
MASCOT = "C:/Users/User/Downloads/-2147483648_-210035.webp"
OUT, RED, WHITE = (26, 23, 24, 255), (236, 72, 66, 255), (255, 255, 255, 255)
S = 4  # supersampling
for d in (SPR, AUD, ASSETS):
    os.makedirs(d, exist_ok=True)

def rgba(h, a=255):
    h = h.lstrip("#"); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def canvas(w, h): return Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0))

def outline(img, r):
    """Round dark outline of radius r (final px) around the alpha silhouette."""
    r *= S
    a = img.split()[3].filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(r / 3)).point(lambda v: 255 if v > 90 else 0)
    base = Image.new("RGBA", img.size, OUT); base.putalpha(a); base.alpha_composite(img); return base

def down(img, w, h): return img.resize((w, h), Image.LANCZOS)
def sc(*v): return [x * S for x in v]
def save(img, path): img.save(path); print("wrote", os.path.relpath(path, ROOT))

# ---------------------------------------------------------------- mascot
m = Image.open(MASCOT).convert("RGBA")
m = m.crop(m.getbbox())
player = m.resize((round(m.width * 256 / m.height), 256), Image.LANCZOS)
for f in ("box.png",):
    p = os.path.join(SPR, f)
    if os.path.exists(p): os.remove(p)
save(player, os.path.join(SPR, "player.png"))
icon = canvas(512, 512)
ImageDraw.Draw(icon).rounded_rectangle(sc(0, 0, 511, 511), radius=110 * S, fill=RED)
ImageDraw.Draw(icon).rounded_rectangle(sc(0, 330, 511, 511), radius=110 * S, fill=(205, 52, 48, 255))
ic = down(icon, 512, 512)
mm = m.resize((round(m.width * 400 / m.height), 400), Image.LANCZOS)
ic.alpha_composite(mm, ((512 - mm.width) // 2, 56))
save(ic.resize((256, 256), Image.LANCZOS), os.path.join(ROOT, "icon.png"))  # Kino takes icons up to 128 KB

# ---------------------------------------------------------------- enemy
rng = random.Random(7)
def make_enemy():
    L = canvas(96, 96); d = ImageDraw.Draw(L)
    for x0 in (70, 214):
        d.ellipse(sc(x0 // 4 + 0, 74, x0 // 4 + 26, 92), fill=rgba("#4a4446"))
    mask = Image.new("L", L.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(sc(10, 17, 86, 80), radius=30 * S, fill=255)
    noise = Image.new("RGBA", L.size)
    nd = ImageDraw.Draw(noise); cell = 12
    for y in range(0, L.size[1], cell):
        for x in range(0, L.size[0], cell):
            v = rng.randint(70, 235)
            c = (v, v, v, 255)
            if rng.random() < 0.08: c = rng.choice([(90, 220, 235, 255), (235, 90, 200, 255)])
            nd.rectangle([x, y, x + cell, y + cell], fill=c)
        nd.rectangle([0, y + cell - 4, L.size[0], y + cell - 1], fill=(0, 0, 0, 55))  # scanline
    L.paste(noise, (0, 0), mask)
    d = ImageDraw.Draw(L)
    for cx in (35, 61):  # eyes
        d.ellipse(sc(cx - 9, 33, cx + 9, 58), fill=WHITE, outline=OUT, width=2 * S)
        px = cx + (2 if cx < 48 else -2)
        d.ellipse(sc(px - 4, 42, px + 4, 54), fill=OUT)
    d.polygon(sc(24, 28, 43, 36, 43, 41, 24, 34), fill=OUT)   # angry brows
    d.polygon(sc(72, 28, 53, 36, 53, 41, 72, 34), fill=OUT)
    d.arc(sc(34, 62, 62, 80), 200, 340, fill=OUT, width=3 * S)  # frown
    return down(outline(L, 3), 96, 96)
enemy = make_enemy()
save(enemy, os.path.join(SPR, "enemy.png"))
flat = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
flat.alpha_composite(enemy.crop((0, 8, 96, 96)).resize((96, 34), Image.LANCZOS), (0, 62))
save(flat, os.path.join(SPR, "enemy_flat.png"))

# ---------------------------------------------------------------- coin (film reel)
def reel():
    L = canvas(64, 64); d = ImageDraw.Draw(L)
    d.ellipse(sc(5, 5, 59, 59), fill=rgba("#f4c430"))
    d.ellipse(sc(10, 10, 54, 54), outline=rgba("#c98a0c"), width=2 * S)
    for i in range(5):
        a = math.radians(i * 72 - 90); cx, cy = 32 + 15 * math.cos(a), 32 + 15 * math.sin(a)
        d.ellipse(sc(cx - 5, cy - 5, cx + 5, cy + 5), fill=rgba("#7a4d08"))
    d.ellipse(sc(27, 27, 37, 37), fill=rgba("#7a4d08"))
    d.arc(sc(13, 13, 51, 51), 200, 260, fill=rgba("#fff3b0"), width=3 * S)
    return L
R = reel(); strip = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
for i, f in enumerate((1.0, 0.62, 0.2, 0.62)):
    w = max(2 * S, round(R.width * f)); fr = Image.new("RGBA", R.size, (0, 0, 0, 0))
    fr.alpha_composite(R.resize((w, R.height), Image.LANCZOS), ((R.width - w) // 2, 0))
    strip.alpha_composite(down(outline(fr, 2), 64, 64), (i * 64, 0))
save(strip, os.path.join(SPR, "coin.png"))

# ---------------------------------------------------------------- blocks
def block(face, shade, tri):
    L = canvas(96, 96); d = ImageDraw.Draw(L)
    d.rounded_rectangle(sc(5, 5, 91, 91), radius=10 * S, fill=face)
    d.rounded_rectangle(sc(5, 62, 91, 91), radius=10 * S, fill=shade)
    d.rectangle(sc(5, 62, 91, 72), fill=face)
    d.rounded_rectangle(sc(14, 14, 82, 82), radius=7 * S, outline=shade, width=3 * S)
    for x, y in ((12, 12), (84, 12), (12, 84), (84, 84)): d.ellipse(sc(x - 3, y - 3, x + 3, y + 3), fill=shade)
    if tri:
        d.polygon(sc(36, 26, 36, 70, 72, 48), fill=OUT)
        d.polygon(sc(40, 33, 40, 63, 64, 48), fill=WHITE)
    return down(outline(L, 3), 96, 96)
save(block(rgba("#ffc13b"), rgba("#e08a14"), True), os.path.join(SPR, "block_item.png"))
save(block(rgba("#9a9597"), rgba("#6f6a6c"), False), os.path.join(SPR, "block_used.png"))

def brick():
    L = canvas(96, 96); d = ImageDraw.Draw(L)
    d.rounded_rectangle(sc(5, 5, 91, 91), radius=8 * S, fill=rgba("#c0392f"))
    d.rectangle(sc(5, 5, 91, 24), fill=rgba("#2b2427")); d.rectangle(sc(5, 72, 91, 91), fill=rgba("#2b2427"))
    for k in range(6):  # sprocket holes
        x = 10 + k * 14
        d.rounded_rectangle(sc(x, 9, x + 8, 19), radius=2 * S, fill=rgba("#f1ede4"))
        d.rounded_rectangle(sc(x, 77, x + 8, 87), radius=2 * S, fill=rgba("#f1ede4"))
    d.rectangle(sc(5, 47, 91, 51), fill=rgba("#8e2820"))
    d.line(sc(48, 24, 48, 72), fill=rgba("#8e2820"), width=3 * S)
    d.rectangle(sc(9, 28, 44, 44), fill=rgba("#e0574b")); d.rectangle(sc(52, 54, 87, 68), fill=rgba("#e0574b"))
    return down(outline(L, 3), 96, 96)
save(brick(), os.path.join(SPR, "brick.png"))

# ---------------------------------------------------------------- goal (antenna mast)
def goal():
    L = canvas(144, 384); d = ImageDraw.Draw(L)
    d.rounded_rectangle(sc(60, 40, 84, 372), radius=8 * S, fill=rgba("#cfd3da"))
    d.rectangle(sc(74, 40, 84, 372), fill=rgba("#9aa0ab"))
    for y, hw in ((92, 56), (126, 46), (160, 36), (194, 26)):  # TV antenna cross bars
        d.rounded_rectangle(sc(72 - hw, y - 5, 72 + hw, y + 5), radius=5 * S, fill=rgba("#e6e8ee"))
    d.rounded_rectangle(sc(20, 362, 124, 384), radius=9 * S, fill=rgba("#4a4446"))
    d.rounded_rectangle(sc(36, 348, 108, 368), radius=8 * S, fill=rgba("#6b6468"))
    d.polygon(sc(84, 46, 138, 62, 84, 92), fill=RED)             # flag
    d.polygon(sc(84, 46, 138, 62, 111, 69), fill=rgba("#f5766c"))
    d.ellipse(sc(58, 14, 86, 42), fill=RED)                      # beacon
    d.ellipse(sc(64, 19, 71, 27), fill=rgba("#ffd0cb"))
    return down(outline(L, 3), 144, 384)
save(goal(), os.path.join(SPR, "goal.png"))

# ---------------------------------------------------------------- tiles
def t_fill():
    L = canvas(96, 96); d = ImageDraw.Draw(L)
    d.rectangle([0, 0, 96 * S, 96 * S], fill=rgba("#3b3238"))
    for y in range(0, 96, 24):  # periodic (48 px) brick pattern, seamless in both axes
        off = 24 if (y // 24) % 2 else 0
        d.line(sc(0, y, 96, y), fill=rgba("#2a2327"), width=3 * S)
        for x in range(off, 96 + 48, 48): d.line(sc(x, y, x, y + 24), fill=rgba("#2a2327"), width=3 * S)
        for x in range(off, 96, 48): d.line(sc(x + 4, y + 6, x + 18, y + 6), fill=rgba("#4b4046"), width=2 * S)
    return L
def t_top():
    L = t_fill(); d = ImageDraw.Draw(L)
    d.rectangle(sc(0, 0, 96, 30), fill=rgba("#c8352f"))
    d.rectangle(sc(0, 0, 96, 9), fill=rgba("#ef5b51"))
    d.rectangle(sc(0, 24, 96, 30), fill=rgba("#8e2820"))
    for x in range(0, 96, 24): d.polygon(sc(x, 30, x + 12, 30, x + 6, 40), fill=rgba("#8e2820"))  # fringe
    d.rectangle(sc(0, 0, 96, 3), fill=OUT)  # top outline, no side outline so tiles join
    d.line(sc(0, 30, 96, 30), fill=OUT, width=2 * S)
    return L
def t_plat():
    L = canvas(96, 96); d = ImageDraw.Draw(L)
    d.rectangle(sc(0, 2, 96, 30), fill=rgba("#7b6a8f"))
    d.rectangle(sc(0, 2, 96, 10), fill=rgba("#a190b8"))
    d.rectangle(sc(0, 24, 96, 30), fill=rgba("#5a4c6b"))
    for x in (12, 60): d.ellipse(sc(x, 14, x + 8, 22), fill=rgba("#3b3248"))
    d.line(sc(0, 2, 96, 2), fill=OUT, width=3 * S); d.line(sc(0, 30, 96, 30), fill=OUT, width=3 * S)
    return L
def t_crate():
    L = canvas(96, 96); d = ImageDraw.Draw(L)
    d.rounded_rectangle(sc(3, 3, 93, 93), radius=6 * S, fill=rgba("#4d6fa3"), outline=OUT, width=3 * S)
    d.rounded_rectangle(sc(14, 14, 82, 82), radius=4 * S, fill=rgba("#6489c2"), outline=rgba("#2f4a78"), width=3 * S)
    d.line(sc(16, 16, 80, 80), fill=rgba("#2f4a78"), width=5 * S); d.line(sc(80, 16, 16, 80), fill=rgba("#2f4a78"), width=5 * S)
    for x, y in ((9, 9), (87, 9), (9, 87), (87, 87)): d.ellipse(sc(x - 3, y - 3, x + 3, y + 3), fill=rgba("#a9c2ea"))
    return L
tiles = Image.new("RGBA", (384, 96), (0, 0, 0, 0))
for i, t in enumerate((t_top(), t_fill(), t_plat(), t_crate())): tiles.alpha_composite(down(t, 96, 96), (i * 96, 0))
save(tiles, os.path.join(SPR, "tiles.png"))

# ---------------------------------------------------------------- backgrounds (seamless in x)
W, H, B = 1920, 864, 2
def wrap_draw(fn, x, w):
    fn(x); 
    if x + w > W: fn(x - W)

def bg_far():
    r = random.Random(11); img = Image.new("RGBA", (W * B, H * B))
    px = img.load(); top, bot = (10, 12, 40), (74, 38, 88)
    for y in range(H * B):
        t = (y / (H * B)) ** 1.4; c = tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,)
        for x in range(W * B): px[x, y] = c
    d = ImageDraw.Draw(img)
    for _ in range(230):
        x, y, s = r.randrange(W * B), r.randrange(int(H * B * 0.6)), r.choice((2, 2, 3, 4))
        d.ellipse([x, y, x + s, y + s], fill=(255, 255, 255, r.choice((120, 190, 255))))
    d.ellipse([1380 * B, 90 * B, 1460 * B, 170 * B], fill=(250, 244, 214, 255))
    for layer, (col, hmin, hmax, wmin, wmax, lit) in enumerate((((44, 36, 82, 255), 200, 420, 80, 160, 0.10), ((28, 24, 58, 255), 120, 330, 90, 190, 0.18))):
        x = r.randrange(0, 60)
        while x < W:
            w, h = r.randint(wmin, wmax), r.randint(hmin, hmax); top_y = 700 - h + (40 if layer == 0 else 0)
            def b(xx, w=w, h=h, top_y=top_y, col=col, lit=lit):
                d.rectangle([xx * B, top_y * B, (xx + w) * B, 864 * B], fill=col)
                rr = random.Random(xx * 31 + h)
                for wy in range(top_y + 14, 690, 26):
                    for wx in range(xx + 10, xx + w - 14, 22):
                        if rr.random() < lit: d.rectangle([wx * B, wy * B, (wx + 8) * B, (wy + 12) * B], fill=(255, 214, 120, 235 if layer else 170))
            wrap_draw(b, x, w); x += w + r.randint(0, 14)
    return img.resize((W, H), Image.LANCZOS)

def bg_near():
    r = random.Random(23); img = Image.new("RGBA", (W * B, H * B), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    col = (58, 44, 96, 150)
    x = 0
    while x < W:
        w, h = r.randint(180, 340), r.randint(80, 190); top_y = 640 - h + r.randint(0, 30)
        kind = r.choice(("ant", "tank", "plain", "ant"))
        def b(xx, w=w, top_y=top_y, kind=kind):
            d.rectangle([xx * B, top_y * B, (xx + w) * B, 864 * B], fill=col)
            d.rectangle([(xx - 6) * B, top_y * B, (xx + w + 6) * B, (top_y + 12) * B], fill=col)
            if kind == "ant":
                mx = xx + w // 2; d.line([mx * B, top_y * B, mx * B, (top_y - 90) * B], fill=col, width=4 * B)
                for k, hw in enumerate((26, 20, 14)): d.line([(mx - hw) * B, (top_y - 30 - k * 20) * B, (mx + hw) * B, (top_y - 30 - k * 20) * B], fill=col, width=3 * B)
            elif kind == "tank":
                tx = xx + w // 3; d.rounded_rectangle([tx * B, (top_y - 48) * B, (tx + 56) * B, top_y * B], radius=10 * B, fill=col)
                d.line([(tx + 10) * B, top_y * B, (tx + 6) * B, (top_y + 14) * B], fill=col, width=3 * B)
        wrap_draw(b, x, w); x += w - r.randint(0, 20)
    return img.resize((W, H), Image.LANCZOS)
far, near = bg_far(), bg_near()
save(far, os.path.join(SPR, "bg_far.png")); save(near, os.path.join(SPR, "bg_near.png"))

# ---------------------------------------------------------------- sounds
SR = 22050
def synth(dur, fn, vol=1.0):
    return [fn(i / SR, i / (dur * SR)) * vol for i in range(int(dur * SR))]
def osc(kind, ph):
    p = ph % 1
    return {"sin": math.sin(2 * math.pi * p), "sq": 1.0 if p < .5 else -1.0, "tri": 4 * abs(p - .5) - 1, "saw": 2 * p - 1}[kind]
def sweep(dur, f0, f1, kind="sq", decay=3.0):
    ph = [0.0]
    def fn(t, u):
        ph[0] += (f0 + (f1 - f0) * u) / SR; return osc(kind, ph[0]) * (1 - u) ** (decay / 3) * min(1, t * 400)
    return synth(dur, fn)
def noise(dur, decay=3.0, seed=1):
    nr = random.Random(seed); return synth(dur, lambda t, u: nr.uniform(-1, 1) * (1 - u) ** decay)
def mix(*tracks):
    n = max(len(t) for t in tracks); return [sum(t[i] for t in tracks if i < len(t)) for i in range(n)]
def seq(notes, nd, kind="sq", gap=0.0):
    out = []
    for f in notes: out += sweep(nd, f, f, kind, 2.0) + [0.0] * int(gap * SR)
    return out
def write(name, data):
    pk = max(abs(x) for x in data) or 1; data = [x / pk * 0.5 for x in data]
    with wave.open(os.path.join(AUD, name + ".wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(x * 32767)) for x in data))
    print("wrote game/audio/%s.wav" % name)
write("jump", sweep(0.20, 280, 720, "sq", 3))
write("coin", seq([988, 1319], 0.09, "sq"))
write("stomp", mix(sweep(0.14, 420, 90, "tri", 3), noise(0.05, 3, 2)))
write("bump", sweep(0.12, 150, 60, "tri", 3))
write("break", mix(noise(0.30, 2.5, 3), sweep(0.12, 180, 70, "tri", 3)))
write("hurt", sweep(0.38, 520, 110, "saw", 3))
write("win", seq([523, 659, 784, 1047, 784, 1047], 0.13, "sq"))
write("over", seq([392, 330, 262, 196], 0.28, "tri", 0.02))

# ---------------------------------------------------------------- level
T = 96; COLS, ROWS = 144, 9
FLOOR = 7
ground = [[0] * COLS for _ in range(ROWS)]   # tile ids + 1 (0 = empty)
G_TOP, G_FILL, G_PLAT, G_CRATE = 1, 2, 3, 4
floors = [(0, 25), (27, 41), (44, 53), (55, 73), (76, 93), (96, 99), (102, 105), (108, 144)]
for a, b in floors:
    for c in range(a, b):
        ground[FLOOR][c] = G_TOP; ground[FLOOR + 1][c] = G_FILL
def crates(col, h):
    for k in range(h): ground[FLOOR - 1 - k][col] = G_CRATE
for col, h in ((10, 1), (45, 1), (46, 2), (47, 2), (48, 1), (123, 1), (124, 2), (125, 3), (126, 4)): crates(col, h)
def plat(row, a, b):
    for c in range(a, b): ground[row][c] = G_PLAT
plat(5, 41, 44); plat(5, 66, 68); plat(3, 69, 72); plat(5, 94, 95); plat(5, 100, 101); plat(5, 106, 107)

spawn = (2, 6)
goal_pos = (139, FLOOR - 4)            # 144x384: cols 139-140, rows 3-6
enemies = [(18, 6), (33, 6), (60, 6), (64, 6), (80, 6), (87, 6), (112, 6), (118, 6), (133, 6)]
blocks = [(13, 4, "brick"), (14, 4, "coin"), (15, 4, "brick"), (35, 4, "coin"),
          (61, 4, "brick"), (62, 4, "coin"), (63, 4, "brick"), (83, 4, "coin"), (84, 4, "brick"), (85, 4, "coin"),
          (115, 4, "coin"), (116, 4, "brick"), (117, 4, "coin")]
coins = [(5, 6), (6, 6), (7, 6), (9, 5), (10, 4), (11, 5), (25, 5), (26, 5), (29, 6), (30, 6), (31, 6),
         (41, 4), (42, 4), (43, 4), (45, 5), (46, 4), (47, 4), (48, 5),
         (66, 4), (67, 4), (69, 2), (70, 2), (71, 2), (74, 5), (75, 4), (73, 5),
         (90, 6), (91, 6), (92, 6), (93, 5), (94, 4), (95, 5), (99, 5), (100, 4), (101, 5), (105, 5), (106, 4), (107, 5),
         (123, 5), (124, 4), (125, 3), (126, 2), (127, 3), (121, 6), (130, 6), (136, 6)]
objs = []; oid = [1]
def add(typ, x, y, w, h, props=None):
    o = {"id": oid[0], "name": "", "type": typ, "x": x, "y": y, "width": w, "height": h, "rotation": 0, "visible": True}
    if props: o["properties"] = [{"name": k, "type": "string", "value": v} for k, v in props.items()]
    objs.append(o); oid[0] += 1
add("spawn", spawn[0] * T, spawn[1] * T, T, T)
add("goal", goal_pos[0] * T, goal_pos[1] * T, 144, 384)
for c, r in coins: add("coin", c * T + 16, r * T + 16, 64, 64)
for c, r, k in blocks: add("block", c * T, r * T, T, T, {"content": k})
for c, r in enemies: add("enemy", c * T, r * T, T, T)

# --- validation (fails loudly)
SOLID = (G_TOP, G_FILL, G_CRATE)
solid = lambda c, r: 0 <= r < ROWS and 0 <= c < COLS and ground[r][c] in SOLID
surf = [next((r for r in range(ROWS) if solid(c, r)), None) for c in range(COLS)]
types = {}
for o in objs: types.setdefault(o["type"], []).append(o)
assert len(types["spawn"]) == 1 and len(types["goal"]) == 1, "need exactly one spawn and one goal"
assert 130 <= COLS <= 160 and ROWS == 9
assert 38 <= len(coins) <= 46, "coins: %d" % len(coins)
assert 8 <= len(enemies) <= 10 and 10 <= len(blocks) <= 14, (len(enemies), len(blocks))
run = 0
for c in range(COLS):
    run = run + 1 if surf[c] is None else 0
    assert run <= 3, "gap wider than 3 tiles ending at col %d" % c
assert surf[0] is not None and surf[-1] is not None
for c in range(1, COLS):
    if surf[c] is not None and surf[c - 1] is not None:
        assert surf[c - 1] - surf[c] <= 2, "step up > 2 tiles at col %d" % c
for c in range(COLS):  # surface must not sit above row 2 etc.
    assert surf[c] is None or surf[c] >= 2
def cells(o):
    return [(c, r) for c in range(int(o["x"] // T), int((o["x"] + o["width"] - 1) // T) + 1) for r in range(int(o["y"] // T), int((o["y"] + o["height"] - 1) // T) + 1)]
seen = {}
for o in objs:
    for c, r in cells(o):
        assert 0 <= c < COLS and 0 <= r < ROWS, "object outside map: %s" % o
        assert ground[r][c] == 0, "%s overlaps a tile at %s" % (o["type"], (c, r))
        if o["type"] != "goal": assert (c, r) not in seen, "objects overlap at %s: %s / %s" % ((c, r), o["type"], seen[(c, r)])
        seen[(c, r)] = o["type"]
for o in types["block"]:
    c, r = int(o["x"] // T), int(o["y"] // T)
    assert surf[c] is not None and surf[c] - r == 3, "block at col %d not 3 empty-gap above floor" % c  # 2 empty cells between
    assert o["properties"][0]["value"] in ("coin", "brick")
sp = types["spawn"][0]; assert surf[int(sp["x"] // T)] == int(sp["y"] // T) + 1, "spawn not on ground"
g = types["goal"][0]; assert surf[int(g["x"] // T)] == int((g["y"] + g["height"]) // T), "goal base not on ground"
assert g["x"] // T >= COLS - 7
for o in types["enemy"]:
    c, r = int(o["x"] // T), int(o["y"] // T)
    assert surf[c] == r + 1, "enemy not on ground at col %d" % c
    a = c
    while a > 0 and surf[a - 1] == surf[c]: a -= 1
    b = c
    while b < COLS - 1 and surf[b + 1] == surf[c]: b += 1
    assert b - a + 1 >= 6, "enemy at col %d on stretch of %d" % (c, b - a + 1)
    assert abs(c - int(sp["x"] // T)) > 6, "enemy too close to spawn"
ens = sorted(int(o["x"] // T) for o in types["enemy"]); assert all(y - x >= 2 for x, y in zip(ens, ens[1:]))
for o in types["coin"]: assert o["width"] == 64 and o["x"] % T == 16 and o["y"] % T == 16

# --- write tmj
def prop(n, t, v): return {"name": n, "type": t, "value": v}
tmj = {"compressionlevel": -1, "height": ROWS, "width": COLS, "infinite": False, "orientation": "orthogonal", "renderorder": "right-down",
       "tiledversion": "1.10.2", "version": "1.10", "type": "map", "tilewidth": T, "tileheight": T, "nextlayerid": 3, "nextobjectid": oid[0],
       "layers": [{"id": 1, "name": "ground", "type": "tilelayer", "x": 0, "y": 0, "width": COLS, "height": ROWS, "opacity": 1, "visible": True,
                   "data": [v for row in ground for v in row]},
                  {"id": 2, "name": "objects", "type": "objectgroup", "x": 0, "y": 0, "opacity": 1, "visible": True, "draworder": "topdown", "objects": objs}],
       "tilesets": [{"firstgid": 1, "source": "tiles.tsj"}]}
tsj = {"type": "tileset", "version": "1.10", "tiledversion": "1.10.2", "name": "tiles", "image": "../sprites/tiles.png", "imagewidth": 384,
       "imageheight": 96, "tilewidth": T, "tileheight": T, "columns": 4, "tilecount": 4, "margin": 0, "spacing": 0,
       "tiles": [{"id": i, "properties": [prop("oneWay" if i == 2 else "solid", "bool", True)]} for i in range(4)]}
with open(os.path.join(ASSETS, "tiles.tsj"), "w") as f: json.dump(tsj, f, indent=1)
# The level is edited in Tiled after this first version: only --level writes over it.
LEVEL = os.path.join(ASSETS, "level1.tmj")
if "--level" in sys.argv or not os.path.exists(LEVEL):
    with open(LEVEL, "w") as f: json.dump(tmj, f, indent=1)
print("wrote game/assets/level1.tmj  (%d coins, %d enemies, %d blocks, %d cols)" % (len(coins), len(enemies), len(blocks), COLS))

# --- preview (16 px per tile)
P = 16; pv = Image.new("RGBA", (COLS * P, ROWS * P), (30, 28, 64, 255))
ts = [tiles.crop((i * 96, 0, i * 96 + 96, 96)).resize((P, P), Image.LANCZOS) for i in range(4)]
for r in range(ROWS):
    for c in range(COLS):
        if ground[r][c]: pv.alpha_composite(ts[ground[r][c] - 1], (c * P, r * P))
spr = {"spawn": player, "enemy": enemy, "coin": strip.crop((0, 0, 64, 64)), "goal": Image.open(os.path.join(SPR, "goal.png"))}
spr["block_coin"] = Image.open(os.path.join(SPR, "block_item.png")); spr["block_brick"] = Image.open(os.path.join(SPR, "brick.png"))
for o in objs:
    k = o["type"] if o["type"] != "block" else "block_" + o["properties"][0]["value"]
    im = spr[k]; w, h = round(o["width"] * P / T), round(o["height"] * P / T)
    pv.alpha_composite(im.resize((w, h), Image.LANCZOS), (round(o["x"] * P / T), round(o["y"] * P / T)))
pv.save(os.path.join(ROOT, "tools", "level-preview.png")); print("wrote tools/level-preview.png")
