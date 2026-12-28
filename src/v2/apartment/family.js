import { rng, lerp } from '../engine/geo.js';
import { Kit, cushion, drape, plate, roundRect } from './kit.js';
import { PLANS, FAMILY } from './homes.js';
import { corner, fillet, wall, gapLine, downlight, cove, facade, COLUMNS, H, LOW, clear } from './shell.js';
import { partX, partZ, pier, entrance, wardrobe, vanity, tubGroup, shower, towelRail } from './parts.js';
import { fig, bush, branches, bookStack, vase, tableLamp, floorLamp, art, rug } from './things.js';
import { chair, tubChair, bed, headboard, nightstand, bench, sideboard } from './furniture.js';
import { plainSofa, pil, roundTable, dome, shelves, kitchen } from './classic.js';
import { drumStone } from './penthouse.js';
import { terrace } from './rooms.js';

/*
 * Floors 11 to 13: a big room in the middle that everybody shares, the parents on one side, the children on the other, the kitchen behind a wide opening.
 * Honey-coloured oak, sage green, a little terracotta.
 */
const PI = Math.PI, { west: W, east: E, bathZ: [Z0, Z1], door } = FAMILY;
const SWAP = { walnut: 'oak', panel: 'oakpanel', lacquer: 'sagelac', marblefloor: 'porcelain', marblewall: 'glazed', marble: 'quartz', nero: 'oak', stone: 'oak', rugdark: 'rugsand', linendark: 'sage', mist: 'sage', leather: 'clay' };

