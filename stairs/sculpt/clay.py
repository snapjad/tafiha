# Sculpting with distance fields inside Blender: shapes are blended like clay, meshed by OpenVDB, thinned by
# Blender, then given exact normals and soft contact shading from the field itself. Written out as a small GLB.
import json, struct
import bpy, numpy as np, openvdb as vdb

A = np.array
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def join(k, *ds):
    r = ds[0]
    for d in ds[1:]:
        h = np.clip(k - np.abs(r - d), 0, None) / k; r = np.minimum(r, d) - h * h * k * .25
    return r
def cut(k, a, b): return -join(k, -a, b)
def both(k, a, b): return -join(k, -a, -b)
def ball(p, c, r): return np.linalg.norm(p - A(c), axis=-1) - r
def egg(p, c, r):
    q = p - A(c); r = A(r, float); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
def along(p, a, b):
    a, b = A(a, float), A(b, float); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return t, np.linalg.norm(p - a - t[..., None] * d, axis=-1)
def limb(p, a, b, ra, rb): t, d = along(p, a, b); return d - (ra + (rb - ra) * t)
def rope(p, pts, r):
    rs = r if hasattr(r, '__len__') else [r] * len(pts); d = None
    for i in range(len(pts) - 1): e = limb(p, pts[i], pts[i + 1], rs[i], rs[i + 1]); d = e if d is None else np.minimum(d, e)
    return d
def slab(p, c, h, r=0.):
    q = np.abs(p - A(c)) - A(h) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def ring(p, c, R, r, n=(0, 0, 1)):
    n = A(n, float); n /= np.linalg.norm(n); q = p - A(c); h = q @ n; return np.hypot(np.linalg.norm(q - h[..., None] * n, axis=-1) - R, h) - r
def turn(p, c, axis, a):
    c = A(c, float); q = p - c; s, k = np.sin(-a), np.cos(-a); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    o = {'x': (x, k * y - s * z, s * y + k * z), 'y': (k * x + s * z, y, -s * x + k * z), 'z': (k * x - s * y, s * x + k * y, z)}[axis]
    return np.stack(o, -1) + c
def curve(pts, n=24):
    pts = A(pts, float); P = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]]); out = []
    for t in np.linspace(0, len(pts) - 1 - 1e-6, n):
        i = int(t); u = t - i; a, b, c, d = P[i:i + 4]
        out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return A(out)

def field_mesh(f, lo, hi, vox, faces):
    lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / vox).astype(int) + 1
    g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * vox for i in range(3)], indexing='ij'), -1)
    band = vox * 4; d = np.clip(f(g), -band, band).astype(np.float32)
    grid = vdb.FloatGrid(band); grid.copyFromArray(d); v, q = grid.convertToQuads(0.)
    v = v * vox + lo; m = bpy.data.meshes.new('m'); m.from_pydata(v.tolist(), [], q[:, ::-1].tolist()); o = bpy.data.objects.new('o', m); bpy.context.collection.objects.link(o)
    tri = len(q) * 2; mod = o.modifiers.new('d', 'DECIMATE'); mod.ratio = min(1, faces / tri); mod.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    v = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', v); t = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', t)
    v, t = v.reshape(-1, 3), t.reshape(-1, 3); bpy.data.objects.remove(o)
    for _ in range(2): v = v - slope(f, v, vox * .5) * f(v)[:, None] * .9
    N = slope(f, v, vox * .6); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); flip = (fn * N[t].mean(1)).sum(-1) < 0
    if flip.mean() > .5: t = t[:, ::-1]
    return v, N, t
def slope(f, v, e):
    g = np.stack([f(v + e * A(d)) - f(v - e * A(d)) for d in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], -1); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
def contact(f, v, n, reach=.09, power=1.):
    o = 0.; w = 1.
    for i in range(1, 6): h = reach * i / 5; o = o + w * np.clip(h - f(v + n * h), 0, None) / reach; w *= .72
    return np.clip(1 - power * o * .62, .28, 1)

