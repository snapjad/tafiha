/** where someone is on the stairs: shared between the page and the scene without re-rendering either */
export interface View { target: number; s: number; rest: boolean; intro: boolean; loaded: number; /** draw at all */ run: boolean; /** lungs, 0 to 1, or nothing */ breath: number | null; /** last time something changed */ touched: number }
