import { ROOMS } from './rooms.meta.js';
import { DIV, PART, BATH_Z, SLIDER } from './plan.meta.js';
import { outline, offsetPath, PATTERNS, patternOf, terraceDepth, crownEdge, HALF, FRONT, RF, PENT, POOL, LEVELS } from '../world/plan.js';

/*
 * The six residences of the tower: who lives on which storey, the rooms, and the plan that navigation, flight and the little map share.
 * Storey coordinates; no three.js and no materials in here, the interface loads it before the engine.
 */
const arc = (cx, cz, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });

/* ---- the river half of the storey: Classic and Signature ---- */
const river = {
  edge: (k) => { const L = outline(); return offsetPath(L, (s) => terraceDepth(PATTERNS[patternOf(k)], s, L)).map((q) => [q.x, q.z]); }, edgeId: patternOf,
  front: FRONT, door: [SLIDER.living[0] + 1.84, SLIDER.living[1] - 0.03], grid: { x0: -14, z0: -0.4, nx: 281, nz: 162 },
  /** distance to the glass line, positive inside (the back half of the storey does not belong to the flat) */
  glass(x, z) { const ax = Math.abs(x); return z > FRONT - RF && ax > HALF - RF ? RF - Math.hypot(ax - (HALF - RF), z - (FRONT - RF)) : Math.min(HALF - ax, FRONT - z); },
  inner: (x, z) => z - 0.02, outer: (x, z) => (z < 0.6 ? z - 0.6 : 1e9), far: (x, z, g) => g < -3.4 || (g < 0 && z < 0),
  room(x, z) { if (this.glass(x, z) < 0.02 || z > FRONT - 0.1) return 'terrace'; if (x > (PART.x0 + PART.x1) / 2) return z < BATH_Z + 0.07 ? 'bath' : 'bedroom'; if (x < (DIV.x0 + DIV.x1) / 2) return 'living'; return z < 5.0 ? 'kitchen' : 'dining'; },
  /** full-height walls */
  solid(x, z) {
    if (z < 0 && Math.abs(x) < 10) return true; if (x > DIV.x0 && x < DIV.x1 && z > DIV.z0 && z < DIV.z1) return true;
    if (x > PART.x0 && x < PART.x1 && z < FRONT && z > 0 && !(z > 5.70 && z < 6.75)) return true; return z > BATH_Z && z < BATH_Z + 0.15 && x > PART.x1 && x < HALF && !(x > 5.20 && x < 6.10);
  },
  // the way in: share of the flight, [x, height above the floor, z], yaw, pitch, lens
  flight: [[0.32, [-2.5, 3.4, 42], Math.PI, -0.055, 36], [0.47, [-2.8, 2.05, 21.5], Math.PI, -0.040, 43], [0.565, [-2.8, 1.74, 14.9], Math.PI - 0.02, -0.035, 50], [0.635, [-2.9, 1.62, 11.4], Math.PI - 0.22, -0.045, 55], [0.80, [-4.75, 1.57, 6.5], 1.85, -0.060, 60]], out: [-2.8, 2.3, 27],
  map: {
    view: [-14.2, -15.4, 28.4, 15.9], clip: -0.2, flat: [[-10, 0], ...arc(-6.4, 7.9, 3.6, 180, 90), ...arc(6.4, 7.9, 3.6, 90, 0), [10, 0]], back: 'M-10 0H10',
    areas: { living: [-9.9, DIV.x0, 0.05, 11.4], kitchen: [DIV.x1, PART.x0, 0.05, 5.0], dining: [DIV.x1, PART.x0, 5.0, 11.4], bedroom: [PART.x1, 9.9, BATH_Z + 0.15, 11.4], bath: [PART.x1, 9.9, 0.05, BATH_Z] }, round: ['living', 'bedroom'],
    label: { living: [-6.0, 6.2], kitchen: [1.7, 1.5], dining: [1.7, 8.0], bedroom: [7.2, 7.6], bath: [7.3, 2.2], terrace: [-0.6, 12.85] },
    walls: [[DIV.x0, DIV.z0, DIV.x1, DIV.z1], [PART.x0, 0, PART.x1, 5.7], [PART.x0, 6.75, PART.x1, 11.4], [PART.x1, BATH_Z, 5.2, BATH_Z + 0.16], [6.1, BATH_Z, 10, BATH_Z + 0.16]],
  },
};

