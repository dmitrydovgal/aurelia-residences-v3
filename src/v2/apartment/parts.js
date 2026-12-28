import { Vector3 } from 'three';
import { lerp } from '../engine/geo.js';
import { cushion } from './kit.js';
import { wall, gapLine, portalX, portalZ, rocker, clear, soft } from './shell.js';
import { basin, bathtub, towel } from './furniture.js';
import { vase } from './things.js';
import { front } from './rooms.js';

/* What the later residences (loft, family, panorama) are put together from: partitions with doors, piers in front of closed façade bays, entrance, bathroom pieces, spotlights. */
const B = { bevel: 0.002, bseg: 1 }, PI = Math.PI, PAINT = [0.72, 0.685, 0.632];
const between = (a, b, doors, fn) => { let s = a; for (const [d0, d1] of doors) { if (d0 - s > 0.02) fn(s, d0); s = d1; } if (b - s > 0.02) fn(s, b); };

/** wall along z between x0 and x1. A, B: [room, material] on the −x and the +x side; doors: [[z0, z1, height]] in ascending order; ends: 'a' and/or 'b' stand free */
export function partX(k, x0, x1, a, b, top, A, C, { doors = [], ends = '', frame = 'walnut', cell = 0.036, base = true } = {}) {
  k.in(A[0], () => { wall(k, A[1], x0, a, x0, b, 0, top, doors.map(([p, q, h]) => ({ a: p - a, b: q - a, h })), { cell }); if (base) between(a, b, doors, (p, q) => gapLine(k, x0, p, x0, q)); });
  k.in(C[0], () => { wall(k, C[1], x1, b, x1, a, 0, top, [...doors].reverse().map(([p, q, h]) => ({ a: b - q, b: b - p, h })), { cell }); if (base) between(a, b, doors, (p, q) => gapLine(k, x1, p, x1, q)); });
  k.in(A[0], () => { if (ends.includes('a')) k.upright(A[1], x1, a, x0, a, 0, top, { s0: 3, cell }); if (ends.includes('b')) k.upright(A[1], x0, b, x1, b, 0, top, { s0: 5, cell }); const g = k.g(frame); for (const [p, q, h] of doors) { g.color(1, 1, 1, 0.5); portalX(g, x0 - 0.012, x1 + 0.012, p, q, h); k.g('brass').box((x0 + x1) / 2 - 0.012, 0, p, (x0 + x1) / 2 + 0.012, 0.003, q, { skip: 'y' }); } });
  between(a, b, doors, (p, q) => k.block((x0 + x1) / 2, (p + q) / 2, x1 - x0, q - p));
}
/** wall along x between z0 and z1. A: −z side, C: +z side; doors: [[x0, x1, height]] */
export function partZ(k, z0, z1, a, b, top, A, C, { doors = [], ends = '', frame = 'walnut', cell = 0.036, base = true } = {}) {
  k.in(C[0], () => { wall(k, C[1], a, z1, b, z1, 0, top, doors.map(([p, q, h]) => ({ a: p - a, b: q - a, h })), { cell }); if (base) between(a, b, doors, (p, q) => gapLine(k, p, z1, q, z1)); });
  if (A) k.in(A[0], () => { wall(k, A[1], b, z0, a, z0, 0, top, [...doors].reverse().map(([p, q, h]) => ({ a: b - q, b: b - p, h })), { cell }); if (base) between(a, b, doors, (p, q) => gapLine(k, p, z0, q, z0)); });
  k.in(C[0], () => { if (ends.includes('a')) k.upright(C[1], a, z0, a, z1, 0, top, { s0: 3, cell }); if (ends.includes('b')) k.upright(C[1], b, z1, b, z0, 0, top, { s0: 5, cell }); const g = k.g(frame); for (const [p, q, h] of doors) { g.color(1, 1, 1, 0.5); portalZ(g, z0 - 0.012, z1 + 0.012, p, q, h); k.g('brass').box(p, 0, (z0 + z1) / 2 - 0.012, q, 0.003, (z0 + z1) / 2 + 0.012, { skip: 'y' }); } });
  between(a, b, doors, (p, q) => k.block((p + q) / 2, (z0 + z1) / 2, q - p, z1 - z0));
}