function shell(k) {
  const L = corner(-1, 0.03), R = corner(1, 0.03).reverse(), wm = (W.x0 + W.x1) / 2, em = (E.x0 + E.x1) / 2, zm = (Z0 + Z1) / 2;
  k.in('living', () => k.flat('honeyfloor', [[wm, 0], [wm, 11.47], [em, 11.47], [em, 0]], 0, { cell: 0.03 }));
  k.in('bedroom', () => k.flat('honeyfloor', [[-9.97, zm], ...L, [wm, 11.47], [wm, zm]], 0, { cell: 0.034 })); k.in('bath', () => k.flat('porcelain', [[-9.97, 0], [-9.97, zm], [wm, zm], [wm, 0]], 0, { cell: 0.036 }));
  k.in('second', () => k.flat('honeyfloor', [[em, zm], [em, 11.47], ...R, [9.97, zm]], 0, { cell: 0.034 })); k.in('kitchen', () => k.flat('porcelain', [[em, 0], [em, zm], [9.97, zm], [9.97, 0]], 0, { cell: 0.036 }));

  k.in('living', () => { wall(k, 'plaster', W.x1, 0, E.x0, 0, 0, LOW, [{ a: door - 0.55 - W.x1, b: door + 0.55 - W.x1, h: 2.46 }]); entrance(k, door, 0); });
  k.in('bath', () => k.upright('glazed', -9.97, 0, W.x0, 0, 0, 2.72, { s0: 9 })); k.in('kitchen', () => k.upright('plaster', E.x1, 0, 9.97, 0, 0, LOW));
  partX(k, W.x0, W.x1, Z1 - 0.005, 11.42, LOW, ['bedroom', 'plaster'], ['living', 'plaster'], { doors: [W.door] }); partX(k, W.x0, W.x1, 0, Z1 - 0.005, LOW, ['bath', 'glazed'], ['living', 'plaster'], { base: false });
  partX(k, E.x0, E.x1, Z1 - 0.005, 11.42, LOW, ['living', 'plaster'], ['second', 'plaster'], { doors: [E.door] }); partX(k, E.x0, E.x1, 0, Z1 - 0.005, LOW, ['living', 'plaster'], ['kitchen', 'plaster'], { doors: [E.opening] });
  partZ(k, Z0, Z1, -9.97, W.x0, LOW, ['bath', 'glazed'], ['bedroom', 'plaster'], { doors: [FAMILY.bathDoor] }); partZ(k, Z0, Z1, E.x1, 9.97, LOW, ['kitchen', 'plaster'], ['second', 'plaster'], { cell: 0.04 });
  k.in('kitchen', () => pier(k, 'right', 0, 2.46, LOW)); k.in('bath', () => { k.upright('glazed', -9.90, 0.32, -9.90, 0, 0, 2.72); k.g('paint').color(0.72, 0.70, 0.66).box(-9.97, 0, 0.30, -9.90, 2.72, 0.32); });

  k.in('living', () => {
    cove(k, [[W.x1, 0], [W.x1, 11.47], [E.x0, 11.47], [E.x0, 0]], fillet([[-4.55, 0.95, 1.1], [-4.55, 10.45, 1.1], [3.45, 10.45, 1.1], [3.45, 0.95, 1.1]], 9), 'ceiling', { power: 46 }); k.flat('ceiling', fillet([[-4.95, 0.55, 1.2], [-4.95, 10.85, 1.2], [3.85, 10.85, 1.2], [3.85, 0.55, 1.2]], 9), H, { up: false, cell: 0.05 });
    for (const [x, z] of [[-3.8, 0.48], [-1.9, 0.48], [0.0, 0.48], [2.9, 0.48], [3.92, 3.0], [3.92, 5.9], [3.92, 8.6], [-5.03, 5.7]]) downlight(k, x, z, LOW, 40, { tone: clear });
  });
  k.in('bedroom', () => { k.flat('ceiling', [[-9.97, Z1], ...L, [W.x0, 11.47], [W.x0, Z1]], LOW, { up: false, cell: 0.045 }); for (const [x, z] of [[-6.4, 5.5], [-6.6, 7.9], [-6.6, 10.2], [-8.9, 8.0]]) downlight(k, x, z, LOW, 46, { tone: clear }); });
  k.in('second', () => { k.flat('ceiling', [[E.x1, Z1], [E.x1, 11.47], ...R, [9.97, Z1]], LOW, { up: false, cell: 0.045 }); for (const [x, z] of [[5.5, 5.6], [9.0, 7.2], [5.5, 8.8], [7.2, 10.5]]) downlight(k, x, z, LOW, 48, { tone: clear }); });
  k.in('bath', () => { k.flat('ceiling', [[-9.97, 0], [-9.97, Z0], [W.x0, Z0], [W.x0, 0]], 2.72, { up: false, cell: 0.045 }); for (const [x, z, p] of [[-6.35, 0.65, 40], [-8.35, 1.2, 40], [-9.0, 3.1, 36], [-6.6, 3.2, 38]]) downlight(k, x, z, 2.72, p, { tone: clear }); });
  k.in('kitchen', () => { k.flat('ceiling', [[E.x1, 0], [E.x1, Z0], [9.97, Z0], [9.97, 0]], LOW, { up: false, cell: 0.045 }); for (const x of [5.3, 6.6, 7.9, 9.2]) downlight(k, x, 1.15, LOW, 88, { dir: [0, -0.86, -0.51], tone: clear }); for (const x of [5.4, 9.0]) downlight(k, x, 3.7, LOW, 48, { tone: clear }); });

  COLUMNS.forEach(([x, z], i) => k.in(i ? 'second' : 'bedroom', () => { k.at(x, 0, z, () => { k.g('concrete').lathe(Array.from({ length: 29 }, (_, j) => ({ r: 0.35, y: j * LOW / 28 })), 40); k.g('gap').cylinder(0.362, LOW - 0.014, LOW, 40).cylinder(0.362, 0, 0.012, 40); }); k.block(x, z, 0.62, 0.62); }));
  const y0 = 0.018, y1 = LOW - 0.004, arc = (side, a0, a1) => Array.from({ length: 13 }, (_, j) => { const a = lerp(a0, a1, j / 12) * PI / 180; return [side * (6.4 + Math.cos(a) * 3.3), 7.9 + Math.sin(a) * 3.3]; });
  k.in('living', () => { drape(k.g('sheer'), [[4.34, 11.17], [3.45, 11.17]], y0, y1, { seed: 5 }); drape(k.g('sheer'), [[-0.55, 11.17], [-1.55, 11.17]], y0, y1, { seed: 2 }); });
  k.in('bedroom', () => { drape(k.g('sheer'), arc(-1, 20, 50), y0, y1, { seed: 3 }); drape(k.g('sage'), [[-5.82, 11.17], [-6.32, 11.17]], y0, y1, { seed: 6 }); drape(k.g('sage'), [[-9.68, 4.66], [-9.68, 5.3]], y0, y1, { seed: 8 }); });
  k.in('second', () => { drape(k.g('sheer'), arc(1, 6, 34), y0, y1, { seed: 7 }); drape(k.g('clay'), [[4.95, 11.17], [5.45, 11.17]], y0, y1, { seed: 9 }); drape(k.g('clay'), [[9.68, 4.86], [9.68, 5.4]], y0, y1, { seed: 10 }); });
  facade(k);
}