/** walls of a plan as rectangles [x0, z0, x1, z1]; a wall across a door leaves it open */
const alongZ = (x0, x1, a, b, doors = []) => { const out = []; let s = a; for (const [p, q] of doors) { out.push([x0, s, x1, p]); s = q; } out.push([x0, s, x1, b]); return out; };
const alongX = (z0, z1, a, b, doors = []) => alongZ(z0, z1, a, b, doors).map(([z, x, w, y]) => [x, z, y, w]);
const within = (walls, x, z) => walls.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
const front = [[-10, 0], ...arc(-6.4, 7.9, 3.6, 180, 90), ...arc(6.4, 7.9, 3.6, 90, 0), [10, 0]];
/** river half with walls of its own */
const half = (walls, room, map, flight) => ({ ...river, room(x, z) { return this.glass(x, z) < 0.02 || z > FRONT - 0.1 ? 'terrace' : room(x, z); }, solid: (x, z) => (z < 0 && Math.abs(x) < 10) || within(walls, x, z), map: { view: river.map.view, clip: -0.2, flat: front, back: river.map.back, walls, ...map }, flight: [...river.flight.slice(0, 4), ...flight] });

/* ---- floors 5 to 7: one hall, the bathroom is a box standing in it ---- */
export const LOFT = { box: { x0: 0.5, x1: 4.72, z1: 4.4, door: [2.05, 2.95] }, slab: { x0: 4.5, x1: 4.7, z0: 5.7, z1: 9.3 }, door: -1.3 };
const { box: BX, slab: SL } = LOFT;
const loft = half([[BX.x0, 0, BX.x0 + 0.12, BX.z1], [BX.x0, BX.z1 - 0.12, BX.x1, BX.z1], ...alongZ(BX.x1 - 0.12, BX.x1, 0, BX.z1, [BX.door]), [SL.x0, SL.z0, SL.x1, SL.z1]],
  (x, z) => (x > SL.x1 ? 'bedroom' : z < BX.z1 && x > BX.x0 ? 'bath' : x > -0.9 && z > 4 ? 'dining' : z < 4 ? 'kitchen' : 'living'), {
    areas: { living: [-9.9, -0.9, 4.0, 11.4], kitchen: [-9.9, BX.x0, 0.05, 4.0], dining: [-0.9, SL.x0, BX.z1, 11.4], bedroom: [SL.x1, 9.9, 0.05, 11.4], bath: [BX.x0 + 0.1, BX.x1 - 0.1, 0.05, BX.z1 - 0.1] }, round: ['living', 'bedroom'],
    label: { living: [-5.7, 6.9], kitchen: [-4.6, 1.5], dining: [1.8, 9.7], bedroom: [7.5, 4.6], bath: [2.6, 1.7], terrace: [-0.6, 12.85] },
  }, [[0.80, [-2.5, 1.57, 5.6], 1.5, -0.06, 60]]);

/* ---- floors 11 to 13: parents left, children right, everybody in the middle ---- */
export const FAMILY = { west: { x0: -5.66, x1: -5.46, door: [5.6, 6.5, 2.4] }, east: { x0: 4.45, x1: 4.69, door: [5.75, 6.65, 2.4], opening: [1.0, 3.7, 2.46] }, bathZ: [4.4, 4.55], bathDoor: [-6.72, -5.80, 2.4], door: 2.1 };
const { west: FW, east: FE, bathZ: [FZ, FY] } = FAMILY;
const family = half([...alongZ(FW.x0, FW.x1, 0, 11.4, [FW.door]), ...alongZ(FE.x0, FE.x1, 0, 11.4, [FE.opening, FE.door]), ...alongX(FZ, FY, -10, FW.x0, [FAMILY.bathDoor]), [FE.x1, FZ, 10, FY]],
  (x, z) => (x < (FW.x0 + FW.x1) / 2 ? (z < FZ + 0.07 ? 'bath' : 'bedroom') : x > (FE.x0 + FE.x1) / 2 ? (z < FZ + 0.07 ? 'kitchen' : 'second') : x > -0.3 && z > 5.6 ? 'dining' : 'living'), {
    areas: { living: [FW.x1, FE.x0, 0.05, 11.4], dining: [-0.3, FE.x0, 5.6, 11.4], kitchen: [FE.x1, 9.9, 0.05, FZ], bedroom: [-9.9, FW.x0, FY, 11.4], second: [FE.x1, 9.9, FY, 11.4], bath: [-9.9, FW.x0, 0.05, FZ] }, round: ['second', 'bedroom'],
    label: { living: [-1.6, 3.4], dining: [1.9, 9.9], kitchen: [7.3, 1.6], bedroom: [-7.8, 7.9], second: [7.4, 7.9], bath: [-7.8, 1.9], terrace: [-0.6, 12.85] },
  }, [[0.80, [-0.5, 1.57, 6.3], 1.7, -0.06, 60]]);

