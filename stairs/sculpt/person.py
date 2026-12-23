import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from clay import *
import random

BONES = {'hips': (None, (0, 0, .93)), 'spine': ('hips', (0, .01, 1.03)), 'chest': ('spine', (0, .015, 1.19)), 'neck': ('chest', (0, .02, 1.42)), 'head': ('neck', (0, .012, 1.50))}
for s, x in (('L', 1), ('R', -1)):
    BONES |= {f'arm{s}': ('chest', (x * .165, .012, 1.355)), f'fore{s}': (f'arm{s}', (x * .232, .03, 1.105)), f'hand{s}': (f'fore{s}', (x * .262, -.012, .872)),
              f'thigh{s}': ('hips', (x * .078, .005, .915)), f'shin{s}': (f'thigh{s}', (x * .092, -.004, .495)), f'foot{s}': (f'shin{s}', (x * .098, .022, .092))}
at = lambda b: A(BONES[b][1], float)
def side(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
def share(*bs):
    def w(v):
        out = {}
        for b, (a, c, r) in bs: t, d = along(v, a, c); out[b] = (r / np.maximum(d, .012)) ** 7
        return out
    return w
rng = random.Random(7)

# ---- jacket ----
def trunk(p):
    q = p.copy(); q[..., 1] = q[..., 1] * 1.0
    d = join(.09, egg(p, (0, .012, 1.27), (.172, .118, .16)), egg(p, (0, .008, 1.08), (.166, .122, .175)), egg(p, (0, .008, .985), (.17, .127, .085)))
    a = np.arctan2(p[..., 1], p[..., 0]); z = p[..., 2]
    folds = np.sin(a * 11 + np.sin(z * 30) * 1.2) * .0032 * np.exp(-((z - .955) / .035) ** 2) + np.sin(z * 34 + 2.2 * np.cos(a * 1 + .6) + a * 1.2) * .0034 * np.exp(-((z - 1.07) / .075) ** 2)
    return d + folds
def sleeve(p):
    q = side(p); s, e, w = at('armL'), at('foreL'), at('handL') + A([0, 0, .035])
    t, _ = along(q, s, e); u, _ = along(q, e, w)
    d = join(.045, limb(q, s, e, .068, .057), limb(q, e, w, .058, .052))
    wr = np.sin(t * 25 + q[..., 1] * 75 - q[..., 0] * 30) * .0036 * smooth(.5, .95, t) * (1 - smooth(.0, .3, u)) + np.sin(u * 24 - q[..., 1] * 80 + q[..., 0] * 40) * .0036 * (smooth(.5, .92, u) + .4 * np.exp(-((u - .15) / .16) ** 2))
    return d + wr
def hood(p):
    bag = egg(p, (0, .098, 1.388), (.128, .075, .082)); bag = cut(.02, bag, egg(p, (0, .062, 1.44), (.088, .07, .07)))
    neck = p.copy(); neck[..., 0] *= .92
    return join(.03, bag, ring(neck, (0, .012, 1.425), .083, .027, (0, -.34, 1)))
def jacket(p):
    d = join(.026, trunk(p), sleeve(p)); d = join(.028, d, hood(p))
    x, z = np.abs(p[..., 0]), p[..., 2]; pouch = np.maximum.reduce([trunk(p) - .0105, x - .112 + smooth(.99, 1.10, z) * .032, .955 - z, z - 1.095, p[..., 1]])
    return cut(.012, both(.012, join(.006, d, pouch), .925 - p[..., 2] - 9 * (x > .186)), egg(p, (0, .005, 1.47), (.066, .07, .07)))
def jacket_c(v, n):
    c = paint(v, '#e1261c'); c = mix(c, hexrgb('#f2604f'), smooth(.0, 1., n[:, 2]) * .35); seam = np.abs(np.abs(v[:, 0]) - .112 + smooth(.99, 1.10, v[:, 2]) * .032) < .004
    return np.where((seam & (v[:, 1] < -.08) & (v[:, 2] > .955) & (v[:, 2] < 1.095))[:, None], c * .72, c)
def ribs(p):
    a = np.arctan2(p[..., 1] - .008, p[..., 0]); hem = egg(p, (0, .008, .93), (.169, .124, .24)); hem = both(.008, hem, np.abs(p[..., 2] - .91) - .03) + np.cos(a * 58) * .0015
    q = side(p); w = at('handL'); f = at('foreL'); t, d = along(q, w + (f - w) * .03, w + (f - w) * .19); b = np.arctan2(q[..., 1] - w[1], q[..., 0] - w[0])
    return np.minimum(hem, d - .0385 + np.cos(b * 26) * .0014)
arms = [(f'arm{s}', (at(f'arm{s}'), at(f'fore{s}'), .066)) for s in 'LR'] + [(f'fore{s}', (at(f'fore{s}'), at(f'hand{s}'), .056)) for s in 'LR']
torso = [('hips', (A([-.05, 0, .90]), A([.05, 0, .90]), .12)), ('spine', (A([0, .01, 1.03]), A([0, .01, 1.13]), .13)), ('chest', (A([0, .015, 1.21]), A([0, .02, 1.40]), .15))]
_near = share(*torso, *arms)
def W_JACKET(v):
    w = _near(v); out = smooth(.148, .178, np.abs(v[:, 0]) + .10 * smooth(1.24, 1.36, v[:, 2])) + 1e-5
    return {b: x * (out if b[:3] in ('arm', 'for') else 1.00001 - out + .02) for b, x in w.items()}

# ---- jeans ----
def leg(p):
    q = side(p); h, k, a = at('thighL'), at('shinL'), at('footL') + A([0, 0, .035]); t, _ = along(q, h, k); u, _ = along(q, k, a)
    d = join(.05, limb(q, h, k, .079, .063), limb(q, k, a, .063, .056)); y = q[..., 1]
    x = q[..., 0]; back = smooth(-.01, .05, y - .0); return d + np.sin(t * 34 + x * 70 + y * 30) * .0034 * smooth(.7, 1, t) * (1 - smooth(0, .22, u)) * (.35 + back) + np.sin(u * 26 - y * 70 + x * 34) * .0038 * (smooth(.6, .95, u) + .3 * np.exp(-((u - .1) / .12) ** 2) * (.3 + back)) + np.sin(t * 24 + x * 80) * .003 * np.exp(-(t / .2) ** 2)
def jeans(p): return join(.045, leg(p), egg(p, (0, .012, .925), (.138, .108, .088)))
def cuffs(p):
    q = side(p); a = at('footL') + A([0, 0, .028]); u = A([0, 0, 1.]); h = (q - a) @ u; r = np.linalg.norm((q - a) - h[..., None] * u, axis=-1); return np.hypot(np.maximum(np.abs(h) - .016, 0), np.maximum(r - .0585, 0)) - .009 + np.minimum(np.maximum(np.abs(h) - .016, r - .0585), 0)
def jeans_c(v, n):
    c = paint(v, '#3a3331'); q = side(v); t, _ = along(q, at('thighL'), at('shinL')); fade = np.exp(-((v[:, 2] - .66) / .16) ** 2) * smooth(-.2, -.9, n[:, 1]) * .42 + np.exp(-((v[:, 2] - .49) / .07) ** 2) * .16
    c = mix(c, hexrgb('#8b827d'), fade); seam = np.abs(np.arctan2(q[:, 1] - .005, q[:, 0] - .092)) < .05; return np.where(seam[:, None], c * .8, c)
legs = [('hips', (A([-.05, .01, .95]), A([.05, .01, .95]), .10))] + [(f'thigh{s}', (at(f'thigh{s}') - A([0, 0, .04]), at(f'shin{s}'), .078)) for s in 'LR'] + [(f'shin{s}', (at(f'shin{s}'), at(f'foot{s}'), .068)) for s in 'LR']

# ---- shoes ----
F = at('footL')
def foot(p, grow=0.):
    q = side(p); x = q[..., 0] - F[0] - .006; y = q[..., 1] - F[1]; t = np.clip((.052 - y) / .2, 0, 1); return np.hypot(x - .008 * np.sin(t * 3.1), np.maximum(np.maximum(y - .034, -.142 - y), 0)) - (.037 + .0135 * smooth(.25, .8, t)) - grow
def sole(p): d = foot(p, .004); z = p[..., 2] - .018; return np.hypot(np.maximum(d + .006, 0), np.maximum(np.abs(z) - .012, 0)) - .006 + np.minimum(np.maximum(d, np.abs(z) - .018), 0)
def shoe(p):
    q = side(p); y = q[..., 1] - F[1]; top = .062 + .062 * smooth(-.075, .012, y) + .004 * smooth(-.12, -.15, y); body = both(.022, foot(p, -.001), q[..., 2] - top); body = np.maximum(body, .022 - q[..., 2])
    collar = limb(q, F + A([0, .004, -.02]), F + A([0, .008, .05]), .046, .042); return cut(.008, join(.02, body, both(.006, collar, q[..., 2] - .128)), limb(q, F + A([0, .008, .045]), F + A([0, .008, .1]), .034, .036))
def laces(p):
    q = side(p); d = None
    for i in range(5):
        y = F[1] - .028 - i * .0165; z = .1175 - i * .0118; w = .021 - i * .0006
        e = rope(q, [(F[0] + .008 - w, y, z - .006), (F[0] + .008, y - .002, z + .0035), (F[0] + .008 + w, y, z - .006)], .0036); d = e if d is None else np.minimum(d, e)
    return d
def shoe_c(v, n): c = paint(v, '#fbfaf8'); y = v[:, 1] - F[1]; c = mix(c, hexrgb('#e5a548'), smooth(.012, .02, y) * smooth(.05, .056, v[:, 2])); return np.where(((y < -.115) & (v[:, 2] < .066))[:, None], hexrgb('#e7e5e3'), c)

# ---- hands ----
def hand(p):
    q = side(p); w = at('handL'); o = w + A([.004, -.004, -.055]); q2 = turn(q, w, 'z', -.25)
    palm = slab(turn(q2, o, 'y', .06), o, (.0145, .034, .042), .0135); d = join(.02, palm, limb(q2, w + A([0, 0, .03]), w + A([0, 0, -.02]), .0235, .022))
    for i, (y, l) in enumerate(((-.0265, .058), (-.0085, .066), (.0095, .062), (.0265, .048))):
        a = o + A([.001, y, -.036]); b = a + A([-.004, y * .06, -l * .55]); c = b + A([-.017, 0, -l * .42]); d = join(.007, d, rope(q2, [a, b, c], [.0096, .0092, .0078]))
    a = o + A([-.004, -.028, .014]); return join(.012, d, rope(q2, [a, a + A([-.008, -.024, -.026]), a + A([-.013, -.028, -.052])], [.0125, .0105, .0088]))
SKIN = '#c98a66'

# ---- head ----
H = A([0, .008, 1.61])
def face(p):
    q = side(p); d = join(.05, egg(p, H + A([0, .012, .012]), (.086, .1, .103)), egg(q, H + A([0, -.022, -.058]), (.062, .072, .066))); d = join(.03, d, egg(q, H + A([.036, -.058, -.036]), (.032, .032, .033)))
    d = join(.022, d, egg(p, H + A([0, -.066, -.108]), (.025, .024, .019)), limb(p, (0, .022, 1.40), (0, .018, 1.55), .05, .049))
    d = cut(.03, d, egg(q, H + A([.036, -.112, .004]), (.027, .022, .017))); d = join(.012, d, egg(q, H + A([.0345, -.0815, .0015]), (.0195, .0135, .0145)))
    d = join(.018, d, limb(p, H + A([0, -.096, .008]), H + A([0, -.1155, -.026]), .0075, .0125)); d = join(.008, d, ball(q, H + A([.0105, -.106, -.031]), .0078)); d = cut(.005, d, ball(q, H + A([.0062, -.1125, -.0375]), .0036))
    d = join(.01, d, egg(q, H + A([.009, -.0965, -.0585]), (.0185, .0105, .0058)), egg(p, H + A([0, -.0955, -.0715]), (.021, .011, .0075)))
    s = [H + A([-.034, -.0835, -.0565]), H + A([-.017, -.1025, -.0655]), H + A([0, -.1085, -.0668]), H + A([.017, -.1025, -.0655]), H + A([.034, -.0835, -.0565])]; d = cut(.0045, d, rope(p, curve(s, 14), .0019))
    ear = turn(q, H + A([.086, .014, -.012]), 'z', .42); e = cut(.006, egg(ear, H + A([.09, .014, -.01]), (.011, .024, .034)), egg(ear, H + A([.1005, .008, -.006]), (.0085, .0145, .023))); return join(.012, d, e)
def face_c(v, n):
    c = paint(v, SKIN); q = side(v) - H; blush = np.exp(-(((q[:, 0] - .05) / .02) ** 2 + ((q[:, 2] + .034) / .017) ** 2)) * (q[:, 1] < -.03) * .42 + np.exp(-((q[:, 1] + .118) / .014) ** 2) * .3; c = mix(c, hexrgb('#d9605f'), blush)
    lips = np.exp(-((q[:, 0] / .025) ** 4 + ((q[:, 2] + .065) / .0125) ** 4)) * (q[:, 1] < -.08); c = mix(c, hexrgb('#a8504f'), lips * .62); lid = np.exp(-(((q[:, 0] - .0345) / .02) ** 2 + ((q[:, 2] - .004) / .012) ** 2)) * (q[:, 1] < -.07); c = mix(c, hexrgb('#9c5c48'), lid * .35)
    stubble = smooth(-.03, -.075, q[:, 2]) * (q[:, 1] < .02) * smooth(-.125, -.10, q[:, 2]) * .17; return mix(c, hexrgb('#4a332b'), stubble)
def lashes(p):
    q = side(p); pts = curve([H + A([.0175, -.0925, -.0025]), H + A([.0265, -.0985, -.0085]), H + A([.0355, -.0985, -.0105]), H + A([.0455, -.0925, -.0082]), H + A([.054, -.0825, -.002])], 12); return rope(q, pts, np.interp(np.linspace(0, 1, 12), [0, .3, .8, 1], [.0009, .0021, .0024, .0008]).tolist())
def brows(p):
    q = side(p); pts = curve([H + A([.0145, -.0925, .034]), H + A([.03, -.0905, .0385]), H + A([.046, -.0815, .037]), H + A([.0605, -.0665, .0275])], 12); s = q.copy(); return rope(s, pts, np.interp(np.linspace(0, 1, 12), [0, .25, 1], [.0042, .0052, .0014]).tolist())
def curls():
    c, r = [], []
    while len(c) < 330:
        n = A([rng.gauss(0, 1) for _ in range(3)]); n /= np.linalg.norm(n); front = -n[1]; line = .30 + .22 * max(front, 0) - .80 * max(-front, 0) + (.05 if abs(n[0]) > .75 and front > -.1 else 0)
        if n[2] < line - .02: continue
        lift = 1.02 + .19 * smooth(.2, .9, n[2]) + rng.uniform(-.03, .05); c.append(H + A([0, .014, .014]) + n * A([.093, .107, .108]) * lift); r.append(rng.uniform(.0125, .0215) * (1 if n[2] > .15 else .72))
    return A(c), A(r)
CC, CR = curls()
def hair(p):
    base = egg(p, H + A([0, .018, .02]), (.093, .106, .108)); n = (p - H - A([0, .014, .014])) / A([.093, .107, .108]); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); front = -n[..., 1]
    line = .33 + .22 * np.maximum(front, 0) - .78 * np.maximum(-front, 0) + .05 * smooth(.6, .8, np.abs(n[..., 0])) * smooth(-.15, .1, front); d = np.maximum(base, (line - n[..., 2]) * .09); sh = p.shape[:-1]; P = p.reshape(-1, 3); D = d.reshape(-1).copy(); near = np.flatnonzero(egg(P, H + A([0, .014, .03]), (.15, .16, .165)) < .02)
    for c, r in zip(CC, CR):
        w = P[near] - c; k = np.linalg.norm(w, axis=-1); m = k < r + .03; i = near[m]; w = w[m]; twist = np.sin(np.arctan2(w[:, 0], w[:, 2]) * 2 + k[m] * 420) * .0016; D[i] = join(.0085, D[i], k[m] - r + twist)
    return D.reshape(sh)
