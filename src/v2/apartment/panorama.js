import { lerp } from '../engine/geo.js';
import { Kit, drape } from './kit.js';
import { PLANS, PANO } from './homes.js';
import { corner, fillet, wall, gapLine, downlight, cove, facade, ALL_BAYS, COLUMNS, H, LOW, clear, soft, warm } from './shell.js';
import { partX, partZ, pier, entrance, wardrobe } from './parts.js';
import { fig, bush, branches, bookStack, vase, tableLamp, floorLamp, art, rug } from './things.js';
import { diningTable, chair, tubChair, bed, headboard, nightstand, bench, sideboard } from './furniture.js';
import { roundTable, shelves } from './classic.js';
import { curvedSofa, drumStone, arcLamp, globes, flutes, kitchen, bathroom } from './penthouse.js';
import { terrace } from './rooms.js';

/*
 * Floors 18 to 20: a whole storey. Everything one shares looks at the river, the bedrooms look at the city; a gallery runs between them.
 * Travertine, pale ash, champagne-coloured metal, ink blue.
 */
const PI = Math.PI, { core: CO, wall: [N0, N1], bath: BT, doors: D } = PANO, X = 9.97, BZ = -11.97;
const SWAP = { bronze: 'champagne', walnut: 'ash', panel: 'ashpanel', smoke: 'ash', oak: 'ash', nero: 'trav', velvet: 'navy', stone: 'trav', nerowall: 'travwall', marblewall: 'travwall', linendark: 'navy', brass: 'champagne' };
const rear = (i, n = 12) => Array.from({ length: n + 1 }, (_, k) => { const a = k / n * PI / 2; return [7.4 + Math.cos(a) * (2.6 - i), -9.4 - Math.sin(a) * (2.6 - i)]; });

