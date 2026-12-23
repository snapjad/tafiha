// Paint: the patterns on the steps, the signs and the star on every landing, drawn once onto small canvases.
import { CanvasTexture, SRGBColorSpace } from 'three';
import { T } from './lands';

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  draw(el.getContext('2d')!);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const W = 1024, H = 72, { ink, ember, deep, filter, soft } = T;
type G = CanvasRenderingContext2D;
const fill = (g: G, c: string) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
const poly = (g: G, c: string, pts: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.fill(); };
const star = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; for (const a of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44); g.restore(); } };
const stitch = (g: G, art: string[], colours: Record<string, string>) => { const px = H / art.length, w = art[0].length * px; for (let x = 0; x < W; x += w) art.forEach((row, r) => [...row].forEach((ch, c) => { if (colours[ch]) { g.fillStyle = colours[ch]; g.fillRect(x + c * px, r * px, px - 0.8, px - 0.8); } })); };

/** the crafts the steps borrow from: embroidery, inlaid stone, sadu weaving, waves, scallops, stepped pyramids */
export const patterns = () => [
  canvas(W, H, (g) => { fill(g, ember); for (let x = 0; x < W; x += 64) { poly(g, '#fff', [x, H, x + 32, 6, x + 64, H]); poly(g, ink, [x + 16, H, x + 32, 40, x + 48, H]); } }),
  canvas(W, H, (g) => { fill(g, '#fff'); stitch(g, ['....#....#..', '...###..#o#.', '..##o##..#..', '.##ooo##....', '..##o##..#..', '...###..#o#.', '....#....#..', '............'], { '#': ember, o: ink }); }),
  canvas(W, H, (g) => { fill(g, ink); for (let x = 32; x < W; x += 64) { star(g, x, H / 2, 27, filter); star(g, x, H / 2, 14, ink); star(g, x, H / 2, 7, '#fff'); poly(g, ember, [x + 32, 24, x + 40, 36, x + 32, 48, x + 24, 36]); } }),
  canvas(W, H, (g) => { fill(g, deep); g.fillStyle = ink; g.fillRect(0, 0, W, 11); g.fillRect(0, H - 11, W, 11); for (let x = 0; x < W; x += 64) { poly(g, '#fff', [x + 4, 36, x + 32, 14, x + 60, 36, x + 32, 58]); poly(g, ember, [x + 17, 36, x + 32, 24, x + 47, 36, x + 32, 48]); g.fillStyle = filter; for (const y of [3, H - 8]) for (let i = 0; i < 4; i++) g.fillRect(x + i * 16 + 4, y, 8, 5); } }),
  canvas(W, H, (g) => { fill(g, '#fff'); for (let r = 0; r < 2; r++) { g.strokeStyle = r ? ember : filter; g.lineWidth = 15; g.beginPath(); for (let x = -8; x <= W; x += 8) g.lineTo(x, 20 + r * 32 + Math.sin((x / 64) * Math.PI) * 9); g.stroke(); } }),
  canvas(W, H, (g) => { fill(g, '#fff'); for (let x = 0; x < W; x += 64) { g.fillStyle = ink; g.fillRect(x, 0, 32, H); g.fillStyle = filter; g.fillRect(x + 44, 26, 8, 20); g.fillStyle = ember; g.fillRect(x + 12, 26, 8, 20); } }),
  canvas(W, H, (g) => { fill(g, filter); for (let x = 32; x < W + 32; x += 64) for (const [r, c] of [[30, '#fff'], [20, ember], [9, ink]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, H, r, Math.PI, 0); g.fill(); } }),
  canvas(W, H, (g) => { fill(g, soft); for (let x = 0; x < W; x += 64) for (let i = 0; i < 4; i++) { g.fillStyle = [deep, ember, filter, ink][i]; g.fillRect(x + 4 + i * 7, H - 16 - i * 16, 56 - i * 14, 16); } }),
];

/** a sign set in stone: country large, landmark under it, one stroke of filter amber and ember like the logo's cigarette */
export function plate(top: string, under: string, rtl: boolean) {
  return canvas(1024, 420, (g) => {
    g.fillStyle = ink; g.fillRect(0, 0, 1024, 420); g.fillStyle = filter; g.fillRect(0, 392, 620, 28); g.fillStyle = '#fff'; g.fillRect(628, 392, 268, 28); g.fillStyle = ember; g.fillRect(904, 392, 120, 28);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = rtl ? 'rtl' : 'ltr'; g.font = '800 168px Alexandria'; g.fillText(top, 512, 140, 940); g.font = '500 80px "Readex Pro"'; g.fillStyle = soft; g.fillText(under, 512, 300, 940);
  });
}
/** a round marker with a number */
export const disc = (text: string) => canvas(256, 256, (g) => { g.fillStyle = ember; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 146px "Big Shoulders Display"'; g.fillText(text, 128, 138); });
export const medal = () => canvas(512, 512, (g) => {
  g.translate(256, 256); const ring = (r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  ring(250, ink); ring(238, '#fff'); for (let i = 0; i < 16; i++) { g.save(); g.rotate((i * Math.PI) / 8); g.fillStyle = i % 2 ? filter : ember; g.beginPath(); g.moveTo(-26, -150); g.lineTo(0, -228); g.lineTo(26, -150); g.fill(); g.restore(); }
  ring(150, ink); for (const [r, c] of [[196, soft], [158, ember], [104, '#fff'], [62, ink]] as const) for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); g.fillStyle = c; g.fillRect(-r / 2, -r / 2, r, r); g.restore(); }
  ring(18, filter);
});
