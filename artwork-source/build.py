#!/usr/bin/env python3
"""도토리 펑 그림 묶기. 저장소 맨 위에서 `python3 -I artwork-source/build.py`로 돌린다(Pillow, numpy).

원본은 ninja-adventure/(CC0, Pixel-boy). 여기서 자르고 다시 칠하고 대장 크기로 키운다. 도토리, 불꽃, 아이템, 버섯, 불구멍, 박쥐는 점으로 찍는다.
결과는 web/art/acorn.webp 한 장과 web/js/art-map.js 이다. 한 점은 놀이 화면의 한 점이고 크기를 늘려 쓰지 않는다.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).resolve().parent; SRC = HERE / 'ninja-adventure'; OUT = HERE.parent / 'web'
INK = (12, 9, 22)

def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def load(p): return np.array(Image.open(SRC / p).convert('RGBA'))
def cut(a, x, y, w, h): return a[y:y + h, x:x + w].copy()
def paint(a, table):  # 색 하나를 다른 색으로
    o = a.copy()
    for k, v in table.items(): m = (a[..., 0] == rgb(k)[0]) & (a[..., 1] == rgb(k)[1]) & (a[..., 2] == rgb(k)[2]) & (a[..., 3] > 0); o[m, :3] = rgb(v)
    return o
def blank(w, h): return np.zeros((h, w, 4), np.uint8)
def put(dst, src, x, y):
    h, w = src.shape[:2]; X0, Y0 = max(0, x), max(0, y); X1, Y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if X1 <= X0 or Y1 <= Y0: return dst
    s = src[Y0 - y:Y1 - y, X0 - x:X1 - x]; m = s[..., 3] > 0; dst[Y0:Y1, X0:X1][m] = s[m]; return dst

# ── 점그림 키우기(한 점 크기는 그대로, 테두리도 한 점) ──────────────
def key(a): return (a[..., 0].astype(np.int64) << 24) | (a[..., 1].astype(np.int64) << 16) | (a[..., 2].astype(np.int64) << 8) | a[..., 3]
def unkey(k): return np.stack([(k >> 24) & 255, (k >> 16) & 255, (k >> 8) & 255, k & 255], -1).astype(np.uint8)
def s2(k):
    p = np.pad(k, 1, mode='edge'); C, U, D, L, R = p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]; h, w = k.shape; o = np.zeros((h * 2, w * 2), k.dtype); ok = (U != D) & (L != R)
    o[0::2, 0::2] = np.where(ok & (L == U), L, C); o[0::2, 1::2] = np.where(ok & (U == R), R, C); o[1::2, 0::2] = np.where(ok & (L == D), L, C); o[1::2, 1::2] = np.where(ok & (D == R), R, C); return o
def s3(k):
    p = np.pad(k, 1, mode='edge'); A, B, C, D, E, F, G, H, I = (p[y:y + k.shape[0], x:x + k.shape[1]] for y in range(3) for x in range(3)); h, w = k.shape; o = np.zeros((h * 3, w * 3), k.dtype); ok = (B != H) & (D != F)
    o[0::3, 0::3] = np.where(ok & (D == B), D, E); o[0::3, 1::3] = np.where(ok & (((D == B) & (E != C)) | ((B == F) & (E != A))), B, E); o[0::3, 2::3] = np.where(ok & (B == F), F, E)
    o[1::3, 0::3] = np.where(ok & (((D == B) & (E != G)) | ((D == H) & (E != A))), D, E); o[1::3, 1::3] = E; o[1::3, 2::3] = np.where(ok & (((B == F) & (E != I)) | ((H == F) & (E != C))), F, E)
    o[2::3, 0::3] = np.where(ok & (D == H), D, E); o[2::3, 1::3] = np.where(ok & (((D == H) & (E != I)) | ((H == F) & (E != G))), H, E); o[2::3, 2::3] = np.where(ok & (H == F), F, E); return o
def edge(m):  # 덩어리의 가장자리
    q = np.pad(~m, 1, constant_values=True); return m & (q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:])
def spread(a, m, n):
    a, m = a.copy(), m.copy()
    for _ in range(n):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            src = np.roll(np.roll(m, dy, 0), dx, 1); t = src & ~m; c = np.roll(np.roll(a, dy, 0), dx, 1); a[t] = c[t]; m |= t
    return a
def big(a, k):
    solid = a[..., 3] > 0; dark = solid & (a[..., :3].astype(int).sum(-1) < 40); rim = dark & edge(solid)
    inner = spread(a, solid & ~rim, 3); inner[..., 3] = 255; f = s3 if k == 3 else s2
    col, sil = unkey(f(key(inner))), f(solid.astype(np.int64)) > 0
    # 위는 밝게, 아래는 어둡게 한 겹 넣어 둥근 몸으로 보이게
    o = np.zeros(sil.shape + (4,), np.uint8); o[sil] = col[sil]; o[sil, 3] = 255
    r1 = edge(sil); r2 = edge(sil & ~r1); up = np.roll(sil, 2, 0); dn = np.roll(sil, -2, 0); body = o[..., :3].astype(int).sum(-1) > 60
    lit = r2 & ~up & body; low = (r2 | edge(sil & ~r1 & ~r2)) & ~dn & body
    o[lit, :3] = np.clip(o[lit, :3].astype(int) + 46, 0, 255); o[low, :3] = (o[low, :3] * 0.72).astype(np.uint8); o[r1] = (*INK, 255); return o
def bigsheet(a, k):  # 16칸 시트를 통째로
    h, w = a.shape[0] // 16, a.shape[1] // 16; o = blank(w * 16 * k, h * 16 * k)
    for y in range(h):
        for x in range(w): put(o, big(cut(a, x * 16, y * 16, 16, 16), k), x * 16 * k, y * 16 * k)
    return o
def turn(a, deg):  # 점을 살려 돌리기: 여덟 배로 키워 돌리고 가운데 점을 고른다
    k = s2(s2(s2(key(a)))); h, w = a.shape[:2]; c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); yy, xx = np.mgrid[0:h, 0:w]; X = (xx + 0.5 - w / 2); Y = (yy + 0.5 - h / 2)
    sx = ((X * c + Y * s + w / 2) * 8).astype(int); sy = ((-X * s + Y * c + h / 2) * 8).astype(int); ok = (sx >= 0) & (sy >= 0) & (sx < w * 8) & (sy < h * 8); o = np.zeros((h, w), np.int64); o[ok] = k[sy[ok], sx[ok]]; return unkey(o)
def ring_ink(a):  # 검은 테두리 한 점
    m = a[..., 3] > 0; q = np.pad(m, 1); near = q[:-2, 1:-1] | q[2:, 1:-1] | q[1:-1, :-2] | q[1:-1, 2:]; o = a.copy(); o[near & ~m] = (*INK, 255); return o
def row(frames): h = max(f.shape[0] for f in frames); o = blank(sum(f.shape[1] for f in frames), h); x = 0; [put(o, f, sum(g.shape[1] for g in frames[:i]), 0) for i, f in enumerate(frames)]; return o

# ── 점 찍기 ───────────────────────────────────────────
class Pen:
    def __init__(s, w, h): s.a = blank(w, h); s.yy, s.xx = np.mgrid[0:h, 0:w]
    def m(s, mask, c): s.a[mask] = (*rgb(c), 255); return s
    def dot(s, x, y, c): return s.rect(x, y, 1, 1, c)
    def rect(s, x, y, w, h, c): return s.m((s.xx >= x) & (s.xx < x + w) & (s.yy >= y) & (s.yy < y + h), c)
    def oval(s, cx, cy, rx, ry, c): return s.m(((s.xx + 0.5 - cx) / rx) ** 2 + ((s.yy + 0.5 - cy) / ry) ** 2 <= 1, c)
    def line(s, x0, y0, x1, y1, c, r=0.6):
        dx, dy = x1 - x0, y1 - y0; n = max(1e-6, dx * dx + dy * dy); t = np.clip(((s.xx + 0.5 - x0) * dx + (s.yy + 0.5 - y0) * dy) / n, 0, 1); return s.m(np.hypot(s.xx + 0.5 - x0 - t * dx, s.yy + 0.5 - y0 - t * dy) <= r, c)
    def poly(s, pts, c):
        ins = np.zeros(s.xx.shape, bool); j = len(pts) - 1
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[j]; X, Y = s.xx + 0.5, s.yy + 0.5; hit = ((yi > Y) != (yj > Y)) & (X < (xj - xi) * (Y - yi) / ((yj - yi) or 1e-9) + xi); ins ^= hit; j = i
        return s.m(ins, c)
    def ink(s): s.a = ring_ink(s.a); return s
    def end(s): return s.a

ITEMS = {}
def add(name, a, cols=1, rows=1, at=None): ITEMS[name] = (a, cols, rows, at)  # at 은 발 자리

# ── 다람쥐 넷: 줄마다 걷기 4 · 숨쉬기 · 웅크리기, 칸마다 아래·위·왼쪽·오른쪽 ─────
SQ = load('monsters/5.png')
def fold(c, y): q = blank(16, 16); q[1:y] = c[0:y - 1]; q[y:] = c[y:]; return q  # 한 줄을 접어 머리를 내린다
def squash(c): q = blank(16, 16); q[3:6] = c[0:3]; q[6:16] = c[[4, 5, 6, 7, 8, 10, 11, 12, 14, 15]]; return q
def scarf(c, d, col):  # 목에 두른 천 두 점 두께
    o = c.copy(); solid = o[..., 3] > 0; ink = o[..., :3].astype(int).sum(-1) < 20
    for y in (11, 12):
        xs = [x for x in range(4, 12) if solid[y, x] and not ink[y, x]]
        if d == 1: xs = [x for x in xs if 5 <= x <= 10] if y == 12 else []
        elif d == 2: xs = [x for x in xs if 2 <= x <= 7]
        elif d == 3: xs = [x for x in xs if 8 <= x <= 13]
        for x in xs: o[y, x, :3] = rgb(col[0] if y == 11 else col[1])
    return o
COATS = [({'781a32': 'a8481c', 'b64e2e': 'ea8a34', 'f1b773': 'ffe0a0'}, ('4aa0ff', '2468d0')), ({'781a32': '5a6484', 'b64e2e': 'a8b4cc', 'f1b773': 'eef2fa'}, ('ff6a86', 'd02a50')),
         ({'781a32': 'c8a070', 'b64e2e': 'fbeed2', 'f1b773': 'ffffff'}, ('5ad07a', '2a9a54')), ({'781a32': '3c241e', 'b64e2e': '7a4c38', 'f1b773': 'd0a07a'}, ('ffd24a', 'd89a1a'))]
for i, (t, col) in enumerate(COATS):
    a = paint(SQ, t); sheet = blank(64, 96); a = paint(a, {'020202': '1a0e10'})
    for d in range(4):
        fr = [cut(a, d * 16, r * 16, 16, 16) for r in range(4)]; fr = [scarf(f, d, col) for f in fr]
        for r, f in enumerate(fr + [fold(fr[0], 9), squash(fr[0])]): put(sheet, f, d * 16, r * 16)
    add(f'sq{i}', sheet, 4, 6, (8, 15))
    k = [t.get(c, c) for c in ('781a32', 'b64e2e', 'f1b773')]; ball = Pen(16, 16).oval(8, 8, 6.4, 6.4, k[1]).oval(9.6, 6.6, 3.8, 3.4, k[2]).oval(9.4, 7.6, 2.6, 2.4, k[1]).line(3, 11, 9, 13, k[0], 0.9).line(3, 6, 6, 3.4, col[0], 0.9).ink().end(); add(f'roll{i}', row([turn(ball, k * 45) for k in range(8)]), 8, 1, (8, 13))
    lie = turn(cut(sheet, 0, 0, 16, 16), 90); add(f'lie{i}', lie, 1, 1, (8, 13))
    baby = np.delete(np.delete(cut(sheet, 0, 0, 64, 64), [y + k for y in range(0, 64, 16) for k in (3, 9, 13, 14)], 0), [x + k for x in range(0, 64, 16) for k in (3, 6, 9, 12)], 1)
    if i == 0: add('baby', baby, 4, 4, (6, 11))

# ── 적: 네 방향 × 네 장 ──────────────────────────────
FOE = {
    'pine': (16, {'114150': '5a2e1e', '1e9239': 'b0713a', 'ed2727': 'f2c47a'}), 'frog': (6, {}), 'wisp': (7, {'ffffff': 'f0fbff', '13dba0': '5ab8f0', '862b26': '2c4a7a'}),
    'fox': (2, {}), 'mole': (21, {}), 'turtle': (3, {'8dbc25': '4fae8e', 'd6ef49': 'b4f0c8', '4a952d': 'c89a5a', '286034': '8a5a34'}),
    'crow': (9, {'ed2727': '3a4470', 'e2a92d': '6a7ab8', 'fcdbb1': 'f4f4ff'}), 'slime': (18, {'3ac3b2': 'f07ab0', '3d4870': '7a2a62', 'b6f9e6': 'ffd4ea', '42849f': 'b84a8a'}), 'beetle': (15, {}),
}
for n, (k, t) in FOE.items(): add(n, paint(paint(load(f'monsters/{k}.png'), t), {'020202': '140c12'}), 4, 4, (8, 15))
shell = cut(ITEMS['turtle'][0], 0, 0, 16, 11); sh = blank(16, 16); put(sh, shell, 0, 4); sh[15, 3:13] = (*INK, 255); add('shell', row([sh, turn(sh, 14), sh, turn(sh, -14)]), 4, 1, (8, 15))
cb = cut(ITEMS['beetle'][0], 0, 0, 16, 16); shut = blank(16, 16); put(shut, cb[:11], 0, 4); shut[15, 2:14] = (*INK, 255); add('curl', row([shut, paint(shut, {'ed2727': 'ffb0a0', 'ab1f32': 'ff6a5a'})]), 2, 1, (8, 15))

# ── 대장: 같은 점 크기의 32칸 ────────────────────────────
def crown(a, c=('ffd24a', 'c8861a'), dx=0, up=3):  # 머리마다 관
    o = blank(a.shape[1], a.shape[0] + 4 * 8); k = Pen(14, 8).poly([(1, 7), (1, 1), (4.4, 4), (7, 0), (9.6, 4), (13, 1), (13, 7)], c[0]).rect(1, 6, 12, 1, c[1]).dot(6, 4, 'e8344a').dot(7, 4, 'e8344a').ink().end()
    for r in range(4):
        for d in range(4):
            f = cut(a, d * 32, r * 32, 32, 32); top = np.nonzero(f[..., 3].any(1))[0][0]; q = blank(32, 40); put(q, f, 0, 8); put(q, k, 9 + (0, 0, -dx, dx)[d], 8 + top - up); put(o, q, d * 32, r * 40)
    return o
def boss(n, k, t, **kw): add(n, crown(bigsheet(paint(load(f'monsters/{k}.png'), t), 2), **kw), 4, 4, (16, 39))
boss('bossPine', 16, {'114150': '4a2418', '1e9239': 'a8622e', 'ed2727': 'ffc860'}); boss('bossToad', 14, {'3ac3b2': '7aa83a', '42849f': '4a7a34', '3d4870': '2c4a2a', 'ff814a': 'ffd24a'}, up=1)
boss('bossBear', 8, {'b64e2e': 'c4d8ee', '781a32': '6a86b0', 'ff814a': 'ffffff', 'ffffff': 'ff5a5a'}, c=('8fe0ff', '3a8ad0')); boss('bossDragon', 20, {'ed2727': 'd8302a', 'cd5927': 'ff8a2e', 'e2a92d': 'ffd24a', '9ba7aa': 'ffb84a', 'fcdbb1': 'fff0b0'}, c=('ff9a3a', 'a83a1a'), up=2)
def bat(f):  # 수정 박쥐: 날갯짓 네 장
    p = Pen(48, 36); c = 24; y = (0, 5, 10, 5)[f]
    for q in (-1, 1):
        X = lambda x: c + q * x
        p.poly([(X(3), 17), (X(10), 8 + y * 0.6), (X(21), 3 + y * 1.6), (X(22), 14 + y * 1.1), (X(17), 12 + y * 1.1), (X(15), 20 + y * 0.8), (X(10), 17 + y * 0.6), (X(6), 25)], '4a3a8a')
        p.poly([(X(5), 17), (X(11), 10 + y * 0.6), (X(18), 7 + y * 1.5), (X(14), 13 + y), (X(9), 16 + y * 0.4)], '7a62d0').line(X(10), 8 + y * 0.6, X(15), 19 + y * 0.8, '4a3a8a', 0.6)
        p.poly([(X(2), 12), (X(4), 4), (X(8), 12)], '4a3a8a').poly([(X(4), 11), (X(4.6), 7), (X(6), 11)], 'ff9ad8').oval(X(3), 29, 1.6, 2, '4a3a8a')
    p.oval(c, 19, 8, 9, '5a48a8').oval(c, 21, 5.6, 6, '9a86ee').oval(c, 14, 7, 5.6, '5a48a8')
    for q in (-1, 1): p.oval(c + q * 3.2, 14, 2.3, 2.3, 'b8f4ff').rect(c + (1 if q > 0 else -3) + q, 13, 2, 2, '1a1040').poly([(c + q * 1, 18), (c + q * 3, 18), (c + q * 2, 21)], 'ffffff')
    p.poly([(c, 2), (c + 3, 7), (c, 11), (c - 3, 7)], '6ae0ff').poly([(c, 3), (c + 1, 7), (c - 2, 7)], 'eaffff')
    return p.ink().end()
add('bossBat', row([bat(i) for i in range(4)]), 4, 1, (24, 33))

# ── 도토리: 부푸는 네 장, 구르는 여덟 장 ──────────────────────
def acorn(k, kind):
    cap, cap2, nut, hi = {'a': ('6a3c1e', 'a8703a', 'd88a34', 'ffd890'), 'thorn': ('3a5a1e', '7aa832', '8a4a22', 'e0a060'), 'honey': ('8a4a12', 'd88a1e', 'ffc23a', 'fff4b8'), 'ember': ('3a1420', '7a2430', 'ff5a2a', 'ffe07a')}[kind]
    g = (0, 0.5, 1, 0.5)[k]; p = Pen(18, 20); p.oval(9, 12.4, 5 + g, 5.6 + g * 0.6, nut).poly([(7, 17), (11, 17), (9, 19.4)], nut).oval(7.4, 12, 1.3, 2.6, hi); p.oval(9, 8, 6.4 + g, 3.6, cap).oval(9, 7.2, 5.4 + g, 2.5, cap2)
    for x in (5, 8, 11): p.dot(x, 8, cap)
    p.rect(8, 3, 2, 2, cap)
    if kind == 'thorn':
        for a in range(8): p.line(9, 11, 9 + math.cos(a * math.pi / 4) * 8, 11 + math.sin(a * math.pi / 4) * 8, '7aa832' if a % 2 else 'c8e06a', 0.5)
        p.oval(9, 11.5, 5, 5, nut).oval(7.6, 10, 1.4, 1.8, hi)
    return p.ink().end()
for kind in ('a', 'thorn', 'honey', 'ember'):
    add('ac_' + kind, row([acorn(k, kind) for k in range(4)]), 4, 1, (9, 18)); add('ar_' + kind, row([turn(acorn(0, kind), k * 45) for k in range(8)]), 8, 1, (9, 15))

# ── 불꽃: 가운데·가로·세로·끝 넷, 다섯 장 ─────────────────────
PAL = {'fire': ('d8361e', 'ff8a2a', 'ffd24a', 'fffbe0'), 'sweet': ('b86a12', 'ffb02a', 'ffe06a', 'ffffff'), 'ember': ('7a1648', 'e8305a', 'ff8a4a', 'fff0b0')}
def blast(shape, f, pal):
    p = Pen(16, 16); s = (4.4, 6.6, 7, 5.4, 2.8)[f]; rng = np.random.default_rng(f * 7 + 3)
    for c, k in zip(pal, (1, 0.78, 0.52, 0.26 if f < 3 else 0)):
        r = s * k
        if r <= 0: continue
        for x in range(16):
            w = r + math.sin(x * 1.3 + f * 2.1) * 0.7 * (k > 0.6); w = max(w, 0.5)
            if shape == 'end': t = x / 15; w *= max(0, 1 - max(0, t - 0.35) ** 1.6 * 2.1); w = 0 if t > 0.62 + 0.38 * k else w
            if shape in ('arm', 'mid', 'end'): p.m((p.xx == x) & (np.abs(p.yy + 0.5 - 8) <= w), c)
            if shape == 'mid': p.m((p.yy == x) & (np.abs(p.xx + 0.5 - 8) <= w), c)
        if shape == 'mid': p.oval(8, 8, min(8, r * 1.24), min(8, r * 1.24), c)
    for _ in range(3 if f in (1, 3) else 1): p.dot(int(rng.integers(1, 15)), int(rng.integers(1, 15)), pal[2])
    return p.end()
for n, pal in PAL.items():
    rows = [row([blast('mid', f, pal) for f in range(5)])]
    for sh, turns in (('arm', (0, 1)), ('end', (0, 1, 2, 3))):
        for k in turns: rows.append(row([np.rot90(blast(sh, f, pal), -k) for f in range(5)]))
    add('f_' + n, np.concatenate(rows), 5, 7, (8, 8))  # 가운데, 가로, 세로, 끝 오른쪽·아래·왼쪽·위

# ── 아이템과 단추 그림 16칸 ────────────────────────────
def icon(n, f): p = Pen(16, 16); f(p); add('i_' + n, p.ink().end(), 1, 1, (8, 14))
icon('fire', lambda p: (p.poly([(3, 10), (5, 5), (7, 7), (9, 1), (13, 8), (12.6, 12), (8, 14.6), (3.6, 13)], 'e8461e'), p.oval(8.4, 10.6, 3.4, 3.4, 'ffb02a'), p.oval(8.6, 11.6, 1.8, 2, 'fff6b0')))
icon('bomb', lambda p: (p.poly([(3, 6), (13, 6), (14, 13), (11, 15), (5, 15), (2, 13)], 'a8642e'), p.rect(4, 5, 8, 2, 'e8c07a'), p.rect(5, 2, 6, 3, 'c8843e'), p.oval(8, 10.6, 2.6, 2.8, 'ffce6a'), p.rect(5, 8, 6, 1, '6a3c1e')))
icon('speed', lambda p: (p.poly([(2, 14), (4, 7), (13, 1), (12, 7), (7, 12)], '6ad0f0'), p.line(2, 14, 12, 3, 'eafaff', 0.7), p.line(6, 10, 11, 8, '2a8ac0', 0.5), p.line(4, 9, 4, 13, '2a8ac0', 0.4)))
icon('shield', lambda p: (p.poly([(8, 1), (14, 6), (12, 12), (8, 15), (4, 12), (2, 6)], '3aa84a'), p.poly([(8, 2), (8, 14), (4, 11), (3, 6)], '7ae06a'), p.line(8, 3, 8, 14, 'e0ffb0', 0.5)))
icon('time', lambda p: (p.rect(3, 1, 10, 2, 'c8843e'), p.rect(3, 13, 10, 2, 'c8843e'), p.poly([(4, 3), (12, 3), (9, 8), (12, 13), (4, 13), (7, 8)], 'dff4ff'), p.poly([(5, 13), (11, 13), (8, 9.4)], 'ffd24a'), p.rect(7, 5, 2, 4, 'ffd24a')))
icon('heart', lambda p: (p.oval(5.2, 6, 3.4, 3.4, 'f0405a'), p.oval(10.8, 6, 3.4, 3.4, 'f0405a'), p.poly([(2, 7.4), (14, 7.4), (8, 14.4)], 'f0405a'), p.rect(4, 4, 2, 2, 'ffc0cc')))
icon('heart0', lambda p: (p.oval(5.2, 6, 3.4, 3.4, '4a3a48'), p.oval(10.8, 6, 3.4, 3.4, '4a3a48'), p.poly([(2, 7.4), (14, 7.4), (8, 14.4)], '4a3a48')))
icon('seed', lambda p: (p.oval(8, 10, 4.4, 4.8, 'ffd24a'), p.oval(6.6, 8.6, 1.4, 2, 'fff8c8'), p.line(8, 5, 8, 3, '3a8a3a', 0.6), p.poly([(8, 4), (13, 0.6), (13, 4.4)], '6ad05a'), p.poly([(8, 4), (3, 1.4), (4, 5)], '9af07a')))
icon('star', lambda p: p.poly([(8 + math.sin(i * math.pi / 5) * (7 if i % 2 == 0 else 3), 8.4 - math.cos(i * math.pi / 5) * (7 if i % 2 == 0 else 3)) for i in range(10)], 'ffd24a'))
icon('star0', lambda p: p.poly([(8 + math.sin(i * math.pi / 5) * (7 if i % 2 == 0 else 3), 8.4 - math.cos(i * math.pi / 5) * (7 if i % 2 == 0 else 3)) for i in range(10)], '5a5266'))
add('i_thorn', cut(acorn(0, 'thorn'), 1, 2, 16, 18), 1, 1, (8, 16)); add('i_honey', cut(acorn(0, 'honey'), 1, 2, 16, 18), 1, 1, (8, 16)); add('i_acorn', cut(acorn(0, 'a'), 1, 2, 16, 18), 1, 1, (8, 16))
icon('foe', lambda p: (p.oval(8, 9, 6, 5, '7a53c8'), p.rect(4, 7, 3, 3, 'ffffff'), p.rect(9, 7, 3, 3, 'ffffff'), p.rect(6, 8, 1, 2, '1a1020'), p.rect(9, 8, 1, 2, '1a1020')))
icon('k_roll', lambda p: (p.oval(9.4, 8, 5, 5, 'ff9a3a'), p.oval(9.4, 8, 2.6, 2.6, 'ffe0a0'), [p.line(1, y, 4, y, 'ffffff', 0.5) for y in (4, 8, 12)])); icon('k_pop', lambda p: ([p.line(8, 8, 8 + math.cos(i * math.pi / 4) * 6.6, 8 + math.sin(i * math.pi / 4) * 6.6, 'ffb02a', 1) for i in range(8)], p.oval(8, 8, 3.4, 3.4, 'fff6b0')))
icon('k_leap', lambda p: ([p.oval(3 + i * 2.5, 12 - math.sin(i * math.pi / 4) * 8, 1.1, 1.1, 'aef08a') for i in range(5)], p.poly([(10, 9), (15, 9), (12.6, 14)], 'ffffff'))); icon('k_dig', lambda p: (p.line(4, 12, 10, 6, 'c8843e', 1), p.poly([(8, 3), (14, 2), (13, 8), (10.6, 8)], 'dfe8f4'), p.oval(4, 13, 3, 1.6, '7a4a2a')))

# ── 땅에 놓인 것 ──────────────────────────────────
T = load('tileset.png'); t = lambda c, r, w=1, h=1: cut(T, c * 16, r * 16, w * 16, h * 16)
def shade(a, m, plus=(0, 0, 0)): return np.dstack([np.clip(a[..., :3] * np.array(m) + np.array(plus), 0, 255), a[..., 3:]]).astype(np.uint8)
def grey(a, col, k=1.0): l = a[..., :3].astype(float).mean(-1, keepdims=True) / 255; c = np.array(rgb(col)); o = a.copy(); o[..., :3] = np.clip(np.where(l < 0.06, a[..., :3], c * (0.35 + l * 1.25) * k), 0, 255); return o
def flat(c, dots, seed):  # 잔무늬가 있는 민바닥
    p = Pen(16, 16); p.rect(0, 0, 16, 16, c); rng = np.random.default_rng(seed)
    for col, n in dots:
        for _ in range(n): x, y = rng.integers(0, 14, 2); p.rect(int(x), int(y), int(rng.integers(1, 4)), 1, col)
    return p.end()
g1, g2 = t(22, 11), t(23, 11); mix = lambda a, b, k: (a * (1 - k) + b * k).astype(np.uint8); cob = t(15, 32)
FLOOR = {
    'forest': [shade(mix(g1, g2, 0.1), (1.06, 1.06, 1.1)), shade(mix(g1, g2, 0.28), (1.04, 1.04, 1.1)), None],
    'marsh': [grey(g1, '5f9a86'), grey(g2, '66a08c', 1.06), None],
    'cave': [shade(grey(cob, '6a5f96'), (0.7, 0.7, 0.78)), shade(grey(cob, '6a5f96'), (0.65, 0.65, 0.74)), None],
    'snow': [flat('eaf3fb', (('ffffff', 7), ('dbe9f6', 5)), 1), flat('dfebf7', (('f4faff', 6), ('cfe0f0', 5)), 2), None],
    'volcano': [grey(t(20, 16), '8a5548'), grey(t(21, 16)[::-1], '824e43'), None],
}
for n, f in FLOOR.items(): a, b = f[0], f[1]; add('g_' + n, row([a, b, a, b] if n == 'cave' else [a, b, np.rot90(a), np.rot90(b)]), 4, 1, (0, 0))
def one(n, a, at=(8, 15)): add(n, a, 1, 1, at)
HARD = {'forest': grey(t(9, 8), '8a7a72', 0.92), 'marsh': t(25, 27), 'cave': grey(t(7, 26), 'a99be0', 1.05), 'snow': t(7, 24), 'volcano': grey(t(17, 9), 'a05a48', 0.9)}
SOFT = {'forest': t(0, 6), 'marsh': t(13, 8), 'cave': t(8, 12), 'snow': t(6, 12), 'volcano': grey(t(0, 9), 'b8a49a', 0.95)}
TREE = {'forest': t(0, 10, 2, 2), 'marsh': t(6, 10, 2, 2), 'cave': grey(t(8, 25, 2, 2), '6a5fa8'), 'snow': t(0, 22, 2, 2), 'volcano': t(0, 28, 2, 2)}
for n in HARD: one('h_' + n, HARD[n]); one('s_' + n, SOFT[n]); one('t_' + n, TREE[n], (16, 31))
wt = [t(20, 8), t(23, 7), t(23, 9)]; add('water', row([wt[0], wt[1], wt[2], wt[1][:, ::-1]]), 4, 1, (0, 0)); lt = t(23, 8); m = lt[..., 1].astype(int) - lt[..., 2] < 40; lt[m] = 0; one('lotus', lt, (8, 8))
mud = Pen(16, 16).oval(8, 8, 7.8, 7, '5a4434').oval(8, 8, 6.4, 5.6, '6e5540').oval(5, 6, 2, 1, '8a6e54').oval(11, 10, 1.6, 0.9, '8a6e54').oval(9, 5, 0.9, 0.6, '9a8068'); one('mud', mud.end(), (0, 0))
ice = t(5, 12); one('ice', ice, (0, 0))
def vent(k): p = Pen(16, 16); p.oval(8, 9, 6.6, 5.4, '3a201e').oval(8, 8.6, 5, 3.8, ('1a0c0e', 'b8321e', 'ff7a2a')[k]); p.oval(8, 9, 3.2, 2.2, ('2a1012', 'ff8a2a', 'ffe890')[k]); [p.rect(int(8 + math.cos(a) * 6) - 1, int(9 + math.sin(a) * 4.8) - 1, 2, 2, '6a4238') for a in (0.2, 1.3, 2.4, 3.5, 4.6, 5.6)]; return p.end()
add('vent', row([vent(k) for k in range(3)]), 3, 1, (0, 0))
def shroom(k):
    if k == 2: return Pen(18, 18).rect(7, 13, 4, 3, 'f0dcb8').oval(9, 12, 3.4, 1.8, 'd8404a').ink().end()
    b = (0, 1)[k]; p = Pen(18, 18); p.rect(6, 10, 6, 7 , 'f4e4c4').rect(6, 10, 2, 7, 'ffffff'); p.oval(9, 7.4 + b, 7.6 + b * 0.4, 5.4 - b, 'd8303e').oval(8, 6 + b, 5.4, 3, 'f45a5a').rect(1, 9 + b, 16, 1, 'a81e34')
    for x, y, r in ((5, 6, 1.5), (11, 4.6, 1.7), (13.6, 8, 1.1), (8, 8.6, 1)): p.oval(x, y + b, r, r * 0.8, 'fff4dc')
    return p.ink().end()
add('shroom', row([shroom(k) for k in range(3)]), 3, 1, (9, 17))
one('crystal', t(21, 27)); one('bell0', t(25, 28)); one('bell1', t(27, 28)); one('exit0', t(9, 12)); one('exit1', t(9, 13)); one('dirt', t(1, 5))
cg = blank(16, 16); put(cg, cut(ITEMS['baby'][0], 0, 0, 12, 12), 2, 3)
def cage(crack):
    p = Pen(16, 16); p.a = cg.copy(); p.rect(1, 1, 14, 2, 'c8843e').rect(1, 13, 14, 2, '8a5226')
    for x in (1, 5, 9, 13): p.rect(x, 2, 2, 12, 'e0a050' if x < 9 else 'c8843e')
    if crack: p.rect(9, 5, 2, 5, '3a1e14').line(3, 1, 7, 4, '3a1e14', 0.5)
    return ring_ink(p.end())
add('cage', row([cage(0), cage(1)]), 2, 1, (8, 15))
def mark(f): p = Pen(16, 16); [p.rect(x, y, 3, 1, 'ffffff') or p.rect(x, y, 1, 3, 'ffffff') for x, y in ((1, 1),)]; return p.end()
one('hole', Pen(16, 16).oval(8, 9, 6.4, 4.6, '6a4630').oval(8, 9.4, 4.6, 3, '20120c').rect(3, 5, 3, 2, '8a6244').rect(10, 12, 3, 2, '8a6244').end(), (8, 15))
one('syrup', Pen(16, 16).oval(8, 8, 7, 5.4, 'd88a1e').oval(8, 7.6, 5.6, 4, 'ffc23a').oval(6, 6.4, 1.8, 0.9, 'fff4b8').end(), (0, 0))

# ── 효과 32칸 띠 ──────────────────────────────────
for name, n in (('puff', 18), ('ring', 2), ('spark', 5), ('flash', 3), ('burst', 12), ('splash', 15)):
    a = load(f'fx/{n}.png'); fr = [cut(a, i * 32, 0, 32, 32) for i in range(a.shape[1] // 32)]; fr = [f for f in fr if f[..., 3].any()]; add(name, row(fr), len(fr), 1, (16, 16))

# ── 한 장으로 묶기 ─────────────────────────────────
W = 512; order = sorted(ITEMS, key=lambda n: (-ITEMS[n][0].shape[0], -ITEMS[n][0].shape[1])); x = y = shelf = 0; at = {}
for n in order:
    h, w = ITEMS[n][0].shape[:2]
    if x + w > W: x = 0; y += shelf + 1; shelf = 0
    at[n] = (x, y); x += w + 1; shelf = max(shelf, h)
atlas = blank(W, y + shelf); lines = []
for n, (a, cols, rows, foot) in ITEMS.items():
    X, Y = at[n]; atlas[Y:Y + a.shape[0], X:X + a.shape[1]] = a; w, h = a.shape[1] // cols, a.shape[0] // rows; foot = foot or (w // 2, h - 1); lines.append(f"  {n}: [{X}, {Y}, {w}, {h}, {cols}, {rows}, {foot[0]}, {foot[1]}],")
(OUT / 'art').mkdir(exist_ok=True); Image.fromarray(atlas).save(OUT / 'art/acorn.webp', lossless=True, quality=100, method=6, exact=False)
(OUT / 'js/art-map.js').write_text('// artwork-source/build.py 가 만든다. 이름: [x, y, 한 장의 폭, 높이, 옆으로 장 수, 아래로 줄 수, 발 x, 발 y]\nexport const SIZE = [%d, %d];\nexport const ART = {\n%s\n};\n' % (W, atlas.shape[0], '\n'.join(lines)))
print('묶음', atlas.shape[1], atlas.shape[0], (OUT / 'art/acorn.webp').stat().st_size)
if len(sys.argv) > 1: bg = Image.new('RGBA', (W, atlas.shape[0]), (120, 150, 120, 255)); bg.alpha_composite(Image.fromarray(atlas)); bg.resize((W * 3, atlas.shape[0] * 3), 0).save(sys.argv[1])