def hair_c(v, n): c = paint(v, '#2a1c18'); return mix(c, hexrgb('#6b4636'), smooth(.1, 1, n[:, 2]) * .45 + smooth(.112, .15, np.linalg.norm(v - H, axis=-1)) * .25)

# ---- backpack ----
def pack(p):
    q = p.copy(); q[..., 1] -= .02 * smooth(1.05, 1.32, p[..., 2]) * -1; b = slab(q, (0, .182, 1.185), (.126, .062, .172), .052); b = join(.012, b, slab(q, (0, .246, 1.115), (.098, .03, .083), .026)); x = side(q)
    b = join(.012, b, slab(x, (.132, .178, 1.095), (.018, .038, .066), .016)); z = p[..., 2]; b = cut(.004, b, np.maximum(np.abs(z - 1.268 - .012 * np.cos(p[..., 0] * 12)) - .0022, .155 - p[..., 1])); return b
def pack_c(v, n): c = paint(v, '#e5a548'); c = np.where((v[:, 1] > .252)[:, None], hexrgb('#c98a35'), c); side_ = (np.abs(v[:, 0]) > .128) & (v[:, 2] < 1.165); c = np.where(side_[:, None], hexrgb('#b8741f'), c); return mix(c, hexrgb('#fbebd0'), smooth(.3, 1, n[:, 2]) * .4)
def straps(p):
    q = side(p); pts = curve([(.075, .135, 1.345), (.088, .07, 1.432), (.098, 0, 1.445), (.104, -.075, 1.405), (.112, -.115, 1.31), (.128, -.108, 1.19), (.152, -.05, 1.075), (.142, .09, 1.03)], 34); t, d0 = None, None
    for i in range(33):
        a, b = pts[i], pts[i + 1]; u, d = along(q, a, b); d0 = d if d0 is None else np.minimum(d0, d)
    on = join(.05, trunk(p), sleeve(p)); band = both(.007, d0 - .023, np.abs(on - .009) - .0085); h = curve([(-.035, .17, 1.352), (-.03, .17, 1.388), (0, .17, 1.398), (.03, .17, 1.388), (.035, .17, 1.352)], 12); return np.minimum(join(.004, band, band), rope(p, h, .0065))
