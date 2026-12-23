# Building with stone inside Blender: exact shapes (boxes, turned columns, arches, mosaics, rock faces) collected as
# triangles, cut fine enough to hold soft shade, shaded by casting rays, and written as a small quantized GLB.
# Front of every building faces -y. The alpha of each colour carries the kind of surface (see KIND), drawn by the page.
import json, math, os, struct, sys
from contextlib import contextmanager
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

A = np.array
pi, sin, cos = math.pi, math.sin, math.cos
KIND = {k: i for i, k in enumerate(['plain', 'ashlar', 'brick', 'rock', 'dry', 'glass', 'gold', 'tile', 'wood', 'plaster', 'sand', 'water'])}

def rgb(h):
    if not isinstance(h, str): return A(h, float)
    h = h.lstrip('#'); return A([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def lerp(a, b, t): return a + (b - a) * t
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rnd(*k):
    x = math.sin(sum(v * w for v, w in zip(k, (12.9898, 78.233, 37.719, 11.13)))) * 43758.5453; return x - math.floor(x)
def fbm(p, f=1., o=4): return noise.fractal(Vector(p) * f, 1., 2., o)
def area(p): return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2

def arch(cx, z0, w, h, kind='round', n=16):
    """outline of an opening, from its left foot over the top to its right foot"""
    if kind == 'flat': return [(cx - w / 2, z0), (cx - w / 2, z0 + h), (cx + w / 2, z0 + h), (cx + w / 2, z0)]
    if kind == 'horseshoe':
        r = w * .57; low = math.asin(-math.sqrt(max(0, r * r - w * w / 4)) / r); zc = z0 + h - r
        return [(cx - w / 2, z0)] + [(cx + r * cos(a), zc + r * sin(a)) for a in np.linspace(pi - low, low, n + 1)] + [(cx + w / 2, z0)]
    if kind == 'pointed':
        r = w * .72; zc = z0 + h - math.sqrt(r * r - (r - w / 2) ** 2); top = math.acos((r - w / 2) / r); m = n // 2
        L = [(cx - w / 2 + r - r * cos(a), zc + r * sin(a)) for a in np.linspace(0, top, m + 1)]
        return [(cx - w / 2, z0)] + L + [(2 * cx - x, z) for x, z in L[-2::-1]] + [(cx + w / 2, z0)]
    zc = z0 + h - w / 2
    return [(cx - w / 2, z0)] + [(cx + w / 2 * cos(a), zc + w / 2 * sin(a)) for a in np.linspace(pi, 0, n + 1)] + [(cx + w / 2, z0)]

INK, WHITE, EMBER, DEEP, FILTER, SOFT = [rgb(h) for h in ('#241f1e', '#faf9f7', '#e1261c', '#a8150f', '#e5a548', '#fbebd0')]
def brand(C, cool):
    """Tafiha's own colours (BRAND.md): stone stays warm; blues and greens become ink, or ember red"""
    hi, lo = C.max(-1), C.min(-1); d = np.maximum(hi - lo, 1e-6); r, g, b = C[..., 0], C[..., 1], C[..., 2]; sat = d / np.maximum(hi, 1e-6); lum = C @ A([.3, .59, .11])
    hue = np.where(hi == r, ((g - b) / d) % 6, np.where(hi == g, (b - r) / d + 2, (r - g) / d + 4)) * 60; cold = (hue > 75) & (hue < 335); t = lambda a, z: np.clip((lum - a) / (z - a), 0, 1)[..., None]
    ink = INK + (WHITE - INK) * t(.2, .86) ** 1.25; red = np.where((lum < .33)[..., None], INK + (DEEP - INK) * t(.2, .7), np.where((lum < .72)[..., None], DEEP + (EMBER - DEEP) * t(.3, .45), EMBER + (SOFT - EMBER) * t(.7, .8)))
    mixed = np.where((hue < 192)[..., None], np.where((lum > .62)[..., None], FILTER, EMBER), ink); out = np.where((cold & (sat > .13))[..., None], {'ink': ink, 'red': red, 'mix': mixed}[cool], C)
    pale = sat <= .13; return np.where(pale[..., None], lum[..., None] * A([1.012, 1., .985]), out)

class Build:
    cool, fine = 'red', .42
    def __init__(s): s.parts, s.M, s.group, s.pivots = [], [Matrix.Identity(4)], 'body', {'body': (0, 0, 0)}
    @contextmanager
    def at(s, x=0, y=0, z=0, rz=0, rx=0, ry=0, k=1):
        s.M.append(s.M[-1] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Scale(k, 4)); yield s; s.M.pop()
    @contextmanager
    def moving(s, name, x, y, z):
        """a part that turns by itself around this point"""
        p = s.M[-1] @ Vector((x, y, z)); was = s.group; s.group = name; s.pivots[name] = tuple(p); yield s; s.group = was
    def put(s, P, c, m='plain', smooth=False, N=None):
        P = A(P, float).reshape(-1, 3, 3)
        if not len(P): return
        C = c(P) if callable(c) else np.broadcast_to(rgb(c) if isinstance(c, str) or np.ndim(c) == 1 else A(c, float)[:, None], P.shape)
        R = A(s.M[-1]); P = P @ R[:3, :3].T + R[:3, 3]; f = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ok = np.linalg.norm(f, axis=1) > 1e-10
        P, C, f = P[ok], C[ok], f[ok]
        if N is not None: N = A(N, float).reshape(-1, 3, 3)[ok] @ R[:3, :3].T; N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9)
        elif smooth:
            _, i = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); i = i.reshape(-1); t = np.zeros((i.max() + 1, 3)); np.add.at(t, i, np.repeat(f, 3, 0)); N = (t / np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9))[i].reshape(-1, 3, 3)
        else: N = np.repeat((f / np.linalg.norm(f, axis=1, keepdims=True))[:, None], 3, 1)
        s.parts.append((P, N, np.dstack([C, np.full(C.shape[:2], KIND[m] / 16)]), s.group))
    # -- shapes
    def box(s, x, y, z, w, d, h, c, m='plain', b=.025, top=1., rz=0):
        """standing on z, centred on x, y, with its edges taken off"""
        b = min(b, w * .3, d * .3, h * .3); H = A([w / 2, d / 2, h / 2]); F = []; tz = lambda p: p * A([lerp(1, top, (p[2] + H[2]) / h), lerp(1, top, (p[2] + H[2]) / h), 1])
        pt = lambda sg, ax: tz(A(sg) * (H - A([0 if i == ax else b for i in range(3)])))
        def face(ps):
            n = np.cross(ps[1] - ps[0], ps[2] - ps[0]); ps = ps if n @ sum(ps) > 0 else ps[::-1]
            F.append(ps[:3]); len(ps) == 4 and F.append([ps[0], ps[2], ps[3]])
        for ax in range(3):
            o = [i for i in range(3) if i != ax]
            for q in (-1, 1):
                r = []
                for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): sg = [0, 0, 0]; sg[ax] = q; sg[o[0]] = u; sg[o[1]] = v; r.append(pt(sg, ax))
                face(r)
            for u in (-1, 1):
                for v in (-1, 1):
                    r = []
                    for q, a in ((-1, o[0]), (1, o[0]), (1, o[1]), (-1, o[1])): sg = [0, 0, 0]; sg[ax] = q; sg[o[0]] = u; sg[o[1]] = v; r.append(pt(sg, a))
                    face(r)
        for sg in ((i, j, k) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)): face([pt(sg, a) for a in range(3)])
        with s.at(x, y, z + h / 2, rz): s.put(F, c, m)
    def lathe(s, prof, c, m='plain', n=28, x=0, y=0, z=0, a0=0., a1=2 * pi, flute=None, sharp=.62, close=False):
        """turn a profile [(radius, height)...] listed from the foot up; `flute`(angle, height) scales the radius"""
        cuts = [0]; p = A(prof, float); d = np.diff(p, axis=0); d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
        for i in range(1, len(p) - 1):
            if d[i - 1] @ d[i] < cos(sharp): cuts.append(i)
        cuts.append(len(p) - 1); an = np.linspace(a0, a1, n + 1)
        with s.at(x, y, z):
            for a, b in zip(cuts, cuts[1:]):
                q = p[a:b + 1]; k = A([[flute(t, zz) if flute else 1. for t in an] for _, zz in q])
                g = np.stack([q[:, :1] * k * np.cos(an), q[:, :1] * k * np.sin(an), np.repeat(q[:, 1:], n + 1, 1)], -1); s.grid(g, c, m)
    def grid(s, g, c, m='plain', smooth=True, flip=False):
        """a woven surface: g[row][column] -> point; columns run to the right and rows up when seen from outside"""
        g = A(g, float); a, b, d, e = g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]; t = np.concatenate([np.stack([a, b, d], -2), np.stack([a, d, e], -2)]).reshape(-1, 3, 3); s.put(t[:, ::-1] if flip else t, c, m, smooth)
    def panel(s, poly, y0, y1, c, m='plain', holes=(), sides=None, back=True):
        """a flat wall drawn in x, z with openings, from y0 (front) back to y1"""
        rings = [poly if area(poly) > 0 else poly[::-1]] + [h if area(h) < 0 else h[::-1] for h in holes]; flat = [p for r in rings for p in r]
        T = tessellate_polygon([[Vector((x, z, 0)) for x, z in r] for r in rings]); F, B = [], []
        for t in T:
            a = [flat[i] for i in t]; a = a if area(a) > 0 else a[::-1]; F.append([(x, y0, z) for x, z in a]); B.append([(x, y1, z) for x, z in a[::-1]])
        s.put(F, c, m); back and s.put(B, c, m); W, N = [], []
        for r in rings:
            n = len(r); e = [A([r[(i + 1) % n][1] - r[i][1], r[i][0] - r[(i + 1) % n][0]], float) for i in range(n)]; e = [v / max(1e-9, np.linalg.norm(v)) for v in e]
            for i in range(n):
                a, b = r[i], r[(i + 1) % n]; na = e[i] + e[i - 1] if e[i] @ e[i - 1] > .8 else e[i]; nb = e[i] + e[(i + 1) % n] if e[i] @ e[(i + 1) % n] > .8 else e[i]
                pa, pb, qa, qb = (a[0], y0, a[1]), (b[0], y0, b[1]), (a[0], y1, a[1]), (b[0], y1, b[1]); na, nb = (na[0], 0, na[1]), (nb[0], 0, nb[1])
                W += [[pa, qb, pb], [pa, qa, qb]]; N += [[na, nb, nb], [na, na, nb]]
        s.put(W, sides or c, m, N=N)
    def slab(s, poly, z0, z1, c, m='plain', top=1., cap=True, smooth=False):
        """a plan drawn in x, y raised from z0 to z1; `top` narrows it"""
        p = poly if area(poly) > 0 else poly[::-1]; n = len(p); W = []
        for i in range(n): a, b = p[i], p[(i + 1) % n]; A0, B0, B1, A1 = (*a, z0), (*b, z0), (b[0] * top, b[1] * top, z1), (a[0] * top, a[1] * top, z1); W += [[A0, B0, B1], [A0, B1, A1]]
        s.put(W, c, m, smooth); 
        if cap: s.put([[(p[i][0] * top, p[i][1] * top, z1) for i in t] for t in s._ccw(p)], c, m)
    def _ccw(s, p): return [t if area([p[i] for i in t]) > 0 else t[::-1] for t in tessellate_polygon([[Vector((*q, 0)) for q in p]])]
    def frame(s, cx, z0, w, h, t, y0, y1, c, m='plain', kind='round', n=16):
        """the raised band around an opening"""
        o = arch(cx, z0, w + 2 * t, h + t, kind, n); i = arch(cx, z0, w, h, kind, n); s.panel(o + i[::-1], y0, y1, c, m, back=False)
    def mosaic(s, x0, x1, z0, z1, nx, nz, col, y=0., m='tile', skip=None):
        """many small flat tiles, each with its own colour"""
        P, C = [], []; X, Z = np.linspace(x0, x1, nx + 1), np.linspace(z0, z1, nz + 1)
        for i in range(nx):
            for j in range(nz):
                if skip and skip((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2): continue
                a, b, c, d = (X[i], y, Z[j]), (X[i + 1], y, Z[j]), (X[i + 1], y, Z[j + 1]), (X[i], y, Z[j + 1]); P += [[a, b, c], [a, c, d]]; C += [rgb(col(i, j))] * 2
        s.put(P, A(C), m)
    def tube(s, pts, r, c, m='plain', n=8, close=False):
        p = A(pts, float); R = np.broadcast_to(A(r, float), len(p)); t = np.gradient(p, axis=0) if not close else np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
        ref = A([0, 0, 1.]) if abs(t[:, 2]).max() < .9 else A([.13, 1., 0]) if abs(t[:, 1]).max() < .9 else A([1., .1, .1]); u = np.cross(t, ref); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(t, u); an = np.linspace(0, 2 * pi, n + 1)
        g = p[:, None] + R[:, None, None] * (np.cos(an)[None, :, None] * u[:, None] + np.sin(an)[None, :, None] * v[:, None])
        if close: g = np.vstack([g, g[:1]])
        s.grid(g, c, m); 
        if not close:
            for q, f in ((0, 1), (-1, -1)): s.put([[p[q], g[q, i + 1], g[q, i]][::f] for i in range(n)], c, m)
    def rod(s, a, b, r, c, m='plain', n=8, r2=None): s.tube([a, b], [r, r2 if r2 is not None else r], c, m, n)
    def ball(s, x, y, z, r, c, m='plain', n=20, k=(1, 1, 1)):
        a = np.linspace(-pi / 2, pi / 2, n // 2 + 1); q = np.linspace(0, 2 * pi, n + 1); s.grid(np.stack([x + r * k[0] * np.outer(np.cos(a), np.cos(q)), y + r * k[1] * np.outer(np.cos(a), np.sin(q)), z + r * k[2] * np.repeat(np.sin(a)[:, None], n + 1, 1)], -1), c, m)
    def rock(s, w, d, h, c, x=0, y=0, z=0, amp=.35, f=.55, near=.16, seed=0, carve=None, round_=.5, m='rock', taper=.85, top=True):
        """a weathered block; `carve`(x, z, y) may press its front into another shape"""
        nx, nd, nz = max(3, int(w / near)), max(3, int(d / near)), max(3, int(h / near)); r = min(w, d, h) * round_ / 2
        def push(p):
            q = A(p, float); H = A([w / 2, d / 2, h]); inner = np.clip(q, [-H[0] + r, -H[1] + r, -9], [H[0] - r, H[1] - r, h - r]); v = q - inner; L = np.linalg.norm(v)
            if L > r: q = inner + v / L * r
            q[:2] *= lerp(1, taper, q[2] / h); o = v / max(L, 1e-6); u = q * f + A([seed * 7.3, seed * 3.1, 0])
            q = q + o * amp * (fbm((u[0], u[1], u[2] * 1.9)) * .8 + .3 * sin(q[2] * 5.5 + fbm(u, 1.3) * 3)); return q
        U = lambda n, a: np.linspace(-a / 2, a / 2, n + 1); Z = np.linspace(0, h, nz + 1)
        faces = [[[push((u, -d / 2, v)) for u in U(nx, w)] for v in Z], [[push((-u, d / 2, v)) for u in U(nx, w)] for v in Z], [[push((w / 2, u, v)) for u in U(nd, d)] for v in Z], [[push((-w / 2, -u, v)) for u in U(nd, d)] for v in Z]] + ([[[push((u, v, h)) for u in U(nx, w)] for v in U(nd, d)]] if top else [])
        if carve: faces[0] = [[A(carve(*p)) for p in row] for row in faces[0]]
        T = []
        for g in faces: g = A(g); a, b, e, k = g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]; T.append(np.concatenate([np.stack([a, b, e], -2), np.stack([a, e, k], -2)]).reshape(-1, 3, 3))
        with s.at(x, y, z): s.put(np.concatenate(T), c, m, True)
    # -- parts of buildings
    def column(s, x, y, z, h, r, c, m='plain', n=18, cap='leaf', flute=False, base=True, hot=None):
        hb, hc = (r * .8 if base else 0), r * (2.1 if cap == 'leaf' else 1.1); hot = hot or c
        if base: s.box(x, y, z, r * 2.75, r * 2.75, r * .32, hot, m); s.lathe([(r * 1.32, r * .32), (r * 1.4, r * .42), (r * 1.3, r * .53), (r * 1.13, r * .6), (r * 1.2, r * .68), (r * 1.08, hb)], hot, m, n, x, y, z)
        s.lathe([(r * 1.03, hb), (r, h * .35), (r * .87, h - hc)], c, m, n * 2 if flute else n, x, y, z, flute=(lambda a, _: 1 - .05 * abs(sin(a * 10))) if flute else None)
        if cap == 'leaf':
            for k, (z0, z1, r0, r1) in enumerate(((0, .52, .93, 1.32), (.42, .86, .95, 1.42))): s.lathe([(r * r0, h - hc + hc * z0), (r * (r0 + .08), h - hc + hc * lerp(z0, z1, .55)), (r * r1, h - hc + hc * (z1 - .06)), (r * (r1 - .02), h - hc + hc * z1), (r * .9, h - hc + hc * (z1 - .05))], hot, m, 32, x, y, z, flute=lambda a, _, k=k: 1 + .09 * cos(a * 8 + k * pi))
            s.lathe([(r * .92, h - hc * .5), (r * 1.2, h - hc * .14)], hot, m, n, x, y, z); s.box(x, y, z + h - hc * .16, r * 2.75, r * 2.75, hc * .16, hot, m)
        else: s.lathe([(r * .87, h - hc), (r * 1.02, h - hc * .9), (r * .92, h - hc * .8), (r * 1.3, h - hc * .36)], hot, m, n, x, y, z); s.box(x, y, z + h - hc * .36, r * 2.7, r * 2.7, hc * .36, hot, m)
    def cornice(s, x, y, z, w, d, c, m='plain', k=1., teeth=True):
        """a stepped ledge that runs around a block of w by d"""
        for i, (o, h) in enumerate(((.05, .07), (.1, .06), (.2, .08), (.25, .05))):
            s.box(x, y, z, w + 2 * o * k, d + 2 * o * k, h * k, c, m, .012); z += h * k
            if teeth and i == 1:
                n = max(2, int(w / (.17 * k)))
                for j in range(n): s.box(x + (j + .5 - n / 2) * w / n, y - d / 2 - .13 * k, z - .06 * k, w / n * .5, .07 * k, .07 * k, c, m, .006)
        return z
    def gable(s, x, y, z, w, h, d, c, m='plain', t=.12, half=0):
        """a pediment; half = -1 or 1 keeps only that side"""
        L = [(-w / 2, 0), (w / 2, 0), (0, h)] if not half else [(half * w / 2, 0), (0, 0), (0, h)]
        with s.at(x, y, z):
            s.panel(L, -d / 2, d / 2, c, m)
            for q in ((-1, 1) if not half else (half,)): v = A([-q * w / 2, h]); l = np.linalg.norm(v); n = A([q * h, w / 2]) / l; e = A([q * w / 2, 0]) - v / l * .06; s.panel([tuple(e), tuple(e + v * 1.02 + v / l * .06), tuple(e + v * 1.02 + v / l * .06 + n * t), tuple(e + n * t)], -d / 2 - .09, d / 2, c, m)
            if not half: s.box(0, -.045, -.03, w + .16, d + .09, .06, c, m, .01)
    def merlons(s, pts, c, m='plain', w=.2, h=.26, d=.16, gap=.6, kind='step', closed=False):
        """battlements along a line of (x, y, z)"""
        P = [A(p, float) for p in pts] + ([A(pts[0], float)] if closed else [])
        for a, b in zip(P, P[1:]):
            L = np.linalg.norm(b - a); n = max(1, round(L / (w * (1 + gap)))); r = math.atan2(b[1] - a[1], b[0] - a[0])
            for i in range(n):
                q = a + (b - a) * (i + .5) / n
                with s.at(*q, rz=r):
                    if kind == 'round': s.panel(arch(0, 0, w, h, 'round', 8), -d / 2, d / 2, c, m)
                    elif kind == 'point': s.panel([(-w / 2, 0), (w / 2, 0), (w / 2, h * .55), (0, h), (-w / 2, h * .55)], -d / 2, d / 2, c, m)
                    elif kind == 'step': s.box(0, 0, 0, w, d, h * .6, c, m, .012); s.box(0, 0, h * .6, w * .5, d, h * .4, c, m, .012)
                    else: s.box(0, 0, 0, w, d, h, c, m, .012)
    def moon(s, x, y, z, k, c='#e9b949'):
        s.lathe([(.05, 0), (.028, .12), (.075, .2), (.028, .28), (.05, .35), (.012, .44)], c, 'gold', 10, x, y, z) if k == 1 else s.lathe([(r * k, h * k) for r, h in ((.05, 0), (.028, .12), (.075, .2), (.028, .28), (.05, .35), (.012, .44))], c, 'gold', 10, x, y, z)
        a = np.linspace(-pi * 1.18, pi * .18, 17); s.tube([(x + .12 * k * cos(q), y, z + (.56 + .12 * sin(q)) * k) for q in a], [.004 + .026 * k * sin(pi * i / 16) for i in range(17)], c, 'gold', 6)
    def window(s, x, z, w, h, y, glass='#2d4a86', c=None, t=.05, kind='round', deep=.03, m='plain'):
        s.panel(arch(x, z, w, h, kind, 10), y - deep * .3, y + .02, glass, 'plain', back=False); c and s.frame(x, z, w, h, t, y - deep, y + .02, c, m, kind, 10)
    # -- finishing
    def save(s, path, reach=2.4, rays=36, dark=.62, ground=True):
        P, N, C, G = [np.concatenate([p[i] for p in s.parts]) for i in range(3)] + [np.concatenate([np.full(len(p[0]), i) for i, p in enumerate(s.parts)])]; names = [p[3] for p in s.parts]
        while True:
            e = np.linalg.norm(P - np.roll(P, -1, 1), axis=2); k = e.argmax(1); long = e[np.arange(len(P)), k] > s.fine
            if not long.any() or len(P) > 90000: break
            i = np.nonzero(long)[0]; k = k[i]; r = lambda X, j: X[i, (k + j) % 3]; half = [np.stack([np.stack([r(X, 0), (r(X, 0) + r(X, 1)) / 2, r(X, 2)], 1), np.stack([(r(X, 0) + r(X, 1)) / 2, r(X, 1), r(X, 2)], 1)], 1).reshape(-1, 3, X.shape[2]) for X in (P, N, C)]
            keep = ~long; P, N, C, G = np.concatenate([P[keep], half[0]]), np.concatenate([N[keep], half[1]]), np.concatenate([C[keep], half[2]]), np.concatenate([G[keep], np.repeat(G[i], 2)])
        N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
        verts, inv = np.unique(np.round(P.reshape(-1, 3), 4), axis=0, return_inverse=True); tri = inv.reshape(-1, 3); V = [Vector(v) for v in verts]; F = tri.tolist()
        if ground: b = len(V); V += [Vector(v) for v in ((-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0))]; F += [[b, b + 1, b + 2], [b, b + 2, b + 3]]
        bvh = BVHTree.FromPolygons(V, F); key = np.concatenate([P, N], 2).reshape(-1, 6); uq, back = np.unique(np.round(key, 2 if len(P) > 60000 else 3), axis=0, return_inverse=True); back = back.reshape(-1)
        g = (1 + 5 ** .5) / 2; D = [(math.sqrt((i + .5) / rays) * cos(2 * pi * i / g), math.sqrt((i + .5) / rays) * sin(2 * pi * i / g), math.sqrt(1 - (i + .5) / rays)) for i in range(rays)]; ao = np.empty(len(uq)); cast = bvh.ray_cast
        for q, row in enumerate(uq):
            n = Vector(row[3:]); n.normalize(); t = n.orthogonal().normalized(); u = n.cross(t); o = Vector(row[:3]) + n * .012; hit = 0.
            for x, y, z in D:
                d = cast(o, t * x + u * y + n * z, reach)[3]
                if d is not None: hit += 1 - (d / reach) ** .8
            ao[q] = 1 - hit / rays
        a = np.clip(ao, 0, 1)[back].reshape(-1, 3) ** 1.15; C[..., :3] = brand(C[..., :3], s.cool); v = C[..., :3]; g = v @ A([.3, .59, .11]); C[..., :3] = np.clip(g[..., None] + (v - g[..., None]) * 1.16, 0, 1); lo = C[..., :3] ** 1.5 * (1 - dark) * 1.12 + rgb('#5a1c12') * .07; C[..., :3] = lo + (C[..., :3] - lo) * a[..., None]
        out = {}
        for name in dict.fromkeys(names):
            i = A([names[g] == name for g in range(len(names))])[G]; pv = A(s.pivots[name]); p = P[i] - pv; size = np.abs(p).max() * 1.0001
            row = np.concatenate([np.round(p / size * 32767), np.round(N[i] * 127), np.round(np.clip(C[i], 0, 1) * 255)], 2).reshape(-1, 10); u, t = np.unique(row, axis=0, return_inverse=True); out[name] = (u, t.reshape(-1, 3), size, pv)
        write(path, out)

def up(v): v = A(v, float); return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
def write(path, groups):
    blob, views, acc, nodes, meshes, tot = bytearray(), [], [], [], [], 0
    def put(a, comp, kind, target, stride=None, norm=False, box=False):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, 'target': target, **({'byteStride': stride} if stride else {})}); blob.extend(a.tobytes())
        acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a), 'type': kind, **({'normalized': True} if norm else {}), **({'min': a[:, :3].min(0).tolist(), 'max': a[:, :3].max(0).tolist()} if box else {})}); return len(acc) - 1
    pad = lambda a, t: np.pad(a, ((0, 0), (0, 1))).astype(t)
    for name, (v, t, size, pv) in groups.items():
        big = len(v) > 65535; tot += len(t)
        at = {'POSITION': put(pad(up(v[:, :3]), np.int16), 5122, 'VEC3', 34962, 8, True, True), 'NORMAL': put(pad(up(v[:, 3:6]), np.int8), 5120, 'VEC3', 34962, 4, True), 'COLOR_0': put(v[:, 6:].astype(np.uint8), 5121, 'VEC4', 34962, 4, True)}
        meshes.append({'name': name, 'primitives': [{'attributes': at, 'indices': put(t.astype(np.uint32 if big else np.uint16).reshape(-1), 5125 if big else 5123, 'SCALAR', 34963)}]}); nodes.append({'name': name, 'mesh': len(meshes) - 1, 'translation': up(pv).tolist(), 'scale': [float(size)] * 3})
    j = json.dumps({'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'bufferViews': views, 'accessors': acc, 'buffers': [{'byteLength': len(blob)}]}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    while len(blob) % 4: blob.append(0)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
    print('SAVED', os.path.basename(path), tot, 'triangles', round((28 + len(j) + len(blob)) / 1024), 'KB', flush=True)
