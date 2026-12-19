"""Builds the mascot's pixel art from the single drawing: the sheets game/sprites/player-72.png and player-54.png, the big one of
the title (player-title.png) and the plugin's icon.png.

Standing still he faces the camera (the drawing itself). Moving, he is seen from the side: the TV turned in perspective with its
side panel, shoes pointing ahead, arms and legs swinging. Facing left is composed from a mirrored source and mirrored back, so
the logo always reads the right way.

Every frame is composed big, reduced to a few colours by a vote in each block, and then gets its eyes, cheeks, mouth and logo
stamped pixel by pixel: those are too small to survive a reduction.

Cells are square (72 or 54 pixels, the file's name), COLS per row. The frames of FRAMES looking right come first, then the same
ones looking left. The feet line is at 0.953 of the cell and the body centre in the middle.
Usage: python make_player_frames.py tools/mascot.webp [output folder]
"""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

COLS, SCALE = 11, 0.42
BIG = round(256 / SCALE)  # cell side in source pixels
CX, FLOOR = BIG / 2, 244 / SCALE
INK, WHITE, SIDE, SIDE_LIGHT = (33, 28, 30, 255), (255, 255, 255, 255), (72, 60, 65, 255), (104, 89, 95, 255)
RED = (239, 68, 68, 255)
FRAMES = ["idle", "blink", "hurt"] + [f"walk{i}" for i in range(8)] + [f"run{i}" for i in range(8)] + ["jump", "fall", "skid"]
FACE = (140, 184, 356, 284)  # eyes, cheeks and mouth, inside the white screen


def tv_only(im):
    """The TV box without arms, legs and antennas: where an arm joins, the edge is interpolated between clean rows."""
    a = np.array(im.getchannel("A")) > 40
    mask = np.zeros_like(a)
    edge = {}
    for y in range(80, 421):
        xs = np.flatnonzero(a[y])
        runs = np.split(xs, np.flatnonzero(np.diff(xs) > 1) + 1)
        run = max(runs, key=len)
        edge[y] = [int(run[0]), int(run[-1])]
    for side, (y0, y1) in ((0, (225, 394)), (1, (175, 325))):
        for y in range(y0, y1):
            k = (y - y0) / (y1 - y0)
            edge[y][side] = round(edge[y0][side] * (1 - k) + edge[y1][side] * k)
    for y, (x0, x1) in edge.items():
        mask[y, x0 : x1 + 1] = True
    m = Image.fromarray((mask * 255).astype("uint8")).filter(ImageFilter.MinFilter(13))  # drops the white halo too
    out = Image.new("RGBA", im.size)
    out.paste(im, (0, 0), ImageChops.darker(m, im.getchannel("A")))
    return out


def warp(im, box, quad):
    """Draws box of im into the quad (tl, tr, br, bl) of a cell."""
    x0, y0, x1, y1 = box
    rows, rhs = [], []
    for (u, v), (x, y) in zip([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], quad):
        rows += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        rhs += [u, v]
    c = np.linalg.solve(np.array(rows, float), np.array(rhs, float))
    forward = np.linalg.inv(np.array([*c, 1.0]).reshape(3, 3))
    return im.transform((BIG, BIG), Image.PERSPECTIVE, tuple(c), Image.BICUBIC), forward


def outlined(shape, ink=0):
    """shape with the drawing's ink line around it."""
    if not ink:
        return shape
    a = shape.getchannel("A").point(lambda v: 255 if v > 100 else 0)
    out = Image.new("RGBA", shape.size)
    out.paste(INK, (0, 0), a.filter(ImageFilter.MaxFilter(ink * 2 + 1)))
    out.alpha_composite(shape)
    return out


def tube(cell, pts, width, fill, rim):
    d = ImageDraw.Draw(cell)
    for w, color in ((width + 2 * rim, INK), (width, fill)):
        d.line(pts, fill=color, width=w, joint="curve")
        for x, y in pts:
            d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=color)


def polar(p, length, deg):
    """A point below p; positive angles swing forward (right)."""
    a = math.radians(deg)
    return (p[0] + length * math.sin(a), p[1] + length * math.cos(a))