/** closes a metal bay of the façade from inside, from a to b along its side */
export function pier(k, side, a, b, top, { mat = 'plaster', t = 0.12, half = 9.97, frontZ = 11.46, backZ = -11.96 } = {}) {
  const g = k.g('paint'); g.color(...PAINT); const e = 0.012;
  if (side === 'right') { k.upright(mat, half - t, a, half - t, b, 0, top); g.box(half - t, 0, a - e, half, top, a, { skip: 'x' }).box(half - t, 0, b, half, top, b + e, { skip: 'x' }); }
  else if (side === 'left') { k.upright(mat, -half + t, b, -half + t, a, 0, top); g.box(-half, 0, a - e, -half + t, top, a).box(-half, 0, b, -half + t, top, b + e); }
  else if (side === 'front') { k.upright(mat, b, frontZ - t, a, frontZ - t, 0, top); g.box(a - e, 0, frontZ - t, a, top, frontZ).box(b, 0, frontZ - t, b + e, top, frontZ); }
  else { k.upright(mat, a, backZ + t, b, backZ + t, 0, top); g.box(a - e, 0, backZ, a, top, backZ + t).box(b, 0, backZ, b + e, top, backZ + t); }
}

/** pivot door to the lift lobby in a wall that faces +z; the hole in the wall is 1.10 × 2.46 around x */
export function entrance(k, x, z) {
  k.at(x, 0, z, () => {
    const f = k.g('black'), o = { bevel: 0.002, bseg: 1 }; f.box(-0.55, 0, -0.12, -0.52, 2.46, 0.006, o).box(0.52, 0, -0.12, 0.55, 2.46, 0.006, o).box(-0.52, 2.43, -0.12, 0.52, 2.46, 0.006, o).box(-0.52, -0.01, -0.12, 0.52, 0.003, 0.004, { skip: 'y' }).box(-0.52, 0.003, -0.12, 0.52, 2.43, -0.10, { skip: 'zxXyY' });
    k.g('walnut').color(1, 1, 1, 0.37).box(-0.515, 0.006, -0.075, 0.515, 2.427, -0.02, { bevel: 0.002, seg: 0.24, bseg: 1 });
    k.at(0.39, 1.05, 0.03, () => k.g('brass').tube([[0, -0.55, 0], [0, 0.55, 0]], 0.0115, 12).tube([[0, -0.42, 0], [0, -0.42, -0.05]], 0.008, 8).tube([[0, 0.42, 0], [0, 0.42, -0.05]], 0.008, 8)); rocker(k, 0.72, 1.08, 0, 0, 2);
  });
}

/** black rail with cylindrical spots, from (x0, z0) to (x1, z1) under a ceiling at y; aim(x, z) → direction */
export function track(k, x0, z0, x1, z1, y, n, power, { aim = () => [0, -1, 0], tone = clear } = {}) {
  const g = k.g('black'), w = 0.017, along = Math.abs(x1 - x0) > Math.abs(z1 - z0); g.box(Math.min(x0, x1) - (along ? 0 : w), y - 0.032, Math.min(z0, z1) - (along ? w : 0), Math.max(x0, x1) + (along ? 0 : w), y - 0.0005, Math.max(z0, z1) + (along ? w : 0), { bevel: 0.002, bseg: 1, seg: 0.5 });
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); k.at(x, y, z, () => { const b = k.g('black'); b.cylinder(0.007, -0.085, -0.03, 10).lathe([{ r: 0.0001, y: -0.082 }, { r: 0.032, y: -0.082 }, { r: 0.034, y: -0.086 }, { r: 0.034, y: -0.205 }, { r: 0.031, y: -0.205 }, { r: 0.030, y: -0.190 }].reverse(), 22); k.g('glow').color(1, 1, 1, 1).disc(0.030, -0.192, 18, -1); }); k.spotLight([x, y - 0.215, z], aim(x, z), 0.028, tone(power)); }
}

