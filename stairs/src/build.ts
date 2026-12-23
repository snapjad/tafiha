// Lays out the whole road on both sides of the stairs, each country built its own way. Returns plain lists; the scene
// draws each list in one go, so a street costs the graphics chip about as much as one house.
import type { Station } from './types';
import { LANDS, T, type Land } from './lands';
import { BEFORE, RUN, SPAN, WIDE, dice, type Path } from './path';

export interface Item { p: [number, number, number]; s?: [number, number, number]; r?: number; tilt?: number; c?: string }
const NAMES = ['drums', 'domes', 'trims', 'teeth', 'stairs', 'roofs', 'bays', 'shutters', 'tanks', 'leaves', 'trees', 'palms', 'trunks', 'poles', 'globes', 'pots',
  'arch', 'point', 'rect', 'half', 'tri', 'arch-in', 'point-in', 'rect-in', 'half-in', 'tri-in'] as const;
export type Name = (typeof NAMES)[number];
export interface Town { walls: Record<number, Item[]>; parts: Record<Name, Item[]> }

const LEAF = ['#8b8550', '#9a9360', '#787244'], BLOOM = [T.ember, '#ee4a32', T.deep, T.hot], TILE = ['#cf4630', '#c23c29', '#d9553b'], FAR = 11.5;

