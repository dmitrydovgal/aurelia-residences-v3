import * as THREE from 'three';
import { HASH, WORLD_PARS } from './glsl.js';
import { U, COMMON_DEFINES, ENV_SIZE } from './uniforms.js';

/*
 * One analytic evening sky, three moments of it (golden hour → dusk → night) and everything in between.
 * The same GLSL function paints the backdrop at full resolution and the environment cubes that light the scene, so
 * reflections, ambient light, haze and backdrop can never disagree.
 * The clouds are photographed (engine/photo.js): `photo` tints the picture, `look` is its saturation, how far its brightness is held back and its share.
 */
export const SUN_AZIMUTH = 50 * Math.PI / 180;   // from +z (river) towards +x
const SUN_DEG = 7;                                // low enough for shadows eight times as long as the houses are high
export const SUN_ELEVATION = SUN_DEG * Math.PI / 180;
export const sunDirection = (el = SUN_ELEVATION, az = SUN_AZIMUTH) =>
  new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));

/*
 * Linear radiances, solved backwards through the grade from the stills of the film. Three elevations (H horizon, M ≈ 6°, T ≈ 15°)
 * away from the sun (0) and on its side (1), one zenith; G: halo; C: clouds away / sunward side of the light; w: how wide the glow spreads.
 */
const KEYS = [
  { // golden hour: the sun stands a hand above the river
    Z: [0.34, 0.42, 0.72], T0: [0.52, 0.56, 0.84], M0: [0.86, 0.72, 0.80], H0: [1.02, 0.68, 0.56], T1: [1.45, 1.02, 0.88], M1: [2.60, 1.42, 0.66], H1: [2.80, 1.10, 0.28],
    G: [5.4, 2.9, 0.95], C0: [0.52, 0.42, 0.50], C1: [3.0, 1.75, 1.05], ground: [0.150, 0.110, 0.085], w: [0.10, 0.75],
    photo: [0.94, 0.66, 0.62], look: [1.25, 0.045, 0.90, 0], disc: 120, cloud: 0.42, stars: 0, sun: [7.6, 3.75, 1.38], el: SUN_DEG, night: 0.10, exposure: 1.0, haze: [0.00045, 165, 100, 0.985],
  },
  { // dusk: the sun has just gone, the glow stays
    Z: [0.095, 0.150, 0.350], T0: [0.175, 0.240, 0.480], M0: [0.270, 0.270, 0.440], H0: [0.300, 0.235, 0.330], T1: [0.62, 0.62, 0.95], M1: [1.90, 1.15, 0.90], H1: [2.05, 0.74, 0.27],
    G: [1.5, 0.75, 0.30], C0: [0.180, 0.175, 0.280], C1: [1.10, 0.52, 0.42], ground: [0.036, 0.034, 0.042], w: [0.05, 0.46],
    photo: [0.250, 0.205, 0.285], look: [1.30, 0.085, 0.80, 0], disc: 0, cloud: 0.46, stars: 0, sun: [0, 0, 0], el: -2, night: 0.72, exposure: 1.45, haze: [0.00046, 140, 90, 0.98],
  },
  { // night
    Z: [0.0070, 0.0165, 0.0330], T0: [0.0150, 0.0320, 0.0585], M0: [0.0185, 0.0345, 0.0580], H0: [0.0240, 0.0325, 0.0465], T1: [0.052, 0.115, 0.205], M1: [0.250, 0.270, 0.280], H1: [0.540, 0.300, 0.125],
    G: [0.120, 0.060, 0.022], C0: [0.0165, 0.0260, 0.0410], C1: [0.110, 0.085, 0.080], ground: [0.0080, 0.0085, 0.0105], w: [0.12, 0.62],
    photo: [0.0170, 0.0225, 0.0370], look: [0.85, 0.32, 0.55, 0], disc: 0, cloud: 0.48, stars: 1, sun: [0, 0, 0], el: -8, night: 1, exposure: 2.5, haze: [0.00034, 120, 80, 0.965],
  },
];