/** cupboard with n doors against a wall (z = 0) */
export function wardrobe(k, W, n, { D = 0.60, H = 2.46, mat = 'panel', grip = 'brass', seed = 80 } = {}) {
  k.g('gap').box(-W / 2 + 0.004, 0.02, 0, W / 2 - 0.004, H - 0.004, D - 0.02); for (const x of [-W / 2, W / 2 - 0.02]) k.g(mat).color(1, 1, 1, 0.4).box(x, 0, 0, x + 0.02, H, D, { ...B, seg: 0.2 }); k.g(mat).box(-W / 2, H, 0, W / 2, H + 0.02, D, { ...B, seg: 0.2 });
  for (let i = 0; i < n; i++) { const a = -W / 2 + 0.02 + i * (W - 0.04) / n, b = a + (W - 0.04) / n, x = i % 2 ? a + 0.035 : b - 0.035; front(k, a, b, 0.05, H - 0.004, D - 0.02, seed + i, { mat }); k.g(grip).box(x - 0.008, 0.90, D, x + 0.008, 1.34, D + 0.022, { bevel: 0.004, bseg: 1 }); } k.block(0, D / 2, W, D);
}

const towels = (k, n = 3) => { for (let i = 0; i < n; i++) k.at(0, i * 0.046, 0, () => cushion(k.g('cotton'), 0.25, 0.048, 0.17, { r: 0.02, n: 6, puff: [0.002, 0.004, 0.002] })); };
/** floating vanity against a wall (z = 0): bowls at the given places, a mirror washed with light 4.5 cm in front of the wall */
export function vanity(k, L, { bowls = [0], D = 0.50, h = 0.80, mat = 'panel', top = 'marble', m0 = 1.24, m1 = 2.26, power = 46 } = {}) {
  const V = (x, y, z) => new Vector3(x, y, z), n = Math.max(2, Math.round(L / 0.85)); k.g('gap').box(-L / 2 + 0.004, h - 0.295, 0, L / 2 - 0.004, h, D - 0.02); for (let i = 0; i < n; i++) front(k, -L / 2 + i * L / n, -L / 2 + (i + 1) * L / n, h - 0.30, h - 0.025, D - 0.02, 70 + i, { mat, grain: 'x' });
  k.g(mat).color(1, 1, 1, 0.2).box(-L / 2 - 0.016, h - 0.30, 0, -L / 2, h, D, { ...B, seg: 0.16 }).box(L / 2, h - 0.30, 0, L / 2 + 0.016, h, D, { ...B, seg: 0.16 }).box(-L / 2, h - 0.303, 0, L / 2, h - 0.295, D - 0.02, { seg: 0.2, grain: 'x' }); k.g(top).box(-L / 2 - 0.016, h, 0, L / 2 + 0.016, h + 0.036, D + 0.01, { bevel: 0.003, seg: 0.07, grain: 'x' });
  for (const s of bowls) { k.at(s, h + 0.036, 0.25, () => basin(k)); k.at(s, h + 0.30, 0, () => { const g = k.g('brass'); g.tube([[0, 0, 0.01], [0, 0, 0.17], [0, -0.012, 0.185], [0, -0.03, 0.188]], 0.0105, 12); g.at(0, 0, 0.012, () => g.cylinder(0.028, 0, 0.008, 24), 0, PI / 2); g.at(0.12, 0, 0.012, () => g.cylinder(0.022, 0, 0.034, 24), 0, PI / 2); }); }
  k.g('mirror').face(V(-L / 2, m0, 0.045), V(L / 2, m0, 0.045), V(L / 2, m1, 0.045), V(-L / 2, m1, 0.045), { uv: [0, 0, 1, 1] }); k.in('halo', () => { k.g('black').box(-L / 2, m0, 0.03, L / 2, m1, 0.0445, { skip: 'zZ' }); k.g('glow').color(1, 1, 1, 0.6).box(-L / 2 + 0.03, m0 + 0.03, 0.018, L / 2 - 0.03, m1 - 0.03, 0.029, { skip: 'zZ' }); });
  k.rectLight([0, m1 - 0.018, 0.022], [L / 2 - 0.05, 0, 0], [0, 0, -0.010], soft(power)); k.rectLight([0, m0 + 0.018, 0.022], [L / 2 - 0.05, 0, 0], [0, 0, 0.010], soft(power)); const c = (m0 + m1) / 2, e = (m1 - m0) / 2 - 0.05; k.rectLight([-L / 2 + 0.018, c, 0.022], [0, e, 0], [0, 0, 0.010], soft(power)); k.rectLight([L / 2 - 0.018, c, 0.022], [0, e, 0], [0, 0, -0.010], soft(power));
  k.at(L / 2 - 0.22, h + 0.036, 0.24, () => towels(k)); k.at(-L / 2 + 0.24, h + 0.036, 0.17, () => { vase(k, 'tall', 0.042, 0.17, 'ceramic', [0.5, 0.46, 0.4]); k.at(0.11, 0, 0.03, () => vase(k, 'dish', 0.05, 0.028, 'brass')); }); k.block(0, D / 2, L, D);
}
/** free-standing tub (long side along z) with a filler from the floor on its −x side, a stool with towels */
export function tubGroup(k, L = 1.74, W = 0.80, side = -1) {
  bathtub(k, L, W, 0.58); k.at(side * (W / 2 + 0.20), 0, -L * 0.32, () => { const g = k.g('brass'), s = -side; g.cylinder(0.045, 0, 0.012, 24, { bevel: 0.002 }).tube([[0, 0, 0], [0, 0.98, 0], [s * 0.012, 1.008, 0], [s * 0.04, 1.02, 0], [s * 0.23, 1.02, 0], [s * 0.245, 1.012, 0], [s * 0.25, 0.99, 0]], 0.013, 14); });
  k.at(side * (W / 2 + 0.26), 0, L * 0.36, () => { const g = k.g('walnut'); g.color(1.1, 1, 0.92, 0.4).lathe([{ r: 0.13, y: 0 }, { r: 0.125, y: 0.16 }, { r: 0.13, y: 0.36 }, { r: 0.165, y: 0.43 }, { r: 0.165, y: 0.45, hard: true }, { r: 0.0001, y: 0.452 }], 36); k.at(0, 0.452, 0, () => towels(k, 2)); k.block(0, 0, 0.3, 0.3); });
}
/** rain shower on a wall (z = 0) */
export function shower(k) { const b = k.g('brass'); b.tube([[0, 0.98, 0.05], [0, 2.18, 0.05], [0, 2.22, 0.07], [0, 2.235, 0.11], [0, 2.235, 0.42]], 0.011, 12); b.at(0, 2.205, 0.42, () => b.cylinder(0.125, 0, 0.012, 40, { bevel: 0.002 }).cylinder(0.02, 0.012, 0.04, 16)); b.at(0, 1.08, 0, () => b.box(-0.14, -0.022, 0.03, 0.14, 0.022, 0.075, { bevel: 0.008 })); b.tube([[0.10, 1.10, 0.075], [0.10, 1.35, 0.10], [0.10, 1.62, 0.06]], 0.006, 8); b.at(0.10, 1.62, 0.05, () => b.cylinder(0.020, 0, 0.20, 16), 0, 0.5); }
/** towels on a ladder rail against a wall (z = 0) */
export function towelRail(k, second = 'linen') { const b = k.g('brass'); for (const x of [-0.32, 0.32]) b.tube([[x, 0.55, 0.075], [x, 1.70, 0.075]], 0.010, 12); for (const y of [0.62, 0.88, 1.14, 1.40, 1.64]) b.tube([[-0.32, y, 0.075], [0.32, y, 0.075]], 0.008, 10); for (const [x, y] of [[-0.32, 0.70], [0.32, 0.70], [-0.32, 1.58], [0.32, 1.58]]) b.tube([[x, y, 0], [x, y, 0.075]], 0.007, 8); k.at(-0.02, 1.648, 0.075, () => towel(k, 0.46, 0.52, { seed: 2 })); k.at(0.04, 1.148, 0.075, () => towel(k, 0.42, 0.40, { mat: second, seed: 5, tone: 0.9 })); k.block(0, 0.08, 0.7, 0.2); }
