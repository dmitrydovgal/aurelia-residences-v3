import { Kit, drape, plate, roundRect } from './kit.js';
import { PLANS, LOFT } from './homes.js';
import { corner, wall, panels, gapLine, downlight, facade, COLUMNS, clear, soft } from './shell.js';
import { partX, pier, entrance, track, wardrobe, vanity, tubGroup, shower, towelRail } from './parts.js';
import { fig, bush, branches, bookStack, vase, tableLamp, floorLamp, art, rug } from './things.js';
import { slingChair, diningTable, chair, bed, headboard, nightstand, bench, tubChair, sideboard } from './furniture.js';
import { plainSofa, pil, roundTable, dome, shelves, terrace } from './classic.js';
import { kitchen } from './rooms.js';
import { arcLamp } from './penthouse.js';

/*
 * Floors 5 to 7: one open hall from side to side under a raw ceiling. The bathroom is a box of blackened steel standing in it, the bed hides behind a
 * free-standing slab of concrete. Poured floor, old brick, cognac leather.
 */
const PI = Math.PI, C = 3.02, { box: X, slab: S, door } = LOFT;
const SWAP = { floor: 'screed', panel: 'steelpanel', walnut: 'oak', marble: 'nero', marblewall: 'nerowall', brass: 'black', linen: 'linendark', stone: 'oak', mist: 'leather' };

