import * as THREE from 'three';
import { rng } from '../engine/math.js';
import { WORLD_PARS } from '../engine/glsl.js';
import { U, COMMON_DEFINES } from '../engine/uniforms.js';

/*
 * Three loose flocks over the river and the roofs. A bird is a body and two hinged wings; path, flapping and gliding are worked out in the vertex shader,
 * so that nothing has to be updated but the time. The camera crosses their rounds: birds near it shrink away, or one would sweep across the picture as a black shape.
 */
const FLOCKS = [ // centre, radii of the round, height, seconds for one round, birds; a little larger than life and no farther out, or the soft background swallows them
  { c: [30, 110], r: [150, 62], y: 90, T: 78, n: 17, span: 3.0 },
  { c: [-90, -60], r: [112, 112], y: 106, T: -84, n: 12, span: 2.7 },
  { c: [125, 20], r: [92, 150], y: 72, T: 90, n: 9, span: 2.6 },
];

export class Birds {
  constructor(engine) {
    const r = rng(83), g = new THREE.InstancedBufferGeometry(), P = [], I = [], tri = (...v) => { v.forEach((q) => { I.push(P.length / 4); P.push(...q); }); };
    // x: along the wing, z: forward, w: 0 body, 0.5 inner wing, 1 tip
    tri([0, 0, 0.42, 0], [0.07, 0, -0.02, 0], [-0.07, 0, -0.02, 0]); tri([0.07, 0, -0.02, 0], [0, 0, -0.42, 0], [-0.07, 0, -0.02, 0]);
    for (const s of [-1, 1]) { tri([s * 0.03, 0, 0.18, 0], [s * 0.48, 0, 0.20, 0.5], [s * 0.45, 0, -0.03, 0.5]); tri([s * 0.03, 0, 0.18, 0], [s * 0.45, 0, -0.03, 0.5], [s * 0.03, 0, -0.10, 0]); tri([s * 0.48, 0, 0.20, 0.5], [s * 1.0, 0, 0.02, 1], [s * 0.45, 0, -0.03, 0.5]); }
    // three wants plain xyz positions: the place along the wing travels separately
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 4 !== 3), 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 4 === 3), 1)); g.setIndex(I);
    const A = [], B = [], C = []; for (const f of FLOCKS) for (let i = 0; i < f.n; i++) { A.push(f.c[0], f.c[1], f.r[0], f.r[1]); B.push(f.y + r.norm() * 3.5, f.T, r.norm() * 0.045 - i * 0.006, r()); C.push(r.norm() * 9, r.norm() * 9, f.span * r.range(0.42, 0.55), r.range(0.8, 1.25)); }
    for (const [n, a] of [['aRound', A], ['aFly', B], ['aOwn', C]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = A.length / 4;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'birds', side: THREE.DoubleSide, defines: { ...COMMON_DEFINES }, uniforms: U,
      vertexShader: `attribute float aW; attribute vec4 aRound, aFly, aOwn; uniform float uTime; varying vec3 vWp; varying float vUp;
        void main(){
          float t = uTime / aFly.y + aFly.z + aRound.x * .013, a = t * 6.2831853, s = sign(aFly.y); vec2 c = aRound.xy + aRound.zw * vec2(cos(a), sin(a)) + aOwn.xy + vec2(sin(uTime * .21 + aFly.w * 40.), cos(uTime * .17 + aFly.w * 70.)) * 3.;
          vec2 f = normalize(vec2(-sin(a), cos(a)) * aRound.zw) * s; vec3 F = vec3(f.x, 0., f.y), R = vec3(-f.y, 0., f.x);
          float beat = uTime * 9.5 * aOwn.w + aFly.w * 50., glide = smoothstep(.15, .55, sin(uTime * .33 + aFly.w * 30.)), w = aW, lift = mix(sin(beat) * .75, .16, glide) * abs(position.x) + mix(sin(beat - .9) * .35, -.02, glide) * max(0., w - .5) * 2.;
          vec3 p = R * position.x + F * position.z + vec3(0., 1., 0.) * (lift + sin(a * 5. + aFly.w * 9.) * 2.); vec3 at = vec3(c.x, aFly.x + sin(uTime * .13 + aFly.w * 6.) * 3., c.y);
          vWp = at + p * aOwn.z * smoothstep(40., 85., distance(at, cameraPosition)); vUp = .5 + .5 * lift; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
      fragmentShader: `${WORLD_PARS} varying vec3 vWp; varying float vUp; void main(){ gl_FragColor = finalize(vec3(.055, .050, .048) * (envAt(vec3(0., vUp > .5 ? 1. : -1., 0.), ENV_MAX_LOD) + uSunCol * .25), vWp, 1.); }` }));
    m.name = 'birds'; m.frustumCulled = false; engine.scene.add(m);
    engine.onUpdate(() => { m.visible = engine.evening < 1.55; }); // asleep at night
  }
}
