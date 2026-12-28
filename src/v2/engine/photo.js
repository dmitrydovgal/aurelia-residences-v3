import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

/*
 * Photographed sky and surfaces (Poly Haven, CC0), compressed for the GPU: scripts/assets/build_textures.py writes them to public/v2-data/tex.
 * Everything here is a refinement: without a file the drawn sky and the recipes of texgen.js take its place.
 */
const base = () => `${import.meta.env.BASE_URL}v2-data/`;
let shared = null, users = 0; // one transcoder for everything that is loaded at the start
const borrow = (renderer) => { users++; return shared ||= new KTX2Loader().setTranscoderPath(`${base()}basis/`).setWorkerLimit(3).detectSupport(renderer); }, giveBack = () => { if (!--users) { shared.dispose(); shared = null; } };
/** surface → metres covered by one tile */
const SURFACES = { limestone: 1.7, walnut: 1.0, oak: 1.83, linen: 0.271, leather: 0.40 };

export async function loadPhotos(renderer, quality) {
  const loader = borrow(renderer), low = quality.name === 'low', aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const get = async (name) => { try { return await loader.loadAsync(`${base()}tex/${name}.ktx2`); } catch (e) { console.warn(`${name}.ktx2 could not be loaded`, e); return null; } };
  const repeat = (t) => { if (t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; } return t; };
  const [sky, ...sets] = await Promise.all([get(low ? 'sky-small' : 'sky'), ...Object.entries(SURFACES).map(async ([n, T]) => { const [map, nrm] = (await Promise.all([get(`${n}-map`), get(`${n}-nrm`)])).map(repeat); return map && nrm ? [n, { map, nrm, tile: 1 / T }] : null; })]);
  if (sky) { sky.wrapS = THREE.RepeatWrapping; sky.wrapT = THREE.ClampToEdgeWrapping; sky.minFilter = sky.magFilter = THREE.LinearFilter; sky.colorSpace = THREE.NoColorSpace; }
  giveBack(); return { sky, surfaces: Object.fromEntries(sets.filter(Boolean)) };
}

/*
 * Pictures of twelve or more rooms for the windows of the façade: `__v2.facade()` takes them inside the finished residences, scripts/assets/build_textures.py packs them.
 * Three kinds (living, dining, sleeping) with the same number of variants each. box: half the size of the room and how far the camera stood above its middle.
 */
export const roomUniforms = () => { const map = new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1); map.needsUpdate = true; return { map: { value: map }, box: { value: Array.from({ length: 18 }, () => new THREE.Vector4(4, 1.5, 4, 0.1)) }, variants: { value: 1 }, on: { value: 0 }, day: { value: new THREE.Vector3(1, 1, 1) }, light: null }; };
export async function loadRooms(renderer, u, small = false) {
  const loader = borrow(renderer);
  try {
    const res = await fetch(`${base()}tex/rooms.json`); if (!res.ok || !/json/.test(res.headers.get('content-type') || '')) return; const meta = await res.json(), t = await loader.loadAsync(`${base()}tex/rooms${small ? '-small' : ''}.ktx2?v=${meta.stamp}`);
    t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 1; t.needsUpdate = true;
    u.map.value = t; meta.box.forEach((b, i) => u.box.value[i].set(...b)); u.variants.value = meta.variants; u.light = meta.day; u.on.value = 1;
  } catch (e) { console.warn('the pictures of the rooms could not be loaded', e); } finally { giveBack(); }
}
/** daylight in those rooms at a moment of the evening (0 … 2) */
export function roomDay(u, t) { if (!u.light) return; const i = Math.min(1, Math.floor(t)), f = t - i, a = u.light[i], b = u.light[i + 1], c = (j) => (a[j] + (b[j] - a[j]) * f) * 1.7; u.day.value.set(c(0) * 1.12, c(1), c(2) * 0.86); }
