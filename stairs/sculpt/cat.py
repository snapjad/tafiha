import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from clay import *
# A sitting tuxedo cat, about 30 cm tall; it faces -y (towards the viewer).
BONES = {'root': (None, (0, .05, .05)), 'chest': ('root', (0, 0, .15)), 'head': ('chest', (0, -.022, .232)), 'tail1': ('root', (.03, .125, .025)), 'tail2': ('tail1', (.125, .06, .022)), 'tail3': ('tail2', (.105, -.045, .02))}
at = lambda b: A(BONES[b][1], float)
def side(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q
TAIL = curve([(.0, .118, .03), (.05, .128, .024), (.105, .098, .021), (.125, .04, .02), (.112, -.03, .02), (.075, -.082, .02), (.05, -.098, .021)], 30)
def body(p):
    q = side(p); d = join(.06, egg(p, (0, .062, .082), (.074, .082, .08)), egg(p, (0, .018, .15), (.056, .06, .085)), egg(p, (0, -.016, .165), (.043, .04, .062)))
    d = join(.03, d, egg(q, (.058, .046, .058), (.034, .066, .056))); d = join(.018, d, egg(q, (.066, -.018, .016), (.021, .043, .0165)))
    d = join(.02, d, rope(q, [(.03, -.006, .15), (.0285, -.03, .08), (.0265, -.043, .022)], [.03, .021, .0165])); d = join(.012, d, egg(q, (.027, -.057, .0145), (.0195, .026, .0145)))
    for x in (.0185, .027, .0355): d = cut(.004, d, limb(q, (x + .0042, -.085, .02), (x + .0042, -.076, .003), .0016, .0016))
    d = join(.03, d, limb(p, (0, -.006, .19), (0, -.02, .235), .04, .036)); a = np.arctan2(p[..., 1], p[..., 0])
    fluff = np.sin(p[..., 2] * 150 + np.sin(p[..., 0] * 190) * 1.6) * .0016 * np.exp(-(((p[..., 2] - .165) / .035) ** 2 + (p[..., 0] / .03) ** 2)) * (p[..., 1] < -.02); return d + fluff
def tail(p): return rope(p, TAIL, np.interp(np.linspace(0, 1, 30), [0, .3, .85, 1], [.0165, .0175, .0165, .0125]).tolist()) + np.sin(p[..., 0] * 90 + p[..., 1] * 70) * .0006
H = A([0, -.034, .268])
def head(p):
    q = side(p); d = egg(p, H, (.053, .046, .044)); d = join(.022, d, egg(q, H + A([.024, -.02, -.014]), (.027, .024, .021))); d = join(.012, d, egg(q, H + A([.0095, -.0455, -.0165]), (.0125, .0105, .0095)), egg(p, H + A([0, -.042, -.0285]), (.0105, .009, .0075)))
    d = join(.014, d, limb(p, H + A([0, -.036, .012]), H + A([0, -.0485, -.0065]), .009, .0072)); d = cut(.004, d, limb(p, H + A([0, -.06, -.012]), H + A([0, -.0555, -.026]), .0009, .0009))
    d = cut(.01, d, egg(q, H + A([.0205, -.049, .0045]), (.0125, .0085, .0095)))
    b, t = H + A([.0305, .004, .03]), H + A([.0455, .004, .0785]); u, r = along(q, b, t); k = q - b; ear = both(.006, r - .0245 * (1 - u) ** .8 - .0022, np.abs(k[..., 1] - .004 + .5 * (k[..., 0] - .002) ** 2 * 40) - .0085 * (1 - u * .75))
    scoop = limb(q, b + A([.0, -.0105, .004]), b + (t - b) * .78 + A([0, -.0075, 0]), .0125, .002); return join(.012, d, cut(.004, ear, scoop))
def fur(v, n, white):
    c = paint(v, '#575351'); c = mix(c, hexrgb('#b8741f'), smooth(.1, 1, n[:, 2]) * .5); return mix(c, hexrgb('#ffffff'), white)
def body_c(v, n):
    bib = 1 - smooth(-.004, .004, np.abs(v[:, 0]) - .027 * np.sqrt(np.clip(1 - ((v[:, 2] - .165) / .075) ** 2, 0, 1)) - .002 * np.sin(v[:, 2] * 260)); bib = bib * (v[:, 1] < -.01); sock = (1 - smooth(.036, .041, v[:, 2] + .003 * np.sin(v[:, 0] * 300))) * (v[:, 1] < -.025); return fur(v, n, np.maximum(bib, sock))
def tail_c(v, n): t = np.linalg.norm(v - TAIL[-1], axis=1); return fur(v, n, 1 - smooth(.03, .036, t))
def head_c(v, n):
    q = side(v) - H; blaze = 1 - smooth(-.003, .003, q[:, 0] - .0025 - .028 * smooth(.012, -.03, q[:, 2])); w = blaze * (q[:, 1] < -.012) * (q[:, 2] < .022); c = fur(v, n, w)
    inner = (q[:, 2] > .034) * (n[:, 1] < -.35) * np.exp(-(((q[:, 0] - .037) / .0115) ** 2 + ((q[:, 2] - .049) / .019) ** 2)); return mix(c, hexrgb('#f09db8'), np.clip(inner * 1.5, 0, .9))
def nose(p): return join(.004, egg(p, H + A([0, -.0555, -.0082]), (.0058, .0036, .0036)), egg(p, H + A([0, -.0558, -.0112]), (.0024, .0026, .003)))
def eyes(p): q = side(p); return ball(q, H + A([.0205, -.0325, .004]), .0118)
def eyes_c(v, n):
    q = side(v) - H - A([.0205, -.0325, .004]); c = paint(v, '#f2bd62'); c = mix(c, hexrgb('#938f8c'), smooth(-.002, .009, q[:, 2])); c = np.where((np.hypot(q[:, 0] / .0026, q[:, 2] / .0064) < 1)[:, None], hexrgb('#35302f'), c); return np.where((np.hypot(v[:, 0] - np.sign(v[:, 0]) * .0205 + .0032, q[:, 2] - .0042) < .0018)[:, None], hexrgb('#ffffff'), c)
def lids(p):
    q = side(p); e = H + A([.0205, -.0325, .004]); s = ball(q, e, .0129); top = -(q[..., 2] - e[2] - .0052 + (q[..., 0] - e[0]) * .16); low = q[..., 2] - e[2] + .0072; return np.minimum(both(.002, s, top), both(.002, s, low))
def whisk(p):
    q = side(p); d = None
    for z, up_ in ((-.0135, .006), (-.0165, .0), (-.0195, -.006)):
        e = rope(q, curve([H + A([.017, -.0525, z]), H + A([.043, -.058, z + up_ * .7 + .002]), H + A([.07, -.052, z + up_ * 1.5 - .002])], 9), np.linspace(.00085, .00035, 9).tolist()); d = e if d is None else np.minimum(d, e)
    return d
m = Model(BONES)
tw = lambda v: {b: (.02 / np.maximum(along(v, a, c)[1], .004)) ** 5 for b, a, c in (('tail1', at('tail1'), at('tail2')), ('tail2', at('tail2'), at('tail3')), ('tail3', at('tail3'), TAIL[-1]))}
m.add(body, (-.12, -.1, -.004), (.12, .16, .26), .0036, 7000, body_c, lambda v: {'root': 1 - smooth(.08, .17, v[:, 2]) + 1e-4, 'chest': smooth(.08, .17, v[:, 2]) * (1 - smooth(.205, .235, v[:, 2])), 'head': smooth(.205, .235, v[:, 2])})
m.add(tail, (-.03, -.13, -.004), (.16, .16, .06), .0032, 2200, tail_c, tw).add(head, (-.09, -.1, .21), (.09, .03, .36), .0024, 8000, head_c, 'head')
m.add(nose, (-.01, -.096, .25), (.01, -.08, .266), .0008, 300, '#e77fa0', 'head').add(eyes, (-.036, -.08, .258), (.036, -.05, .286), .0011, 1400, eyes_c, 'head', group='eyes', shade=False).add(lids, (-.036, -.082, .257), (.036, -.05, .287), .0009, 1400, '#5e5a58', 'head').add(whisk, (-.08, -.097, .235), (.08, -.08, .272), .0006, 1200, '#ffffff', 'head', shade=False)
m.save(os.path.join(os.path.dirname(__file__), '../public/models/cat.glb').replace('\\', '/'), reach=.03)