function shell(k) {
  const L = corner(-1, 0.03), R = corner(1, 0.03).reverse(), P = [[-9.97, 0], ...L, ...R, [9.97, 0]];
  k.in('living', () => k.flat('screed', P, 0, { cell: 0.036 }));
  k.in('bath', () => k.flat('porcelain', [[X.x0 + 0.06, 0], [X.x0 + 0.06, X.z1 - 0.06], [X.x1 - 0.06, X.z1 - 0.06], [X.x1 - 0.06, 0]], 0.004, { cell: 0.036 }));
  // raw ceiling with the ducts and rails one sees in such places
  k.in('living', () => {
    k.flat('slab', P, C, { up: false, cell: 0.052, holes: [] }); const d = k.g('steel'), r = 0.13, y = C - 0.20; d.tube([[-9.3, y, 4.35], [0.1, y, 4.35]], r, 26); for (let i = 0; i < 7; i++) d.tube([[-9.0 + i * 1.45, y, 4.35], [-8.96 + i * 1.45, y, 4.35]], r + 0.008, 26); for (const x of [-7.5, -4.6, -1.7]) { d.tube([[x, y, 4.35], [x, y, 4.68]], 0.07, 18); k.g('black').tube([[x, y, 4.66], [x, y, 4.70]], 0.082, 18); }
    for (const x of [-8.4, -5.2, -2.1]) k.g('black').box(x - 0.012, y + r - 0.01, 4.33, x + 0.012, C, 4.37);
    track(k, -8.8, 6.0, -2.4, 6.0, C, 5, 170, { aim: (x) => [0.05 * Math.sin(x), -0.93, 0.36] }); track(k, -8.8, 1.55, -0.6, 1.55, C, 5, 150, { aim: () => [0, -0.72, -0.69] });
  });
  k.in('dining', () => track(k, 0.0, 6.0, 4.0, 6.0, C, 3, 170, { aim: (x) => (x > 1 && x < 3 ? [0, -0.52, -0.85] : [0, -0.9, 0.42]) }));
  k.in('bedroom', () => { track(k, 5.7, 1.35, 9.4, 1.35, C, 3, 130, { aim: () => [0, -0.85, -0.52] }); track(k, 5.6, 5.3, 5.6, 10.2, C, 3, 90, { aim: () => [0.35, -0.93, 0], tone: soft }); });

  /* brick along the whole back */
  k.in('living', () => { wall(k, 'brick', -9.97, 0, X.x0, 0, 0, C, [{ a: door - 0.55 + 9.97, b: door + 0.55 + 9.97, h: 2.46 }], { cell: 0.036 }); entrance(k, door, 0); k.g('paint').color(0.3, 0.17, 0.12).box(-9.97, 0, 0.0, -9.90, C, 0.32); gapLine(k, -3.4, 0, door - 0.56, 0); gapLine(k, door + 0.56, 0, X.x0, 0); });
  k.in('bedroom', () => { wall(k, 'brick', X.x1, 0, 9.97, 0, 0, C, [], { cell: 0.036 }); pier(k, 'right', 0, 2.46, C); pier(k, 'right', 4.22, 4.73, C); pier(k, 'front', 4.42, 4.70, C); });

  /* lines of light: along the brick, along the slab, and out of sight on the kitchen cupboards, up against the ceiling */
  const line = (room, x0, z0, x1, z1, power, n) => k.in(room, () => { const along = x1 > x0, w = 0.02, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = (along ? x1 - x0 : z1 - z0) / 2; k.g('black').box(x0 - (along ? 0 : w), C - 0.045, z0 - (along ? w : 0), x1 + (along ? 0 : w), C - 0.0005, z1 + (along ? w : 0), { seg: 0.4 }); k.g('glow').color(1, 1, 1, 0.8).box(x0 - (along ? 0 : w - 0.004), C - 0.047, z0 - (along ? w - 0.004 : 0), x1 + (along ? 0 : w - 0.004), C - 0.0452, z1 + (along ? w - 0.004 : 0), { skip: 'Y' }); for (let i = 0; i < n; i++) { const t = (i * 2 + 1) / n - 1; k.rectLight([cx + (along ? t * L : 0), C - 0.049, cz + (along ? 0 : t * L)], along ? [L / n, 0, 0] : [0, 0, L / n], along ? [0, 0, 0.016] : [-0.016, 0, 0], soft(power)); } });
  line('living', -3.4, 0.62, 0.4, 0.62, 62, 4); line('dining', S.x0 - 0.42, S.z0, S.x0 - 0.42, S.z1, 52, 4); line('bedroom', S.x1 + 0.42, S.z0, S.x1 + 0.42, S.z1, 40, 4);
  k.in('kitchen', () => { for (let i = 0; i < 5; i++) k.rectLight([-8.0 + i, 2.812, 0.30], [-0.48, 0, 0], [0, 0, 0.03], soft(95)); });

  /* the box */
  const T = C - 0.004, rows = [0.012, 0.95, 1.98, T], [b0, b1] = X.door;
  k.in('dining', () => { panels(k, 'Z', X.z1 - 0.022, X.x0, X.x1, [1, 1, 1, 1], rows, { mat: 'steelpanel', seed: 3 }); k.g('gap').box(X.x0 - 0.001, 0, X.z1 - 0.024, X.x1 + 0.001, C, X.z1 - 0.022); });
  k.in('kitchen', () => panels(k, 'x', X.x0 + 0.022, 0, X.z1, [1, 1, 1, 1], rows, { mat: 'steelpanel', seed: 4 }));
  k.in('bedroom', () => { panels(k, 'X', X.x1 - 0.022, 0, b0 - 0.035, [1, 1], rows, { mat: 'steelpanel', seed: 5 }); panels(k, 'X', X.x1 - 0.022, b1 + 0.035, X.z1, [1, 1], rows, { mat: 'steelpanel', seed: 6 }); panels(k, 'X', X.x1 - 0.022, b0 - 0.035, b1 + 0.035, [1], [2.435, T], { mat: 'steelpanel', seed: 7 });
    const g = k.g('oak'), o = { bevel: 0.003, seg: 0.24, bseg: 1 }; g.box(X.x1 - 0.13, 0, b0 - 0.035, X.x1 + 0.012, 2.435, b0, o).box(X.x1 - 0.13, 0, b1, X.x1 + 0.012, 2.435, b1 + 0.035, o).box(X.x1 - 0.13, 2.40, b0, X.x1 + 0.012, 2.435, b1, { ...o, grain: 'z' }); });
  k.in('bath', () => { const x0 = X.x0 + 0.12, x1 = X.x1 - 0.12, z1 = X.z1 - 0.12, y = 2.62, o = { cell: 0.036 }; k.upright('marblewall', x0, 0, x1, 0, 0, y, { s0: 2, ...o }); k.upright('porcelain', x0, z1, x0, 0, 0, y, { s0: 5, ...o }); k.upright('porcelain', x1, z1, x0, z1, 0, y, { s0: 9, ...o }); wall(k, 'porcelain', x1, 0, x1, z1, 0, y, [{ a: b0, b: b1, h: 2.40 }], o);
    k.flat('ceiling', [[x0, 0], [x0, z1], [x1, z1], [x1, 0]], y, { up: false, cell: 0.05 }); for (const [x, z, p] of [[1.15, 0.75, 130], [1.2, 2.9, 130], [3.3, 1.1, 130], [3.5, 3.2, 120]]) downlight(k, x, z, y, p, { tone: clear }); });
  k.block((X.x0 + X.x1) / 2, 0.02, X.x1 - X.x0, 0.04); k.block(X.x0 + 0.06, X.z1 / 2, 0.12, X.z1); k.block((X.x0 + X.x1) / 2, X.z1 - 0.06, X.x1 - X.x0, 0.12); k.block(X.x1 - 0.06, b0 / 2, 0.12, b0); k.block(X.x1 - 0.06, (b1 + X.z1) / 2, 0.12, X.z1 - b1);

  /* the slab behind the bed */
  partX(k, S.x0, S.x1, S.z0, S.z1, C, ['dining', 'slab'], ['bedroom', 'slab'], { ends: 'ab' });

  COLUMNS.forEach(([x, z], i) => k.in(i ? 'bedroom' : 'living', () => { k.at(x, 0, z, () => k.g('concrete').lathe(Array.from({ length: 31 }, (_, j) => ({ r: 0.35, y: j * C / 30 })), 40)); k.block(x, z, 0.62, 0.62); }));
  const y0 = 0.018, y1 = C - 0.004, arc = (side, a0, a1) => Array.from({ length: 13 }, (_, j) => { const a = (a0 + (a1 - a0) * j / 12) * PI / 180; return [side * (6.4 + Math.cos(a) * 3.3), 7.9 + Math.sin(a) * 3.3]; });
  k.in('living', () => { drape(k.g('linendark'), arc(-1, 24, 50), y0, y1, { seed: 3 }); drape(k.g('linendark'), [[-1.05, 11.17], [-1.95, 11.17]], y0, y1, { seed: 2 }); });
  k.in('bedroom', () => { drape(k.g('linendark'), arc(1, 4, 32), y0, y1, { seed: 7 }); drape(k.g('linendark'), [[4.60, 9.42], [4.60, 10.35]], y0, y1, { seed: 5 }); drape(k.g('linendark'), [[4.95, 11.17], [5.85, 11.17]], y0, y1, { seed: 6 }); k.g('black').box(4.585, C - 0.03, 9.32, 4.615, C - 0.001, 11.42); });
  facade(k, { top: C });
}

