"""One-off prep of the NPC art: turns the generated sheets (the uploads) into clean single-row strips in
tools/npcs/<who>/<strip>.png that tools/make_sprites.py reads. Rows are split at the emptiest rows, the translucent glows,
hazes, divider lines and glitch fringes are cut by an alpha threshold, the ground shadow of the office worker is removed, and
ClaudIA is cropped to her ticket-booth window. Usage: python -P tools/prep_npcs.py <uploads dir>"""
import sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent / "npcs"
# who -> (upload id, alpha threshold, strips as (frames in the row, frac) one per row, extra clean-up); frac: in each frame, drop
# the bits smaller than that part of its biggest piece (sparkles, dust, specks), None keeps everything; and the columns to cut at when the frames touch
JOBS = {
    "vendor": ("d8b64413", 100, {"idle": (6, None)}, None),
    "mailman": ("c2e75866", 100, {"idle": (6, None)}, None),  # haze is alpha 16-63
    "flyer": ("f49cf9dc", 100, {"idle": (6, None)}, None),
    "claudia": ("b1bec0c9", 100, {"idle": (6, None)}, "claudia"),
    "rollo": ("56efa31a", 200, {"float": (6, .2), "talk": (4, .2)}, None),  # the glow halo is alpha 64-199
    "enemy": ("70936a28", 100, {"walk": (6, None), "flat": (3, .2)}, None),  # the divider line is alpha < 50
    # estatica "angry": its frames touch, so they are cut by hand
    "estatica": ("07da6473", 100, {"idle": (6, None), "angry": (6, .01, [278, 566, 838, 1130, 1500]), "hit": (4, None), "gone": (6, .006)}, None),
    "ped0": ("fc194d76", 100, {"walk": (6, .1)}, None),
    "ped1": ("4355eb37", 100, {"walk": (6, .1)}, None),
    "ped3": ("79ae16ed", 100, {"walk": (6, .1)}, "shadow"),
    "ped2": ("93d58fc1", 100, {"walk": (6, .1)}, None),
    "ped4": ("bd30b610", 100, {"walk": (6, .1)}, None),
    "ped5": ("194f4af7", 100, {"walk": (6, .1)}, None),
}


def split_rows(a, n):
    """n bands cut at the emptiest row near each even split (rows of the sheet, not of the frames)."""
    count, h = (a[..., 3] > 0).sum(1), a.shape[0]
    cs = [0] + [int(i * h / n - h / n * 0.3 + np.argmin(count[int(i * h / n - h / n * 0.3):int(i * h / n + h / n * 0.3)])) for i in range(1, n)] + [h]
    return [a[y0:y1] for y0, y1 in zip(cs, cs[1:])]


def label(mask):
    """Connected components (8-neighbours) of a boolean mask -> (labels, sizes)."""
    h, w = mask.shape
    lab, sizes, flat = np.zeros(h * w, np.int32), [0], mask.ravel()
    for s in np.flatnonzero(flat):
        if lab[s]:
            continue
        sizes.append(0); q = deque([s]); lab[s] = len(sizes) - 1
        while q:
            p = q.popleft(); sizes[-1] += 1; y, x = divmod(p, w)
            for yy in (y - 1, y, y + 1):
                for xx in (x - 1, x, x + 1):
                    if 0 <= yy < h and 0 <= xx < w and flat[yy * w + xx] and not lab[yy * w + xx]:
                        lab[yy * w + xx] = lab[s]; q.append(yy * w + xx)
    return lab.reshape(h, w), np.array(sizes)


def keep_main(a, frac=0.2):
    """Drops bits (sparkles, fringes of the shadow) smaller than frac of the biggest piece."""
    lab, sizes = label(a[..., 3] > 0)
    edge = np.unique(np.concatenate([lab[:, 0], lab[:, -1]]))  # a small bit on a cut edge is a neighbour's
    big = sizes >= frac * sizes.max()
    big[edge[sizes[edge] < 0.05 * sizes.max()]] = False
    a[~np.isin(lab, np.flatnonzero(big))] = 0


def tight(a):
    m = a[..., 3] > 0
    ys, xs = np.flatnonzero(m.any(1)), np.flatnonzero(m.any(0))
    return a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]


def split_cols(a, n, cuts=None):
    """n frames of a band, cut at the given columns, else at the n - 1 gaps (empty columns) between them, else at the emptiest
    column near each even split."""
    count, w = (a[..., 3] > 0).sum(0), a.shape[1]
    if not cuts:
        cuts, x = [], 0
        while x < w:
            y = x
            while y < w and count[y] <= 1:
                y += 1
            if y - x > 3 and x > 0 and y < w:
                cuts.append((x + y) // 2)
            x = y + 1
        if len(cuts) != n - 1:
            cuts = [int(i * w / n - w / n * 0.06 + np.argmin(count[int(i * w / n - w / n * 0.06):int(i * w / n + w / n * 0.06)])) for i in range(1, n)]
    cs = [0] + cuts + [w]
    return [a[:, x0:x1] for x0, x1 in zip(cs, cs[1:])]


def run(who, uploads):
    up, thr, rows, extra = JOBS[who]
    a = np.array(Image.open(Path(uploads) / f"{up}-image.png").convert("RGBA"))
    a[a[..., 3] < thr] = 0
    if extra == "shadow":  # the grey ground ellipse under the feet
        low = np.arange(a.shape[0])[:, None] > 600
        a[low & (np.abs(a[..., :3].astype(int) - (163, 136, 126)).sum(2) < 60)] = 0
    (OUT / who).mkdir(parents=True, exist_ok=True)
    for (name, (n, frac, *cuts)), band in zip(rows.items(), split_rows(a, len(rows))):
        if extra == "claudia":  # the window opening only: inside the posts, under the awning, to the counter's front panel
            slot = band.shape[1] / n
            frames = [band[210:563, int(slot * i + slot / 2) - 135:int(slot * i + slot / 2) + 135] for i in range(n)]
            frames = [np.array(Image.fromarray(f).resize((304, 328), Image.LANCZOS)) for f in frames]  # the cell's aspect, not the window's
        else:
            frames = split_cols(band, n, *cuts)
            if frac:
                for f in frames:
                    keep_main(f, frac)
            frames = [tight(f) for f in frames]
        # equal slots (make_sprites cuts them "even"): frames side by side, bottoms on one line, 10 px apart
        sw, H = max(f.shape[1] for f in frames) + 10, max(f.shape[0] for f in frames)
        strip = Image.new("RGBA", (sw * n, H))
        for i, f in enumerate(frames):
            strip.alpha_composite(Image.fromarray(f), (i * sw + (sw - f.shape[1]) // 2, H - f.shape[0]))
        strip.save(OUT / who / f"{name}.png")
        print(who, name, n)


if __name__ == "__main__":
    for who in [w for w in JOBS if w in sys.argv[2:]] or list(JOBS):
        run(who, sys.argv[1])