/* ---- floors 18 to 20: a whole storey around the lift core ---- */
export const PANO = { core: { x0: -10, x1: -4.6, z0: -9.6, z1: -2.9 }, wall: [-3.6, -3.4], bath: { x0: 0.25, x1: 0.45, x2: 4.15, x3: 4.35, door: [-5.85, -4.85, 2.4] }, doors: { second: [-3.6, -2.7, 2.4], bedroom: [4.75, 5.65, 2.4] }, entry: -5.75 };
const { core: PC, wall: [PN, PS], bath: PB } = PANO, PW = [[-10, -12, PC.x1, PC.z1], ...alongX(PN, PS, PC.x1, 10, [PANO.doors.second, PANO.doors.bedroom]), [PB.x0, -12, PB.x1, PN], ...alongZ(PB.x2, PB.x3, -12, PN, [PB.door])];
const panorama = { ...river, grid: { x0: -14, z0: -12.4, nx: 281, nz: 282 },
  glass(x, z) { const ax = Math.abs(x); if (z > 7.9 && ax > 6.4) return 3.6 - Math.hypot(ax - 6.4, z - 7.9); if (z < -9.4 && ax > 7.4) return 2.6 - Math.hypot(ax - 7.4, z + 9.4); return Math.min(HALF - ax, FRONT - z, z + 12); },
  inner: () => 1e9, room(x, z) { if (this.glass(x, z) < 0.02 || z > FRONT - 0.1) return 'terrace'; if (z < (PN + PS) / 2) return x < (PB.x0 + PB.x1) / 2 ? 'second' : x < (PB.x2 + PB.x3) / 2 ? 'bath' : 'bedroom'; return x > 4.56 ? 'kitchen' : x > -1.2 && z > 2.6 ? 'dining' : 'living'; }, solid: (x, z) => within(PW, x, z),
  flight: [...river.flight.slice(0, 4), [0.80, [-1.7, 1.57, 4.4], 1.6, -0.06, 60]],
  map: {
    view: [-14.2, -15.4, 28.4, 28.2], clip: -0.2, flat: [[-10, -9.4], [-10, 7.9], ...arc(-6.4, 7.9, 3.6, 180, 90), ...arc(6.4, 7.9, 3.6, 90, 0), ...arc(7.4, -9.4, 2.6, 0, -90), ...arc(-7.4, -9.4, 2.6, -90, -180)], core: [-10, -12, PC.x1, PC.z1], walls: PW.slice(1),
    areas: { living: [-9.9, 4.56, PS, 11.4], dining: [-1.2, 4.56, 2.6, 11.4], kitchen: [4.56, 9.9, PS, 11.4], bedroom: [PB.x3, 9.9, -11.9, PN], second: [PC.x1, PB.x0, -11.9, PN], bath: [PB.x1, PB.x2, -11.9, PN] }, round: ['living', 'kitchen', 'bedroom'],
    label: { living: [-5.7, 0.4], dining: [1.65, 9.6], kitchen: [7.4, 3.9], bedroom: [7.5, -5.4], second: [-2.0, -5.2], bath: [2.3, -7.4], terrace: [-0.6, 12.85] },
  },
};

