"""Builds the characters' pixel art as code (no PNG ships): game/maton-art.mjs and game/kino-art.mjs, each a palette and
run-length rows per frame, from the generated sprite strips in tools/<who>/*.png (one strip per animation, transparent,
frames side by side, looking right).

Every strip is split into its frames (cut at the emptiest column near each even split), scaled so the character standing is
HEIGHT pixels tall (the strips come at different scales), set on a common cell (soles on row FEET, body centred) and
reduced to a palette shared by the whole set, each pixel voting for the colour most of its block of the drawing has.
A frame is rows split by |; a row is tokens: a colour char (index into CODES, 0 = empty, i = PALETTE[i - 1]) and, when the
run is longer than one pixel, a count char (CODES index past the colours: COLORS + 1 means 2 pixels). Trailing empty
pixels of a row are left out. The game decodes them (game/code-sprites.mjs).
The "npcs" set is one file for ten small casts: each size names its own strip folder (tools/npcs/<who>/, cleaned by
tools/prep_npcs.py) and strips, and grounds every frame on its own lowest pixel ("own", "even").
Usage: python tools/make_sprites.py [maton|kino|npcs] [--preview out.png] [--measure]
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
CODES = "".join(chr(c) for c in range(35, 127) if chr(c) not in "\\`$|")
# strips: name -> (frames in the strip, source height of him standing in this strip, frames kept). Standing heights are
# measured on upright frames (--measure: top of the head to the soles); strips with none upright allow for the lean.
KINO_KEEP = [(255, 255, 255), (232, 36, 44), (24, 18, 22)]  # his screen, his red and his ink stay pure: a filtered palette dulls them
SETS = {
    "maton": {
        "out": "maton-art.mjs",
        "sizes": [dict(prefix="MATON", w=112, h=112, feet=108, height=84, colors=24)],
        "strips": {
            "idle": (6, 440, [0, 1, 3, 4]),  # breathing
            "walk": (8, 385, list(range(8))),  # towards him
            "run": (8, 345, list(range(8))),  # the charge
            "charge": (7, 322, [0, 1, 2]),  # the windup: crouching, a fist on the ground
            "dazed": (6, 387, list(range(6))),  # into the wall, onto his backside, dizzy: the moment to stomp him
            "hurt": (7, 364, [3, 4, 5, 6]),  # stomped: the shock, then angry again
            "fall": (6, 364, [1, 2, 3, 4, 5]),  # beaten: falls on his back
        },
    },
    "kino": {  # two sizes, as the old sheets: 72 for the town scenes, 54 in the levels; heights as the old frames
        "out": "kino-art.mjs",
        "sizes": [dict(prefix="KINO72", w=72, h=72, feet=67, height=58, colors=24, keep=KINO_KEEP),
                  dict(prefix="KINO54", w=54, h=54, feet=50, height=44, colors=24, keep=KINO_KEEP)],
        "strips": {
            "idle": (6, 430, list(range(6))),  # breathing; 3 is the blink
            "walk": (8, 362, list(range(8))),
            "run": (8, 352, list(range(8))),
            "jump": (6, 400, list(range(6)), "own"),  # crouch, launch, rising, top, falling, landing; the sim moves him: each on his feet
            "skid": (3, 590, [1, 2]),
            "hurt": (6, 435, list(range(6))),  # hit, recoil, static, falls, lying, no signal
        },
    },
    "npcs": {  # standing heights are the tallest frame of the strip (--measure of the cleaned strips)
        "out": "npcs-art.mjs",
        "sizes": [
            *[dict(prefix=p, who=f"npcs/{d}", w=52, h=58, feet=56, height=50, colors=24, strips={"idle": (6, s, list(range(6)), "own", "even")})
              for p, d, s in [("VENDOR", "vendor", 675), ("MAILMAN", "mailman", 667), ("FLYER", "flyer", 671)]],
            *[dict(prefix=p, who=f"npcs/{d}", w=44, h=50, feet=48, height=hh, colors=24, strips={"walk": (6, s, list(range(6)), "own", "even")})
              for p, d, s, hh in [("PED0", "ped0", 644, 43), ("PED1", "ped1", 560, 43), ("PED3", "ped3", 662, 43),
                                  ("PED2", "ped2", 468, 36), ("PED4", "ped4", 512, 43), ("PED5", "ped5", 507, 43)]],  # PED2 is a child  # PED1: the old man's height straightened up, not hunched
            dict(prefix="CLAUDIA", who="npcs/claudia", w=38, h=41, feet=40, height=41, colors=24, strips={"idle": (6, 328, list(range(6)), "own", "even")}),
            dict(prefix="ROLLO", who="npcs/rollo", w=46,  # the reel plus its tail is 40-44 wide at 26 tall
                  h=32, feet=30, height=26, colors=16,
                 strips={"float": (6, 205, list(range(6)), "own", "even"), "talk": (4, 205, list(range(4)), "own", "even")}),
            dict(prefix="ENEMY", who="npcs/enemy", w=32, h=32, feet=30, height=28, colors=16,
                 strips={"walk": (6, 324, list(range(6)), "own", "even"), "flat": (3, 360, list(range(3)), "own", "even")}),
            dict(prefix="ESTATICA", who="npcs/estatica", w=208, h=132, feet=128, height=110, colors=16,
                 strips={"idle": (6, 216, [0, 1, 3, 5], "own", "even"), "angry": (6, 216, list(range(6)), "own", "even"),
                         "hit": (4, 230, list(range(4)), "own", "even"), "gone": (6, 216, list(range(6)), "own", "even")}),
        ],
    },
}


def cuts(alpha, n):
    count, w = alpha.sum(0), alpha.shape[1]
    out = [0]
    for i in range(1, n):
        e, r = int(i * w / n), int(w / n * 0.35)
        out.append(e - r + int(np.argmin(count[e - r:e + r])))
    return out + [w]


def frames(who, strips, size):
    W, H, feet, height = size["w"], size["h"], size["feet"], size["height"]
    for name, (n, stand, keep, *own) in strips.items():
        im = Image.open(ROOT / who / f"{name}.png").convert("RGBA")
        a = np.array(im.getchannel("A")) > 40
        strip_floor = int(np.flatnonzero(a.any(1))[-1])  # the strip's ground: its lowest sole
        k = height / stand
        cs = [round(i * a.shape[1] / n) for i in range(n + 1)] if "even" in own else cuts(a, n)  # "even": prep_npcs laid the frames out in equal slots
        for i in keep:
            x0, x1 = cs[i], cs[i + 1]
            sub = a[:, x0:x1]
            xs = np.flatnonzero(sub.any(0))
            floor = int(np.flatnonzero(sub.any(1))[-1]) if own else strip_floor
            mass = np.flatnonzero(sub[: floor - int(stand * 0.45)].any(0))  # the head / the TV keeps him centred
            cx = x0 + (mass.mean() if len(mass) else xs.mean())
            box = im.crop((x0 + xs[0], 0, x0 + xs[-1] + 1, floor + 1))
            left, top = round(W / 2 - (cx - x0 - xs[0]) * k), feet + 1 - round(box.height * k)
            yield f"{name}{keep.index(i)}", box, k, left, top


def vote(box, k, palimg, colors):
    """Each pixel of the frame takes the palette colour most of its block of the drawing has (or empty): crisper than a filter."""
    src = np.array(box.convert("RGB").quantize(palette=palimg, dither=Image.Dither.NONE)) + 1
    src[np.array(box.getchannel("A")) < 128] = 0
    w, h, S = max(1, round(box.width * k)), max(1, round(box.height * k)), 4
    sub = (np.arange(S) + 0.5) / S
    ys = np.minimum(((np.arange(h)[:, None] + sub) / k).astype(int), box.height - 1)  # h x S source rows
    xs = np.minimum(((np.arange(w)[:, None] + sub) / k).astype(int), box.width - 1)
    samples = src[ys[:, None, :, None], xs[None, :, None, :]].reshape(h, w, S * S)
    counts = np.stack([(samples == c).sum(2) for c in range(colors + 1)], 2).astype(float)
    counts[..., 0] *= 1.15  # a hair less ink on the edges
    return counts.argmax(2)


def build(who, strips, size):
    W, H, colors = size["w"], size["h"], size["colors"]
    cells = list(frames(who, strips, size))
    # the palette, from a filtered reduction of every frame on its cell
    sheet = Image.new("RGBA", (W * len(cells), H))
    for i, (_, box, k, left, top) in enumerate(cells):
        sheet.alpha_composite(box.resize((max(1, round(box.width * k)), max(1, round(box.height * k))), Image.LANCZOS), (i * W + left, top))
    fixed = size.get("keep", [])
    pal = Image.fromarray(np.array(sheet)[..., :3]).quantize(colors - len(fixed), method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).getpalette()[: (colors - len(fixed)) * 3]
    pal += [v for c in fixed for v in c]
    palimg = Image.new("P", (1, 1)); palimg.putpalette(pal + [0] * (768 - len(pal)))
    idx = np.zeros((H, W * len(cells)), int)
    for i, (_, box, k, left, top) in enumerate(cells):
        v = vote(box, k, palimg, colors)[max(0, -top):, max(0, -left):]
        x, y = i * W + max(0, left), max(0, top)
        v = v[: H - y, : W - max(0, left)]
        idx[y:y + v.shape[0], x:x + v.shape[1]] = v
    frames_out = {}
    for i, (name, *_) in enumerate(cells):
        rows = []
        for y in range(H):
            line = idx[y, i * W:(i + 1) * W]
            end = np.flatnonzero(line)
            x, row = 0, ""
            while x < (end[-1] + 1 if len(end) else 0):
                v, run = line[x], 1
                while x + run < W and line[x + run] == v and run < len(CODES) - colors:
                    run += 1
                row += CODES[v] + (CODES[colors + run - 1] if run > 1 else "")
                x += run
            rows.append(row)
        frames_out[name] = "|".join(rows)
    palette = ["#%02x%02x%02x" % tuple(pal[i * 3:i * 3 + 3]) for i in range(colors)]
    return [c[0] for c in cells], idx, pal, palette, frames_out


def preview(names, idx, pal, size, path):
    W, H, per = size["w"], size["h"], 8
    flat = np.zeros((*idx.shape, 4), np.uint8)
    for c in range(len(pal) // 3):
        flat[idx == c + 1] = [*pal[c * 3:c * 3 + 3], 255]
    q = Image.fromarray(flat)
    board = Image.new("RGBA", (W * per, H * ((len(names) + per - 1) // per)), (60, 64, 80, 255))
    for i in range(len(names)):
        board.alpha_composite(q.crop((i * W, 0, (i + 1) * W, H)), ((i % per) * W, (i // per) * H))
    board.resize((board.width * 4, board.height * 4), Image.NEAREST).save(path)


def measure(who, strips):
    for name, (n, *_rest) in strips.items():
        a = np.array(Image.open(ROOT / who / f"{name}.png").getchannel("A")) > 40
        floor, cs = int(np.flatnonzero(a.any(1))[-1]), cuts(a, n)
        print(name, [floor - int(np.flatnonzero(a[:, x0:x1].any(1))[0]) + 1 for x0, x1 in zip(cs, cs[1:])])


def main():
    args = sys.argv[1:]
    for who in [w for w in SETS if w in args] or list(SETS):
        s = SETS[who]
        if "--measure" in args:
            measure(who, s["strips"]); continue
        js = f"// Generated by tools/make_sprites.py from tools/{who}/*.png. Don't edit: rerun the script. Format: see the script.\n"
        for size in s["sizes"]:
            names, idx, pal, palette, out = build(size.get("who", who), size.get("strips") or s["strips"], size)
            P = size["prefix"]
            js += (f"export const {P}_CELL = {json.dumps({k: size[k] for k in ('w', 'h', 'feet', 'colors')})};\n"
                   f"export const {P}_CODES = {json.dumps(CODES)};\n"
                   f"export const {P}_PALETTE = {json.dumps(palette)};\n"
                   f"export const {P}_FRAMES = {json.dumps(out, indent=0, ensure_ascii=False)};\n")
            if "--preview" in args:
                path = Path(args[args.index("--preview") + 1])
                preview(names, idx, pal, size, path.with_name(f"{path.stem}-{P.lower()}{path.suffix}"))
            print(who, P, len(names), "frames")
        (ROOT.parent / "game" / s["out"]).write_text(js, encoding="utf-8", newline="\n")
        print(s["out"], len(js), "bytes")


if __name__ == "__main__":
    main()