def paste_at(cell, im, anchor, at, deg):
    """Rotates im around its anchor and puts that point at `at`; positive angles turn it like polar()."""
    pad = max(im.size) * 2
    big = Image.new("RGBA", (pad * 2, pad * 2))
    big.paste(im, (round(pad - anchor[0]), round(pad - anchor[1])))
    big = big.rotate(deg, Image.BICUBIC)
    cell.alpha_composite(big.crop((pad // 2, pad // 2, pad // 2 * 3, pad // 2 * 3)), (round(at[0] - pad + pad // 2), round(at[1] - pad + pad // 2)))


def side_pose(name):
    """body lift, lean, then (thigh, knee bend, shoe angle) near/far and (upper arm, elbow) near/far, in degrees."""
    kind, i = name.rstrip("01234567"), name[-1]
    if kind in ("walk", "run"):
        a = int(i) / 8 * 2 * math.pi
        swing, bend, arm, elbow, lean, up = (38, 56, 38, 25, 3, 6) if kind == "walk" else (48, 88, 58, 80, 10, 13)

        def leg(p):
            thigh = swing * math.sin(p) + (6 if kind == "run" else 0)
            knee = 8 + bend * max(0, math.cos(p)) ** 1.5  # the leg folds while it comes forward
            return thigh, knee, (thigh - knee) * 0.55

        return up * abs(math.cos(a)), lean, leg(a), leg(a + math.pi), (-arm * math.sin(a), elbow), (arm * math.sin(a), elbow)
    return {
        "jump": (16, 6, (52, 70, 4), (-22, 20, -30), (-40, 40), (120, 25)),
        "fall": (12, -3, (28, 30, 6), (-18, 34, -22), (95, 20), (125, 15)),
        "skid": (-4, -13, (46, 4, 12), (22, 34, 0), (70, 30), (-50, 40)),
    }[name]


def side_frame(parts, name):
    lift, lean, near, far, arm_near, arm_far = side_pose(name)
    tv, antenna, shoe, hand = parts
    cell = Image.new("RGBA", (BIG, BIG))
    thigh_len, shin_len, ankle_h = 40, 36, 46
    hip_y = FLOOR - ankle_h - thigh_len - shin_len + 6 - lift
    base = hip_y + 14  # bottom of the TV

    def leg(hip_x, pose):
        hip = (hip_x, hip_y - 12)
        knee = polar(hip, thigh_len + 12, pose[0])
        ankle = polar(knee, shin_len, pose[0] - pose[1])
        # A foot never sinks under the floor.
        sink = max(0, ankle[1] + ankle_h - FLOOR)
        ankle = (ankle[0], ankle[1] - sink)
        tube(cell, [hip, knee, ankle], 30, INK, 0)
        paste_at(cell, shoe, (32, 14), ankle, pose[2])
        ImageDraw.Draw(cell).line([knee, ankle], fill=INK, width=30)

    def arm(layer, shoulder, pose):
        elbow = polar(shoulder, 50, pose[0])
        wrist = polar(elbow, 40, pose[0] + pose[1])
        tube(layer, [shoulder, elbow, wrist], 26, WHITE, 8)
        paste_at(layer, hand, (35, 14), wrist, pose[0] + pose[1])
        ImageDraw.Draw(layer).line([elbow, wrist], fill=WHITE, width=26)

    # The TV and its arms lean together around the hips; legs stay in the world.
    top = Image.new("RGBA", (BIG, BIG))
    arm(top, (CX + 120, base - 120), arm_far)
    near_x, far_x, depth = CX - 52, CX + 168, 112
    th, fh = base - 342, base
    top.alpha_composite(warp(antenna, (150, 0, 340, 84), [(CX - 95, th - 72), (CX + 55, th - 72), (CX + 55, th + 16), (CX - 95, th + 16)])[0])
    front, forward = warp(tv, (72, 80, 428, 420), [(near_x, th), (far_x, th + 20), (far_x, fh - 16), (near_x, fh)])
    sil = front.getchannel("A").point(lambda v: 255 if v > 100 else 0)
    box = Image.new("RGBA", (BIG, BIG))
    for k in range(28, -1, -1):  # extrude the front backwards: that is the side panel
        t = k / 28
        s = 1 - 0.07 * t
        m = sil.transform((BIG, BIG), Image.AFFINE, (1, 0, depth * t, 0, 1 / s, (th + fh) / 2 * (1 - 1 / s)))
        box.paste(SIDE_LIGHT if k > 25 else SIDE, (0, 0), m)
    d = ImageDraw.Draw(box)
    for n in range(4):
        y = th + 120 + n * 24
        d.line((near_x - 78, y + 2, near_x - 26, y), fill=INK, width=9)
    d.line((near_x - 92, fh - 34, near_x - 6, fh - 22), fill=RED, width=8)
    box.alpha_composite(front)
    top.alpha_composite(outlined(box, ink=7))
    over = Image.new("RGBA", (BIG, BIG))
    arm(over, (near_x - 34, base - 104), arm_near)
    top.alpha_composite(over)
    NEAR_ARM[0] = over.rotate(-lean, Image.BICUBIC, center=(CX, base))
    top = top.rotate(-lean, Image.BICUBIC, center=(CX, base))

    leg(CX + 34, far)
    leg(CX - 26, near)
    cell.alpha_composite(top)

    def at(x, y):  # where a point of the drawing ends up
        u, v, w = forward @ np.array([x, y, 1.0])
        return turn((u / w, v / w), lean, (CX, base))

    return cell, at


def turn(p, deg, center):
    """Clockwise on screen, like Image.rotate(-deg)."""
    a, dx, dy = math.radians(deg), p[0] - center[0], p[1] - center[1]
    return (center[0] + dx * math.cos(a) - dy * math.sin(a), center[1] + dx * math.sin(a) + dy * math.cos(a))


def front_frame(im, name):
    cell = Image.new("RGBA", (BIG, BIG))
    ox, oy = round(CX - 256), round(FLOOR - 508)
    cell.paste(im, (ox, oy))
    lean, center = (10 if name == "hurt" else 0), (CX, FLOOR - 200)
    return cell.rotate(-lean, Image.BICUBIC, center=center), lambda x, y: turn((x + ox, y + oy), lean, center)


def blank(im, features=False):
    """The drawing without its white sticker edge and, unless `features`, without what is stamped later: the face and the logo."""
    out = im.copy()
    if not features:
        d = ImageDraw.Draw(out)
        d.rectangle(FACE, fill=WHITE)
        d.rectangle((165, 336, 345, 400), fill=INK)
    a = np.array(out.getchannel("A")) > 128
    light = np.array(out.convert("L")) > 120
    # The sticker edge is the light band reachable from outside, at most 9 pixels deep.
    edge = ~a
    for _ in range(9):
        grown = np.array(Image.fromarray((edge * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3))) > 0
        edge = edge | (grown & light)
    out.putalpha(Image.fromarray(((a & ~edge) * 255).astype("uint8")))
    return out


PALETTE = [INK[:3], WHITE[:3], SIDE[:3], SIDE_LIGHT[:3], RED[:3], (214, 208, 214), (176, 44, 50)]
WEIGHT = [1.15, 1, 1, 1, 1.5, 0.8, 0.6]


def reduce(cell, n):
    """n x n pixels: each block takes the colour most of it has; mostly empty blocks stay empty."""
    k = 8
    a = np.array(cell.resize((n * k, n * k), Image.LANCZOS)).astype(int)
    near = ((a[:, :, None, :3] - np.array(PALETTE)[None, None]) ** 2).sum(-1).argmin(-1)
    solid = a[:, :, 3] > 128
    votes = np.stack([((near == i) & solid).reshape(n, k, n, k).sum((1, 3)) * w for i, w in enumerate(WEIGHT)], -1)
    out = np.zeros((n, n, 4), "uint8")
    out[..., :3] = np.array(PALETTE)[votes.argmax(-1)]
    out[..., 3] = (solid.reshape(n, k, n, k).sum((1, 3)) >= k * k * 0.45) * 255
    return out


COLORS = {"K": INK, "W": WHITE, "R": RED, "r": (255, 150, 150, 255)}
STAMPS = {
    72: {"open": [".KK.", "KWKK", "KKKK", "KKKK", ".KK."], "shut": ["....", "....", "KKKK", "....", "...."], "cross": ["K..K", ".KK.", ".KK.", "K..K"], "cheek": ["rrr", "rrr"],
         "mouth": ["K...K", "KRRRK", ".KKK."], "logo": ["W...W........", "W.W...WW..WWW", "WW..W.W.W.WRW", "W.W.W.W.W.WWW"]},
    54: {"open": [".K.", "WKK", "KKK", "KKK"], "shut": ["...", "...", "KKK", "..."], "cross": ["K.K", ".K.", "K.K"], "cheek": ["rr"], "mouth": ["K..K", ".KK."], "logo": None},
}


def stamp(px, rows, x, y):
    h, w = len(rows), max(map(len, rows))
    x0, y0 = round(x - w / 2), round(y - h / 2)
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c != "." and 0 <= y0 + j < len(px) and 0 <= x0 + i < len(px):
                px[y0 + j, x0 + i] = COLORS[c]


def pixel_frame(name, way, im, parts, n):
    front = name in ("idle", "blink", "hurt")
    cell, at = front_frame(im, name) if front else side_frame(parts, name)
    flip = bool(way) and not front
    if flip:
        cell = ImageOps.mirror(cell)
    px = reduce(cell, n)
    look = 0 if front else {72: 14, 54: 5}[n]

    def spot(x, y):
        u, v = at(512 - x if flip else x, y)
        return (BIG - u if flip else u) * n / BIG, v * n / BIG

    s = STAMPS[n]
    look = -look if way else look
    eyes = {"blink": "shut", "hurt": "cross"}.get(name, "open")
    for x, y in ((181, 221), (321, 221)):
        stamp(px, s[eyes], *spot(x + look, y))
    for x in (160, 340):
        stamp(px, s["cheek"], *spot(x + look, 258))
    stamp(px, s["mouth"], *spot(250 + look, 260))
    if s["logo"]:
        stamp(px, s["logo"], *spot(250, 368))
    if not front:  # the near arm passes over the stamps: put back whatever it covers
        arm = reduce(ImageOps.mirror(NEAR_ARM[0]) if flip else NEAR_ARM[0], n)
        px[arm[..., 3] > 0] = arm[arm[..., 3] > 0]
    return Image.fromarray(px)


NEAR_ARM = [None]

# A 5x7 pixel font for the icon's sign: only the letters it needs.
GLYPHS = {
    "K": ["X...X", "X..X.", "X.X..", "XX...", "X.X..", "X..X.", "X...X"], "I": ["XXX", ".X.", ".X.", ".X.", ".X.", ".X.", "XXX"],
    "N": ["X...X", "XX..X", "X.X.X", "X.X.X", "X..XX", "X...X", "X...X"], "O": [".XXX.", "X...X", "X...X", "X...X", "X...X", "X...X", ".XXX."],
    "V": ["X...X", "X...X", "X...X", "X...X", ".X.X.", ".X.X.", "..X.."], "E": ["XXXXX", "X....", "X....", "XXXX.", "X....", "X....", "XXXXX"],
    "R": ["XXXX.", "X...X", "X...X", "XXXX.", "X.X..", "X..X.", "X...X"], "S": [".XXXX", "X....", "X....", ".XXX.", "....X", "....X", "XXXX."],
    "T": ["XXXXX", "..X..", "..X..", "..X..", "..X..", "..X..", "..X.."], "H": ["X...X", "X...X", "X...X", "XXXXX", "X...X", "X...X", "X...X"],
    "G": [".XXXX", "X....", "X....", "X.XXX", "X...X", "X...X", ".XXXX"], "A": [".XXX.", "X...X", "X...X", "XXXXX", "X...X", "X...X", "X...X"],
    "M": ["X...X", "XX.XX", "X.X.X", "X.X.X", "X...X", "X...X", "X...X"], " ": ["..", "..", "..", "..", "..", "..", ".."],
}


def pixel_text(d, text, x, y, scale, color):
    """Draws text centred at x, top at y, in the 5x7 font, `scale` pixels per dot."""
    width = sum((len(GLYPHS[c][0]) + 1) * scale for c in text) - scale
    cx = round(x - width / 2)
    for c in text:
        for j, row in enumerate(GLYPHS[c]):
            for i, on in enumerate(row):
                if on == "X":
                    d.rectangle((cx + i * scale, y + j * scale, cx + (i + 1) * scale - 1, y + (j + 1) * scale - 1), color)
        cx += (len(GLYPHS[c][0]) + 1) * scale


def make_icon(whole):
    """The plugin's icon, 128 px: Kino behind a cinema marquee sign he holds, with bulbs, reading KINOVERSE / THE GAME."""
    ink, cream, gold, dark, bulb_on, bulb_off = INK, (255, 244, 216, 255), (255, 197, 61, 255), (44, 36, 48, 255), (255, 226, 122, 255), (122, 74, 42, 255)
    icon = Image.new("RGBA", (128, 128))
    d = ImageDraw.Draw(icon)
    d.rounded_rectangle((0, 0, 127, 127), 22, (40, 26, 64, 255))  # a night sky
    for i, (x, y) in enumerate([(14, 12), (108, 20), (22, 40), (100, 46), (60, 8), (116, 70), (8, 74)]):
        d.point((x, y), (255, 244, 220, 255) if i % 2 else (154, 134, 184, 255))
    d.rectangle((0, 112, 127, 127), (176, 44, 50, 255))  # the red carpet
    d.rounded_rectangle((0, 0, 127, 127), 22, None, (20, 14, 30, 255), 1)
    mascot = Image.fromarray(reduce(whole, 112))
    mascot = mascot.crop(mascot.getbbox())
    icon.alpha_composite(mascot, ((128 - mascot.width) // 2, 4))
    # The sign in front of him, held by both hands.
    x0, y0, x1, y1 = 8, 70, 119, 116
    d.rounded_rectangle((x0, y0, x1, y1), 4, ink)
    d.rounded_rectangle((x0 + 2, y0 + 2, x1 - 2, y1 - 2), 3, (180, 50, 63, 255))
    d.rectangle((x0 + 6, y0 + 6, x1 - 6, y1 - 6), ink)
    d.rectangle((x0 + 7, y0 + 7, x1 - 7, y1 - 7), cream)
    for k, bx in enumerate(range(x0 + 4, x1 - 2, 6)):
        for by in (y0 + 3, y1 - 4):
            d.rectangle((bx, by, bx + 1, by + 1), bulb_on if (k + by) % 3 else bulb_off)
    for k, by in enumerate(range(y0 + 9, y1 - 6, 6)):
        for bx in (x0 + 3, x1 - 4):
            d.rectangle((bx, by, bx + 1, by + 1), bulb_on if k % 3 else bulb_off)
    pixel_text(d, "KINOVERSE", 64, y0 + 11, 1, (180, 50, 63, 255))
    pixel_text(d, "THE GAME", 64, y0 + 21, 2, dark)
    for hx in (x0 - 2, x1 - 7):  # his hands on the sign's edges
        d.ellipse((hx, y0 + 14, hx + 9, y0 + 23), ink)
        d.ellipse((hx + 1, y0 + 15, hx + 8, y0 + 22), (255, 255, 255, 255))
    return icon


def save(im, path):
    """Few colours: an indexed PNG weighs a fraction and loses nothing."""
    im.quantize(32, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, "PNG", optimize=True)
    print(path.name, im.size, path.stat().st_size)


def main():
    im = blank(Image.open(sys.argv[1]).convert("RGBA"))
    tv, antenna, hand = tv_only(im), im.crop((0, 0, 512, 84)), im.crop((4, 334, 74, 408))
    flip = ImageOps.mirror
    right = (tv, antenna, im.crop((268, 450, 368, 510)), hand)
    left = (flip(tv), flip(antenna), flip(im.crop((130, 450, 232, 510))), hand)
    rows = math.ceil(len(FRAMES) / COLS)
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent / "game" / "sprites"
    for n in STAMPS:
        sheet = Image.new("RGBA", (n * COLS, n * rows * 2))
        for way, parts in enumerate((right, left)):
            for i, name in enumerate(FRAMES):
                sheet.paste(pixel_frame(name, way, im, parts, n), (i % COLS * n, (way * rows + i // COLS) * n))
        save(sheet, out / f"player-{n}.png")
    whole = front_frame(blank(Image.open(sys.argv[1]).convert("RGBA"), True), "idle")[0]
    big = Image.fromarray(reduce(whole, 216))
    save(big.crop(big.getbbox()), out / "player-title.png")
    icon = make_icon(whole)
    save(icon.resize((256, 256), Image.NEAREST), (Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parent.parent) / "icon.png")


main()