/* ---- floor 21: the whole pavilion, the terrace runs around three sides ---- */
export const P21 = { wall: [-2.2, -2.0], door: [2.2, 3.25], bath: [1.5, 1.7], bathDoor: [-4.45, -3.45], core: [-2.4, -2.2], fire: { x0: -1.78, x1: -1.22, z0: 0.3, z1: 4.1 }, slider: [-2.7, 0.9] };
const crown = {
  edge: () => crownEdge().map((q) => [q.x, q.z]), edgeId: () => 'crown',
  front: PENT.front, door: [P21.slider[0] + 1.84, P21.slider[1] - 0.03], grid: { x0: -13, z0: -10.8, nx: 261, nz: 256 },
  glass(x, z) {
    const ax = Math.abs(x), { half: h, front: f, back: b, rf, rb } = PENT; if (ax > h - rf && z > f - rf) return rf - Math.hypot(ax - (h - rf), z - (f - rf)); if (ax > h - rb && z < b + rb) return rb - Math.hypot(ax - (h - rb), z - (b + rb)); return Math.min(h - ax, f - z, z - b);
  },
  inner: () => 1e9, outer: (x, z) => (z < -0.8 ? z + 2.2 : 1e9), far: (x, z, g) => g < -8 || (g < 0 && z < -2.4),
  room(x, z) { if (this.glass(x, z) < 0.02) return 'terrace'; if (z < -2.1) return x > 1.6 ? 'bedroom' : 'bath'; if (x > -1.5) return 'living'; return z < 2.5 ? 'kitchen' : 'dining'; },
  solid(x, z) {
    const q = P21, i = (v, [a, b]) => v > a && v < b; if (Math.abs(x) > PENT.half) return false; if (i(z, q.wall) && !i(x, q.door)) return true;
    if (z < q.wall[0] && ((i(x, q.bath) && !i(z, q.bathDoor)) || (x < q.core[1]))) return true; return x > q.fire.x0 && x < q.fire.x1 && z > q.fire.z0 && z < q.fire.z1;
  },
  flight: [[0.30, [2.6, 5.2, 44], Math.PI, -0.085, 36], [0.46, [0.9, 3.6, 24], Math.PI, -0.075, 43], [0.57, [0.1, 2.35, 14.6], Math.PI, -0.060, 50], [0.68, [0, 1.70, 8.0], Math.PI - 0.10, -0.045, 55], [0.82, [0.35, 1.58, 3.2], Math.PI - 0.62, -0.050, 60]], out: [0, 3.2, 27],
  map: {
    view: [-13.6, -15.0, 27.2, 26.2], clip: -99, flat: [[-7.7, -8.6], ...arc(-4.7, 4.0, 3.0, 180, 90), ...arc(4.7, 4.0, 3.0, 90, 0), ...arc(5.7, -8.6, 2.0, 0, -90), ...arc(-5.7, -8.6, 2.0, -90, -180)],
    areas: { living: [-1.22, 7.6, -2.0, 6.9], kitchen: [-7.6, -1.78, -2.0, 2.5], dining: [-7.6, -1.78, 2.5, 6.9], bedroom: [1.7, 7.6, -10.5, -2.2], bath: [-2.2, 1.5, -10.5, -2.2] }, round: ['living', 'bedroom', 'dining'],
    label: { living: [3.2, 0.4], kitchen: [-4.7, 1.7], dining: [-4.7, 6.1], bedroom: [4.6, -9.3], bath: [-0.35, -5.6], terrace: [0, 8.1] }, water: [[POOL.x0, POOL.z0, POOL.x1, POOL.z1]], core: [-7.7, -10.6, -2.4, -2.2],
    walls: [[-7.7, -2.2, 2.2, -2.0], [3.25, -2.2, 7.7, -2.0], [1.5, -10.6, 1.7, -4.45], [1.5, -3.45, 1.7, -2.2], [-2.4, -10.6, -2.2, -2.2], [P21.fire.x0, P21.fire.z0, P21.fire.x1, P21.fire.z1]],
  },
};
export const PLANS = { river, loft, family, panorama, crown };

const PENTHOUSE = {
  living: { name: 'Lounge', area: 78.6, eye: [0.35, 1.58, -0.95], look: [3.9, 1.12, 4.6] },
  dining: { name: 'Dining room', area: 28.4, eye: [-2.35, 1.56, 2.75], look: [-5.3, 1.12, 5.4] },
  kitchen: { name: 'Kitchen', area: 25.7, eye: [-2.55, 1.56, 2.35], look: [-5.6, 1.10, -1.2] },
  bedroom: { name: 'Main bedroom', area: 49.2, eye: [3.05, 1.56, -3.75], look: [5.4, 1.0, -8.8] },
  bath: { name: 'Bathroom', area: 30.6, eye: [0.75, 1.56, -3.6], look: [-0.75, 1.0, -8.6] },
  terrace: { name: 'Pool terrace', area: 214, eye: [7.35, 1.66, 9.95], look: [-3.5, 0.55, 11.2] },
};