export const SKY_PARS = /* glsl */ `
uniform vec3 uZ, uT0, uM0, uH0, uT1, uM1, uH1, uG, uC0, uC1, uGround, uSkySun;
uniform vec4 uSkyK;                 // disc intensity, cloud cover, stars, drift time
uniform vec2 uSkyW;
uniform sampler2D uNoise, uPhoto;
uniform vec4 uPhotoC, uPhotoL;          // tint and share · saturation, compression, –, drift time
vec4 nz(vec2 p){ return texture(uNoise, p); }
/* thin high cloud: streaks combed along the wind plus a little puffiness; returns (density, relief) */
vec2 skyCloud(vec2 p, float cover){
  mat2 R = mat2(.819, .574, -.574, .819);
  p = R * p; p.x += uSkyK.w * .0022;
  vec2 w = nz(p * vec2(.040, .085)).rg - .5;
  vec2 q = p * vec2(.045, .150) + w * vec2(.14, .40);
  float a = nz(q).r, b = nz(q * vec2(2.3, 2.9) + .31).g, c = nz(q * vec2(4.7, 8.1) + w * .5).r, d = nz(q * vec2(9., 23.) + .7).g;
  float bank = nz(p * vec2(.013, .021) + .13).r;               // large empty and busy regions
  float n = a * .50 + b * .27 + c * .15 + d * .08 + (bank - .5) * .95;
  float den = smoothstep(1.08 - cover, 1.42 - cover, n + .18); den *= den * (3. - 2. * den);
  return vec2(den, clamp((a - nz(q + vec2(.016, .012)).r) * 3.2 + .5, 0., 1.));
}
/* the photographed sky, sun in the middle of the picture. The clouds travel: two copies are carried along the wind and take turns, so the sun stays where it is */
vec3 photoAt(vec3 d){
  float az = atan(d.x, d.z) - atan(uSkySun.x, uSkySun.z), el = asin(clamp(d.y, 0., 1.));
  vec3 e = textureLod(uPhoto, vec2(.5 - az / 6.2831853, 1. - max(el / 1.5707963, .0015)), 0.).rgb; e = min(e * e, vec3(.985)); return e / (1. - max(e.r, max(e.g, e.b)));
}
vec3 skyPhoto(vec3 d){
  float k = d.y + .20, t = uPhotoL.w / 110.; vec2 f = fract(vec2(t, t + .5)); float w = abs(2. * f.x - 1.); vec2 wind = vec2(.34, .20);
  vec2 p = d.xz + wind * (f.x - .5) * k, q = d.xz + wind * (f.y - .5) * k; vec3 a = photoAt(normalize(vec3(p.x, d.y + 1e-4, p.y))), b = photoAt(normalize(vec3(q.x, d.y + 1e-4, q.y)));
  vec3 c = mix(a, b, w); c /= 1. + uPhotoL.y * max(c.r, max(c.g, c.b)); return max(vec3(0.), mix(vec3(dot(c, vec3(.3, .59, .11))), c, uPhotoL.x)) * uPhotoC.rgb;
}
vec3 skyRadiance(vec3 d0, float detail){
  vec3 d = vec3(d0.x, max(d0.y, 0.), d0.z);
  vec2 sxz = normalize(uSkySun.xz); vec2 dxz = d.xz / max(1e-4, length(d.xz));
  float az = dot(dxz, sxz) * .5 + .5, e = max(d.y, 0.);
  float side = smoothstep(uSkyW.x, uSkyW.y, az) * mix(1., .55, smoothstep(.25, .9, e));
  vec3 H = mix(uH0, uH1, side), M = mix(uM0, uM1, side * side), T = mix(uT0, uT1, side * side);
  vec3 col = mix(H, M, smoothstep(.012, .115, e)); col = mix(col, T, smoothstep(.07, .27, e)); col = mix(col, uZ, smoothstep(.16, .95, e));
  float mu = clamp(dot(d, uSkySun), 0., 1.), m2 = mu * mu;
  vec3 halo = uG * (m2 * m2 * .10 + pow(mu, 14.) * .22 + pow(mu, 90.) * .45 + pow(mu, 700.) * 1.3);
  col += halo;
  if (d.y > .004) {
    vec2 p = d.xz / (d.y + .13);                               // a gently curved dome
    vec2 c = skyCloud(p, uSkyK.y);
    float fade = smoothstep(.02, .17, d.y);
    vec3 lit = mix(uC0, uC1, clamp(side * .85 + (c.y - .5) * .5, 0., 1.)); lit = mix(lit, col * 1.25, .35);
    col = mix(col, lit + halo * .5, c.x * fade * .62);
    // long flat streaks near the horizon, darker than the glow behind them
    vec2 h = vec2(atan(d.x, d.z), d.y);
    float s = nz(vec2(h.x * .55 + uSkyK.w * .0002, h.y * 2.3)).r * .60 + nz(vec2(h.x * 1.7 + .2, h.y * 6.5 + .37)).g * .30 + nz(vec2(h.x * 5.1, h.y * 15.)).r * .10;
    float band = smoothstep(.545, .70, s) * smoothstep(.012, .05, d.y) * (1. - smoothstep(.14, .30, d.y));
    col = mix(col, mix(uC0, mix(uC0, uC1, .40), side), band * .62);
  }
  // the picture brings the clouds, the gradient keeps the colours of the hour: strongest at the horizon, warm towards the sun
  if (uPhotoC.a > 0.) col = mix(col, skyPhoto(d) * mix(vec3(1.), vec3(1.30, .90, .58), side) + halo * .45, uPhotoC.a * mix(.45, 1., smoothstep(.0, .34, e)));
  if (uSkyK.z > 0. && detail > .5) {
    vec3 sp = d * 190.; vec3 id = floor(sp); float r = hash13(id);
    vec3 o = fract(sp) - .5 - (vec3(hash13(id + 7.), hash13(id + 13.), hash13(id + 19.)) - .5) * .6;
    col += vec3(.75, .85, 1.) * smoothstep(.10, .0, length(o)) * step(.9925, r) * uSkyK.z * smoothstep(.14, .6, d.y) * .30 * fract(r * 971.);
  }
  if (uSkyK.x > 0. && detail > .5) col += vec3(1., .80, .52) * uSkyK.x * smoothstep(.99988, .99996, mu);
  if (d0.y < 0.) col = mix(col, uGround, smoothstep(0., .10, -d0.y));
  return col;
}
`;

