import * as THREE from 'three';
import { U } from '../engine/uniforms.js';
import { ROOM_SIZE } from '../world/materials.js';

/*
 * DEV only: `await __v2.facade()` photographs rooms of the finished residences for the windows of all the other storeys: lamps in rgb, daylight in alpha,
 * zero where one looks out through a window. Afterwards: python scripts/assets/build_textures.py - <ktx.exe> rooms
 * kind: 0 living, 1 dining, 2 sleeping · at: camera (storey coordinates) · half: half the size of the room · turn: quarter turns that bring its windows to +z
 */
export const ROOMS = [
  { flat: 'signature', kind: 0, at: [-5.6, 1.6, 5.8], half: [4.3, 5.6] }, { flat: 'classic', kind: 0, at: [-5.6, 1.6, 5.8], half: [4.3, 5.6] }, { flat: 'family', kind: 0, at: [-0.5, 1.6, 5.8], half: [4.9, 5.6] }, { flat: 'loft', kind: 0, at: [-5.4, 1.6, 6.3], half: [4.5, 5.2] },
  { flat: 'signature', kind: 1, at: [1.575, 1.6, 5.8], half: [2.9, 5.6] }, { flat: 'classic', kind: 1, at: [1.575, 1.6, 5.8], half: [2.9, 5.6] }, { flat: 'panorama', kind: 1, at: [1.65, 1.6, 5.9], half: [2.9, 5.5] }, { flat: 'loft', kind: 1, at: [1.25, 1.6, 8.0], half: [2.7, 3.5] },
  { flat: 'signature', kind: 2, at: [7.25, 1.6, 8.0], half: [2.65, 3.4] }, { flat: 'classic', kind: 2, at: [7.25, 1.6, 8.0], half: [2.65, 3.4] }, { flat: 'family', kind: 2, at: [-7.5, 1.6, 8.1], half: [2.2, 3.4] }, { flat: 'panorama', kind: 2, at: [-1.9, 1.6, -8.3], half: [2.4, 3.7], turn: 2 },
];

export async function photographRooms(engine, world, list = ROOMS) {
  const apt = world.apartment, r = engine.renderer, S = ROOM_SIZE, C = 1024, order = [...list].sort((a, b) => a.kind - b.kind), was = apt.floor, box = [], days = {}, opt = { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter };
  const A = new THREE.WebGLCubeRenderTarget(C, opt), B = new THREE.WebGLCubeRenderTarget(C, opt), black = new THREE.WebGLCubeRenderTarget(1), out = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false }), cam = new THREE.CubeCamera(0.05, 60, null), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({ uniforms: { uA: { value: A.texture }, uB: { value: B.texture }, uT: { value: 0 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform samplerCube uA, uB; uniform float uT;
      vec3 dir(vec2 p){ vec3 d = vec3(p.x, 1. - abs(p.x) - abs(p.y), p.y); if (d.y < 0.) d.xz = (1. - abs(d.zx)) * vec2(d.x < 0. ? -1. : 1., d.z < 0. ? -1. : 1.); d = normalize(d); float c = cos(uT), s = sin(uT); return vec3(d.x * c + d.z * s, d.y, d.z * c - d.x * s); }
      void main(){ vec4 a = vec4(0.), b = vec4(0.); for (int i = 0; i < 9; i++) { vec3 d = dir(clamp(vUv + (vec2(i % 3, i / 3) - 1.) * .667 / float(${S}), -1., 1.)); a += textureLod(uA, d, 0.); b += textureLod(uB, d, 0.); } a /= 9.; b /= 9.;
        vec3 e = min(a.rgb, vec3(12.)); e = sqrt(e / (1. + e)); float l = min(dot(b.rgb, vec3(.3, .59, .11)) / max(b.a, .05), 6.); l = sqrt(l / (1. + l)); gl_FragColor = vec4(e, b.a < .5 ? 0. : .1 + .9 * l); }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  for (const [i, q] of order.entries()) {
    const f = await apt.ready(q.flat); days[q.flat] = f.day; apt.open(f.spec.home); f.applyLight(0); const scene = new THREE.Scene(), home = f.group.parent, hidden = [], day = f.light.uLight.value, keep = day.clone(), sun = U.uSunCol.value.clone(), y = f.group.position.y;
    scene.add(f.group); for (const m of [...f.meshes, ...f.back]) if (/terrace\||sheer|concrete|back-|contact/.test(m.name)) { m.visible = false; hidden.push(m); } for (const u of Object.values(f.rooms)) u.uRoom.value = black.texture;
    f.photograph(() => { r.setClearColor(0x000000, 0); cam.position.set(q.at[0], q.at[1] + y, q.at[2]); cam.updateMatrixWorld(true); U.uSunCol.value.setRGB(0, 0, 0); for (const [rt, v] of [[A, [0, 0, 0, 1]], [B, [1, 1, 1, 0]]]) { day.set(...v); cam.renderTarget = rt; cam.update(r, scene); } mat.uniforms.uT.value = (q.turn || 0) * Math.PI / 2; r.setRenderTarget(out); r.render(quad, flatCam); });
    const px = new Uint8Array(S * S * 4); r.readRenderTargetPixels(out, 0, 0, S, S, px); await fetch(`/__v2/shot?name=room-${i}.bin`, { method: 'POST', body: px }); box.push([q.half[0], 1.52, q.half[1], q.at[1] - 1.52]);
    U.uSunCol.value.copy(sun); day.copy(keep); hidden.forEach((m) => { m.visible = true; }); home.add(f.group); for (const u of Object.values(f.rooms)) u.uRoom.value = u.rt?.texture || U.uEnvA.value;
  }
  apt.open(was); [A, B, black, out].forEach((t) => t.dispose()); mat.dispose(); quad.geometry.dispose();
  const meta = { stamp: Date.now().toString(36), variants: order.length / 3, box, day: days.signature }; await fetch('/__v2/shot?name=rooms.json', { method: 'POST', body: JSON.stringify(meta) }); return meta;
}
