// The staircase: one step for each day of the first year. At every station it opens into a landing, and it bends away
// so that the landmark stands in front of whoever is climbing.
export const RISE = 0.24, RUN = 0.98, WIDE = 2.9, LAST = 365, BEFORE = 22, LAND = 6.2, SPAN = 3.45, HALL = 8.2;

export interface Stop { day: number; side: 1 | -1; x: number; y: number; z: number; front: number; back: number }
export interface Path {
  x: Float32Array; y: Float32Array; z: Float32Array; stops: Stop[];
  at(s: number, out: { x: number; y: number; z: number }): void;
  /** the step someone at this depth is on */ sAt(z: number): number;
  xAt(z: number): number; groundAt(z: number): number;
}

export function makePath(days: number[]): Path {
  const n = LAST + BEFORE + 30, stop = new Set(days), z = new Float32Array(n), y = new Float32Array(n), x = new Float32Array(n);
  let depth = BEFORE * RUN;
  for (let k = 0; k < n; k++) { y[k] = (k - BEFORE) * RISE; z[k] = depth; depth -= RUN + (stop.has(k - BEFORE) ? LAND : 0); }
  const mid = days.map((d) => z[d + BEFORE] + RUN / 2 - (RUN + LAND) / 2);
  const bend = days.map((_, i) => { const side = i % 2 ? 1 : -1, room = Math.min(i ? mid[i - 1] - mid[i] : 12, i < days.length - 1 ? mid[i] - mid[i + 1] : 20); return -side * Math.min(1.9, room * 0.085); });
  const xAt = (at: number) => {
    if (at >= mid[0]) return bend[0] + Math.sin((at - mid[0]) * 0.12) * 0.9;
    for (let i = 1; i < mid.length; i++) if (at >= mid[i]) { const t = (mid[i - 1] - at) / (mid[i - 1] - mid[i]); return bend[i - 1] + (bend[i] - bend[i - 1]) * t * t * (3 - 2 * t); }
    return bend[mid.length - 1];
  };
  for (let k = 0; k < n; k++) x[k] = xAt(z[k]);
  const step = (at: number) => { let a = 0, b = n - 1; while (a < b) { const m = (a + b + 1) >> 1; if (z[m] + RUN / 2 >= at) a = m; else b = m - 1; } return a; };
  const stops = days.map((day, i): Stop => {
    const side = i % 2 ? 1 : -1, k = day + BEFORE, front = z[k] + RUN / 2 - 0.02;
    return { day, side, x: xAt(front - HALL / 2) + side * (WIDE / 2 + 0.45 + SPAN), y: y[k], z: front - HALL / 2, front, back: front - HALL };
  });
  return {
    x, y, z, stops, xAt, groundAt: (at) => y[step(at)],
    at(s, out) {
      const f = Math.max(0, Math.min(n - 2, s + BEFORE)), k = Math.floor(f), d = z[k] - z[k + 1], gone = (f - k) * d;
      out.z = z[k] - gone; out.y = y[k] + RISE * Math.min(1, Math.max(0, (gone - d + RUN) / RUN)); out.x = xAt(out.z);
    },
    sAt(q) { const k = Math.max(0, Math.min(n - 2, step(q - RUN / 2))); const j = z[k] < q ? Math.max(0, k - 1) : k; return j - BEFORE + Math.max(0, Math.min(1, (z[j] - q) / (z[j] - z[j + 1]))); },
  };
}

/** always the same street, whoever opens it */
export function dice(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