/** tileable noise for the sky, water and terrain: R fbm · G fbm (other seed, finer) · B billows · A cells */
function bakeNoise(renderer, size = 512) {
  const rt = new THREE.WebGLRenderTarget(size, size, {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
  });
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `varying vec2 vUv; ${HASH}
      vec2 g(vec2 i, float per, float sd){ i = mod(i, per); float a = hash12(i + sd) * 6.2831853; return vec2(cos(a), sin(a)); }
      float pn(vec2 p, float per, float sd){ vec2 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6.-15.)+10.);
        return mix(mix(dot(g(i,per,sd), f), dot(g(i+vec2(1,0),per,sd), f-vec2(1,0)), u.x), mix(dot(g(i+vec2(0,1),per,sd), f-vec2(0,1)), dot(g(i+vec2(1,1),per,sd), f-vec2(1,1)), u.x), u.y); }
      float fb(vec2 uv, float per, float sd){ float a = .5, s = 0.; for (int i = 0; i < 7; i++) { s += a * pn(uv * per, per, sd + float(i) * 17.); per *= 2.; a *= .5; } return s; }
      float bl(vec2 uv, float per, float sd){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * abs(pn(uv * per, per, sd + float(i) * 11.)); per *= 2.; a *= .5; } return s; }
      float ce(vec2 uv, float per, float sd){ vec2 p = uv * per, i = floor(p), f = fract(p); float m = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
        vec2 o = vec2(x, y); vec2 h = hash22(mod(i + o, per) + sd); m = min(m, length(o + h - f)); } return m; }
      void main(){ gl_FragColor = vec4(fb(vUv, 4., 3.) * .95 + .5, fb(vUv, 8., 51.) * .95 + .5, bl(vUv, 5., 90.) * 1.6, ce(vUv, 24., 7.)); }`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const old = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(q, cam); renderer.setRenderTarget(old);
  q.geometry.dispose(); mat.dispose();
  return rt.texture;
}

const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** interpolated state of the evening, t: 0 golden hour · 1 dusk · 2 night */
export function eveningAt(t) {
  const x = Math.min(1.9999, Math.max(0, t)), i = Math.floor(x), f = x - i, a = KEYS[i], b = KEYS[i + 1];
  const o = { i, f };
  for (const k of Object.keys(a)) o[k] = Array.isArray(a[k]) ? (a[k].length === 3 ? lerp3(a[k], b[k], f) : a[k].map((v, j) => lerp(v, b[k][j], f))) : lerp(a[k], b[k], f);
  // direct sun is gone well before dusk
  const s = i === 0 ? Math.max(0, 1 - f * 1.9) : 0;
  o.sun = KEYS[0].sun.map((v, j) => v * s * [1, 0.86 + 0.14 * s, 0.62 + 0.38 * s][j]);
  o.disc = i === 0 ? KEYS[0].disc * Math.max(0, 1 - f * 2.2) : 0;
  return o;
}