def pulls(p): q = side(p); return np.minimum(limb(q, (.036, -.0925, 1.392), (.041, -.127, 1.265), .0036, .0036), limb(q, (.041, -.127, 1.265), (.0415, -.128, 1.243), .0052, .0056))

if __name__ == '__main__':
    m = Model(BONES); lo, hi = (-.36, -.2, .86), (.36, .24, 1.50)
    m.add(jacket, lo, hi, .0062, 9500, jacket_c, W_JACKET).add(ribs, (-.34, -.16, .85), (.34, .17, .98), .0045, 3000, '#a8150f', W_JACKET)
    m.add(jeans, (-.22, -.15, .08), (.22, .17, 1.03), .0065, 6000, jeans_c, share(*legs)).add(cuffs, (-.2, -.08, .085), (.2, .12, .155), .0045, 1600, '#b9b4b0', lambda v: {'shinL': v[:, 0] > 0, 'shinR': v[:, 0] <= 0})
    foots = lambda v: {'footL': v[:, 0] > 0, 'footR': v[:, 0] <= 0}
    m.add(shoe, (-.18, -.18, .015), (.18, .09, .14), .0036, 4600, shoe_c, foots).add(sole, (-.18, -.18, -.006), (.18, .09, .044), .0042, 1600, '#ffffff', foots).add(laces, (-.15, -.1, .05), (.15, .01, .13), .0026, 1500, '#ffffff', foots)
    m.add(hand, (-.33, -.1, .72), (.33, .06, .92), .0036, 4600, SKIN, lambda v: {'handL': v[:, 0] > 0, 'handR': v[:, 0] <= 0})
    m.add(face, (-.12, -.14, 1.41), (.12, .13, 1.74), .0034, 11000, face_c, lambda v: {'head': smooth(1.45, 1.53, v[:, 2]) + 1e-4, 'neck': 1 - smooth(1.45, 1.53, v[:, 2])}).add(lashes, (-.07, -.115, 1.585), (.07, -.065, 1.62), .0011, 900, '#24161f', 'head', shade=False).add(brows, (-.08, -.12, 1.62), (.08, -.06, 1.66), .0018, 700, '#2a1c18', 'head', shade=False)
    m.add(hair, (-.14, -.15, 1.52), (.14, .16, 1.79), .0036, 15000, hair_c, 'head').add(pack, (-.18, .09, .98), (.18, .3, 1.38), .005, 5200, pack_c, 'chest').add(straps, (-.2, -.16, .99), (.2, .2, 1.47), .0042, 3600, '#9a5f16', 'chest').add(pulls, (-.06, -.15, 1.22), (.06, -.07, 1.41), .0024, 700, '#ffffff', 'chest')
    # a slightly larger head and hands read better from a distance
    def warp(v, q):
        if q['w'] == 'head' or q['c'] is face_c:
            c = A([0, .012, 1.455]); k = 1 + .27 * smooth(1.44, 1.52, v[:, 2])[:, None]; return c + (v - c) * k - A([0, 0, .012]) * smooth(1.44, 1.52, v[:, 2])[:, None]
        if q['c'] is SKIN: c = side(v) * 0 + at('handL'); g = np.sign(v[:, :1]); c[:, :1] *= g; return c + (v - c) * 1.08
        return v
    m.save(os.path.join(os.path.dirname(__file__), '../public/models/walker.glb').replace('\\', '/'), warp=warp)
