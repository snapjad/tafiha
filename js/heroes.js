// طفّيها — the hero for vape and argileh users: Blender renders in layers, brought to life here.
//   vape:    a puff lights the LED, then a thick cloud of vapour rolls out of the mouthpiece.
//   argileh: a draw makes the coals blaze and the water bubble; the smoke comes out of the hose,
//            and a thin thread rises from the bowl the rest of the time.
// Where the smoke starts and where the bubbles sit come from the renders (hero-layout.js).
import { HERO } from './hero-layout.js';

const SMOKE_H = 1.9;   // #smoke height ÷ stage height (app.css)
const FLOAT_S = 7;     // seconds per float cycle, as the cigarette

// how the smoke simulation behaves for each (vapour is denser, slower and lingers)
export const SMOKE_PRESETS = {
  vape: { tint: [0.6, 0.64, 0.7], opacity: 0.92, dyeDiss: 0.32, velDiss: 0.7, buoyancy: 12, curl: 9 },
  argileh: { tint: [0.56, 0.58, 0.62], opacity: 0.88, dyeDiss: 0.38, velDiss: 0.45, buoyancy: 20, curl: 12 },
};

const ease = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
// 0 → 1 over [a, a+fadeIn], held, then 1 → 0 over [b-fadeOut, b]
const window_ = (p, a, b, fadeIn, fadeOut) => ease(clamp01((p - a) / fadeIn)) * ease(clamp01((b - p) / fadeOut));

export function createAltHero(stage) {
  const el = {
    vape: stage.querySelector('.alt-vape'),
    argileh: stage.querySelector('.alt-argileh'),
  };
  const lit = {
    vape: el.vape?.querySelector('.on'),
    argileh: el.argileh?.querySelector('.on'),
  };
  const shadow = stage.querySelector('.shadow');
  const bub = el.argileh?.querySelector('.bubbles');
  const B = HERO.argileh?.bubbles;
  if (bub && B) {
    Object.assign(bub.style, {
      left: `${B.x * 100}%`, top: `${B.y * 100}%`, width: `${B.w * 100}%`, height: `${B.h * 100}%`,
      backgroundSize: `${B.cols * 100}% ${B.rows * 100}%`,
    });
  }

  let t = 0;
  let clock = 0;
  let bubT = 0;

  // an image point (fractions of the render) → smoke-canvas coordinates (0..1, y up)
  const toSmoke = ([fx, fy], dy, H) => [fx, 1 - (fy * H + dy + (SMOKE_H - 1) * H) / (SMOKE_H * H)];

  function float(kind, dt, H) {
    clock += dt;
    const f = 0.5 - 0.5 * Math.cos((2 * Math.PI * clock) / FLOAT_S);
    const dy = -(kind === 'argileh' ? 0.012 : 0.03) * H * f;
    el[kind].style.transform = `translateY(${dy.toFixed(2)}px)`;
    if (shadow) {
      shadow.style.transform = `scale(${(1 - 0.14 * f).toFixed(3)})`;
      shadow.style.opacity = (1 - 0.3 * f).toFixed(3);
    }
    return dy;
  }

  function vape(dt, H, k) {
    const P = 6.4;
    const p = t % P;
    const dy = float('vape', dt, H);
    // the draw: the LED comes on (with the small flutter of a real coil), then the exhale
    const draw = window_(p, 0.7, 3.0, 0.25, 0.18);
    const flutter = 0.86 + 0.14 * Math.sin(t * 37) * Math.sin(t * 13 + 0.7);
    if (lit.vape) lit.vape.style.opacity = (draw * flutter).toFixed(3);
    const em = [];
    const [x, y] = toSmoke(HERO.vape.mouth, dy, H);
    if (draw > 0.2) {
      // a few wisps escape while drawing
      em.push({ x, y, radius: 0.00004, amount: 0.02 * draw * k, vx: (Math.random() - 0.5) * 10 * k, vy: 8 * k });
    }
    if (p > 3.0 && p < 5.0) {
      // the cloud: thick at first, thinning out, rolling up and back over the vape
      const e = Math.exp(-(p - 3.0) / 0.45);
      const spread = 1 + (p - 3.0) * 1.6;
      em.push({
        x, y, radius: 0.00012 * spread,
        amount: 0.42 * e * k,
        vx: (-26 + (Math.random() - 0.5) * 40) * e * k,
        vy: (34 + Math.random() * 18) * e * k,
      });
    }
    return em;
  }

  function argileh(dt, H, k) {
    const P = 7.2;
    const p = t % P;
    const dy = float('argileh', dt, H);
    const A = HERO.argileh;
    // the draw: coals blaze, the water bubbles
    const draw = window_(p, 0.6, 3.4, 0.35, 0.4);
    const flicker = 0.9 + 0.1 * Math.sin(t * 23) * Math.sin(t * 7 + 1.1);
    if (lit.argileh) lit.argileh.style.opacity = (draw * flicker).toFixed(3);
    if (bub && B) {
      const bubbling = window_(p, 0.75, 3.35, 0.15, 0.25);
      bub.style.opacity = bubbling.toFixed(3);
      if (bubbling > 0) {
        bubT += dt;
        const i = Math.floor(bubT * 24) % B.frames;
        const col = i % B.cols;
        const row = Math.floor(i / B.cols);
        bub.style.backgroundPosition = `${B.cols > 1 ? (col / (B.cols - 1)) * 100 : 0}% ${B.rows > 1 ? (row / (B.rows - 1)) * 100 : 0}%`;
      }
    }
    const em = [];
    // a thin thread from the bowl, pulled down while drawing
    const [bx, by] = toSmoke(A.bowl, dy, H);
    const idle = 1 - draw;
    if (idle > 0.05) {
      em.push({ x: bx, y: by, radius: 0.00003, amount: 0.035 * idle * k, vx: (Math.sin(t * 1.7) * 4 + (Math.random() - 0.5) * 8) * k, vy: 10 * idle * k });
    }
    // the exhale from the hose's mouthpiece
    if (p > 3.4 && p < 5.8) {
      const [mx, my] = toSmoke(A.mouth, dy, H);
      const e = Math.exp(-(p - 3.4) / 0.6);
      em.push({
        x: mx, y: my, radius: 0.00007 * (1 + (p - 3.4) * 1.2),
        amount: 0.22 * e * k,
        vx: (-10 + (Math.random() - 0.5) * 24) * e * k,
        vy: (30 + Math.random() * 14) * e * k,
      });
    }
    return em;
  }

  return {
    // the emitters for this frame, after moving the layers
    frame(kind, dt, H) {
      t += dt;
      const k = dt * 60;
      return kind === 'vape' ? vape(dt, H, k) : argileh(dt, H, k);
    },
    // a still picture when motion is reduced: lit, no smoke
    still(kind) {
      if (lit[kind]) lit[kind].style.opacity = kind === 'argileh' ? '0.6' : '0';
    },
    reset() { t = 0; bubT = 0; },
  };
}