const PAINT = [['uZ', 'Z'], ['uT0', 'T0'], ['uM0', 'M0'], ['uH0', 'H0'], ['uT1', 'T1'], ['uM1', 'M1'], ['uH1', 'H1'], ['uG', 'G'], ['uC0', 'C0'], ['uC1', 'C1'], ['uGround', 'ground']];

export class Sky {
  constructor(renderer) {
    this.renderer = renderer; this.photo = null;
    this.noise = bakeNoise(renderer);
    this.uniforms = {
      ...Object.fromEntries(PAINT.map(([u]) => [u, { value: new THREE.Color() }])), uSkyW: { value: new THREE.Vector2() }, uSkySun: { value: sunDirection() }, uSkyK: { value: new THREE.Vector4() },
      uNoise: { value: this.noise }, uPhoto: { value: null }, uPhotoC: { value: new THREE.Vector4() }, uPhotoL: { value: new THREE.Vector4() },
    };
    this.material = new THREE.ShaderMaterial({
      name: 'sky', side: THREE.BackSide, depthWrite: false, depthTest: true, defines: COMMON_DEFINES,
      uniforms: { ...U, ...this.uniforms, uDetail: { value: 1 } },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.);
#ifdef USE_REVERSED_DEPTH_BUFFER
        gl_Position = vec4(p.xy, 0., p.w);
#else
        gl_Position = p.xyww;
#endif
      }`,
      fragmentShader: `varying vec3 vDir; uniform float uDetail; ${HASH} ${WORLD_PARS} ${SKY_PARS}
        void main(){ gl_FragColor = finalizeNoHaze(skyRadiance(normalize(vDir), uDetail), 1.); }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), this.material);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; // after opaque geometry: only the visible sky is shaded
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.env = []; this.probe = new THREE.Vector3(0, 52, 16);
  }

  setPhoto(t) { this.photo = t; this.uniforms.uPhoto.value = t; }

  /** paints the state t into the sky uniforms (also used by the captures) */
  setPalette(e, drift = 0) {
    const u = this.uniforms;
    for (const [k, key] of PAINT) u[k].value.setRGB(...e[key]);
    u.uSkyW.value.set(...e.w);
    u.uSkySun.value.copy(sunDirection(Math.max(0.5, e.el) * Math.PI / 180));
    u.uSkyK.value.set(e.disc, e.cloud, e.stars, drift); u.uPhotoC.value.set(...e.photo, this.photo ? e.look[2] : 0); u.uPhotoL.value.set(e.look[0], e.look[1], 0, drift);
  }

  /** prefiltered environment for each key moment: the sky plus `extra` objects (the city and the river, seen from the tower) */
  bakeEnvironments(extra = []) {
    const scene = new THREE.Scene(), parents = extra.map((o) => o.parent), home = this.mesh.parent;
    scene.add(this.mesh, ...extra);
    this.material.uniforms.uDetail.value = 0;
    const next = [];
    for (let k = 0; k < KEYS.length; k++) {
      this.apply(k, 0); U.uRaw.value = 1;
      next[k] = this.pmrem.fromScene(scene, 0, 1, 9000, { size: ENV_SIZE, position: this.probe }).texture;
      // the first round lights the city with the bare sky, so its reflections are already plausible
      if (!this.env[k]) this.env[k] = next[k];
    }
    this.env = next;
    U.uRaw.value = 0; this.material.uniforms.uDetail.value = 1;
    extra.forEach((o, i) => parents[i]?.add(o)); home?.add(this.mesh);
  }

  /** set the moment of the evening for the whole world */
  apply(t, drift) {
    const e = eveningAt(t);
    this.setPalette(e, drift);
    U.uEnvA.value = this.env[e.i] || null; U.uEnvB.value = this.env[e.i + 1] || this.env[e.i] || null; U.uEnvMix.value = e.f;
    U.uSunCol.value.setRGB(...e.sun);
    U.uSunDir.value.copy(sunDirection());
    U.uNight.value = e.night;
    U.uHaze.value.set(...e.haze);
    U.uExposure.value = e.exposure;
    return e;
  }
}
