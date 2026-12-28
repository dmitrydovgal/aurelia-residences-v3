/**
 * Checks the residences without a GPU: `node scripts/v2-plans.mjs [id …]` builds each one, then looks whether every room can be reached on foot from the
 * living room, whether the marked viewpoints are free, and measures floor areas from the plan.
 */
import { spawn } from 'node:child_process';
import { TYPES } from '../src/v2/apartment/homes.js';
import { FLATS } from '../src/v2/apartment/flats.js';
import { Nav, BODY } from '../src/v2/experience/nav.js';

if (!process.argv[2]) { // all of them at the same time, a process each
  const run = (id) => new Promise((ok) => { let out = ''; const p = spawn(process.execPath, [process.argv[1], id]); p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { out += b; }); p.on('close', (c) => { console.log(out.trimEnd()); ok(c); }); });
  process.exit((await Promise.all(Object.keys(TYPES).map(run))).some(Boolean) ? 1 : 0);
}
let bad = 0; const no = (...a) => { bad++; console.log('  ✗', ...a); };
for (const id of process.argv.slice(2)) {
  const T = TYPES[id], P = T.plan, t = performance.now(); let d; try { d = FLATS[id].build(); } catch (e) { no(id, e.stack.split('\n').slice(0, 4).join('\n')); continue; }
  const tris = d.parts.reduce((a, p) => a + p.geo.index.count / 3, 0), vert = d.parts.reduce((a, p) => a + p.geo.attributes.position.count, 0), rooms = new Set(d.parts.map((p) => p.room)); console.log(`${id}: ${d.parts.length} parts, ${(tris / 1000).toFixed(0)}k triangles, ${(vert / 1000).toFixed(0)}k vertices, atlas ${d.size} filled to ${Math.max(...d.rects.map((r) => r.y + r.h))}, ${d.lights.length} lamps, ${Math.round(performance.now() - t)} ms, hash ${d.hash}`);
  let nan = 0; for (const p of d.parts) for (const v of p.geo.attributes.position.array) if (!Number.isFinite(v)) nan++; if (nan) no('numbers missing in the geometry', nan);
  const nav = new Nav(d.blocks, P, FLATS[id].home), area = {}; for (const r of rooms) { const q = FLATS[id].probeOf[r] || r; if (!FLATS[id].probes[q]) no('no probe for', r); }
  for (let x = -14; x < 14; x += 0.1) for (let z = -12; z < 15; z += 0.1) if (P.glass(x, z) > 0.03 && !P.solid(x, z)) { const r = P.room(x, z); area[r] = (area[r] || 0) + 0.01; }
  const from = { x: T.rooms.living.eye[0], z: T.rooms.living.eye[2] };
  for (const [k, r] of Object.entries(T.rooms)) {
    const e = { x: r.eye[0], z: r.eye[2] }, f = nav.free(e.x, e.z), way = nav.path(from, e), end = way && way[way.length - 1], at = P.room(e.x, e.z); console.log(`  ${k.padEnd(8)} ${(area[k] || 0).toFixed(1).padStart(6)} m²  free ${f.toFixed(2)}  way ${way ? way.total.toFixed(1) : '-'}`);
    if (at !== k) no(k, 'viewpoint stands in', at); if (f < BODY) no(k, 'viewpoint is too close to something'); if (!way) no(k, 'cannot be reached'); else if (Math.hypot(end.x - e.x, end.z - e.z) > 0.4) no(k, 'way ends elsewhere', end.x.toFixed(2), end.z.toFixed(2));
  }
}
process.exit(bad ? 1 : 0);