function shell(k) {
  const L = corner(-1, 0.03), R = corner(1, 0.03).reverse(), nm = (N0 + N1) / 2, x0 = CO.x1, bm = (BT.x0 + BT.x1) / 2, em = (BT.x2 + BT.x3) / 2;
  k.in('living', () => k.flat('travfloor', [[-X, CO.z1], ...L, ...R, [X, nm], [x0, nm], [x0, CO.z1]], 0, { cell: 0.042 }));
  k.in('second', () => k.flat('ashfloor', [[x0, nm], [bm, nm], [bm, BZ], [x0, BZ]], 0, { cell: 0.042 })); k.in('bedroom', () => k.flat('ashfloor', [[em, nm], [X, nm], ...rear(0.03), [em, BZ]], 0, { cell: 0.042 })); k.in('bath', () => k.flat('marblefloor', [[bm, nm], [em, nm], [em, BZ], [bm, BZ]], 0, { cell: 0.042 }));

  /* the lift core: travertine with a long low fire; the wall to the bedrooms steps back from it */
  k.in('living', () => {
    wall(k, 'travwall', -X, CO.z1, x0, CO.z1, 0, LOW, [{ a: PANO.entry - 0.55 + X, b: PANO.entry + 0.55 + X, h: 2.46 }], { cell: 0.036 }); k.upright('travwall', x0, CO.z1, x0, N1, 0, LOW, { cell: 0.036 }); entrance(k, PANO.entry, CO.z1);
    const a = -9.88, b = -6.75, z0 = CO.z1, z1 = z0 + 0.52, g = k.g('trav'), o = { seg: 0.10, bevel: 0.004, bseg: 1 }, f0 = -9.40, f1 = -7.23, y0 = 0.40, y1 = 0.86;
    g.box(a, 0, z0, b, y0, z1, { ...o, grain: 'x', skip: 'yz' }).box(a, y1, z0, b, LOW, z1, { ...o, grain: 'x', skip: 'Yz' }).box(a, y0, z0, f0, y1, z1, { ...o, skip: 'yYz' }).box(f1, y0, z0, b, y1, z1, { ...o, skip: 'yYz' }); k.g('gap').box(f0, y0, z0, f1, y1, z0 + 0.05, { seg: 0.2 }).box(f0, y0, z0, f1, y0 + 0.012, z1 - 0.05, { seg: 0.2 });
    k.g('champagne').box(f0, y1 - 0.016, z1 - 0.02, f1, y1, z1 + 0.003, { seg: 0.3 }).box(f0, y0, z1 - 0.02, f1, y0 + 0.012, z1 + 0.003, { seg: 0.3 }); k.block((a + b) / 2, (z0 + z1) / 2, b - a, z1 - z0);
    const fl = k.g('fire'), V = (x, y, z) => [x, y, z]; for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) { const x = lerp(f0 + 0.12, f1 - 0.12, j / 5), w = (f1 - f0 - 0.24) / 5 * 1.12, z = z0 + 0.20 + i * 0.07, q = fl.color(1, 1, 1, (i * 5 + j) / 10); q.patch(1, 1, (u, v) => V(x + u * w, y0 + 0.02 + v * 0.40, z), { uv: (u, v) => [u, v] }); } for (let i = 0; i < 5; i++) k.ballLight([lerp(f0 + 0.25, f1 - 0.25, i / 4), y0 + 0.16, z0 + 0.25], 0.05, warm(44));
  });
  k.block((CO.x0 + x0) / 2, (CO.z0 + CO.z1) / 2 - 1.2, x0 - CO.x0, CO.z1 - CO.z0 + 2.4);
  partZ(k, N0, N1, x0, BT.x0 + 0.1, LOW, ['second', 'plaster'], ['living', 'plaster'], { doors: [D.second] }); partZ(k, N0, N1, BT.x0 + 0.1, BT.x3 - 0.1, LOW, null, ['living', 'plaster']); partZ(k, N0, N1, BT.x3 - 0.1, X, LOW, ['bedroom', 'plaster'], ['kitchen', 'plaster'], { doors: [D.bedroom] });
  k.in('bath', () => { k.upright('marblewall', BT.x2, N0, BT.x1, N0, 0, 2.72, { s0: 9, cell: 0.045 }); k.upright('nerowall', BT.x1, N0, BT.x1, BZ, 0, 2.72, { s0: 14, cell: 0.045 }); });
  k.in('second', () => { k.upright('plaster', BT.x0, BZ, BT.x0, N0, 0, LOW, { cell: 0.045 }); k.upright('plaster', x0 + 0.02, N0, x0 + 0.02, BZ, 0, LOW, { cell: 0.045 }); gapLine(k, BT.x0, BZ, BT.x0, N0); }); k.block(bm, (N0 + BZ) / 2, BT.x1 - BT.x0, N0 - BZ);
  partX(k, BT.x2, BT.x3, BZ, N0, LOW, ['bath', 'marblewall'], ['bedroom', 'plaster'], { doors: [BT.door], cell: 0.045 });
  k.in('kitchen', () => { pier(k, 'right', N1, -2.78, LOW); pier(k, 'right', -0.36, 2.46, LOW); pier(k, 'right', 4.22, 4.73, LOW); }); k.in('bedroom', () => { pier(k, 'right', -7.92, -6.58, LOW); pier(k, 'right', -4.22, N0, LOW); pier(k, 'back', BT.x3, 5.02, LOW); }); k.in('second', () => { pier(k, 'back', -4.28, -2.88, LOW); pier(k, 'back', -0.42, BT.x0, LOW); });
  k.in('living', () => pier(k, 'left', -0.36, 0.31, LOW)); k.in('bath', () => pier(k, 'back', BT.x1, 1.12, 2.72));

  /* ceilings */
  k.in('living', () => {
    k.flat('ceiling', [[x0, N1], [x0, CO.z1], [-1.2, CO.z1], [-1.2, N1]], LOW, { up: false, cell: 0.06 });
    cove(k, [[-X, CO.z1], ...L, [-1.2, 11.47], [-1.2, CO.z1]], fillet([[-9.0, -1.55, 0.6], [-9.0, 10.4, 3.0], [-2.1, 10.4, 0.6], [-2.1, -1.55, 0.6]], 9), 'ceiling', { power: 50 }); k.flat('ceiling', fillet([[-9.4, -1.95], [-9.4, 10.8, 3.0], [-1.7, 10.8], [-1.7, -1.95]], 9), H, { up: false, cell: 0.06 });
    for (const [x, z, p] of [[-1.65, -1.2, 40], [-1.65, 1.6, 34], [-3.4, -2.35, 46], [-1.4, -2.5, 58], [0.6, -2.5, 58], [2.4, -2.5, 58]]) downlight(k, x, z, LOW, p, { tone: clear });
  });
  k.in('dining', () => { cove(k, [[-1.2, N1], [-1.2, 11.47], [4.56, 11.47], [4.56, N1]], fillet([[-0.5, 4.1, 0.5], [-0.5, 10.5, 0.5], [3.7, 10.5, 0.5], [3.7, 4.1, 0.5]], 9), 'ceiling', { power: 46 }); k.flat('ceiling', fillet([[-0.9, 3.7], [-0.9, 10.9], [4.1, 10.9], [4.1, 3.7]], 9), H, { up: false, cell: 0.06 }); for (const z of [0.2, 2.4]) downlight(k, 1.6, z, LOW, 50, { tone: clear }); });
  k.in('kitchen', () => { k.flat('ceiling', [[4.56, N1], [4.56, 11.47], ...R, [X, N1]], LOW, { up: false, cell: 0.055 }); for (const x of [6.0, 7.45, 8.9]) downlight(k, x, -2.1, LOW, 96, { dir: [0, -0.88, -0.47], tone: clear }); for (const [x, z] of [[5.3, 1.6], [7.5, 1.9], [9.3, 1.6], [5.6, 4.6], [9.0, 5.6], [5.6, 7.4], [5.6, 10.0], [8.0, 10.4]]) downlight(k, x, z, LOW, 46, { tone: clear }); });
  k.in('bedroom', () => { cove(k, [[BT.x3, N0], [X, N0], ...rear(0.03), [BT.x3, BZ]], fillet([[5.1, -4.4, 0.4], [9.1, -4.4, 0.4], [9.1, -11.1, 1.9], [5.1, -11.1, 0.4]], 9), 'ceiling', { power: 38 }); k.flat('ceiling', fillet([[4.7, -4.0], [9.5, -4.0], [9.5, -11.5, 2.1], [4.7, -11.5]], 9), H, { up: false, cell: 0.06 }); for (const [x, z] of [[5.0, -4.0], [7.2, -4.0], [9.2, -4.0]]) downlight(k, x, z, LOW, 34); });
  k.in('second', () => { k.flat('ceiling', [[x0, N0], [BT.x0, N0], [BT.x0, BZ], [x0, BZ]], LOW, { up: false, cell: 0.055 }); for (const [x, z] of [[-3.1, -4.4], [-0.7, -4.6], [-0.7, -7.6], [-0.7, -10.4], [-3.2, -11.0]]) downlight(k, x, z, LOW, 46, { tone: clear }); });
  k.in('bath', () => { k.flat('ceiling', [[BT.x1, N0], [BT.x2, N0], [BT.x2, BZ], [BT.x1, BZ]], 2.72, { up: false, cell: 0.055 }); for (const [x, z, p] of [[1.2, -4.6, 90], [3.25, -5.3, 86], [1.4, -7.0, 86], [1.4, -8.7, 86], [3.15, -8.0, 92], [1.45, -10.6, 82], [3.25, -10.6, 82]]) downlight(k, x, z, 2.72, p); });

  COLUMNS.forEach(([x, z], i) => k.in(i ? 'kitchen' : 'living', () => { k.at(x, 0, z, () => k.g('trav').lathe(Array.from({ length: 29 }, (_, j) => ({ r: 0.35, y: j * LOW / 28 })), 40)); k.block(x, z, 0.62, 0.62); }));
  const y0 = 0.018, y1 = LOW - 0.004, arc = (side, a0, a1) => Array.from({ length: 13 }, (_, j) => { const a = lerp(a0, a1, j / 12) * PI / 180; return [side * (6.4 + Math.cos(a) * 3.3), 7.9 + Math.sin(a) * 3.3]; });
  k.in('living', () => { drape(k.g('sheer'), arc(-1, 20, 50), y0, y1, { seed: 3 }); drape(k.g('sheer'), [[-9.68, 0.42], [-9.68, 1.35]], y0, y1, { seed: 4 }); drape(k.g('sheer'), [[-0.4, 11.17], [-1.6, 11.17]], y0, y1, { seed: 2 }); }); k.in('kitchen', () => { drape(k.g('sheer'), arc(1, 8, 36), y0, y1, { seed: 7 }); drape(k.g('sheer'), [[9.68, 4.85], [9.68, 5.6]], y0, y1, { seed: 8 }); });
  const back = rear(0.30, 24); k.in('bedroom', () => { drape(k.g('sheer'), back.slice(5, 20), y0, y1, { seed: 9 }); drape(k.g('navy'), [[9.68, -4.32], [9.68, -5.0]], y0, y1, { seed: 10 }); drape(k.g('navy'), [[5.12, -11.67], [5.8, -11.67]], y0, y1, { seed: 11 }); }); k.in('second', () => { drape(k.g('sheer'), [[0.16, -11.67], [-0.7, -11.67]], y0, y1, { seed: 12 }); drape(k.g('sheer'), [[-1.9, -11.67], [-2.75, -11.67]], y0, y1, { seed: 13 }); });
  facade(k, { bays: ALL_BAYS, line: (i) => [[-10 + i, CO.z1], ...corner(-1, i), ...corner(1, i).reverse(), ...rear(i), [x0, -12 + i]] });
}