function hall(k) {
  k.in('living', () => {
    const cx = -5.75, cz = 7.35; k.at(cx, 0.001, cz, () => rug(k, 'rugdark', 4.3, 3.1));
    k.at(cx, 0, cz - 1.72, () => { plainSofa(k, 3.1, { mat: 'leather', seats: 3 }); pil(k, 'linendark', -1.10, 0.47, 0.02, 0.48, 0.20, -0.42, 2); pil(k, 'boucle', 1.12, 0.47, 0.03, 0.44, -0.24, -0.40, 3); pil(k, 'linendark', 0.74, 0.47, 0.05, 0.40, -0.10, -0.44, 4); });
    k.at(cx - 1.55, 0.014, cz + 1.05, () => tubChair(k, 'boucle'), PI - 0.62); k.at(cx + 1.75, 0.014, cz + 1.02, () => slingChair(k), PI + 0.58);
    k.at(cx, 0.015, cz - 0.05, () => { roundTable(k, 0.50, 0.34); k.at(0.10, 0.34, 0.02, () => bookStack(k, 3, 3, 0.32, 0.24), 0.3); k.at(-0.24, 0.34, -0.10, () => vase(k, 'dish', 0.10, 0.04, 'nero')); }); k.at(cx + 0.72, 0.015, cz + 0.42, () => { roundTable(k, 0.30, 0.44); k.at(0, 0.44, 0, () => vase(k, 'drop', 0.08, 0.24, 'stoneware', [0.36, 0.32, 0.28])); });
    k.at(cx - 1.95, 0, cz - 1.75, () => arcLamp(k, 1.5, 2.0), -0.45);
    k.at(-2.65, 0, 0.19, () => shelves(k, 1.36, 2.28, 0.32, 6, 71)); k.at(-0.15, 1.62, 0.002, () => art(k, 1, 0.98, 0.66, { frame: 'black' }));
    k.at(-9.22, 0, 6.35, () => fig(k, { h: 2.25, seed: 104, r0: 0.27, ph: 0.48, stems: 4, leaves: 21, size: 0.37, mat: 'concrete', shape: 1 })); k.block(-9.22, 6.35, 0.56, 0.56); k.at(-8.75, 0, 5.72, () => bush(k, { h: 0.85, seed: 109, r0: 0.19, ph: 0.32, leaves: 46, W: 0.085 })); k.block(-8.75, 5.72, 0.4, 0.4);
    k.at(-0.55, 0, 10.55, () => fig(k, { h: 1.95, seed: 121, r0: 0.23, ph: 0.42, stems: 3, leaves: 18, size: 0.35, mat: 'stoneware', shape: 0 })); k.block(-0.55, 10.55, 0.5, 0.5);
  });
  k.in('dining', () => {
    k.at(1.75, 0, 8.0, () => {
      diningTable(k, 3.0, 1.06); for (const x of [-0.96, 0, 0.96]) { k.at(x, 0, -0.74, () => chair(k, { mat: 'leather', legs: 'black' }), 0.03 * x); k.at(x, 0, 0.74, () => chair(k, { mat: 'leather', legs: 'black' }), PI - 0.03 * x); } k.at(-1.70, 0, 0, () => chair(k, { mat: 'boucle', legs: 'black' }), PI / 2);
      k.at(-0.30, 0.748, 0.02, () => { vase(k, 'jar', 0.125, 0.25, 'stoneware', [0.40, 0.36, 0.32]); branches(k, { y: 0.21, h: 0.72, n: 8, seed: 108, leaves: 16, spread: 0.40 }); }); k.at(0.62, 0.748, -0.04, () => vase(k, 'bowl', 0.17, 0.08, 'nero'));
    });
    for (const x of [0.75, 1.75, 2.75]) dome(k, x, 1.70, 8.0, 0.23, 190, 'black', C);
    k.at(2.75, 1.62, X.z1 + 0.002, () => art(k, 5, 2.30, 1.44, { frame: 'black', t: 0.05 })); k.at(2.75, 0, X.z1 + 0.235, () => { sideboard(k, 2.6, 0.42, 0.56, { doors: 4 }); k.at(0.98, 0.56, 0, () => tableLamp(k, { h: 0.46, r: 0.15, power: 12 })); k.at(-0.90, 0.56, 0.02, () => bookStack(k, 3, 6, 0.30, 0.22)); });
  });
}

