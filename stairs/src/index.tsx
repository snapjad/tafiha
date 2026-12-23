// The staircase as one part the app can put anywhere: js/stairs.js is built from here (npm run build).
import { createRoot } from 'react-dom/client';
import { patterns } from './paint';
import { LANDS } from './lands';
import { Street } from './Street';
import type { Events, Options } from './types';
import type { View } from './view';

const quiet: Events = { onStep() {}, onArrive() {}, onReady() {}, onLevel() {}, onWeak() {} };

export function mountStairs(el: HTMLElement, options: Options, events: Partial<Events> = {}) {
  let o = options;
  const on = { ...quiet, ...events }, walk = !o.still && o.from < o.days, root = createRoot(el);
  const view = { current: { target: walk ? o.from : o.days, s: walk ? o.from : o.days, rest: false, intro: walk, loaded: 0, run: true, breath: null, touched: performance.now() } as View }, v = view.current;
  const draw = () => root.render(<Street {...o} {...on} view={view} />), wake = () => { v.touched = performance.now(); };
  draw();
  return {
    set(part: Partial<Options>) { const moved = part.days !== undefined && part.days !== o.days, home = Math.round(v.target) === o.days; o = { ...o, ...part }; if (moved && home) v.target = o.days; wake(); draw(); },
    /** walk to a step; true when that ended the opening walk */
    go(step: number) { const was = v.intro; v.intro = false; v.target = Math.max(0, Math.min(365, step)); wake(); return was; },
    at: () => v.target,
    sit(down: boolean) { v.rest = down; if (!down) v.breath = null; wake(); },
    breathe(air: number) { v.breath = air; },
    run(yes: boolean) { if (yes && !v.run) wake(); v.run = yes; },
    destroy() { root.unmount(); },
  };
}

/** the craft on this country's steps, as a picture for the page itself */
export const craft = (id: string, n: 0 | 1 = 0) => (patterns()[LANDS[id].motif[n]].image as HTMLCanvasElement).toDataURL('image/png');