export function buildTown(path: Path, stations: Station[], today: number): Town {
  const walls: Town['walls'] = {}, L = Object.fromEntries(NAMES.map((n) => [n, []])) as unknown as Town['parts'];
  const r = dice(2011), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)], span = (a: number, b: number) => a + r() * (b - a);
  const { xAt, groundAt, stops, z } = path, first = z[2] + RUN / 2, end = z[z.length - 16];
  const landAt = (q: number): Land => LANDS[(stations[stops.findIndex((s) => s.back <= q)] ?? stations[stations.length - 1]).id];
  const wall = (kind: number, it: Item) => (walls[kind] ??= []).push(it);
  const near = (side: number, a: number, b: number) => { let m = -99; for (let i = 0; i <= 6; i++) m = Math.max(m, side * xAt(a + ((b - a) * i) / 6)); return m + WIDE / 2; };

  const tuft = (p: [number, number, number], size: number, c: string) => L.leaves.push({ p, s: [size, size * span(0.8, 1.05), size], r: r() * 6, c });
  /** a low bush: a handful of small tufts, some in flower */
  const bush = (x: number, y: number, q: number, size: number) => { const flower = r() < 0.5 ? pick(BLOOM) : null; for (let i = 0; i < 9; i++) { const a = i * 2.4, m = Math.sqrt(i / 9) * size; tuft([x + Math.cos(a) * m, y + 0.1 + (1 - m / size) * size * 0.55, q + Math.sin(a) * m], span(0.13, 0.19), flower && i % 3 ? flower : pick(LEAF)); } };
  const plant = (kind: string, x: number, y: number, q: number) => {
    if (kind === 'palm') { const h = span(3.6, 5.4); L.palms.push({ p: [x, y - 0.05, q], s: [h, h, h], r: r() * 6 }); }
    else if (kind === 'cypress') { const h = span(2.8, 4.4); L.trees.push({ p: [x, y + h / 2 + 0.2, q], s: [0.44, h, 0.44], c: pick(['#4d4c30', '#5a5836', '#444329']) }); L.trunks.push({ p: [x, y + 0.15, q], s: [0.07, 0.5, 0.07] }); }
    else if (kind === 'olive') { const h = span(1, 1.5); L.trunks.push({ p: [x, y + h / 2, q], s: [0.09, h + 0.2, 0.09], tilt: span(-0.15, 0.15) }); for (let i = 0; i < 9; i++) { const a = i * 2.4, m = i ? 0.55 : 0; tuft([x + Math.cos(a) * m * span(0.7, 1.15), y + h + 0.35 + span(-0.2, 0.42), q + Math.sin(a) * m * span(0.7, 1.15)], span(0.42, 0.58), pick(['#8a8860', '#77754f', '#9a9871'])); } }
    else for (let i = 0; i < 7; i++) tuft([x + span(-0.45, 0.45), y + span(0.12, 0.5), q + span(-0.45, 0.45)], span(0.2, 0.32), r() < 0.72 ? pick(BLOOM) : pick(LEAF));
  };

  const hole = (land: Land, px: number, py: number, pz: number, ry: number, size: number, wood: string, tint: string) => {
    const nx = Math.sin(ry), nz = Math.cos(ry), at = (o: number, up = 0, a = 0): [number, number, number] => [px + nx * o + nz * a, py + up, pz + nz * o - nx * a], lit = r() < 0.5 ? 'lit' : 'dark';
    if (land.box && r() < 0.42) { L.bays.push({ p: at(0, 0.06), s: [0.95 * size, 1.05 * size, 0.95], r: ry, c: wood }); return; }
    if (land.open === 'gypsum') {
      L.rect.push({ p: at(0), s: [0.74 * size, 0.84 * size, 1], r: ry, c: '#ffffff' }); L['rect-in'].push({ p: at(0.02), s: [0.74 * size, 0.84 * size, 1], r: ry, c: lit });
      L.half.push({ p: at(0, 0.88 * size), s: [0.74 * size, 0.42 * size, 1], r: ry, c: '#ffffff' }); L['half-in'].push({ p: at(0.02, 0.88 * size), s: [0.74 * size, 0.42 * size, 1], r: ry, c: r() < 0.5 ? 'amber' : 'ember' }); return;
    }
    if (land.open === 'tri') {
      L.rect.push({ p: at(0), s: [0.56 * size, 0.74 * size, 1], r: ry, c: tint }); L['rect-in'].push({ p: at(0.02), s: [0.56 * size, 0.74 * size, 1], r: ry, c: wood });
      for (const a of [-0.3, 0, 0.3]) L['tri-in'].push({ p: at(0.02, 1.02 * size, a * size), s: [0.26 * size, 0.27 * size, 1], r: ry, c: 'dark' }); return;
    }
    const w = 0.72 * size, h = (land.open === 'rect' ? 0.96 : 1.08) * size;
    L[land.open].push({ p: at(0), s: [w, h, 1], r: ry, c: tint }); L[`${land.open}-in` as Name].push({ p: at(0.02), s: [w, h, 1], r: ry, c: lit });
    if (r() < 0.62) for (const q of [-1, 1]) L.shutters.push({ p: at(0.05, 0.4 * size, q * 0.49 * size), s: [0.25 * size, 0.7 * size, 0.05], r: ry, c: wood });
  };

  const house = (side: number, row: number, z0: number, z1: number, land: Land) => {
    const d = z0 - z1, q = (z0 + z1) / 2, w = span(3, 4.6), gap = row ? row * 5.1 + span(-0.2, 0.2) : 0, cx = side * (near(side, z0, z1) + 0.42 + gap + w / 2);
    const top = groundAt(z1 + 0.05) + span(1.9, 3.7) + row * 0.55, base = groundAt(z0 - 0.05) - 4, face = cx - side * (w / 2), turn = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const c = pick(land.walls), wood = pick(land.wood), tint = land.made === 1 || land.made === 12 ? '#ffffff' : land.band ?? pick(['#ffffff', T.soft]);
    wall(land.made, { p: [cx, (top + base) / 2, q], s: [w, top - base, d], c });
    const cap = (h: number, over: number, cc: string) => L.trims.push({ p: [cx, top + h / 2 - 0.05, q], s: [w + over, h, d + over], c: cc });

    if (land.roof === 'tile' && r() < 0.8) { cap(0.12, 0.22, '#ffffff'); L.roofs.push({ p: [cx, top + 0.05, q], s: [w + 0.55, span(1, 1.35), d + 0.45], c: pick(TILE) }); }
    else if (land.roof === 'teeth' || land.roof === 'steps') {
      cap(0.14, 0.1, land.band ?? c); const list = land.roof === 'steps' ? L.stairs : L.teeth, n = land.roof === 'steps' ? 0.46 : 0.38, size: [number, number, number] = land.roof === 'steps' ? [0.42, 0.42, 0.5] : [0.32, 0.36, 0.5];
      for (let i = 0.25; i < w; i += n) list.push({ p: [cx - w / 2 + i, top + 0.06, z0 - 0.1], s: size, c });
      for (let i = 0.3; i < d; i += n) list.push({ p: [face + side * 0.1, top + 0.06, z0 - i], s: size, r: Math.PI / 2, c });
    } else {
      cap(0.16, 0.16, land.band ?? '#ffffff');
      if (land.roof === 'dome' && r() < 0.62) { const m = span(0.75, 1.15), dx = span(-w / 5, w / 5); L.drums.push({ p: [cx + dx, top + 0.24, q], s: [m * 1.04, 0.4, m * 1.04], c }); L.domes.push({ p: [cx + dx, top + 0.42, q], s: [m, m * 0.92, m], c: '#ffffff' }); L.globes.push({ p: [cx + dx, top + 0.42 + m, q], s: [0.06, 0.1, 0.06], c: T.filter }); }
      else if (land.roof === 'wind' && r() < 0.55) {
        const tx = cx + span(-0.6, 0.6), tz = q + d * 0.18, h = span(1.9, 2.6); wall(land.made, { p: [tx, top + h / 2, tz], s: [1.15, h, 1.15], c }); L.trims.push({ p: [tx, top + h, tz], s: [1.3, 0.12, 1.3], c: '#ffffff' });
        for (const a of [-0.28, 0, 0.28]) { L['arch-in'].push({ p: [tx + a, top + h * 0.42, tz + 0.585], s: [0.22, h * 0.52, 1], c: 'dark' }); L['arch-in'].push({ p: [tx - side * 0.585, top + h * 0.42, tz + a], s: [0.22, h * 0.52, 1], r: turn, c: 'dark' }); }
        for (const a of [-0.35, 0.35]) L.poles.push({ p: [tx + a, top + h * 0.3, tz], s: [0.03, 1.7, 0.03], tilt: Math.PI / 2, c: '#8a4f22' });
      } else if (land.roof === 'round' && r() < 0.5 && !row) { const m = span(0.8, 1.05), h = top + span(0.5, 1.1), tx = face + side * m * 0.75; L.drums.push({ p: [tx, (h + base) / 2, z0 - 0.4], s: [m, h - base, m], c }); L.trims.push({ p: [tx, h - 0.35, z0 - 0.4], s: [m * 1.5, 0.08, m * 1.5], c: '#ffffff' }); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; L.teeth.push({ p: [tx + Math.cos(a) * m * 0.86, h, z0 - 0.4 + Math.sin(a) * m * 0.86], s: [0.34, 0.34, 0.5], r: Math.PI / 2 - a, c }); } }
      if (row < 2 && r() < 0.35) L.tanks.push({ p: [cx + span(-w / 3, w / 3), top + 0.52, q - d * 0.2], s: [0.27, 0.8, 0.27] });
    }
    if (land.band) for (let f = 0; f < 4; f++) { const by = top - 0.42 - f * 1.5; L.trims.push({ p: [cx, by, q], s: [w + 0.05, 0.1, d + 0.05], c: land.band }); }

    const cols = Math.floor((w - 0.5) / 1.3);
    for (let f = 0; f < (row ? 2 : 3); f++) for (let i = 0; i < cols; i++) if (r() < 0.84) hole(land, cx + (i - (cols - 1) / 2) * 1.3, top - 1.55 - f * 1.5, z0, 0, 1, wood, tint);
    if (row) return;
    for (let pz = z0 - 0.95; pz > z1 + 0.6; pz -= 1.42) { const ground = groundAt(pz); for (let py = ground + 2.02; py < top - 1.2; py += 1.5) if (r() < 0.85) hole(land, face, py, pz, turn, 1, wood, tint); }
    const dz = q + span(-0.5, 0.5), g = groundAt(dz - 0.45) - 0.02, way = land.open === 'point' ? 'point' : land.open === 'arch' ? 'arch' : 'rect';
    L[way].push({ p: [face, g, dz], s: [1.12, 1.74, 1.3], r: turn, c: tint }); L[`${way}-in`].push({ p: [face - side * 0.03, g, dz], s: [1.12, 1.74, 1], r: turn, c: wood });
    if (land.plants.includes('bloom') && r() < 0.6) { const bz = q + span(-1, 1); for (let b = 0; b < 56; b++) { const u = r(), fall = u * u * 2.5; L.leaves.push({ p: [face - side * span(-0.25, 0.32), top + 0.32 - fall, bz + (r() - 0.5) * (2.7 - fall * 0.75)], s: [1, 1, 1].map(() => span(0.15, 0.26)) as [number, number, number], r: r() * 6, c: r() < 0.76 ? pick(BLOOM) : pick(LEAF) }); } }
    else if (r() < 0.7) { const pz = Math.max(z1 + 0.4, Math.min(z0 - 0.4, dz + pick([-1.05, 1.05]))), gy = groundAt(pz - 0.2) + 0.12, px = face - side * 0.24; L.pots.push({ p: [px, gy + 0.18, pz], s: [0.17, 0.36, 0.17], c: pick(['#c2613c', '#ffffff', T.ink]) }); for (let i = 0; i < 4; i++) tuft([px + span(-0.1, 0.1), gy + 0.45 + span(0, 0.2), pz + span(-0.1, 0.1)], span(0.15, 0.22), pick(i % 2 ? BLOOM : LEAF)); }
  };

  /** open ground in front of a landmark: low terraces close by, tall plants only far to the side */
  const garden = (side: number, z0: number, z1: number, land: Land) => {
    for (let a = z0; a > z1 + 0.05; ) {
      const b = Math.max(z1, a - 2.94), e = near(side, a, b) + 0.2, y = groundAt(b + 0.05) + 0.16, q = (a + b) / 2, sand = land.made === 1 ? '#f3ece1' : '#f1dcb8';
      wall(land.made === 1 ? 1 : 9, { p: [side * (e + FAR / 2), y - 2.4, q], s: [FAR, 4.8, a - b], c: sand }); L.trims.push({ p: [side * (e + 0.12), y + 0.06, q], s: [0.24, 0.24, a - b], c: '#ffffff' });
      for (let i = 0; i < 5; i++) { const o = 0.6 + i * 1.15 + span(-0.2, 0.2), bz = q + span(-1, 1), size = span(0.3, 0.46); if (!(o < 3.6 && stops.some((s) => s.side === side && bz > s.front - 0.5 && bz < s.front + 1.9))) bush(side * (e + o), y, bz, size); }
      for (const o of [2.4, 5]) L.trims.push({ p: [side * (e + o), y + 0.02, q], s: [0.1, 0.1, a - b], c: '#ffffff' });
      for (const kind of land.plants) if (kind !== 'bloom' && r() < 0.75) plant(kind, side * (e + span(7.6, 10.6)), y, q + span(-1, 1));
      a = b;
    }
  };

  stops.forEach((s, i) => {
    const land = LANDS[stations[i].id], e = near(s.side, s.front, s.back) , inner = near(s.side, s.front - 1, s.back + 1) - 1.2, wide = SPAN * 2 + 1.1 + (e - inner), cx = s.side * (inner + wide / 2), d = s.front - s.back;
    wall(1, { p: [cx, s.y - 2.51, s.z], s: [wide, 5, d], c: land.made === 1 ? '#f4efe7' : '#f6e8cf' });
    L.trims.push({ p: [s.side * (inner + wide - 0.12), s.y + 0.1, s.z], s: [0.24, 0.24, d], c: '#ffffff' });
    const far = s.side * (inner + wide + 1.6); wall(land.made === 1 ? 1 : 9, { p: [far, s.y - 2.3, s.z], s: [3.4, 4.8, d], c: land.made === 1 ? '#f3ece1' : '#f1dcb8' });
    for (const kind of land.plants) for (const q of [-0.3, 0.32]) plant(kind, far + span(-0.7, 0.7), s.y + 0.1, s.z + q * d);
  });

  for (const side of [-1, 1]) {
    const mine = stops.filter((s) => s.side === side), behind = (s: Path['stops'][number]) => { const next = mine[mine.indexOf(s) + 1]; return Math.max(s.back - 5.8, next ? next.front + 9 : -1e9); };
    for (const row of [0, 1, 2]) {
      const open = (q: number) => mine.find((s) => q <= s.front + 9 && q > (row ? behind(s) - 2 : s.back) + 0.01);
      let q = first - row * 2 - (side > 0 ? 2 : 0);
      while (q > end) {
        const s = open(q);
        if (s) { if (!row && q > s.front + 0.05) garden(side, q, s.front, landAt(s.front)); if (!row) garden(side, s.back, behind(s), landAt(s.front)); q = Math.min(q - 0.01, behind(s) - (row ? 2 : 0)); continue; }
        const coming = mine.find((m) => m.front + 9 < q && m.front + 9 > q - 8), room = coming ? q - (coming.front + 9) : 99, len = Math.min(room, span(4.4, 7.2));
        if (room < 2.6) { if (!row) garden(side, q, q - room - 0.02, landAt(q)); q -= room + 0.02; continue; }
        house(side, row, q, q - (room - len < 2.4 ? Math.min(room, 7.8) : len) + 0.1, landAt(q - len / 2)); q -= room - len < 2.4 ? Math.min(room, 7.8) : len;
      }
    }
  }

  for (let k = 6, n = 0; k < z.length - 12; k += 8, n++) {
    const side = n % 2 ? 1 : -1, q = z[k]; if (stops.some((s) => q < s.front + (s.side === side ? 10 : 2) && q > s.back - 2) || (k - BEFORE - today < 4 && k - BEFORE - today > -10)) continue; // none in front of the walker and the round sign
    const px = xAt(q) + side * (WIDE / 2 + 0.12), y = groundAt(q);
    L.poles.push({ p: [px, y + 1.35, q], s: [0.035, 2.7, 0.035], c: T.ink }); L.globes.push({ p: [px, y + 2.82, q], s: [0.13, 0.17, 0.13], c: 'lamp' }); L.trims.push({ p: [px, y + 3.02, q], s: [0.24, 0.05, 0.24], c: T.ink });
  }
  return { walls, parts: L };
}

/** the other hills, far away: small stacked houses, already the colour of the air */
export function buildHills(): Item[] {
  const r = dice(7), span = (a: number, b: number) => a + r() * (b - a), tint = ['#ffffff', '#faf6f0', '#f4ece0', '#fbf0de', '#f6f4f2'];
  return Array.from({ length: 900 }, () => {
    const hx = span(-75, 75), depth = span(0, 26), crest = 15 + Math.sin(hx * 0.07 + 1) * 6 + Math.sin(hx * 0.19) * 2.2, hy = crest - (1 - depth / 26) * 20 + span(-0.5, 0.5);
    return { p: [hx, hy - 3, -66 - depth], s: [span(1.4, 3), span(5, 8), 2.4], c: tint[Math.floor(r() * tint.length)] } as Item;
  });
}
export const zoneOf = (stations: Station[], step: number) => stations.find((s) => s.day >= step) ?? stations[stations.length - 1];
export const START = BEFORE;
