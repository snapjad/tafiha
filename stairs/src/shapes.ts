// The small parts houses are put together from. Every part is one unit big; the lists in build.ts scale it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Opening } from './lands';
import { dice } from './path';

type Way = THREE.Shape | THREE.Path;
const draw = <T extends Way>(s: T, kind: Opening | 'half', w: number, top: number, low = 0): T => {
  const h = w / 2;
  s.moveTo(-h, low); s.lineTo(h, low);
  if (kind === 'arch') { s.lineTo(h, top - h * 0.8); s.absellipse(0, top - h * 0.8, h, h * 0.8, 0, Math.PI, false); }
  else if (kind === 'point') { s.lineTo(h, top - w * 0.72); s.quadraticCurveTo(h, top - w * 0.24, 0, top); s.quadraticCurveTo(-h, top - w * 0.24, -h, top - w * 0.72); }
  else if (kind === 'half') s.absellipse(0, low, h, top - low, 0, Math.PI, false);
  else if (kind === 'tri') s.lineTo(0, top);
  else { s.lineTo(h, top); s.lineTo(-h, top); }
  s.lineTo(-h, low);
  return s;
};
/** a raised surround with the hole left open */
export const frame = (kind: Opening | 'half', sill = 0.1) => { const s = draw(new THREE.Shape(), kind, 1, 1); s.holes.push(draw(new THREE.Path(), kind, 0.74, 0.88, sill)); return new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 5 }); };
export const pane = (kind: Opening | 'half') => new THREE.ShapeGeometry(draw(new THREE.Shape(), kind, 0.8, 0.92, 0.02), 5);

const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number) => {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position.count;
  return g.setAttribute('color', new THREE.Float32BufferAttribute(Array(n * 3).fill(c), 3));
};
/** a carved wooden bay hanging over the street (مشربية): posts and rails around fine lattice */
export const bay = () => {
  const out = [box(0.9, 0.98, 0.4, 0, 0.55, 0.2, 0.42), box(1.12, 0.07, 0.54, 0, 1.08, 0.25, 1), box(1, 0.07, 0.48, 0, 0.05, 0.24, 1), box(1, 0.05, 0.46, 0, 0.42, 0.23, 1), box(1, 0.05, 0.46, 0, 0.82, 0.23, 0.95)];
  for (const x of [-0.48, -0.16, 0.16, 0.48]) out.push(box(0.05, 1.04, 0.05, x, 0.56, 0.43, 1));
  for (let i = 0; i < 8; i++) out.push(box(0.022, 0.4, 0.02, -0.42 + i * 0.12, 0.62, 0.41, 0.8));
  for (const x of [-0.34, 0.34]) out.push(box(0.08, 0.16, 0.34, x, -0.06, 0.16, 0.8));
  return mergeGeometries(out)!;
};
/** a hipped roof of red tiles, with eaves */
export const hip = () => {
  const p = [-0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5], a = [0, 1, 0.2], b = [0, 1, -0.2], v = (i: number) => p.slice(i * 3, i * 3 + 3);
  const f = [[v(0), v(1), a], [v(1), v(2), b], [v(1), b, a], [v(2), v(3), b], [v(3), v(0), a], [v(3), a, b]].flat(2);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); return g;
};
export const dome = () => { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const q = (i / 12) * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(q) * (1 + 0.05 * Math.sin(q * 2))), Math.sin(q) * 1.04)); } return new THREE.LatheGeometry(pts, 20); };
/** parapet teeth: a rounded one and a stepped one */
export const tooth = () => { const s = new THREE.Shape(); s.moveTo(-0.4, 0); s.lineTo(0.4, 0); s.lineTo(0.4, 0.62); s.quadraticCurveTo(0.36, 0.86, 0, 1); s.quadraticCurveTo(-0.36, 0.86, -0.4, 0.62); return new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -0.2); };
export const stair = () => { const s = new THREE.Shape(); for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 0.34], [0.32, 0.34], [0.32, 0.67], [0.15, 0.67], [0.15, 1], [-0.15, 1], [-0.15, 0.67], [-0.32, 0.67], [-0.32, 0.34], [-0.5, 0.34]]) s.lineTo(x, y); return new THREE.ExtrudeGeometry(s, { depth: 0.36, bevelEnabled: false }).translate(0, 0, -0.18); };

/** a date palm, one unit tall to the crown: scaled trunk, arching fronds with drooping leaflets, amber dates */
export const palm = () => {
  const r = dice(31), pos: number[] = [], col: number[] = [], tri = (c: number[], ...v: number[][]) => { for (const q of v) { pos.push(...q); col.push(...c); } };
  const lean = (h: number) => 0.05 * h * h, ring = (h: number, w: number, i: number) => [lean(h) + Math.cos((i / 7) * Math.PI * 2) * w, h, Math.sin((i / 7) * Math.PI * 2) * w];
  for (let j = 0; j < 15; j++) { const h0 = j / 15, h1 = (j + 1) / 15, w = 0.032 - h0 * 0.008; for (let i = 0; i < 7; i++) { const s = 0.75 + 0.2 * ((i + j) % 2), lo = [0.24 * s, 0.155 * s, 0.1 * s]; tri(lo, ring(h0, w * 0.86, i), ring(h1, w * 1.2, i + 1), ring(h0, w * 0.86, i + 1)); tri(lo, ring(h0, w * 0.86, i), ring(h1, w * 1.2, i), ring(h1, w * 1.2, i + 1)); } }
  const v = new THREE.Vector3(), out = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  for (let f = 0; f < 26; f++) {
    const q = f * 2.39996, rise = 1.25 - (f / 26) * 1.75 + (r() - 0.5) * 0.15, len = 0.4 + r() * 0.07, shade = 0.62 + 0.5 * (1 - f / 26) + (r() - 0.5) * 0.12;
    out.set(Math.cos(q), 0, Math.sin(q)); side.crossVectors(up, out); v.set(lean(1), 0.985, 0);
    const pts = [v.clone()], way: THREE.Vector3[] = [];
    for (let j = 0; j < 12; j++) { const a = rise - (j / 12) ** 1.4 * 1.75, d = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)); way.push(d); v.addScaledVector(d, len / 12); pts.push(v.clone()); }
    for (let j = 1; j < 12; j++) for (const m of [-1, 1]) {
      const wide = 0.115 * Math.sin(Math.PI * (0.12 + 0.82 * (j / 12))) + 0.012, tip = pts[j].clone().addScaledVector(side, m * wide).addScaledVector(way[j], 0.05).addScaledVector(up, -wide * 0.42), k = shade * (0.85 + 0.2 * r());
      tri([0.17 * k, 0.175 * k, 0.062 * k], pts[j].toArray(), pts[j + 1].toArray(), tip.toArray());
    }
  }
  for (let i = 0; i < 4; i++) { const q = i * 1.6 + 0.4, x = lean(1) + Math.cos(q) * 0.075, z = Math.sin(q) * 0.075; for (let j = 0; j < 9; j++) { const a = r() * 6.3, y = 0.95 - r() * 0.1, w = 0.02; tri([0.62, 0.25, 0.04], [x + Math.cos(a) * w, y, z + Math.sin(a) * w], [x + Math.cos(a + 2) * w, y - 0.02, z + Math.sin(a + 2) * w], [x, y - 0.035, z]); } }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 15 * 14 * 3; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, Math.abs(n.getY(i)) * 0.5 + 0.7, n.getZ(i) * 0.3);
  return g;
};
