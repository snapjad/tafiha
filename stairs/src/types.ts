export interface Station { id: string; day: number; country: string; name: string }
export type Sky = 'day' | 'dusk' | 'night';
/** what the page tells the scene; see js/home-stairs.js */
export interface Options {
  stations: Station[];
  /** full days behind the walker, 0 to 365 */ days: number;
  /** the number on the round sign, or nothing before the quit day */ badge: string;
  /** today is logged as smoke-free */ clean: boolean;
  /** steps that stay bare: days with a slip */ bare: number[];
  sky: Sky; still: boolean; rtl: boolean;
  /** where the models are */ base: string;
  /** where the walk to today starts, and how long it takes */ from: number; seconds: number;
  /** how far the middle of the view moves, in parts of the width and height, because something covers the rest */ shift: [number, number];
  /** 0 = everything, 1 = fewer pixels, 2 = no shadows */ level: number;
}
export interface Events { onStep(step: number): void; onArrive(): void; onReady(): void; onLevel(level: number): void; onWeak(): void }