def hexrgb(h): h = h.lstrip('#'); return A([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
def linear(c): c = np.clip(c, 0, 1); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def paint(v, h): return np.broadcast_to(hexrgb(h), v.shape).copy()
def mix(a, b, t): return a + (b - a) * np.asarray(t)[..., None]

class Model:
    """parts of one figure; `bones` = {name: (parent, position)}"""
    def __init__(s, bones=None): s.parts, s.bones, s.fields = [], bones or {}, []
    def add(s, f, lo, hi, vox, faces, colour, weights=None, group='body', shade=True):
        v, n, t = field_mesh(f, lo, hi, vox, faces); s.fields.append((f, A(lo) - .1, A(hi) + .1)); s.parts.append(dict(v=v, n=n, t=t, c=colour, w=weights, g=group, shade=shade)); return s
    def whole(s, p):
        d = np.full(p.shape[:-1], 1.)
        for f, lo, hi in s.fields:
            m = ((p > lo) & (p < hi)).all(-1)
            if m.any(): d[m] = np.minimum(d[m], f(p[m]))
        return d
    def save(s, path, reach=.09, power=1., warp=None):
        names = list(s.bones); groups = {}
        for q in s.parts:
            c = q['c'](q['v'], q['n']) if callable(q['c']) else paint(q['v'], q['c'])
            if q['shade']: a = contact(s.whole, q['v'], q['n'], reach, power); c = mix(c * .55 + hexrgb('#4a1c12') * .1, c, a)
            J = np.zeros((len(q['v']), 4), np.uint16); W = np.zeros((len(q['v']), 4), np.float32); W[:, 0] = 1
            if names:
                w = q['w']; w = {w: 1.} if isinstance(w, str) else w(q['v']) if callable(w) else w; M = np.zeros((len(q['v']), len(names)))
                for k, x in w.items(): M[:, names.index(k)] = x
                J = np.argsort(-M, 1)[:, :4].astype(np.uint16); W = np.take_along_axis(M, J.astype(int), 1).astype(np.float32); W /= W.sum(1, keepdims=True)
            groups.setdefault(q['g'], []).append((warp(q['v'], q) if warp else q['v'], q['n'], q['t'], linear(c), J, W))
        meshes = {}
        for g, ps in groups.items():
            off = np.cumsum([0] + [len(p[0]) for p in ps]); meshes[g] = dict(v=np.vstack([p[0] for p in ps]), n=np.vstack([p[1] for p in ps]), t=np.vstack([p[2] + o for p, o in zip(ps, off)]), c=np.vstack([p[3] for p in ps]), J=np.vstack([p[4] for p in ps]), W=np.vstack([p[5] for p in ps]))
        write(path, meshes, s.bones)

def up(v): return np.stack([v[:, 0], v[:, 2], -v[:, 1]], -1)  # Blender's z-up to the web's y-up
def write(path, meshes, bones=None):
    blob, views, acc = bytearray(), [], []
    def put(a, comp, kind, target=None, box=False, norm=False):
        while len(blob) % 4: blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes, **({'target': target} if target else {})}); blob.extend(a.tobytes())
        acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a) if a.ndim > 1 or kind != 'SCALAR' else a.size, 'type': kind, **({'normalized': True} if norm else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if box else {})}); return len(acc) - 1
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [{'name': 'clay', 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .8}}]}
    names = list(bones or {})
    for b in names:
        par, pos = bones[b]; o = A(bones[par][1]) if par else A([0, 0, 0]); J['nodes'].append({'name': b, 'translation': up((A(pos, float) - o)[None])[0].tolist()})
    for i, b in enumerate(names):
        par = bones[b][0]
        if par: J['nodes'][names.index(par)].setdefault('children', []).append(i)
        else: J['scenes'][0]['nodes'].append(i)
    if names:
        ib = np.zeros((len(names), 16), np.float32)
        for i, b in enumerate(names): ib[i, [0, 5, 10, 15]] = 1; ib[i, 12:15] = -up(A(bones[b][1], float)[None])[0]
        J['skins'] = [{'joints': list(range(len(names))), 'inverseBindMatrices': put(ib, 5126, 'MAT4')}]
    tot = 0
    for g, m in meshes.items():
        a = {'POSITION': put(up(m['v']).astype(np.float32), 5126, 'VEC3', 34962, True), 'NORMAL': put(np.pad(np.round(up(m['n']) * 127).astype(np.int8), ((0, 0), (0, 1))), 5120, 'VEC3', 34962, norm=True), 'COLOR_0': put(np.pad(np.round(m['c'] * 65535).astype(np.uint16), ((0, 0), (0, 1)), constant_values=65535), 5123, 'VEC4', 34962, norm=True)}
        views[acc[a['NORMAL']]['bufferView']]['byteStride'] = 4
        if names: a['JOINTS_0'] = put(m['J'].astype(np.uint8), 5121, 'VEC4', 34962); w = np.round(m['W'] * 255).astype(np.uint8); a['WEIGHTS_0'] = put(w, 5121, 'VEC4', 34962, norm=True)
        big = len(m['v']) > 65535; tot += len(m['t'])
        J['meshes'].append({'name': g, 'primitives': [{'attributes': a, 'indices': put(m['t'].astype(np.uint32 if big else np.uint16).reshape(-1), 5125 if big else 5123, 'SCALAR', 34963), 'material': 0}]})
        J['nodes'].append({'name': g, 'mesh': len(J['meshes']) - 1, **({'skin': 0} if names else {})}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    J.update(bufferViews=views, accessors=acc, buffers=[{'byteLength': len(blob)}])
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    while len(blob) % 4: blob.append(0)
    with open(path, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
    print('SAVED', path.split('/')[-1], tot, 'triangles', round((28 + len(j) + len(blob)) / 1024), 'KB')