function great(k) {
  k.in('living', () => {
    // books along the back wall, everybody's sofa in front of them, looking at the river
    k.at(-4.45, 0, 0.19, () => shelves(k, 2.0, 2.32, 0.34, 6, 141)); k.at(-2.42, 0, 0.19, () => shelves(k, 2.0, 2.32, 0.34, 6, 157)); k.at(-0.40, 0, 0.19, () => shelves(k, 2.0, 2.32, 0.34, 6, 173));
    k.at(-2.55, 0.001, 4.15, () => rug(k, 'rugdark', 4.0, 3.4));
    k.at(-2.55, 0, 2.35, () => { plainSofa(k, 3.3, { mat: 'mist', seats: 3 }); pil(k, 'leather', -1.22, 0.47, 0.02, 0.48, 0.20, -0.42, 2); pil(k, 'boucle', -0.86, 0.47, 0.05, 0.42, -0.08, -0.44, 5); pil(k, 'boucle', 1.24, 0.47, 0.03, 0.46, -0.24, -0.40, 3); });
    k.at(-4.55, 0.014, 4.45, () => tubChair(k, 'boucle'), PI / 2 + 0.12); k.at(-2.55, 0.015, 4.05, () => { drumStone(k, 0.56, 0.35, 'walnut', 'walnut'); k.at(0.12, 0.35, 0.04, () => bookStack(k, 2, 3, 0.30, 0.22), 0.3); k.at(-0.24, 0.35, -0.10, () => { vase(k, 'jar', 0.085, 0.17, 'stoneware', [0.95, 0.90, 0.84]); branches(k, { y: 0.14, h: 0.40, n: 6, seed: 141, leaves: 13, spread: 0.24 }); }); });
    for (const [x, z, s, c] of [[-1.30, 5.15, 1, 'clay'], [-2.05, 5.40, 2, 'boucle']]) k.at(x, 0.014, z, () => { cushion(k.g(c), 0.52, 0.34, 0.52, { r: 0.13, puff: [0.02, 0.03, 0.02], n: 16, seed: s }); k.block(0, 0, 0.52, 0.52); });
    k.at(-0.62, 0, 2.15, () => floorLamp(k, { h: 1.58, power: 16 }));
    k.at(-5.02, 0, 9.65, () => fig(k, { h: 2.05, seed: 144, r0: 0.25, ph: 0.44, stems: 4, leaves: 18, size: 0.35, keep: [[-1, 0, 0.46]] })); k.block(-5.02, 9.65, 0.5, 0.5);
    k.at(W.x1 + 0.002, 1.62, 3.1, () => art(k, 0, 1.55, 1.05, { frame: 'oak' }), PI / 2);
  });
  k.in('dining', () => {
    k.at(1.45, 0, 8.05, () => {
      const R = 0.88; drumStone(k, R, 0.745, 'walnut', 'walnut'); for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI + 0.2; k.at(Math.cos(a) * (R + 0.18), 0, Math.sin(a) * (R + 0.18), () => chair(k, { mat: i % 3 === 1 ? 'leather' : 'mist' }), -PI / 2 - a); }
      k.at(0.05, 0.745, 0, () => { vase(k, 'jar', 0.11, 0.22, 'stoneware', [0.72, 0.48, 0.36]); branches(k, { y: 0.19, h: 0.60, n: 8, seed: 148, leaves: 16, spread: 0.36 }); }); k.at(-0.42, 0.745, 0.20, () => vase(k, 'bowl', 0.15, 0.075, 'stoneware', [0.88, 0.84, 0.78]));
    });
    dome(k, 1.45, 1.66, 8.05, 0.40, 420, 'paint', H);
    k.at(E.x0 - 0.225, 0, 9.35, () => { sideboard(k, 2.1, 0.42, 0.74, { doors: 3 }); k.at(0.66, 0.74, 0, () => tableLamp(k, { h: 0.48, r: 0.15, power: 11 })); k.at(-0.10, 0.74, 0, () => bookStack(k, 3, 7, 0.27, 0.20)); k.at(-0.66, 0.74, 0, () => vase(k, 'tall', 0.075, 0.30, 'stoneware', [0.66, 0.42, 0.32])); }, -PI / 2); k.at(E.x0 - 0.002, 1.56, 9.35, () => art(k, 6, 1.36, 0.96, { frame: 'oak' }), -PI / 2);
  });
}