function bedroom(k) {
  k.in('bedroom', () => {
    k.at(S.x1 + 0.002, 0, 7.6, () => { headboard(k, 2.5, 1.0, 'linendark'); k.at(0, 0, 0.085, () => bed(k)); for (const s of [-1, 1]) { k.at(s * 1.36, 0, 0.02, () => nightstand(k, 0.48, 0.40, 0.32, 0.18)); dome(k, s * 1.36, 1.28, 0.26, 0.10, 74, 'black', C); } k.at(-1.40, 0.514, 0.20, () => bookStack(k, 2, 4, 0.19, 0.14)); k.at(1.42, 0.514, 0.20, () => vase(k, 'drop', 0.05, 0.16, 'stoneware', [0.5, 0.45, 0.4])); }, PI / 2);
    k.at(6.15, 0.001, 7.6, () => rug(k, 'rugdark', 2.6, 3.4));
    k.at(7.45, 0, 0.012, () => wardrobe(k, 3.6, 6, { mat: 'steelpanel', grip: 'oak', H: 2.52 })); k.at(7.45, 0, 2.35, () => bench(k, 1.5));
    k.at(9.35, 0, 7.2, () => tubChair(k, 'leather'), -PI * 0.62); k.at(9.32, 0, 6.35, () => { roundTable(k, 0.22, 0.46); k.at(0.02, 0.46, 0, () => bookStack(k, 2, 1, 0.22, 0.16)); }); k.at(9.42, 0, 5.4, () => floorLamp(k, { h: 1.5, power: 13 }));
    k.at(9.32, 0, 3.4, () => fig(k, { h: 1.9, seed: 133, r0: 0.23, ph: 0.40, stems: 3, leaves: 17, size: 0.34, mat: 'concrete', shape: 1 })); k.block(9.32, 3.4, 0.5, 0.5);
    { // tall mirror-less rail with a leather apron: a ladder of steel for the clothes of the day
      const b = k.g('black'); for (const z of [3.42, 3.98]) b.tube([[X.x1 + 0.34, 0, z], [X.x1 + 0.05, 1.95, z]], 0.012, 12); for (let i = 0; i < 5; i++) { const y = 0.35 + i * 0.35, x = X.x1 + 0.34 - 0.29 * y / 1.95; b.tube([[x, y, 3.42], [x, y, 3.98]], 0.010, 10); } k.block(X.x1 + 0.2, 3.7, 0.36, 0.6); }
  });
}