function river(k) {
  k.in('living', () => {
    const cx = -5.9, cz = 4.6; k.at(cx, 0.001, cz, () => rug(k, 'ruglight', 5.0, 5.2)); k.at(cx - 0.1, 0.012, cz, () => curvedSofa(k));
    k.at(cx - 0.25, 0.016, cz - 0.30, () => { drumStone(k, 0.60, 0.32, 'trav', 'champagne'); k.at(-0.12, 0.32, -0.14, () => { const h = bookStack(k, 2, 3, 0.36, 0.27); k.at(0.02, h, 0, () => vase(k, 'dish', 0.075, 0.045, 'brass')); }, 0.3); k.at(0.24, 0.32, 0.18, () => vase(k, 'bowl', 0.14, 0.08, 'stoneware', [0.88, 0.82, 0.74])); }); k.at(cx + 0.55, 0.016, cz + 0.52, () => { drumStone(k, 0.36, 0.43, 'marble', 'champagne'); k.at(0, 0.43, 0, () => { vase(k, 'drop', 0.085, 0.25, 'stoneware', [0.95, 0.90, 0.82]); branches(k, { y: 0.22, h: 0.62, n: 7, seed: 201, leaves: 16, spread: 0.36 }); }); });
    k.at(cx - 2.0, 0.014, cz + 1.35, () => tubChair(k, 'velvet'), PI / 2 + 0.55); k.at(cx - 2.0, 0.014, cz - 1.35, () => tubChair(k, 'velvet'), PI / 2 - 0.55); k.at(-2.75, 0, 2.10, () => arcLamp(k), PI + 0.55);
    k.at(-9.15, 0, 7.35, () => fig(k, { h: 2.3, seed: 204, r0: 0.27, ph: 0.50, stems: 4, leaves: 21, size: 0.37, mat: 'concrete', shape: 1 })); k.block(-9.15, 7.35, 0.56, 0.56); k.at(-8.55, 0, 8.05, () => bush(k, { h: 0.85, seed: 206, r0: 0.20, ph: 0.34, leaves: 48, W: 0.085 })); k.block(-8.55, 8.05, 0.42, 0.42);
    // gallery
    k.at(0.95, 1.64, N1 + 0.002, () => art(k, 5, 2.50, 1.56, { frame: 'champagne', t: 0.05 })); k.at(0.95, 0, N1 + 0.24, () => bench(k, 2.0, 0.44)); k.at(3.35, 1.60, N1 + 0.002, () => art(k, 2, 0.92, 1.24, { frame: 'champagne' })); k.at(-1.62, 1.60, N1 + 0.002, () => art(k, 0, 1.05, 0.71, { frame: 'champagne' }));
  });
  k.in('dining', () => {
    k.at(1.65, 0, 7.45, () => {
      diningTable(k, 3.4, 1.18); for (const x of [-1.14, -0.38, 0.38, 1.14]) { k.at(x, 0, -0.79, () => chair(k, { mat: 'boucle' }), 0.03 * x); k.at(x, 0, 0.79, () => chair(k, { mat: 'boucle' }), PI - 0.03 * x); } k.at(-1.88, 0, 0, () => chair(k, { mat: 'velvet' }), PI / 2); k.at(1.88, 0, 0, () => chair(k, { mat: 'velvet' }), -PI / 2);
      k.at(0, 0.748, 0, () => { vase(k, 'bowl', 0.21, 0.11, 'stoneware', [0.90, 0.85, 0.78]); branches(k, { y: 0.07, h: 0.44, n: 9, seed: 208, leaves: 14, spread: 0.42 }); });
    });
    globes(k, Array.from({ length: 7 }, (_, i) => [1.65 + (i - 3) * 0.44, 1.86 + 0.10 * Math.sin(i * 2.1), 7.45 + 0.06 * Math.cos(i * 1.7), 0.105]), H, 30); k.g('champagne').box(0.15, H - 0.022, 7.39, 3.15, H, 7.51, { bevel: 0.004 });
  });
  k.in('kitchen', () => {
    // books between table and reading corner, open from both sides
    k.at(4.56, 0, 8.30, () => shelves(k, 2.06, 2.56, 0.34, 6, 211), PI / 2); k.at(4.56, 0, 10.38, () => shelves(k, 2.06, 2.56, 0.34, 6, 229), PI / 2);
    k.at(7.05, 0.001, 7.0, () => rug(k, 'rugmist', 3.3, 2.9)); k.at(6.15, 0.014, 7.55, () => tubChair(k, 'velvet'), PI / 2 - 0.35); k.at(6.15, 0.014, 6.30, () => tubChair(k, 'velvet'), PI / 2 + 0.25); k.at(7.45, 0.015, 6.55, () => { roundTable(k, 0.42, 0.38); k.at(0.02, 0.38, 0, () => bookStack(k, 3, 8, 0.30, 0.22), 0.4); }); k.at(5.35, 0, 8.25, () => floorLamp(k, { h: 1.6, power: 16 }));
    k.at(9.848, 1.60, 1.05, () => art(k, 1, 1.65, 1.11, { frame: 'champagne' }), -PI / 2);
    k.at(9.20, 0, 7.0, () => fig(k, { h: 2.1, seed: 214, r0: 0.25, ph: 0.46, stems: 4, leaves: 19, size: 0.36, mat: 'concrete', shape: 1 })); k.block(9.20, 7.0, 0.54, 0.54); k.at(5.25, 0, 10.75, () => fig(k, { h: 1.7, seed: 216, r0: 0.22, ph: 0.38, stems: 3, leaves: 15, size: 0.33, keep: [[-1, 0, 0.38]] })); k.block(5.25, 10.75, 0.46, 0.46);
  });
}

