#!/usr/bin/env python3
"""Generates game/assets/level1.tmj ("Regreso al Martes") and tools/martes-preview.png. Deterministic, fails loudly."""
import json, os, struct, sys, zlib

T = 96
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
COLS, ROWS, FLOOR = 162, 9, 7
TOP, FILL, AWN, LEDGE = 1, 2, 3, 4          # gid = tile id + 1 of tiles.tsj
ground = [[0] * COLS for _ in range(ROWS)]
surf = [None] * COLS                          # row of the walkable ground surface per column

# (start, end exclusive, surface row). Gaps between segments are at most 3 tiles.
for a, b, s in [(0, 25, 7), (27, 45, 7), (48, 60, 7), (60, 63, 6), (63, 71, 5), (74, 95, 7), (97, 103, 7), (106, 162, 7)]:
    for c in range(a, b):
        surf[c] = s; ground[s][c] = TOP
        for r in range(s + 1, ROWS): ground[r][c] = FILL

def plat(row, a, b, gid):
    for c in range(a, b): ground[row][c] = gid
for r, a, b in [(5, 29, 33), (4, 33, 37), (5, 85, 88), (5, 128, 132), (3, 132, 140)]: plat(r, a, b, AWN)
GATE_COL = 144
for r in range(0, 4): ground[r][GATE_COL] = LEDGE   # lintel: the gate is 3 tiles tall and a full jump clears about 3
for r, a, b in [(5, 150, 153), (3, 153, 156), (1, 156, 159)]: plat(r, a, b, LEDGE)   # tower staircase

objs, oid = [], [1]
def add(typ, x, y, w, h, props=None):
    o = {"id": oid[0], "name": "", "type": typ, "x": x, "y": y, "width": w, "height": h, "rotation": 0, "visible": True}
    if props: o["properties"] = [{"name": k, "type": "string", "value": v} for k, v in props.items()]
    objs.append(o); oid[0] += 1
small = lambda typ, c, r: add(typ, c * T + 16, r * T + 16, 64, 64)

add("spawn", 2 * T, 6 * T, T, T)
add("talk", 4 * T, 4 * T, 2 * T, 3 * T, {"line": "intro"})
add("npc", 16 * T, 5 * T, T, 2 * T, {"line": "vendor"})
add("talk", 138 * T, 4 * T, 2 * T, 3 * T, {"line": "gate"})
add("gate", GATE_COL * T, 4 * T, T, 3 * T)
add("talk", 147 * T, 4 * T, 2 * T, 3 * T, {"line": "tower"})
add("goal", 156 * T, 0, T, T)
frames = [(44, 6), (66, 4), (100, 6), (123, 6), (138, 2)]
for c, r in frames: small("frame", c, r)
enemies = [(20, 6), (39, 6), (57, 6), (86, 6), (93, 6), (116, 6), (121, 6), (136, 6)]
for c, r in enemies: add("enemy", c * T, r * T, T, T)
blocks = [(9, "brick"), (10, "coin"), (11, "brick"), (54, "coin"), (82, "brick"), (83, "coin"), (84, "brick"), (113, "coin"), (114, "brick"), (115, "coin")]
for c, k in blocks: add("block", c * T, (surf[c] - 3) * T, T, T, {"content": k})
coins = [(5, 6), (6, 6), (7, 6), (9, 3), (10, 3), (11, 3), (22, 6), (23, 6),
         (30, 4), (31, 4), (32, 4), (34, 3), (35, 3), (36, 3), (40, 6), (41, 6),
         (52, 6), (53, 6), (65, 4), (68, 4), (70, 3),
         (77, 6), (78, 6), (85, 4), (86, 4), (87, 4), (90, 6), (95, 5), (96, 5),
         (101, 5), (103, 5), (104, 5), (107, 6), (118, 6), (119, 6), (128, 4), (129, 4), (130, 4), (150, 4), (155, 2)]
for c, r in coins: small("coin", c, r)