const LOFTY = {
  living: { name: 'Hall', area: 64.5, eye: [-1.95, 1.56, 4.35], look: [-6.1, 1.05, 7.7] },
  kitchen: { name: 'Kitchen', area: 41.8, eye: [-2.75, 1.56, 3.75], look: [-6.3, 1.05, 0.6] },
  dining: { name: 'Dining place', area: 39.0, eye: [0.35, 1.56, 10.35], look: [2.6, 1.15, 5.2] },
  bedroom: { name: 'Bedroom', area: 57.8, eye: [8.75, 1.56, 4.35], look: [5.5, 0.95, 8.4] },
  bath: { name: 'Bathroom', area: 17.1, eye: [3.75, 1.56, 3.55], look: [1.7, 0.95, 0.9] },
  terrace: { ...ROOMS.terrace },
};
const FAMILIAR = {
  living: { name: 'Great room', area: 85.8, eye: [3.05, 1.56, 1.35], look: [-2.9, 0.95, 5.2] },
  dining: { name: 'Dining place', area: 27.7, eye: [-0.10, 1.56, 6.15], look: [2.1, 1.05, 9.2] },
  kitchen: { name: 'Kitchen', area: 23.6, eye: [5.35, 1.56, 3.75], look: [8.0, 1.05, 0.7] },
  bedroom: { name: 'Main bedroom', area: 27.1, eye: [-6.85, 1.56, 7.55], look: [-9.0, 0.90, 4.9] },
  second: { name: 'Children’s room', short: 'Children', area: 33.9, eye: [5.50, 1.56, 9.10], look: [8.4, 0.85, 5.7] },
  bath: { name: 'Bathroom', area: 19.0, eye: [-6.55, 1.56, 3.75], look: [-8.7, 0.95, 0.9] },
  terrace: { ...ROOMS.terrace },
};
const STOREY = {
  living: { name: 'Living room', area: 159.2, eye: [-2.15, 1.58, -1.55], look: [-6.4, 1.0, 5.2] },
  dining: { name: 'Dining room', area: 51.0, eye: [-0.65, 1.56, 4.35], look: [2.3, 1.1, 8.6] },
  kitchen: { name: 'Kitchen and library', short: 'Kitchen', area: 77.5, eye: [5.2, 1.56, 3.6], look: [8.0, 1.05, -2.2] },
  bedroom: { name: 'Main bedroom', area: 45.9, eye: [8.75, 1.56, -4.65], look: [5.2, 0.95, -9.0] },
  second: { name: 'Second bedroom', short: 'Guests', area: 40.6, eye: [-0.55, 1.56, -4.45], look: [-3.8, 0.95, -8.6] },
  bath: { name: 'Bathroom', area: 31.0, eye: [3.4, 1.56, -5.0], look: [1.9, 1.0, -10.0] },
  terrace: { ...ROOMS.terrace },
};

export const TYPES = {
  loft: { id: 'loft', name: 'Loft', range: '5–7', line: 'One open hall of brick and blackened steel.', plan: loft, rooms: LOFTY },
  classic: { id: 'classic', name: 'Classic', range: '8–10', line: 'Pale ash, white plaster and an easy, open plan.', plan: river, rooms: ROOMS },
  family: { id: 'family', name: 'Family', range: '11–13', line: 'Two bedrooms around a great room of honey oak.', plan: family, rooms: FAMILIAR },
  signature: { id: 'signature', name: 'Signature', range: '14–17', line: 'Honed stone, walnut and hidden light.', plan: river, rooms: ROOMS },
  panorama: { id: 'panorama', name: 'Panorama', range: '18–20', line: 'The river on one side, the city on the other.', plan: panorama, rooms: STOREY },
  penthouse: { id: 'penthouse', name: 'Penthouse', range: '21', line: 'Under the stone ring, with a pool of its own.', plan: crown, rooms: PENTHOUSE },
};
export const typeOf = (k) => (k === LEVELS.crown ? 'penthouse' : k <= 7 ? 'loft' : k <= 10 ? 'classic' : k <= 13 ? 'family' : k <= 17 ? 'signature' : 'panorama');
export const homeOf = (k) => TYPES[typeOf(k)] || TYPES.signature;