function bathroom(k) {
  k.in('bath', () => {
    k.at(3.45, 0, 0, () => vanity(k, 2.2, { bowls: [-0.55, 0.55], mat: 'oakpanel', top: 'nero', m1: 2.16 }));
    k.at(1.22, 0, 3.02, () => tubGroup(k, 1.72, 0.80, 1)); k.at(1.12, 0, 0.012, () => shower(k)); const g = k.g('black'); g.box(1.62, 0, 0, 1.632, 2.12, 0.012).box(1.62, 2.108, 0, 1.632, 2.12, 1.45).box(1.62, 0, 1.438, 1.632, 2.12, 1.45).box(1.62, 0, 0, 1.632, 0.008, 1.45); k.g('gap').box(0.74, 0.0045, 0.30, 1.52, 0.006, 0.36); k.block(1.12, 0.72, 1.02, 1.46);
    k.at(3.3, 0, X.z1 - 0.122, () => towelRail(k, 'linendark'), PI); k.at(2.15, 0, 4.0, () => bush(k, { h: 0.80, seed: 117, r0: 0.17, ph: 0.30, leaves: 40, mat: 'concrete', shape: 1, W: 0.085, keep: [[0, 1, 0.34]] })); k.block(2.15, 4.0, 0.36, 0.36);
  });
}

export function buildLoft() {
  const k = new Kit(1024); k.air = PLANS.loft.glass; k.swap = (m, room) => (room === 'terrace' ? m : SWAP[m] || m);
  shell(k); hall(k); k.at(-7.9, 0, 0, () => kitchen(k, { ceil: C })); bedroom(k); bathroom(k); terrace(k); return k.finish();
}