# ---- validation (fails loudly)
types = {}
for o in objs: types.setdefault(o["type"], []).append(o)
col = lambda o: int(o["x"] // T)
row = lambda o: int(o["y"] // T)
assert len(types["spawn"]) == 1 and len(types["goal"]) == 1 and len(types["frame"]) == 5 and len(types["gate"]) == 1
assert 150 <= COLS <= 175 and ROWS == 9
assert 30 <= len(coins) <= 40 and 6 <= len(enemies) <= 8 and 8 <= len(blocks) <= 12
assert surf[0] is not None and surf[-1] is not None
run = 0
for c in range(COLS):
    run = run + 1 if surf[c] is None else 0
    assert run <= 3, "gap wider than 3 tiles ending at col %d" % c
for c in range(1, COLS):
    if surf[c] is not None and surf[c - 1] is not None: assert surf[c - 1] - surf[c] <= 2, "step up > 2 tiles at col %d" % c
def cells(o): return [(c, r) for c in range(int(o["x"] // T), int((o["x"] + o["width"] - 1) // T) + 1) for r in range(int(o["y"] // T), int((o["y"] + o["height"] - 1) // T) + 1)]
seen = {}
TRIGGER = ("talk", "npc", "goal")
for o in objs:
    for c, r in cells(o):
        assert 0 <= c < COLS and 0 <= r < ROWS, "object outside map: %s" % o
        assert ground[r][c] == 0, "%s overlaps a tile at %s" % (o["type"], (c, r))
        if o["type"] not in TRIGGER:
            assert (c, r) not in seen, "objects overlap at %s: %s / %s" % ((c, r), o["type"], seen[(c, r)])
            seen[(c, r)] = o["type"]
for o in types["block"]: assert surf[col(o)] - row(o) == 3, "block at col %d not 3 rows above the floor" % col(o)
sp = types["spawn"][0]; assert surf[col(sp)] == row(sp) + 1 and col(sp) == 2, "spawn not on ground at col 2"
g = types["goal"][0]; assert ground[row(g) + 1][col(g)] == LEDGE, "goal not on a ledge"
for o in types["enemy"]:
    c = col(o); assert surf[c] == row(o) + 1, "enemy not on ground at col %d" % c
    a = b = c
    while a > 0 and surf[a - 1] == surf[c]: a -= 1
    while b < COLS - 1 and surf[b + 1] == surf[c]: b += 1
    assert b - a + 1 >= 6, "enemy at col %d on a stretch of %d" % (c, b - a + 1)
    assert c - col(sp) > 6, "enemy too close to spawn"
ens = sorted(col(o) for o in types["enemy"]); assert all(y - x >= 2 for x, y in zip(ens, ens[1:]))
assert ens[0] > 12 and not [o for o in types["talk"] + types["npc"] if col(o) <= 3 and o["properties"][0]["value"] != "intro"]
for o in types["frame"] + types["coin"]: assert o["width"] == 64 and o["x"] % T == 16 and o["y"] % T == 16
# every awning / ledge segment can be reached: a floor or another platform 1 to 2 tiles below, within 2 columns
for r in range(ROWS):
    c = 0
    while c < COLS:
        if ground[r][c] in (AWN, LEDGE) and not (c == GATE_COL):
            a = c
            while c < COLS and ground[r][c] == ground[r][a]: c += 1
            ok = any((surf[k] is not None and r + 1 <= surf[k] <= r + 2) or (r + 2 < ROWS and any(ground[r + d][k] in (AWN, LEDGE) for d in (1, 2)))
                     for k in range(max(0, a - 2), min(COLS, c + 2)))
            assert ok, "platform at row %d cols %d-%d unreachable" % (r, a, c - 1)
        else: c += 1
gt = types["gate"][0]; assert surf[col(gt)] == row(gt) + 3 and gt["height"] == 3 * T and gt["width"] == T and all(ground[r][col(gt)] == LEDGE for r in range(4))
for c, r in frames: assert ground[r][c] == 0

# ---- tmj
tmj = {"compressionlevel": -1, "height": ROWS, "width": COLS, "infinite": False, "orientation": "orthogonal", "renderorder": "right-down",
       "tiledversion": "1.10.2", "version": "1.10", "type": "map", "tilewidth": T, "tileheight": T, "nextlayerid": 3, "nextobjectid": oid[0],
       "layers": [{"id": 1, "name": "ground", "type": "tilelayer", "x": 0, "y": 0, "width": COLS, "height": ROWS, "opacity": 1, "visible": True, "data": [v for r in ground for v in r]},
                  {"id": 2, "name": "objects", "type": "objectgroup", "x": 0, "y": 0, "opacity": 1, "visible": True, "draworder": "topdown", "objects": objs}],
       "tilesets": [{"firstgid": 1, "source": "tiles.tsj"}]}
with open(os.path.join(ROOT, "game", "assets", "level1.tmj"), "w") as f: json.dump(tmj, f, indent=1)

# ---- preview (8 px per tile, stdlib PNG)
P = 8; W, H = COLS * P, ROWS * P
px = [[(30, 28, 64)] * W for _ in range(H)]
def fill(x, y, w, h, color):
    for yy in range(int(y), int(y + h)):
        for xx in range(int(x), int(x + w)): px[yy][xx] = color
tcol = {TOP: (90, 160, 70), FILL: (110, 80, 50), AWN: (200, 60, 60), LEDGE: (170, 110, 80)}
for r in range(ROWS):
    for c in range(COLS):
        if ground[r][c]: fill(c * P, r * P, P, P, tcol[ground[r][c]])
ocol = {"spawn": (255, 255, 255), "coin": (255, 210, 60), "block": (230, 150, 40), "enemy": (220, 40, 200), "frame": (80, 220, 255), "gate": (150, 150, 150), "talk": (60, 90, 160), "npc": (60, 220, 120), "goal": (255, 255, 0)}
for o in objs: fill(o["x"] * P / T, o["y"] * P / T, max(2, o["width"] * P / T), max(2, o["height"] * P / T), ocol[o["type"]])
raw = b"".join(b"\x00" + bytes(v for p in line for v in p) for line in px)
chunk = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d))
with open(os.path.join(ROOT, "tools", "martes-preview.png"), "wb") as f:
    f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", W, H, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))
print("wrote level1.tmj: %d cols, %d coins, %d enemies, %d blocks, frames %s" % (COLS, len(coins), len(enemies), len(blocks), frames))