function parents(k) {
  k.in('bedroom', () => {
    k.at(-8.48, 0, Z1 + 0.03, () => { headboard(k, 2.76, 1.12, 'sage'); k.at(0, 0, 0.085, () => bed(k, 1.72)); for (const s of [-1, 1]) k.at(s * 1.17, 0, 0.02, () => { nightstand(k, 0.44, 0.38, 0.30, 0.18); k.at(s * 0.04, 0.494, 0.19, () => tableLamp(k, { h: 0.42, r: 0.12, power: 13 })); }); });
    k.at(-8.35, 0.001, 6.45, () => rug(k, 'ruglight', 2.9, 2.6)); k.at(-8.48, 0.014, 7.25, () => bench(k, 1.35, 0.40)); k.at(W.x0 - 0.002, 0, 8.55, () => wardrobe(k, 3.0, 5, { mat: 'sagelac', grip: 'oak', D: 0.58 }), -PI / 2);
    k.at(-8.55, 0, 9.55, () => tubChair(k, 'boucle'), PI * 0.80); k.at(-9.12, 0, 8.85, () => { roundTable(k, 0.20, 0.46); k.at(0, 0.46, 0, () => bookStack(k, 2, 1, 0.20, 0.15)); });
  });
}

function children(k) {
  k.in('second', () => {
    k.at(8.62, 0, Z1 + 0.03, () => { headboard(k, 1.5, 0.98, 'clay'); k.at(0, 0, 0.085, () => bed(k, 1.22, 2.02)); k.at(-1.0, 0, 0.02, () => { nightstand(k, 0.42, 0.36, 0.30, 0.18); k.at(0, 0.494, 0.18, () => tableLamp(k, { h: 0.36, r: 0.11, power: 12 })); }); });
    k.at(7.35, 0.001, 7.35, () => rug(k, 'rugmist', 2.7, 2.3)); k.at(6.55, 1.62, Z1 + 0.002, () => art(k, 7, 0.74, 0.99, { frame: 'oak' }));
    // desk by the wall, shelf for treasures
    k.at(E.x1 + 0.34, 0, 8.05, () => { const L = 1.4, D = 0.62; plate(k.g('walnut').color(1, 1, 1, 0.7), roundRect(-L / 2, -D / 2, L / 2, D / 2, 0.03, 4), 0.69, 0.715, { r: 0.007, seg: 0.09, turn: true }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.g('walnut').tube([[x * (L / 2 - 0.06), 0, z * (D / 2 - 0.06)], [x * (L / 2 - 0.11), 0.69, z * (D / 2 - 0.11)]], (t) => lerp(0.012, 0.020, t), 12); k.at(-0.48, 0.715, -0.08, () => tableLamp(k, { h: 0.40, r: 0.12, power: 10 })); k.at(0.40, 0.715, -0.10, () => bookStack(k, 3, 9, 0.25, 0.19), 0.2); k.block(0, 0, L, D); }, PI / 2); k.at(5.62, 0, 8.05, () => chair(k, { mat: 'leather' }), -PI / 2); k.at(E.x1 + 0.002, 1.55, 8.05, () => art(k, 3, 0.62, 0.86, { frame: 'oak' }), PI / 2);
    k.at(E.x1 + 0.18, 0, 9.98, () => shelves(k, 1.7, 1.18, 0.32, 3, 181), PI / 2);
    // a small tent of linen on four poles, cushions inside
    k.at(6.35, 0, 10.20, () => { const R = 0.66, top = 1.72, g = k.g('cotton'), P = [[-R, -R], [R, -R], [R, R], [-R, R]], from = g.mark(); g.color(1.0, 0.95, 0.86); for (let i = 0; i < 3; i++) { const a = P[i], b = P[(i + 1) % 4]; for (const s of [1, -1]) g.patch(14, 12, (u, v) => { const t = v * 0.93, f = 0.02 * Math.sin(u * 19) * (1 - v) + 0.05 * Math.sin(PI * u) * v * (1 - v); return [lerp(a[0], b[0], u) * (1 - t) * (1 - f), 0.02 + top * t, lerp(a[1], b[1], u) * (1 - t) * (1 - f) + 0.0015 * s]; }, { uv: (u, v) => [u * 2 * R, v * top], flip: s < 0 }); } g.smooth(from, 1.2); for (const [x, z] of P) k.g('walnut').tube([[x * 1.03, 0, z * 1.03], [-x * 0.14, top * 1.13, -z * 0.14]], 0.013, 10); k.at(0, 0.004, 0, () => cushion(k.g('clay'), 1.05, 0.09, 1.05, { r: 0.04, puff: [0.01, 0.02, 0.01], n: 14 })); pil(k, 'sage', 0.1, 0.10, -0.30, 0.38, 0.3, -0.5, 7); k.block(0, 0, 1.4, 1.4); }, -PI * 0.667);
    { const r = rng(12), g = k.g('paint'), cols = [[0.52, 0.22, 0.12], [0.20, 0.30, 0.22], [0.62, 0.48, 0.22], [0.72, 0.68, 0.60], [0.22, 0.32, 0.42]]; for (let i = 0; i < 15; i++) { const s = r.range(0.028, 0.045), y = i < 11 ? 0 : 0.075; g.color(...cols[i % 5]).at(6.75 + r.norm() * (y ? 0.05 : 0.26), 0.016 + y + s * 0.0, 7.75 + r.norm() * (y ? 0.05 : 0.22), () => g.box(-s, 0, -s, s, 2 * s, s, { bevel: 0.004, bseg: 1 }), r() * 3); } }
    { const g = k.g('glow'); k.at(7.35, 0, 7.35, () => { g.color(1, 1, 1, 0.22); k.g('glow').color(1, 1, 1, 0.22).lathe(Array.from({ length: 15 }, (_, i) => { const a = -PI / 2 + i / 14 * PI; return { r: Math.max(0.0001, Math.cos(a) * 0.19), y: 2.12 + Math.sin(a) * 0.19 }; }), 32); k.g('black').tube([[0, 2.31, 0], [0, LOW, 0]], 0.002, 6, { caps: false }).cylinder(0.045, LOW - 0.02, LOW, 20); k.ballLight([0, 2.12, 0], 0.19, [30, 20, 11]); }); }
    k.at(5.25, 0, 10.98, () => bush(k, { h: 0.85, seed: 152, r0: 0.18, ph: 0.32, leaves: 42, W: 0.082, mat: 'concrete', shape: 1, keep: [[-1, 0, 0.5]] })); k.block(5.25, 10.98, 0.36, 0.36);
  });
}

function bathroom(k) {
  k.in('bath', () => {
    k.at(-8.42, 0, 0, () => vanity(k, 1.9, { bowls: [-0.46, 0.46], mat: 'sagelac', top: 'quartz', m1: 2.14 })); k.at(-9.22, 0, 3.0, () => tubGroup(k, 1.66, 0.78, 1));
    const g = k.g('brass'); g.box(-7.0, 0, 1.254, -6.988, 2.12, 1.266).box(W.x0 - 0.012, 0, 1.254, W.x0, 2.12, 1.266).box(-7.0, 2.108, 1.254, W.x0, 2.12, 1.266).box(-7.0, 0, 1.254, W.x0, 0.008, 1.266); k.g('gap').box(-6.8, 0.0005, 0.30, -5.95, 0.002, 0.36); k.at(-6.37, 0, 0.012, () => shower(k)); k.block(-6.37, 0.64, 1.26, 1.28);
    k.at(W.x0 - 0.002, 0, 2.55, () => towelRail(k, 'sage'), -PI / 2); k.at(-7.35, 0, 4.02, () => bush(k, { h: 0.85, seed: 157, r0: 0.18, ph: 0.32, leaves: 40, mat: 'stoneware', shape: 0, W: 0.09, keep: [[0, 1, 0.34]] })); k.block(-7.35, 4.02, 0.36, 0.36);
  });
}

export function buildFamily() {
  const k = new Kit(1024); k.air = PLANS.family.glass; k.swap = (m, room) => (room === 'terrace' ? m : m === 'brass' && (room === 'kitchen' || room === 'bath') ? 'steel' : SWAP[m] || m);
  shell(k); great(k); parents(k); children(k); k.at(5.32, 0, 0, () => kitchen(k, { picture: false })); bathroom(k); terrace(k); return k.finish();
}
