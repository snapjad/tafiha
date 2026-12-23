# The 22 landmarks of the staircase. One function each, small enough to stand beside the steps.
#   blender -b --factory-startup -P sculpt/landmarks.py -- petra quds ...      (no names = all)
import os, sys, time
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); sys.dont_write_bytecode = True
from mason import *

def strata(cols, f=1.1, w=.35):
    K = A([rgb(c) for c in cols])
    def g(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; q = (z * f + w * (np.sin(x * 1.3 + z * .7) + .5 * np.sin(y * 2.1 + 1.3 + x * .6))) % len(K); i = q.astype(int); t = step(.25, .75, q - i)[..., None]
        return K[i] * (1 - t) + K[(i + 1) % len(K)] * t
    return g
def fade(lo, hi, h): a, b = rgb(lo), rgb(hi); return lambda P: a + (b - a) * step(0, h, P[..., 2])[..., None]
def drum(b, r, z0, z1, nx, nz, col, m='tile', r1=None):
    P, C = [], []; an, Z = np.linspace(0, 2 * pi, nx + 1), np.linspace(z0, z1, nz + 1); R = np.linspace(r, r1 or r, nz + 1); p = lambda i, j: (R[j] * cos(an[i]), R[j] * sin(an[i]), Z[j])
    for i in range(nx):
        for j in range(nz): P += [[p(i, j), p(i + 1, j), p(i + 1, j + 1)], [p(i, j), p(i + 1, j + 1), p(i, j + 1)]]; C += [rgb(col(i, j))] * 2
    b.put(P, A(C), m)
def oct_(r, n=8, turn=.5): return [(r * cos(2 * pi * (i + turn) / n), r * sin(2 * pi * (i + turn) / n)) for i in range(n)]
def clay_part(b, f, lo, hi, vox, faces, c, m='plain'):
    import clay; v, n, t = clay.field_mesh(f, lo, hi, vox, faces); b.put(v[t], c, m, N=n[t])

def petra(b):
    S = strata(['#eab093', '#dd9478', '#f1c6aa', '#d3826b', '#e8a78a'], .9, .3); T = '#f0bfa3'; dark = '#5a2f3f'
    b.rock(2.2, 3.4, 10.2, S, -3.85, .7, amp=.42, seed=1); b.rock(2.3, 3.6, 9.7, S, 3.9, .7, amp=.42, seed=2); b.rock(7.6, 2.8, 2.9, S, 0, 1.25, 8.1, amp=.4, seed=3, taper=.9); b.box(0, 1.4, 0, 6.6, 1.2, 9.2, S, 'rock')
    b.box(0, -.35, 0, 5.9, 1.9, .16, T); b.box(0, -.3, .16, 5.7, 1.6, .14, T); b.panel([(-2.85, .3), (2.85, .3), (2.85, 3.7), (-2.85, 3.7)], 0, .3, S, 'rock', [arch(0, .3, 1.15, 2.5, 'flat')]); b.box(0, .75, .3, 1.5, .1, 2.8, dark); b.frame(0, .3, 1.15, 2.5, .13, -.09, .02, T, kind='flat')
    for q in (-1, 1):
        b.panel([(q * .95 - .26, .3), (q * .95 + .26, .3), (q * .95 + .26, 2.3), (q * .95 - .26, 2.3)], -.02, 0, '#7a4252'); b.box(q * 1.95, -.08, .75, .8, .16, .3, T); b.ball(q * 1.95, -.12, 1.6, .3, T, k=(.8, .5, 1.5)); b.ball(q * 1.95 + .1, -.16, 2.15, .13, T); b.rod((q * 1.7, -.14, 1.2), (q * 1.55, -.16, 2.0), .07, T)
        for x in (.62, 1.45, 2.4): b.column(q * x, -.55, .3, 3.25, .205, S, 'rock', hot=T)
    b.box(0, -.3, 3.55, 5.55, 1.0, .3, T); z = b.cornice(0, -.3, 3.85, 5.55, 1.0, T); b.gable(0, -.62, z, 3.5, .62, .42, T); b.box(0, .02, z, 5.5, .5, .72, S, 'rock'); b.ball(0, -.86, z + .2, .13, T); z += .72
    for q in (-1, 1): b.box(q * 1.95, .1, z, 1.45, .5, 2.55, S, 'rock'); [b.column(x * q, -.3, z, 2.0, .15, S, 'rock', 14, hot=T) for x in (1.32, 2.55)]; b.box(q * 1.93, -.14, z + 2.0, 1.62, .66, .22, T); w = b.cornice(q * 1.93, -.14, z + 2.22, 1.6, .64, T, k=.7); b.gable(q * 1.1, -.16, w, 3.3, .56, .6, T, half=q); b.ball(q * 1.95, -.2, z + 1.0, .24, T, k=(.8, .5, 1.7)); b.box(q * 1.95, -.2, z + .1, .5, .22, .3, T)
    b.lathe([(.5, 0), (.5, 2.0)], S, 'rock', x=0, y=.02, z=z); b.ball(0, -.5, z + 1.05, .2, T, k=(.8, .6, 2.0)); b.ball(0, -.55, z + 1.58, .11, T)
    for a in (-.32, -.68, -.05, -.95): b.column(.62 * cos(a * pi), .02 + .62 * sin(a * pi), z, 2.0, .13, S, 'rock', 14, hot=T)
    b.lathe([(.7, 2.0), (.7, 2.2), (.78, 2.24), (.84, 2.36), (.86, 2.42), (.7, 2.48), (.5, 2.72), (.28, 2.98), (.16, 3.1), (.16, 3.16), (.25, 3.2), (.25, 3.28), (.12, 3.32), (.1, 3.42), (.27, 3.6), (.3, 3.72), (.24, 3.86), (.12, 3.92), (.16, 4.0), (.05, 4.1), (.0, 4.14)], T, 'plain', 32, 0, .02, z)

def quds(b):
    b.cool = 'ink'
    W, blue = '#f6f5f2', ['#1b57a8', '#2a78c6', '#3fa3d6', '#8ed0e6', '#f3efe0', '#e8bd4e', '#1f8f74']
    b.slab(oct_(3.75), 0, .12, '#e9e6e2'); b.slab(oct_(3.55), .12, .25, W); ap = 3.3 * cos(pi / 8); hs = 3.3 * sin(pi / 8)
    def up(i, j):
        k = i % 6; u = abs(k - 2.5); v = j % 6
        if k == 0 or k == 5: return blue[1] if (j % 3) else blue[5]
        return blue[4] if abs(u + abs(v - 2.5) - 3) < .3 else blue[2] if u + abs(v - 2.5) < 2.2 else blue[6] if u + abs(v - 2.5) > 4 else blue[0]
    for i in range(8):
        with b.at(rz=i * pi / 4):
            b.mosaic(-hs, hs, .25, 1.32, 14, 2, lambda i, j: ['#f7f6f4', '#e2e5ee', '#eef0f4', '#d3d9e6'][(i // 2 + j * 2) % 4] if i % 2 else '#fbfaf7', -ap, 'plain'); b.box(0, -ap - .02, .25, 2 * hs + .05, .1, .12, W); b.box(0, -ap - .02, 1.3, 2 * hs + .04, .08, .07, '#f1d37a')
            b.mosaic(-hs, hs, 1.37, 2.42, 42, 18, up, -ap); b.mosaic(-hs, hs, 2.42, 2.68, 46, 5, lambda i, j: blue[5] if j in (0, 4) else blue[4] if (i % 4 in (1, 2)) == (j == 2) else blue[0], -ap)
            for k in range(7):
                x = (k - 3) * hs * 2 / 7.1; b.window(x, 1.5, .19, .72, -ap, '#17325f' if 0 < k < 6 else '#2a78c6', W, .035, 'pointed', .06)
                if k < 6: b.box(x + hs / 7.1, -ap, .3, .035, .06, 2.1, W, b=.008)
            b.box(0, -ap + .1, 2.68, 2 * hs + .06, .34, .09, W); b.mosaic(-hs, hs, 2.77, 3.0, 28, 3, lambda i, j: blue[4] if j == 1 and i % 2 else blue[1] if j == 1 else blue[0], -ap + .03); b.panel([(-hs, 2.77), (hs, 2.77), (hs, 3.03), (-hs, 3.03)], -ap + .035, -ap + .2, W)
            if i % 2 == 0: b.panel([(-.62, .25), (.62, .25), (.62, 1.36), (.45, 1.62), (-.45, 1.62), (-.62, 1.36)], -ap - .5, -ap, W, holes=[arch(0, .25, .72, 1.12)]); b.window(0, .25, .62, 1.05, -ap, '#3a2b3f'); b.frame(0, .25, .72, 1.12, .09, -ap - .54, -ap - .48, blue[1], 'tile'); [b.column(q, -ap - .62, .25, 1.0, .055, '#e9d9e2', n=10) for q in (-.5, .5)]
    b.slab(oct_(3.2), 2.75, 3.12, '#93a3bd', top=.52)
    def dr(i, j): k = i % 6; q = abs(k - 2.5) + abs(j % 5 - 2); return blue[5] if j in (0, 9) else blue[2] if q < 1.6 else blue[4] if abs(q - 2.5) < .1 and j % 2 else blue[0]
    drum(b, 1.55, 3.0, 4.0, 96, 10, dr); [b.lathe([(1.55, z), (1.64, z + .03), (1.64, z + .09), (1.55, z + .11)], c, 'plain', 64) for z, c in ((3.0, W), (3.98, '#f1d37a'))]
    for i in range(16):
        with b.at(rz=i * pi / 8): b.window(0, 3.3, .22, .5, -1.56, '#17325f', W, .035, 'round', .05)
    b.lathe([(1.58 * max(0, cos(t)) ** .82 * (1 + .035 * sin(t * 3)), 4.08 + 1.95 * sin(t)) for t in np.linspace(0, pi / 2, 22)], '#f2b93a', 'gold', 80, flute=lambda a, z: 1 + .007 * abs(cos(a * 20))); b.moon(0, 0, 6.0, 1.15, '#f2b93a')

def baalbek(b):
    S = strata(['#f0cda0', '#e8bb8b', '#f5dab4', '#e3b083'], .7, .25); T = '#f3d3a6'
    for i in range(9):
        for j in range(2): w = 7.2 / 9; b.box(-3.2 + i * w + rnd(i, j) * .05, .12 * (rnd(i, j, 3) - .5), j * .72, w - .02, 2.5 + .2 * rnd(j, i), .72, S, 'ashlar', .05)
    b.box(0, 0, 1.44, 6.7, 1.7, .16, T); b.box(0, 0, 1.6, 6.5, 1.45, .14, T)
    for i in range(6): b.column(-2.75 + i * 1.1, 0, 1.74, 5.3, .37, S, 'plain', 24, hot=T)
    z = 7.04; b.box(0, 0, z, 6.3, .8, .2, T, 'ashlar'); b.box(0, 0, z + .2, 6.36, .86, .22, S, 'ashlar'); b.box(0, 0, z + .42, 6.42, .94, .06, T); b.box(0, 0, z + .48, 6.3, .8, .5, S)
    for i in range(19): x = -2.97 + i * .33; b.ball(x, -.44, z + .7, .085, T, n=10, k=(1, 1.1, 1.5)); b.box(x, -.42, z + .84, .13, .16, .12, T, b=.01)
    b.cornice(0, 0, z + .98, 6.3, .84, T, k=1.25); [b.box(-2.6 + i * .8 + .3 * rnd(i, 4), .02, z + 1.3, .55 + .3 * rnd(i), .7, .1 + .22 * rnd(i, 9), S, 'ashlar', .05) for i in range(7)]
    for x, y, r, L in ((2.7, -1.75, .36, .9), (-2.4, -1.95, .34, .7)):
        with b.at(x, y, r, rz=.5 * x, rx=pi / 2): b.lathe([(0, 0), (r, 0), (r, L), (0, L)], S, n=22)
    b.box(-3.1, -1.7, 0, .7, .6, .45, S, 'ashlar', .05, rz=.4); b.box(1.4, -1.8, 0, .5, .5, .35, S, 'ashlar', .05, rz=1.)

def hama(b):
    b.cool = 'ink'
    L = strata(['#f3e6cf', '#e9d6b6', '#f7eedd'], .8, .2); D = '#5b5566'; wood = lambda i: ['#8a5f49', '#74503f', '#9b6e54', '#6a473a'][int(rnd(i, 7) * 4)]
    H = [arch(x, 0, 1.45, 3.3, 'pointed', 18) for x in (-2.35, 0, 2.35)]; b.panel([(-3.6, 0), (3.6, 0), (3.6, 4.7), (-3.6, 4.7)], .35, 1.15, L, 'ashlar', H)
    for x in (-2.35, 0, 2.35):
        o, i = arch(x, 0, 1.45 + .52, 3.3 + .26, 'pointed', 18), arch(x, 0, 1.45, 3.3, 'pointed', 18)
        for k in range(len(o) - 1): b.panel([o[k], o[k + 1], i[k + 1], i[k]], .3, .36, D if k % 2 else '#f7eedd', back=False)
    for z in (3.75, 4.35): b.box(0, .75, z, 7.24, .86, .14, D, b=.01)
    b.box(0, .5, 4.7, 7.2, .16, .3, L, 'ashlar'); b.box(0, 1.05, 4.7, 7.2, .16, .3, L, 'ashlar'); b.box(0, .77, 4.72, 7.1, .42, .1, '#49bccb', 'water')
    b.box(0, -.95, .04, 6.6, 2.4, .1, '#3fb3c6', 'water', b=.01); [b.box(*q, L, 'ashlar') for q in ((0, -2.25, 0, 7.2, .3, .42), (-3.45, -.95, 0, .3, 2.6, .42), (3.45, -.95, 0, .3, 2.6, .42))]
    for k in range(6): b.box(0, -1.35, .1 + k * .42, 1.7 - k * .22, .5, .42, L, 'ashlar')
    b.box(0, .2, .1, .8, .3, 2.5, L, 'ashlar')
    with b.at(0, -.55, 2.72), b.moving('wheel', 0, 0, 0):
        for y in (-.2, .2):
            for r, t in ((2.42, .055), (2.1, .045), (1.15, .04)): a = np.linspace(0, 2 * pi, 57)[:-1]; b.tube([(r * cos(q), y, r * sin(q)) for q in a], t, wood(r * 3), 'wood', 6, close=True)
            for i in range(24): a = i * pi / 12; b.rod((.3 * cos(a + 1.25), y, .3 * sin(a + 1.25)), (2.42 * cos(a), y, 2.42 * sin(a)), .038, wood(i), 'wood', 5)
        for i in range(48):
            with b.at(ry=i * pi / 24): b.box(2.5, 0, -.07, .2, .56, .15, wood(i + 50), 'wood', .01); i % 2 or b.box(2.27, 0, -.02, .3, .42, .035, wood(i + 9), 'wood', .006)
        with b.at(rx=pi / 2): b.lathe([(0, -.75), (.15, -.75), (.15, -.34), (.3, -.3), (.3, .3), (.15, .34), (.15, .75), (0, .75)], '#6a473a', 'wood', 16)

def samarra(b):
    S, T = fade('#e2a876', '#f2cb9a', 6), '#f4cf9f'; n, turns, H, z0 = 56, 5, 6.6, 1.3
    b.box(0, 0, 0, 5.3, 5.3, .5, S, 'brick'); b.box(0, 0, .5, 4.9, 4.9, .8, S, 'brick')
    for k in range(4):
        with b.at(rz=k * pi / 2): [b.window((i - 4) * .53, .62, .3, .52, -2.45, '#8a5a4c', T, .04, 'round', .05) for i in range(9)]; b.box(0, -2.42, 1.22, 4.95, .12, .1, T, 'plain', .01)
    R = lambda t: lerp(2.2, .92, (t / turns) ** .92); q = np.linspace(0, turns, turns * n + 1); an = pi * .8 - 2 * pi * q; Z = lambda t: z0 + H * (max(0, t) / turns); pt = lambda r, a, z: (r * cos(a), r * sin(a), z)
    wall = [[pt(R(t) * lerp(1.0, .985, v), a, lerp(Z(t - 1) if t > 1 else z0, Z(t) + .02, v)) for t, a in zip(q, an)] for v in (0, .5, 1)]; b.grid(wall, S, 'brick', flip=True)
    b.grid([[pt(r, a, Z(t) + .02) for t, a in zip(q, an)] for r in (0, 1)] if False else [[pt(R(t) * .985, a, Z(t) + .02) for t, a in zip(q, an)], [pt(R(min(turns, t + 1)) * .98, a, Z(t) + .02) for t, a in zip(q, an)]], T, 'plain', flip=True)
    b.grid([[pt(R(t) * 1.02, a, Z(t) - .14) for t, a in zip(q, an)], [pt(R(t) * 1.02, a, Z(t) + .07) for t, a in zip(q, an)], [pt(R(t) * .95, a, Z(t) + .07) for t, a in zip(q, an)]], T, 'plain', smooth=False, flip=True)
    z = z0 + H; b.lathe([(R(turns), z - H / turns), (.86, z), (.86, z + .1), (.7, z + .1), (.68, z + 1.1), (.76, z + 1.14), (.76, z + 1.24), (.55, z + 1.34), (.0, z + 1.4)], S, 'brick', 40)
    for i in range(8):
        with b.at(rz=i * pi / 4): b.window(0, z + .22, .26, .66, -.68, '#8a5a4c', T, .035, 'pointed', .06)

def kuwait(b):
    b.cool = 'mix'
    W = '#eef3f8'; shades = ['#1f6fc4', '#2f8fd8', '#48aee0', '#6fc9e6', '#2aa39c', '#4cc0b4', '#8fdcd8', '#9fb6d6']
    b.lathe([(3.3, 0), (3.3, .14), (3.1, .2), (3.1, .3), (2.2, .34), (0, .34)], '#e8edf5', n=64); b.lathe([(2.9, .31), (2.9, .35), (2.3, .36)], '#3fb3d6', 'water', 48)
    def needle(x, y, h, r): b.lathe([(r * 1.7, .3), (r * 1.25, .7), (r, 1.4), (r * .8, h * .5), (r * .42, h * .8), (r * .16, h * .93), (.012, h)], W, 'plaster', 24, x, y, flute=lambda a, z: 1 - .035 * abs(sin(a * 6)))
    def globe(x, y, z, r, seed):
        b.ball(x, y, z, r * .975, '#dfe9f4', 'plain', 36); N = int(330 * r * r)
        for i in range(N):
            v = 1 - 2 * (i + .5) / N; a = i * 2.399963; m = math.sqrt(1 - v * v); n = Vector((m * cos(a), m * sin(a), v))
            t = n.orthogonal().normalized(); u = n.cross(t); c = Vector((x, y, z)) + n * r * .985; q = .072 + .012 * rnd(i, seed); band = (a / (2 * pi) * .5 + v * 2.4) % 1; col = shades[int((band * 8 + rnd(i, 3) * 2) % 8)]
            ring = [c + t * q * cos(k * pi / 4) + u * q * sin(k * pi / 4) for k in range(8)]; top = c + n * .034; b.put([[ring[k], ring[(k + 1) % 8], top] for k in range(8)], col, 'tile', True)
    needle(.75, 0, 11.6, .42); globe(.75, 0, 4.9, 1.12, 1); globe(.75, 0, 8.0, .62, 2); b.lathe([(1.13, 4.86), (1.2, 4.9), (1.13, 4.94)], W, x=.75, n=48)
    needle(-1.25, -.7, 9.4, .36); globe(-1.25, -.7, 5.6, .98, 3); needle(-.55, 1.35, 7.2, .3)
    for i in range(8): a = i * pi / 4 + .3; b.lathe([(.05, 0), (.035, .5), (.1, .52), (.1, .62), (0, .66)], '#ffffff', n=8, x=2.6 * cos(a), y=2.6 * sin(a), z=.34)

def alula(b):
    S = strata(['#eaa878', '#dd8f63', '#f3c094', '#d17f58', '#efb385'], .8, .3); T = '#f4c398'; f0 = -1.55
    def carve(x, z, y): k = step(2.12, 1.8, abs(x)) * step(6.3, 6.02, z); return (x, lerp(y, f0 + .3, k), z)
    b.rock(5.7, 4.4, 7.3, S, 0, .4, .12, amp=.5, f=.42, near=.13, seed=5, carve=lambda x, y, z: carve(x, z, y), round_=.5, taper=.9)
    with b.at(0, f0 + .58, .12):
        y = 0; b.panel([(-1.78, .1), (1.78, .1), (1.78, 5.95), (-1.78, 5.95)], y, y + .3, S, 'rock', [arch(0, .25, .5, 1.15, 'flat')], back=False); b.box(0, y + .4, .2, .7, .1, 1.3, '#5b2f38')
        for x in (-1.6, -.62, .62, 1.6): b.box(x, y - .03, .15, .3, .16, 2.75, S, 'rock', .02); b.box(x, y - .05, 2.72, .36, .2, .08, T); b.panel([(x - .17, 2.8), (x + .17, 2.8), (x + .25, 3.02), (x - .25, 3.02)], y - .15, y, T)
        b.box(0, y - .02, 3.02, 3.62, .24, .24, T); z = b.cornice(0, y, 3.26, 3.56, .24, T, k=.75, teeth=False); b.box(0, y, z, 3.5, .14, .75, S, 'rock'); z = b.cornice(0, y, z + .75, 3.56, .26, T, k=.95, teeth=False)
        for q in (-1, 1):
            for k in range(5): b.box(q * (.22 + k * .32), y - .0, z, .32, .22, .28 * (k + 1), S, 'rock', .015)
        for q in (-1, 1): b.box(q * .4, y - .05, .2, .13, .14, 1.35, T)
        b.box(0, y - .06, 1.52, 1.06, .2, .12, T); b.gable(0, y - .05, 1.64, 1.0, .32, .14, T, t=.06); b.lathe([(.04, 0), (.1, .1), (.05, .2), (0, .24)], T, x=0, y=y - .05, z=1.98, n=10); [b.lathe([(.05, 0), (.09, .1), (.04, .2), (0, .22)], T, x=q * .52, y=y - .05, z=1.68, n=10) for q in (-1, 1)]
    b.rock(6.6, 5.8, .5, '#f2c79c', 0, .1, 0, amp=.3, round_=1., near=.3, seed=8, m='sand', taper=.86); b.rock(1.0, .8, .6, S, 2.7, -1.9, .1, amp=.25, seed=4, near=.12); b.rock(.7, .7, .4, S, -2.6, -2.0, .15, amp=.2, seed=6, near=.12)

def riyadh(b):
    b.cool, b.fine = 'ink', .8
    G, W, S = '#9cc0e0', '#f1f5fa', '#f0dfc2'; H, Z0, D = 12.6, .9, 1.0; cut = 8.3
    # the mall it stands on
    b.slab(oct_(3.55, 28, 0), 0, .18, '#e6ebf4'); b.slab([(x * 1.0, y * .62 + .2) for x, y in oct_(3.2, 28, 0)], .18, 1.15, S, 'ashlar'); b.slab([(x, y * .62 + .2) for x, y in oct_(3.28, 28, 0)], 1.15, 1.27, W)
    out = lambda z: 1.98 - .62 * ((z - Z0) / (H - Z0)) ** 1.7
    deep = lambda z: D - .3 * ((z - Z0) / (H - Z0)) ** 1.4
    gap = lambda z: 0 if z <= cut else (out(z) - .13) * ((z - cut) / (H - cut)) ** .5 * .97
    low = np.concatenate([[Z0], np.arange(1.1875, cut - .2, .275), [cut]]); zs = np.concatenate([low, cut + (H - cut) * np.linspace(0, 1, 27)[1:] ** 2]); n = 18
    side = lambda x, z: deep(z) * max(0, 1 - (x / out(z)) ** 2) ** .5
    # one body up to the opening, two arms above it (its rows and columns pass between the white lines, never under one)
    rows = []
    for z in low: xo = out(z); front = [-xo * cos(k / (2 * n) * pi) for k in range(2 * n + 1)]; row = [(x, .2 - side(x, z), z) for x in front] + [(x, .2 + side(x, z), z) for x in front[-2::-1]]; rows.append(row)
    b.grid(rows, G, 'glass', smooth=False)
    for q in (-1, 1):
        rows = []
        for z in zs[len(low) - 1:]:
            xi, xo = gap(z), out(z); front = [lerp(xi, xo, sin(k / n * pi / 2)) for k in range(n + 1)]
            row = [(q * x, .2 - side(x, z), z) for x in front] + [(q * x, .2 + side(x, z), z) for x in front[-2::-1]]; rows.append(row + [row[0]])
        b.grid(rows, G, 'glass', smooth=False, flip=q < 0)
        # floors, and a white edge round the opening
        for z in np.arange(1.6, H - .2, .55):
            xi, xo = gap(z), out(z); b.tube([(q * lerp(xi, xo, sin(u * pi / 2)), .2 - side(lerp(xi, xo, sin(u * pi / 2)), z) - .008, z) for u in np.linspace(0, 1, 12)], .018, W, n=4)
        for face in (-1, 1): b.tube([(q * gap(z), .2 + face * side(gap(z), z), z) for z in zs[len(low) - 1:]], .05, W, n=6)
        b.tube([(q * out(z), .2, z) for z in zs[::4]], .045, W, n=6)
    for x in (-1.338, -.758, -.258, .258, .758, 1.338): b.tube([(x * out(z) / out(Z0), .2 - side(x * out(z) / out(Z0), z) - .01, z) for z in np.linspace(Z0 + .3, cut - .15, 14)], .022, W, n=4)
    # the bridge between its two ends
    b.slab([(x, .2 + y) for x, y in [(-out(H), -.3), (-.6, -.4), (.6, -.4), (out(H), -.3), (out(H), .3), (.6, .4), (-.6, .4), (-out(H), .3)]], H - .34, H, G, 'glass')
    for z in (H - .36, H): b.slab([(x, .2 + y) for x, y in [(-out(H) - .02, -.33), (-.6, -.44), (.6, -.44), (out(H) + .02, -.33), (out(H) + .02, .33), (.6, .44), (-.6, .44), (-out(H) - .02, .33)]], z, z + .06, W)
    # doors, and palms in tubs come from the street itself
    b.panel([(-.75, .18), (.75, .18), (.75, 1.5), (-.75, 1.5)], -1.92, -1.6, W, 'plain', [arch(0, .18, .9, 1.05)]); b.window(0, .18, .9, 1.05, -1.72, '#3d6fae')
    for q in (-1, 1): [b.window(q * (1.05 + k * .42), .36, .26, .52, -1.8 + .12 * k + .035 * k * k, '#3d6fae', W, .03, 'round', .05) for k in range(4)]

def bahrain(b):
    b.cool, b.fine = 'ink', .8
    G, W = '#8fb9dd', '#f1f5fa'; H = 10.6
    b.slab(oct_(3.5, 20), 0, .2, '#e6ebf4'); b.box(0, .5, .2, 6.0, 2.3, 1.1, W); [b.window((i - 4.5) * .58, .4, .42, .7, -.65, '#3d6fae', W, .03, 'round', .05) for i in range(10)]
    for q in (-1, 1):
        zs = np.linspace(.9, H, 44); n = 14; rows = []
        for z in zs:
            t = (z - .9) / (H - .9); xi = .74 + .03 * t; xo = xi + .06 + 1.95 * (1 - t) ** .62 * (1 - .25 * t); e = .06 + 1.02 * (1 - t) ** .8; row = []
            for k in range(n + 1): u = k / n; row.append((lerp(xi, xo, sin(u * pi / 2) ** .9), .5 - e * cos(u * pi / 2) ** .7 * .98, z))
            for k in range(1, n + 1): u = 1 - k / n; row.append((lerp(xi, xo, sin(u * pi / 2) ** .9), .5 + e * cos(u * pi / 2) ** .7 * .98, z))
            row.append(row[0]); rows.append([(q * x, y, z) for x, y, z in row])
        b.grid(rows, G, 'glass', smooth=False, flip=q < 0)
        for i in range(2, 44, 3): t = (zs[i] - .9) / (H - .9); e = .06 + 1.02 * (1 - t) ** .8; xo = .8 + .03 * t + 1.95 * (1 - t) ** .62 * (1 - .25 * t); b.tube([(q * lerp(.74, xo, sin(u * pi / 2) ** .9) * 1.004, .5 - e * cos(u * pi / 2) ** .7 * 1.01, zs[i]) for u in np.linspace(0, 1, 9)], .028, W, n=5)
        b.tube([(q * .76, .5 - (.06 + 1.02 * (1 - t) ** .8) * 1.0, lerp(.9, H, t)) for t in np.linspace(0, 1, 16)], .05, W, n=6); b.rod((q * .77, .5, H - .1), (q * .77, .5, H + 1.0), .035, W, r2=.01)
    for k, z in enumerate((3.3, 5.35, 7.4)):
        b.box(0, .12, z - .07, 1.6, .3, .14, W, b=.05); b.lathe([(0, -.26), (.09, -.22), (.12, 0), (.1, .3), (0, .34)], W, n=12, x=0, y=0, z=0) if False else None
        with b.at(0, -.1, z, rx=pi / 2): b.lathe([(0, -.3), (.1, -.24), (.12, 0), (.08, .2), (0, .26)], W, n=14)
        with b.at(0, -.4, z), b.moving(f'rotor{k}', 0, 0, 0):
            b.ball(0, 0, 0, .09, W, n=12)
            for j in range(3):
                with b.at(ry=j * 2 * pi / 3 + k * .5): b.box(0, 0, .05, .11, .035, .6, '#ffffff', b=.01, top=.35)

def doha(b):
    b.cool = 'ink'
    S, T = '#f4e2c4', '#fbeed8'; m = 'ashlar'
    ch = lambda w, d, c: [(-w / 2 + c, -d / 2), (w / 2 - c, -d / 2), (w / 2, -d / 2 + c), (w / 2, d / 2 - c), (w / 2 - c, d / 2), (-w / 2 + c, d / 2), (-w / 2, d / 2 - c), (-w / 2, -d / 2 + c)]
    b.slab(ch(7.2, 6.2, .6), 0, .18, '#dfe6f0'); b.slab(ch(6.4, 5.2, .35), .18, 1.7, S, m); b.slab(ch(5.0, 4.5, .9), 1.7, 3.0, T, m); b.slab(ch(4.0, 3.9, 1.12), 3.0, 4.15, S, m)
    with b.at(rz=pi / 4): b.slab(ch(3.0, 3.0, .35), 4.15, 5.1, T, m)
    b.slab(ch(2.5, 2.5, .3), 5.1, 6.0, S, m); b.slab(ch(1.95, 1.95, .12), 6.0, 7.35, T, m)
    for k in range(4):
        with b.at(rz=k * pi / 2):
            for q in (-1, 1): r = .36; pts = [(q * (.08 + r * (1 - cos(a))), 6.62 + r * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 14)]; b.panel([(q * .08, 6.62 - r)] + [(q * (.08 + 1.75 * r * cos(a)), 6.62 + r * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 14)] + [(q * .08, 6.62 + r)], -.985, -.9, '#3b4d7d', back=False)
            b.box(0, -1.0, 6.1, .1, .06, 1.1, S, m, .01)
    for i in range(7): b.window((i - 3) * .78, .32, .4, 1.05, -2.6, '#46598c', T, .06, 'round', .06)
    for q in (-1, 1): b.box(q * .62, -1.97, 3.3, .09, .08, .6, '#46598c', b=.01)
    for q in (-1, 1): b.box(q * 2.9, -2.0, 1.7, .9, .9, .5, T, m); b.box(q * 2.55, 1.2, 1.7, 1.1, 1.6, .7, S, m)
    b.box(0, -2.95, .18, 1.5, .7, .1, T); b.panel([(-.6, .18), (.6, .18), (.6, 1.9), (-.6, 1.9)], -2.75, -2.55, T, m, [arch(0, .18, .7, 1.4)]); b.window(0, .18, .7, 1.4, -2.62, '#2f3d68')

def dubai(b):
    b.cool, b.fine = 'ink', 1.6
    G, W = '#a9c8e8', '#e9f1fa'; b.lathe([(3.3, 0), (3.3, .12), (3.1, .16), (3.1, .24), (0, .24)], '#e6ebf4', n=60); b.lathe([(3.02, .22), (3.02, .27), (2.35, .28)], '#46b8d8', 'water', 60)
    fin = lambda n: (lambda a, z: 1 - .035 * abs(sin(a * n)))
    b.lathe([(.44, .2), (.44, 12.4), (.36, 12.5), (.34, 13.6), (.25, 13.7), (.22, 14.8), (.13, 14.9), (.1, 16.2), (.05, 16.3), (.02, 18.0), (0, 18.05)], G, 'glass', 24)
    for w in range(3):
        with b.at(rz=w * 2 * pi / 3):
            for k in range(1, 6):
                h = 12.0 * (1 - ((k - 1) + w / 3 + .3) / 5.7) ** .88; y = -(.2 + .37 * k); r = .34 - .014 * k
                b.lathe([(r, .2), (r, h), (r * .86, h + .03), (r * .84, h + .26), (r * .5, h + .3), (0, h + .3)], G, 'glass', 18, 0, y); b.lathe([(r * 1.04, h - .07), (r * 1.07, h), (r * .95, h + .02)], W, n=18, x=0, y=y); b.box(0, y / 2 - .05, .2, .44, abs(y), h * .985, G, 'glass')
                for z in np.arange(2.4, h - .5, 2.4): b.lathe([(r * 1.012, z), (r * 1.03, z + .05)], W, n=18, x=0, y=y)
            b.lathe([(.62, .2), (.62, .75), (.5, .82), (0, .86)], W, n=26, x=0, y=-2.35); b.window(0, .24, .34, .4, -2.98, '#3d6fae')

def nizwa(b):
    S, T = fade('#ecbb86', '#f7d5a6', 4), '#f9dcb2'; r0, h = 2.55, 4.0
    with b.at(.55, .6):
        b.lathe([(r0 * 1.05, 0), (r0, h * .5), (r0 * .97, h), (r0 * .97, h + .5), (r0 * .84, h + .5), (r0 * .84, h + .05), (0, h + .05)], S, 'plaster', 72)
        n = 26
        for i in range(n):
            with b.at(rz=i * 2 * pi / n): b.panel(arch(0, h + .5, .44, .52, 'round', 8), -r0 * .97, -r0 * .84, S, 'plaster'); i % 2 or b.window(0, h - .55, .16, .24, -r0 * .975, '#8c5a45', kind='flat'); i % 4 == 1 and b.window(.1, h * .45, .2, .3, -r0 * 1.0, '#8c5a45', T, .04, 'round')
        b.rod((0, 0, h), (0, 0, h + 2.4), .04, '#f4f6fa')
    b.box(-2.0, -1.6, 0, 2.7, 1.5, 2.5, S, 'plaster', .04, .98); b.merlons([(-3.3, -2.27, 2.48), (-.68, -2.27, 2.48)], S, 'plaster', .24, .3, .14, .25, 'round'); b.merlons([(-3.28, -.95, 2.48), (-3.28, -2.2, 2.48)], S, 'plaster', .24, .3, .14, .25, 'round')
    b.panel(arch(-2.0, 0, 1.0, 1.75, 'pointed'), -2.4, -2.3, T, 'plaster'); b.window(-2.0, 0, .72, 1.45, -2.41, '#7c4a35', '#e0a874', .06, 'pointed', .05); [b.box(-2.0, -2.45, .15 + i * .27, .66, .03, .03, '#5f3627', b=.005) for i in range(4)]
    b.box(2.6, -1.5, 0, 1.5, 1.0, 1.3, S, 'plaster'); b.merlons([(1.9, -1.95, 1.3), (3.3, -1.95, 1.3)], S, 'plaster', .24, .28, .12, .25, 'round')
    for q in (-1.15, -2.9):
        with b.at(q + .05, -2.95, .28, rx=pi / 2 - .12): b.lathe([(0, -.42), (.06, -.4), (.1, -.34), (.095, .1), (.07, .5), (.085, .56), (.05, .57), (0, .4)], '#3d4263', n=14)
        [b.box(q + .05 + s, -2.85, .02, .06, .3, .3, '#8a5a45', 'wood') for s in (-.13, .13)]
    with b.at(-1.9, 2.0): b.box(0, 0, 0, 1.0, 1.0, 1.4, T, 'plaster'); b.lathe([(.36, 1.4), (.33, 4.2), (.52, 4.4), (.52, 4.52), (.28, 4.54), (.26, 5.3), (.38, 5.36), (.38, 5.42), (.25, 5.45), (.25, 5.6), (.29, 5.75), (.2, 6.0), (.05, 6.2), (0, 6.25)], T, 'plaster', 20); b.moon(0, 0, 6.2, .6)

def sanaa(b):
    R = strata(['#cf8f6c', '#b97557', '#dba382', '#c48163'], .9, .3); B = fade('#b06a4e', '#c98560', 9); W = '#fdf6ea'
    b.rock(4.3, 3.7, 3.9, R, .15, .25, amp=.75, f=.5, near=.14, seed=11, round_=.8, taper=.8); b.rock(6.4, 5.0, 1.1, R, 0, 0, amp=.45, seed=12, near=.24, round_=.9)
    def house(x, y, z, w, d, h, floors, cols, rz=0):
        with b.at(x, y, z, rz):
            b.box(0, 0, -.7, w, d, h + .7, B, 'brick', .03, .975); f = h / floors
            for k in range(4):
                W_ = w if k % 2 == 0 else d; D_ = d if k % 2 == 0 else w; c = cols if k % 2 == 0 else max(1, cols - 1)
                with b.at(rz=k * pi / 2):
                    for i in range(floors):
                        zz = i * f; q = 1 - .025 * (zz + f / 2 + .7) / (h + .7); y0 = -D_ / 2 * q; n = int(W_ / .16)
                        b.box(0, y0 - .0, zz + f - .1, W_ * q + .03, .07, .035, W, b=.006); [b.panel([((j - n / 2) * W_ * q / n, zz + f - .06), ((j + 1 - n / 2) * W_ * q / n, zz + f - .06), ((j + .5 - n / 2) * W_ * q / n, zz + f + .03)], y0 - .022, y0, W, back=False) for j in range(n)]
                        for j in range(c): xx = (j - (c - 1) / 2) * W_ / (c + .25); s_ = min(.3, W_ / c * .44); b.window(xx, zz + f * .16, s_, f * .4, y0 - .012, '#33426f', W, .05, 'flat', .035); b.window(xx, zz + f * .6, s_ * .95, f * .2, y0 - .012, ['#3fa9c9', '#e2559b', '#f0b53c', '#46a97b'][int(rnd(i, j, k, x) * 4)], W, .045, 'round', .035)
            b.merlons([(-w / 2 * .97, -d / 2 * .95, h), (w / 2 * .97, -d / 2 * .95, h), (w / 2 * .97, d / 2 * .95, h), (-w / 2 * .97, d / 2 * .95, h)], W, w=.15, h=.2, d=.07, gap=.5, closed=True)
    house(.35, .35, 3.75, 2.7, 2.3, 4.0, 5, 4); house(-1.25, -.1, 3.4, 1.5, 1.9, 2.7, 3, 2); house(1.35, -.75, 3.35, 1.3, 1.2, 2.3, 3, 2); house(-2.2, -1.5, .95, 1.5, 1.2, 1.7, 2, 2); house(2.3, -1.4, .9, 1.2, 1.1, 1.1, 1, 2)
    with b.at(-.2, -1.85, 1.0): b.panel([(-1.2, 0), (1.2, 0), (1.2, .55), (-1.2, .55)], 0, .2, W, 'plaster', [arch(0, 0, .5, .45, 'round')])

def djibouti(b):
    W, B, T = '#fbfaf6', '#2a8fc9', '#1f9e8f'
    b.box(0, .7, 0, 7.0, 3.2, 1.75, W, 'plaster'); b.box(0, .7, 1.75, 7.1, 3.3, .1, B); b.merlons([(-3.45, -.87, 1.85), (3.45, -.87, 1.85)], W, 'plaster', .3, .34, .14, .5, 'point'); b.box(0, -.93, 0, 7.04, .1, .42, T)
    for i in range(7):
        x = (i - 3) * .97
        if abs(x) > .9: b.window(x, .42 if i % 2 else 0, .5, 1.0 if i % 2 else 1.4, -.92, T if i % 2 == 0 else '#2f6f9e', B, .06, 'pointed', .06)
    with b.at(0, -.55):
        b.lathe([(1.2, 0), (1.2, .5), (1.1, .56), (1.02, 1.8), (.9, 3.4), (1.02, 3.48), (1.36, 3.62), (1.36, 3.74), (.86, 3.75), (.8, 5.5), (.92, 5.58), (1.2, 5.7), (1.2, 5.82), (.68, 5.83), (.64, 6.7), (.76, 6.74), (.76, 6.84), (.62, 6.88), (.36, 7.5), (.1, 7.95), (0, 8.0)], W, 'plaster', 44)
        for z, r in ((3.74, 1.3), (5.82, 1.14)):
            b.lathe([(r + .02, z - .1), (r + .1, z - .08), (r + .1, z), (r, z + .01)], B, n=44); b.lathe([(r + .03, z + .42), (r + .05, z + .47), (r - .05, z + .47), (r - .05, z + .42)], B, n=44)
            for i in range(26): a = i * 2 * pi / 26; b.box(r * cos(a), r * sin(a), z, .06, .06, .44, W if i % 2 else B, b=.01, rz=a)
        for z in (.56, 2.6, 4.9, 6.72): b.lathe([(1.13 - z * .055, z), (1.17 - z * .055, z + .04), (1.13 - z * .055, z + .1)], B, n=44)
        for k in range(8):
            with b.at(rz=k * pi / 4): b.window(0, 1.1, .24, .7, -1.06, '#2f6f9e', B, .045, 'pointed', .05); b.window(0, 4.3, .22, .75, -.85, '#2f6f9e', B, .04, 'pointed', .05); b.window(0, 6.05, .18, .45, -.68, '#2f6f9e', B, .035, 'round', .05)
        b.window(0, 0, .5, 1.0, -1.2, T, B, .07, 'pointed', .06); b.moon(0, 0, 7.95, .85, '#f0b53c')

def mogadishu(b):
    S, T = fade('#efe3cf', '#fdf8ee', 3), '#fffaf0'; b.box(0, .6, 0, 6.4, 4.2, .25, '#e6d9c6', 'ashlar'); b.box(0, .8, .25, 5.8, 3.6, 2.4, S, 'plaster', .04); b.box(0, .8, 2.65, 5.95, 3.75, .14, T); b.merlons([(-2.9, -1.0, 2.79), (2.9, -1.0, 2.79)], T, w=.22, h=.3, d=.14, gap=.5, kind='point'); b.merlons([(2.9, -1.0, 2.79), (2.9, 2.6, 2.79)], T, w=.22, h=.3, d=.14, gap=.5, kind='point'); b.merlons([(-2.9, 2.6, 2.79), (-2.9, -1.0, 2.79)], T, w=.22, h=.3, d=.14, gap=.5, kind='point')
    H = [arch(x, .25, 1.0, 1.75, 'pointed') for x in (-2.0, 0, 2.0)] + [arch(x, .25, .6, 1.4, 'pointed') for x in (-1.0, 1.0)]; b.panel([(-2.9, .25), (2.9, .25), (2.9, 2.55), (-2.9, 2.55)], -1.75, -1.35, S, 'plaster', H); b.box(0, -1.35, 2.5, 5.9, .95, .12, T)
    for x in (-2.0, 0, 2.0): b.frame(x, .25, 1.0, 1.75, .11, -1.81, -1.74, T, kind='pointed'); b.window(x, .25, .8, 1.5, -1.0, '#3f8f8a' if x == 0 else '#4a6a8c', T, .07, 'pointed', .06)
    b.mosaic(-2.75, 2.75, 2.22, 2.42, 55, 4, lambda i, j: '#2f9aa0' if (i + j) % 4 < 2 else '#fffaf0', -1.76)
    with b.at(-1.25, .9, 2.75): b.lathe([(1.12, 0), (1.12, .5), (1.2, .54), (1.2, .62), (1.05, .64)], T, 'plaster', 40); b.lathe([(1.05 * cos(t) ** .75, .62 + 1.85 * sin(t) ** 1.0) for t in np.linspace(0, pi / 2 * .985, 18)] + [(0, 2.5)], S, 'plaster', 72, flute=lambda a, z: 1 - .045 * abs(sin(a * 9))); b.moon(0, 0, 2.45, .8)
    with b.at(1.45, .9, 2.75): b.slab(oct_(1.16, 6), 0, .5, T, 'plaster'); b.slab(oct_(1.24, 6), .5, .6, T); [b.slab([(x * k0, y * k0) for x, y in oct_(1.12, 6)], .6 + i * .3, .9 + i * .3, S, 'plaster', top=k1 / k0) for i, (k0, k1) in enumerate((lerp(1, .04, j / 9), lerp(1, .04, (j + .86) / 9)) for j in range(9))]; b.moon(0, 0, 3.2, .8)

def moroni(b):
    W, G, D = '#fcfbf8', '#1f9a6c', '#54709c'; R = 4.4; n = 11; step_ = .62 / R * 1.0; cy = R - 2.35
    b.rock(7.2, 5.4, .7, '#3d3531', 0, .2, 0, amp=.12, round_=.5, near=.3, seed=3, taper=.98); w = 2 * R * math.tan(step_ / 2) * 1.0
    with b.at(0, 0, .62):
        for i in range(n):
            a = (i - (n - 1) / 2) * step_
            with b.at(0, cy, rz=a):
                for k, h in enumerate((1.5, 1.35)):
                    z = k * 1.62; b.panel([(-w / 2, z), (w / 2, z), (w / 2, z + h), (-w / 2, z + h)], -R, -R + .22, W, 'plaster', [arch(0, z + (0 if k == 0 else .0), .42, 1.22 - k * .1, 'round', 12)]); b.box(0, -R + .07, z + h, w + .05, .36, .12, W); b.box(-w / 2, -R - .02, z, .1, .1, h, W, b=.02); b.frame(0, z, .42, 1.22 - k * .1, .045, -R - .03, -R + .01, '#e8eef4')
                    for j in range(5): b.box((j - 2) * .085, -R + .1, z, .03, .04, .34, W, b=.006)
                    b.box(0, -R + .1, z + .34, .46, .07, .05, W, b=.008); b.panel([(-w / 2, z), (w / 2, z), (w / 2, z + h), (-w / 2, z + h)], -R + 1.1, -R + 1.15, '#dfe7f0', back=False); b.window(0, z + .1, .3, .85, -R + 1.09, G if i % 2 else D, W, .04)
                b.merlons([(-w / 2, -R + .05, 3.2), (w / 2, -R + .05, 3.2)], W, w=.14, h=.2, d=.08, gap=.45, kind='point')
        poly = [(R * sin(a), cy - R * cos(a)) for a in np.linspace(-n / 2 * step_, n / 2 * step_, 24)]; back = [(poly[-1][0], 2.2), (poly[0][0], 2.2)]; b.slab([(x * .93, y + .12) for x, y in poly] + back, 3.0, 3.18, '#eef2f6'); b.box(0, 1.6, 0, 6.4, 1.3, 3.05, W, 'plaster'); b.slab([(x * .97, y + .06) for x, y in poly] + back, -.05, .03, '#dfe7f0')
        with b.at(1.5, .5, 3.1):
            b.box(0, 0, 0, 1.15, 1.15, 1.9, W, 'plaster', .03); b.box(0, 0, 1.9, 1.32, 1.32, .12, W); b.box(0, 0, 2.02, 1.05, 1.05, 1.2, W, 'plaster', .03); b.box(0, 0, 3.22, 1.28, 1.28, .12, W); b.merlons([(-.56, -.56, 3.34), (.56, -.56, 3.34), (.56, .56, 3.34), (-.56, .56, 3.34)], G, w=.16, h=.26, d=.07, gap=.3, kind='point', closed=True)
            for k in range(4):
                with b.at(rz=k * pi / 2): b.window(0, .55, .34, .95, -.575, D, '#e8eef4', .05, 'round', .05); b.window(0, 2.2, .42, .85, -.525, D, '#e8eef4', .05, 'round', .05)
            b.lathe([(.44, 3.34), (.44, 3.6), (.5, 3.63), (.52, 3.8), (.44, 4.1), (.26, 4.36), (.06, 4.52), (0, 4.55)], G, 'tile', 28, flute=lambda a, z: 1 - .03 * abs(sin(a * 6))); b.moon(0, 0, 4.5, .75)

def meroe(b):
    S = strata(['#c97f63', '#b86b54', '#d8937a', '#a95f4d'], .8, .2); T = '#dd9c80'
    b.rock(7.4, 6.4, .45, '#f0bd8c', 0, .2, 0, amp=.25, round_=1., near=.34, seed=21, m='sand', taper=.92)
    def pyr(x, y, w, h, cut=1., rz=0.):
        with b.at(x, y, .3, rz):
            n = int(h / .13); m = int(n * cut); b.box(0, 0, -.2, w + .3, w + .3, .32, S, 'ashlar')
            for i in range(m): t = i / n; ww = w * (1 - t * .9); b.box((rnd(i, x) - .5) * .02, (rnd(i, y) - .5) * .02, .12 + i * h / n, ww * (1 - .012 * rnd(i, 5)), ww, h / n * 1.02, S, 'dry', .02, .985)
            if cut == 1: b.box(0, 0, .12 + h, w * .1, w * .1, .12, T)
            else: [b.box(w * .2 * (rnd(i, 1) - .5), w * .2 * (rnd(i, 2) - .5), .12 + h * cut, .3, .26, .14 + .14 * rnd(i, 3), S, 'ashlar', .04, rz=i) for i in range(5)]
            for a in (-1, 1):
                for e in (-1, 1): b.rod((a * w / 2, e * w / 2, .12), (a * w / 2 * lerp(1, .1, cut), e * w / 2 * lerp(1, .1, cut), .12 + h * cut), .055, T, 'plain', 6)
            yy = -w / 2 - .42; b.box(0, yy + .12, .0, w * .5, .9, .8, S, 'ashlar'); 
            for a in (-1, 1): b.box(a * w * .22, yy - .28, 0, w * .26, .34, 1.12, T, 'plaster', .02, .86); b.box(a * w * .215, yy - .28, 1.1, w * .26, .4, .08, T)
            b.box(0, yy - .26, .74, w * .24, .3, .14, T); b.box(0, yy - .38, 0, w * .16, .1, .74, '#4c2a3a')
    pyr(-.75, .75, 2.9, 4.5, rz=.06); pyr(2.1, -.6, 1.9, 2.9, rz=.0); pyr(-2.75, -1.1, 1.5, 2.3, .72, rz=.1)

def giza(b):
    S = strata(['#f1cd92', '#e8bd80', '#f7dba8', '#e2b074'], .8, .2); b.rock(8.2, 7.4, .3, '#f6d8a4', 0, .2, 0, amp=.2, round_=1., near=.4, seed=31, m='sand', taper=.95)
    with b.at(.45, 1.0, .18):
        w, h, n = 6.2, 4.75, 30
        for i in range(n):
            t = i / n; ww = w * (1 - t); m = max(2, int(ww / .34)); z0, z1 = h * t, h * (t + 1 / n) * 1.0; smooth = t > .8; e = []
            for k in range(4):
                for j in range(m): u = -ww / 2 + ww * j / m; o = -ww / 2 - (0 if smooth else .035 * rnd(i, j, k)); c, s_ = [(1, 0), (0, 1), (-1, 0), (0, -1)][k]; e += [(u * c - o * s_, u * s_ + o * c)] if smooth else [(u * c - o * s_, u * s_ + o * c), ((u + ww / m) * c - o * s_, (u + ww / m) * s_ + o * c)]
            b.slab(e, z0, z1, '#ffeccb' if smooth else S, 'plain' if smooth else 'ashlar', top=(1 - 1 / n / (1 - t)) if smooth and i < n - 1 else .02 if i == n - 1 else 1.)
    import clay as c
    def sph(p):
        q = p.copy(); q[..., 0] = np.abs(q[..., 0]); body = c.slab(q, (0, .75, .42), (.4, 1.35, .33), .28); d = c.join(.25, body, c.egg(q, (.3, 1.7, .45), (.27, .52, .42)), c.egg(q, (0, -.28, .8), (.36, .4, .55)))
        paw = np.minimum(c.limb(q, (.31, .2, .2), (.31, -1.45, .17), .19, .17), c.egg(q, (.31, -1.5, .16), (.18, .2, .15))); d = c.join(.08, d, paw); d = np.minimum(d, c.slab(q, (0, 0.2, .04), (.62, 1.95, .1), .03))
        face = c.join(.06, c.egg(q, (0, -.6, 1.62), (.235, .27, .32)), c.egg(q, (0, -.72, 1.42), (.13, .15, .13))); z = q[..., 2]; half = np.interp(z, [.9, 1.15, 1.5, 1.8, 1.98, 2.08], [.4, .46, .47, .36, .27, .1]); back = c.both(.05, np.abs(q[..., 0]) - half, np.maximum(np.abs(q[..., 1] + .36) - .2, np.abs(z - 1.52) - .52)); cap = c.egg(q, (0, -.42, 1.76), (.3, .34, .3)); lap = c.slab(q, (.3, -.6, 1.12), (.1, .07, .3), .04)
        d = c.join(.05, d, c.join(.05, face, c.join(.08, back, cap)), lap); d = c.join(.02, d, c.slab(q, (0, -.82, 1.76), (.19, .05, .035), .02)); d = c.cut(.03, d, c.egg(q, (.1, -.87, 1.67), (.055, .05, .028))); d = c.join(.02, d, c.egg(q, (.1, -.815, 1.665), (.045, .035, .022))); d = c.cut(.02, d, c.limb(q, (0, -.9, 1.47), (.075, -.87, 1.475), .014, .01)); return c.join(.03, d, c.limb(q, (0, -.84, 1.7), (0, -.875, 1.6), .025, .04))
    def col(P): z, y = P[..., 2], P[..., 1]; a = S(P); st = (np.sin(z * 46) > 0) & (z > .95) & (y > -.72) & (np.abs(P[..., 0]) > .17); return np.where(st[..., None], a * .86, a)
    with b.at(-1.75, -2.0, .22, rz=-.32, k=1.12): clay_part(b, sph, (-.75, -1.85, -.05), (.75, 2.4, 2.2), .026, 15000, col, 'sand')

def leptis(b):
    S, T = strata(['#f3cf9c', '#e9bd86', '#f8ddb2'], .8, .2), '#f8dcb0'; [b.box(0, 0, i * .16, 6.0 - i * .5, 6.0 - i * .5, .16, T, 'ashlar') for i in range(3)]; w = 4.1
    with b.at(0, 0, .48):
        for k in range(4):
            with b.at(rz=k * pi / 2):
                b.panel([(-w / 2, 0), (w / 2, 0), (w / 2, 4.3), (-w / 2, 4.3)], -w / 2, -w / 2 + .75, S, 'ashlar', [arch(0, 0, 1.7, 3.35, 'round', 22)]); b.frame(0, 0, 1.7, 3.35, .2, -w / 2 - .07, -w / 2 + .02, T, n=22); b.box(0, -w / 2 - .05, 3.3, .24, .2, .42, T, b=.03)
                for q in (-1, 1): b.box(q * 1.62, -w / 2 - .12, 0, .72, .42, .95, T, 'ashlar'); b.column(q * 1.62, -w / 2 - .16, .95, 2.95, .2, S, 'plain', hot=T); b.box(q * 1.1, -w / 2 - .02, 0, .3, .12, 2.3, T); b.box(q * 1.1, -w / 2 - .05, 2.3, .4, .2, .12, T); b.panel([(q * 1.62 - .3, 1.3), (q * 1.62 + .3, 1.3), (q * 1.62 + .3, 3.5), (q * 1.62 - .3, 3.5)], -w / 2 - .02, -w / 2, T, back=False)
                for q in (-1, 1): b.box(q * 1.72, -w / 2 - .1, 3.9, .95, .55, .3, T); b.gable(q * 2.12, -w / 2 - .14, 4.52, 1.9, .72, .42, T, half=-q)
                for j in range(9): b.ball((j - 4) * .24, -w / 2 - .02, 4.1, .07, T, n=8, k=(1, .8, 1.3))
        z = b.cornice(0, 0, 4.22, w + .12, w + .12, T, k=1.1); b.box(0, 0, z, w - .1, w - .1, 1.15, S, 'ashlar')
        for k in range(4):
            with b.at(rz=k * pi / 2): b.panel([(-1.45, z + .16), (1.45, z + .16), (1.45, z + 1.0), (-1.45, z + 1.0)], -w / 2 - .01, -w / 2 + .1, T, back=False); [b.ball((j - 5) * .25, -w / 2 - .03, z + .5, .1, S, n=8, k=(.8, .7, 2.6)) or b.ball((j - 5) * .25, -w / 2 - .06, z + .84, .055, S, n=8) for j in range(11)]
        b.cornice(0, 0, z + 1.15, w - .02, w - .02, T, k=1.0)

def eljem(b):
    S, T = strata(['#f2c994', '#e8b87f', '#f8dcb0'], .75, .22), '#f7d8a8'; n, a0, b0 = 30, 3.55, 3.25; Hs = (1.75, 1.6, 1.45); ell = lambda q, k=1.: (a0 * k * cos(q), b0 * k * sin(q))
    def floors(i): f = (i * 360 / n - 90 + 180) % 360 - 180; return 3 if -150 < f < 22 or 60 < f < 150 else 2 if f < 40 or f > 160 else 1
    b.slab([ell(2 * pi * i / 48, 1.08) for i in range(48)], 0, .12, '#f3d6ab', 'sand')
    for i in range(n):
        q0, q1 = 2 * pi * (i - .5) / n - pi / 2, 2 * pi * (i + .5) / n - pi / 2; p, q = A(ell(q0)), A(ell(q1)); m = (p + q) / 2; d = q - p; w = np.linalg.norm(d); f = floors(i); z = .12
        with b.at(m[0], m[1], 0, rz=math.atan2(d[1], d[0])):
            for k in range(f):
                h = Hs[k]; worn = k == f - 1 and rnd(i, 2) > .45; top = z + h * (.72 + .28 * rnd(i, 3)) if worn else z + h; hole = [arch(0, z + (.0 if k == 0 else .16), w * .54, h * .68, 'round', 12)]
                b.panel([(-w / 2, z), (w / 2, z), (w / 2, top), (w / 6, top + (.1 * rnd(i, 7) if worn else 0)), (-w / 2, top - (.12 * rnd(i, 8) if worn else 0))], 0, .5, S, 'ashlar', hole)
                b.lathe([(.085, z), (.08, z + h * .8), (.11, z + h * .84), (.11, z + h * .9)], T, n=10, x=-w / 2, y=-.01) if not worn else None
                if not worn: b.box(0, .2, z + h * .9, w + .05, .62, .09, T, b=.015); b.box(0, .2, z + h - .07, w + .07, .7, .08, T, b=.015)
                z += h
    rows = [(.82, 3.1), (.82, 2.5)]; [rows.extend([(lerp(.82, .42, j / 9), lerp(2.5, .5, j / 9)), (lerp(.82, .42, (j + 1) / 9), lerp(2.5, .5, j / 9))]) for j in range(9)]; rows += [(.42, .15), (0, .15)]
    b.grid([[(*ell(q, r), z) for q in np.linspace(0, 2 * pi, 61)] for r, z in rows][::-1], S, 'plain', smooth=False)

def algiers(b):
    b.cool = 'ink'
    C, T = fade('#dfe4ea', '#f6f7f8', 9), '#eef1f4'; b.lathe([(3.5, 0), (3.5, .13), (3.3, .15), (3.3, .28), (3.1, .3), (0, .3)], '#e3e7ee', n=60); H = 9.7
    def rho(z): return .46 + 2.55 * max(0, 1 - z / 7.0) ** 2.25
    def wid(z): return .95 * (1 - z / 7.0) + .4 if z < 6 else lerp(.536, .4, min(1, (z - 6) / 1.4)) + .1 * step(8, 9.7, z)
    for k in range(3):
        with b.at(0, 0, .28, rz=k * 2 * pi / 3 + pi):
            zs = np.linspace(0, H, 44); us = np.linspace(-1, 1, 23); rows = []
            for z in zs:
                r, w = rho(z), wid(z); th = .3 * (1 - z / H) + .1; top = max(0, (z - 8.4) / (H - 8.4)); out = [(u * w, -(r + th * (1 - u * u) ** .5 * .9 + .045 * abs(cos(u * pi * 3.5)) * (1 - abs(u) ** 4)), z + top * .75 * (1 - abs(u))) for u in us]; ins = [(u * w * .97, -(r - .02 - .14 * (1 - u * u)), z + top * .75 * (1 - abs(u))) for u in us[::-1]]; rows.append(out + ins + [out[0]])
            b.grid(rows, C, 'plaster'); b.put([t for i in range(len(us) - 1) for t in (((rows[-1][i], rows[-1][i + 1], rows[-1][len(us) * 2 - 2 - i])), (rows[-1][i], rows[-1][len(us) * 2 - 2 - i], rows[-1][len(us) * 2 - 1 - i]))], C)
    with b.at(0, 0, 4.5): b.lathe([(.12, -.5), (.5, -.12), (.56, 0), (.56, .12), (.46, .16), (.46, .95), (.56, 1.0), (.56, 1.1), (.44, 1.14), (.42, 1.35), (.3, 1.6), (.08, 1.78), (0, 1.82)], '#c9d6e6', 'plain', 30); [b.window(0, .28, .15, .52, -.462, '#2f4a7c', '#f0c35a', .025, 'round', .03) if False else None for _ in range(1)]
    for i in range(10):
        with b.at(0, 0, 4.5, rz=i * pi / 5): b.window(0, .26, .17, .55, -.463, '#33508a', '#f6f7f8', .03, 'round', .04)
    b.lathe([(.5, .3), (.46, .55), (.3, .6), (.34, .72), (0, .74)], '#c9d6e6', n=24)
    f = lambda t: .16 * (1 - t) ** .6 * (1 + .6 * sin(t * 3)); b.lathe([(f(t), .72 + t * .75) for t in np.linspace(0, 1, 10)], '#ffb347', 'gold', 12, flute=lambda a, z: 1 + .18 * sin(a * 3 + z * 9))

def fes(b):
    b.cool = 'ink'
    S, T = fade('#f0c28d', '#fadbb0', 4), '#fde6c4'; cb = ['#1e47ad', '#2f66cf', '#6fa4ea', '#f6f1e4', '#15337f']; d0, d1 = -.7, .7; G = [(0, 1.7, 2.75), (-2.0, .72, 1.62), (2.0, .72, 1.62)]; w = 6.2; h = 4.75
    b.panel([(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)], d0, d1, S, 'plaster', [arch(x, 0, a, c, 'horseshoe', 26) for x, a, c in G])
    inside = lambda x, z: any(math.hypot(x - gx, z - (c - a * .57)) < a * .57 + .2 or (abs(x - gx) < a / 2 + .2 and z < c - a * .57) for gx, a, c in G)
    def star(i, j): u, v = i % 8 - 3.5, j % 8 - 3.5; p, q = abs(u), abs(v); return cb[3] if abs(p + q - 4) < .6 else cb[2] if max(p, q) < 1.1 else cb[0] if (i + j) % 2 else cb[1] if p + q < 4 else cb[4] if (i // 2 + j // 2) % 2 else cb[0]
    for q in (0, 1):
        with b.at(rz=q * pi):
            b.mosaic(-2.5, 2.5, 1.55, 3.75, 80, 35, star, d0 - .02, skip=inside)
            for o, t, c1, c2 in ((2.62, .2, cb[3], cb[1]), (2.86, .12, cb[0], cb[3])):
                zt = 3.87 + (o - 2.62); n = 64
                b.mosaic(-o - t / 2, o + t / 2, zt - t / 2, zt + t / 2, n, 3, lambda i, j: c1 if (i + j) % 3 else c2, d0 - .03)
                for s in (-1, 1): b.mosaic(s * o - t / 2, s * o + t / 2, .75, zt - t / 2, 3, 40, lambda i, j: c1 if (i + j) % 3 else c2, d0 - .03)
            for x, a, c in G:
                b.frame(x, 0, a, c, .2, d0 - .09, d0 + .02, T, kind='horseshoe', n=26); r = a * .57; zc = c - r; m = int(26 * a / 1.7)
                for k in range(m + 1): an = pi * 1.12 - (pi * 1.24) * k / m; b.ball(x + (r + .24) * cos(an), d0 - .06, zc + (r + .24) * sin(an), .055, T, n=8)
            for s in (-1, 1): b.panel([(s * 1.42 - .3, 2.62), (s * 1.42 + .3, 2.62), (s * 1.42 + .3, 3.58), (s * 1.42 - .3, 3.58)], d0 - .035, d0 - .01, T, back=False); b.window(s * 1.42, 2.72, .34, .76, d0 - .04, cb[2], cb[0], .05, 'horseshoe', .03)
            for x0, x1 in ((-w / 2, -2.42), (-1.6, -.9), (.9, 1.6), (2.42, w / 2)): b.box((x0 + x1) / 2, d0 - .02, 0, x1 - x0, .08, .72, '#c8743c', 'wood', .01)
            for i in range(30): b.box((i - 14.5) * .2, d0 - .08, 4.22, .1, .16, .2, T, b=.015)
            b.box(0, d0 - .05, 4.42, w + .1, .2, .1, T); b.box(0, d0 - .03, 4.1, w - .2, .1, .07, T)
    b.merlons([(-w / 2 + .05, -.5, h), (w / 2 - .05, -.5, h)], S, 'plaster', .28, .34, .26, .32, 'point'); b.merlons([(-w / 2 + .05, .5, h), (w / 2 - .05, .5, h)], S, 'plaster', .28, .34, .26, .32, 'point'); b.box(0, 0, h - .02, w + .06, 1.44, .07, T)
    b.panel([(-.72, 0), (.72, 0), (.72, 2.6), (-.72, 2.6)], .2, .3, '#a9552e', 'wood', [arch(0, 0, 1.3, 2.2, 'pointed')]) if False else None
    for s in (-1, 1): b.box(s * 3.7, .1, 0, 1.25, .9, 3.0, S, 'plaster'); b.merlons([(s * 3.7 - .6, -.2, 3.0), (s * 3.7 + .6, -.2, 3.0)], S, 'plaster', .26, .3, .2, .35, 'point')

def chinguetti(b):
    S = strata(['#cf9166', '#bd7a54', '#dfa97e', '#c98a63'], 1.6, .3); P, D = '#f0cfa4', '#5b3440'; b.rock(7.4, 6.4, .4, '#f1c491', 0, .2, 0, amp=.25, round_=1., near=.36, seed=41, m='sand', taper=.93)
    with b.at(.75, .2, .25):
        n = 34; w0, w1, h = 2.05, 1.55, 6.0
        for i in range(n): t = i / n; w = lerp(w0, w1, t) + (.09 if i in (27, 28) else 0); b.box((rnd(i, 1) - .5) * .025, (rnd(i, 2) - .5) * .025, h * t, w, w, h / n * 1.03, S, 'dry', .022)
        for a in (-1, 1):
            for e in (-1, 1): b.box(a * (w1 / 2 - .2), e * (w1 / 2 - .2), h, .44, .44, .5, S, 'dry', .04, .8); b.lathe([(.05, 0), (.035, .12), (.11, .2), (.125, .3), (.08, .42), (0, .46)], '#fffaf0', n=14, x=a * (w1 / 2 - .2), y=e * (w1 / 2 - .2), z=h + .48)
        for a in range(4):
            with b.at(rz=a * pi / 2): b.box(0, -w1 / 2 + .12, h, w1 - .8, .22, .2, S, 'dry'); b.box(0, -lerp(w0, w1, .5) / 2 - .0, 2.7, .12, .1, .5, D, b=.01); b.box(0, -lerp(w0, w1, .72) / 2, 4.15, .1, .1, .4, D, b=.01); [b.panel([(x - .1, 5.12), (x + .1, 5.12), (x, 5.36)], -lerp(w0, w1, .88) / 2 - .06, -.5, D, back=False) for x in (-.4, 0, .4)]
        b.box(0, -w0 / 2 - .06, 0, 1.5, .5, 1.3, P, 'plaster', .05); b.window(0, 0, .56, .98, -w0 / 2 - .32, '#7a4a35', '#fbe6c6', .06, 'flat', .05)
    b.box(-1.95, .7, .2, 2.9, 3.0, 1.5, S, 'dry', .04); b.box(-1.95, .7, 1.7, 3.0, 3.1, .14, P, 'plaster'); b.panel([(-3.3, .2), (-.6, .2), (-.6, 1.6), (-3.3, 1.6)], -1.0, -.82, P, 'plaster', [arch(-2.5, .2, .6, 1.0), arch(-1.4, .2, .6, 1.0)]); [b.window(x, .2, .6, 1.0, -.86, D) for x in (-2.5, -1.4)]
    for i in range(24):
        x = -3.4 + i * .3; hh = .55 + .2 * rnd(i, 3)
        if not .3 < x < 1.3: [b.box(x + .04 * rnd(i, k), -2.35 + .1 * sin(i * .6), .12 + k * hh / 4, .34, .4 + .08 * rnd(i, k, 2), hh / 4 * 1.05, S, 'dry', .03) for k in range(4)]
    for i in range(9): [b.box(3.1, -2.2 + i * .42, .12 + k * .19, .4, .46, .2, S, 'dry', .03) for k in range(4)]

ALL = [petra, quds, baalbek, hama, samarra, kuwait, riyadh, bahrain, doha, dubai, nizwa, sanaa, djibouti, mogadishu, moroni, meroe, giza, leptis, eljem, algiers, fes, chinguetti]
if __name__ == '__main__':
    want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; out = os.path.join(here, '..', '..', 'assets', 'stairs', 'world'); os.makedirs(out, exist_ok=True)
    for f in ALL:
        if want and f.__name__ not in want: continue
        t = time.time(); b = Build(); f(b); b.save(os.path.join(out, f.__name__ + '.glb').replace('\\', '/')); print(f.__name__, round(time.time() - t, 1), 's', flush=True)
