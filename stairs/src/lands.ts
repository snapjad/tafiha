// How each country builds: its walls, roofs, windows, plants and the two patterns painted on its steps.
// Colours are Tafiha's own (BRAND.md): white, ash, ink, ember red, filter amber and the warm stones between them.
export const T = { ink: '#1b1716', paper: '#ffffff', bg: '#f3f3f4', ember: '#e1261c', deep: '#a8150f', hot: '#ff6a2b', filter: '#e5a548', filterDeep: '#b8741f', soft: '#fbebd0', ash: '#b9b4b0', smoke: '#726c69' };

export type Roof = 'flat' | 'tile' | 'dome' | 'steps' | 'teeth' | 'round' | 'wind';
export type Opening = 'arch' | 'point' | 'rect' | 'gypsum' | 'tri';
export type Plant = 'cypress' | 'palm' | 'olive' | 'bloom';
/** `made`: the surface number in surface.ts; `size`: how big the landmark stands; `turn`: extra turn toward the stairs */
export interface Land { made: number; walls: string[]; roof: Roof; open: Opening; wood: string[]; plants: Plant[]; motif: [number, number]; band?: string; box?: boolean; size: number; turn?: number }

const white = ['#ffffff', '#faf7f3', '#f4f0ea'], cream = ['#fdf4e4', '#fbebd0', '#f8e3c1'], sand = ['#f6d9ab', '#f2cf9a', '#fbe4c0'], red = [T.ember, T.deep], dark = [T.ink, '#5a3b2c'], amber = [T.filterDeep, '#8a4f22'];

export const LANDS: Record<string, Land> = {
  petra: { made: 1, walls: white, roof: 'flat', open: 'arch', wood: [...red, T.ink], plants: ['cypress', 'bloom'], motif: [0, 1], size: 0.68 },
  quds: { made: 1, walls: cream, roof: 'dome', open: 'arch', wood: [T.deep, T.ink], plants: ['olive', 'cypress'], motif: [0, 5], size: 0.94 },
  baalbek: { made: 1, walls: white, roof: 'tile', open: 'arch', wood: [T.ink, T.deep], plants: ['cypress', 'bloom'], motif: [1, 4], size: 0.9 },
  hama: { made: 12, walls: ['#fbf4e8', '#ffffff'], roof: 'flat', open: 'point', wood: amber, plants: ['olive', 'bloom'], motif: [2, 5], box: true, size: 0.93 },
  samarra: { made: 2, walls: ['#f0c48c', '#ebba7d'], roof: 'flat', open: 'point', wood: amber, plants: ['palm'], motif: [2, 6], box: true, size: 0.95, turn: 0.3 },
  kuwait: { made: 9, walls: [...cream, '#ffffff'], roof: 'round', open: 'rect', wood: [T.ink, '#8a4f22'], plants: ['palm'], motif: [3, 6], size: 0.82 },
  riyadh: { made: 9, walls: sand, roof: 'steps', open: 'tri', wood: ['#8a4f22', T.deep], plants: ['palm'], motif: [3, 1], size: 0.86 },
  bahrain: { made: 9, walls: white, roof: 'wind', open: 'arch', wood: [T.deep, '#8a4f22'], plants: ['palm'], motif: [3, 4], size: 0.84 },
  doha: { made: 9, walls: cream, roof: 'teeth', open: 'arch', wood: ['#8a4f22', T.ink], plants: ['palm'], motif: [6, 3], size: 0.92 },
  dubai: { made: 9, walls: [...sand, '#fbebd0'], roof: 'wind', open: 'arch', wood: amber, plants: ['palm'], motif: [3, 5], size: 0.8 },
  nizwa: { made: 9, walls: [...sand, '#ffffff'], roof: 'round', open: 'arch', wood: ['#8a4f22', T.ink], plants: ['palm'], motif: [6, 1], size: 0.92 },
  sanaa: { made: 2, walls: ['#bd7050', '#c97e5b', '#b0664a'], roof: 'flat', open: 'gypsum', wood: [T.ink, '#5a3b2c'], plants: ['olive'], motif: [7, 0], band: '#ffffff', size: 0.92 },
  djibouti: { made: 9, walls: white, roof: 'teeth', open: 'arch', wood: red, plants: ['palm', 'bloom'], motif: [4, 6], band: T.ember, size: 0.95 },
  mogadishu: { made: 9, walls: white, roof: 'teeth', open: 'point', wood: [T.deep, '#8a4f22'], plants: ['palm'], motif: [6, 4], size: 0.95 },
  moroni: { made: 9, walls: white, roof: 'flat', open: 'arch', wood: ['#8a4f22', T.deep], plants: ['palm', 'bloom'], motif: [4, 1], size: 0.94 },
  meroe: { made: 9, walls: [...cream, '#f2cf9a'], roof: 'dome', open: 'rect', wood: red, plants: ['palm'], motif: [7, 1], band: T.ember, size: 0.92 },
  giza: { made: 9, walls: sand, roof: 'dome', open: 'point', wood: amber, plants: ['palm'], motif: [7, 6], box: true, size: 0.86 },
  leptis: { made: 9, walls: white, roof: 'dome', open: 'arch', wood: [T.ink, T.deep], plants: ['olive', 'palm'], motif: [1, 5], size: 0.98 },
  eljem: { made: 9, walls: white, roof: 'dome', open: 'arch', wood: red, plants: ['bloom', 'olive'], motif: [2, 4], size: 0.9 },
  algiers: { made: 9, walls: white, roof: 'flat', open: 'arch', wood: [T.ink, '#8a4f22'], plants: ['bloom', 'cypress'], motif: [2, 0], box: true, size: 0.88 },
  fes: { made: 9, walls: ['#d8755c', '#dd8368', '#cf6a52'], roof: 'teeth', open: 'arch', wood: [T.ink, T.filterDeep], plants: ['palm', 'bloom'], motif: [2, 5], size: 0.8 },
  chinguetti: { made: 4, walls: ['#cf9268', '#d9a177', '#c5875d'], roof: 'flat', open: 'rect', wood: ['#5a3b2c', T.ink], plants: ['palm'], motif: [7, 3], size: 0.92 },
};
