/* Workers that model a residence or paint the pictures, away from the main thread. A residence is asked for when somebody is about to enter it. */
const run = (name, onData) => new Promise((ok, no) => { const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module', name }); w.onmessage = (e) => { if (onData(e.data)) { w.terminate(); ok(); } }; w.onerror = (e) => { w.terminate(); no(new Error(e.message || 'worker failed')); }; });
const safe = async (what, fn) => { try { return await fn(); } catch (e) { console.warn(`${what}: made on the main thread`, e); return null; } };

/** resolves to { hash, blocks, size, parts }, or to null when workers are not available */
export const assembleFlat = (id) => safe(id, async () => { let out; await run(id, (d) => { out = d; return true; }); return out; });
export const paintPictures = () => safe('pictures', async () => { const out = []; await run('pictures', (d) => { out[d.i] = d.b; return out.filter(Boolean).length === d.n; }); return out; });