function city(k) {
  k.in('bedroom', () => {
    k.at(BT.x3 + 0.002, 0, -8.35, () => { flutes(k, 'Z', 0, -2.35, 2.35, 0.012, 2.62, { mat: 'smoke', seed: 6 }); k.at(0, 0, 0.055, () => { headboard(k, 3.7, 1.12, 'boucle'); k.at(0, 0, 0.085, () => bed(k)); for (const s of [-1, 1]) k.at(s * 1.42, 0, 0.06, () => nightstand(k, 0.60, 0.42, 0.32, 0.22)); }); for (const s of [-1, 1]) globes(k, [[s * 1.42, 1.22, 0.36, 0.075]], H, 74); k.at(-1.5, 0.554, 0.30, () => bookStack(k, 2, 4, 0.19, 0.14)); k.at(1.5, 0.554, 0.30, () => vase(k, 'drop', 0.05, 0.16, 'stoneware', [0.8, 0.75, 0.68])); }, PI / 2);
    k.at(6.15, 0.001, -8.35, () => rug(k, 'ruglight', 3.3, 3.8)); k.at(7.05, 0.014, -8.35, () => bench(k, 1.6), PI / 2); k.at(7.95, 0, N0 - 0.002, () => wardrobe(k, 3.6, 6, { mat: 'ashpanel', grip: 'champagne', H: 2.52, D: 0.62 }), PI);
    k.at(8.55, 0, -9.15, () => tubChair(k, 'velvet'), -PI * 0.36); k.at(9.05, 0, -8.25, () => { drumStone(k, 0.24, 0.46, 'marble', 'champagne'); k.at(0, 0.46, 0, () => bookStack(k, 2, 1, 0.20, 0.15)); }); k.at(5.05, 0, -11.2, () => fig(k, { h: 1.85, seed: 219, r0: 0.22, ph: 0.40, stems: 3, leaves: 16, size: 0.33, mat: 'concrete', shape: 1, keep: [[-1, 0, 0.6]] })); k.block(5.05, -11.2, 0.46, 0.46);
  });
  k.in('second', () => {
    k.at(CO.x1 + 0.024, 0, -7.7, () => { headboard(k, 2.5, 1.06, 'linen'); k.at(0, 0, 0.085, () => bed(k, 1.82)); for (const s of [-1, 1]) k.at(s * 1.28, 0, 0.02, () => { nightstand(k, 0.50, 0.40, 0.30, 0.18); k.at(0, 0.494, 0.20, () => tableLamp(k, { h: 0.44, r: 0.13, power: 13 })); }); k.at(0, 1.72, 0.002, () => art(k, 4, 1.42, 0.96, { frame: 'champagne' })); }, PI / 2);
    k.at(-2.75, 0.001, -7.7, () => rug(k, 'rugmist', 2.9, 3.2)); k.at(BT.x0 - 0.235, 0, -7.2, () => { sideboard(k, 2.1, 0.44, 0.76, { doors: 3 }); k.at(-0.7, 0.76, 0, () => { vase(k, 'jar', 0.10, 0.20, 'stoneware', [0.90, 0.85, 0.78]); branches(k, { y: 0.17, h: 0.5, n: 6, seed: 222, leaves: 14, spread: 0.3, back: 0.2 }); }); k.at(0.3, 0.76, 0, () => bookStack(k, 3, 5, 0.27, 0.2)); }, -PI / 2); k.at(BT.x0 - 0.002, 1.58, -7.2, () => art(k, 6, 1.36, 0.96, { frame: 'champagne' }), -PI / 2);
    k.at(-0.72, 0, -10.6, () => tubChair(k, 'boucle'), -PI * 0.30); k.at(-3.85, 0, -11.25, () => bush(k, { h: 1.05, seed: 225, r0: 0.21, ph: 0.36, leaves: 46, W: 0.088, mat: 'concrete', shape: 1, keep: [[-1, 0, 0.4], [0, -1, 0.5]] })); k.block(-3.85, -11.25, 0.44, 0.44);
  });
}

export function buildPanorama() {
  const k = new Kit(1408); k.air = PLANS.panorama.glass; k.swap = (m, room) => (room === 'terrace' ? m : SWAP[m] || m);
  shell(k); river(k); k.at(12.9, 0, -1.4, () => kitchen(k, { ceil: LOW })); city(k); k.at(2.65, 0, -1.4, () => bathroom(k, { ceil: 2.72 })); terrace(k); return k.finish();
}
