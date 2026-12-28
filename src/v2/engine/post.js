import * as THREE from 'three';
import { HASH } from './glsl.js';

/*
 * main (RGBA16F, multisampled, range-compressed) → soft background → bloom pyramid → one composite pass: decode, bloom, AgX, grade, vignette, grain.
 * The background is a layer of its own at half size: only what lies behind `focus` enters it, so the tower never bleeds into the blurred city.
 */
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DECODE = 'vec3 dec(vec3 c){ c = clamp(c, 0., .9994); return c / (1. - max(c.r, max(c.g, c.b))); }';

const pass = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({
  vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra,
});

export class Post {
  constructor(renderer, { samples = 4, bloomLevels = 6, blurTaps = 28 } = {}) {
    this.renderer = renderer; this.levels = bloomLevels;
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, samples, depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
    { const d = new THREE.DepthTexture(4, 4, THREE.FloatType); d.format = THREE.DepthFormat; d.minFilter = d.magFilter = THREE.NearestFilter; this.main.depthTexture = d; }
    const opt = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.farA = new THREE.WebGLRenderTarget(4, 4, opt); this.farB = new THREE.WebGLRenderTarget(4, 4, opt); this.focus = { from: 200, to: 1200, size: 0.62 };
    this.down = Array.from({ length: bloomLevels }, () => new THREE.WebGLRenderTarget(4, 4, opt));
    this.up = Array.from({ length: bloomLevels - 1 }, () => new THREE.WebGLRenderTarget(4, 4, opt));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry()
      .setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
      .setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)));
    this.quad.frustumCulled = false;

    this.mDown = pass(`varying vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; ${DECODE}
      vec3 s(vec2 o){ vec3 c = texture2D(uT, vUv + o * uPx).rgb; return uFirst > .5 ? min(dec(c), vec3(60.)) : c; }
      float k(vec3 c){ return uFirst > .5 ? 1. / (1. + max(c.r, max(c.g, c.b))) : 1.; }
      void main(){
        vec3 a = s(vec2(-1, -1)), b = s(vec2(1, -1)), c = s(vec2(-1, 1)), d = s(vec2(1, 1));
        vec3 e = s(vec2(-2, -2)), f = s(vec2(0, -2)), g = s(vec2(2, -2)), h = s(vec2(-2, 0)), i = s(vec2(0)), j = s(vec2(2, 0)), l = s(vec2(-2, 2)), m = s(vec2(0, 2)), n = s(vec2(2, 2));
        vec3 g0 = (a + b + c + d) * .25, g1 = (e + f + h + i) * .25, g2 = (f + g + i + j) * .25, g3 = (h + i + l + m) * .25, g4 = (i + j + m + n) * .25;
        float w0 = .5 * k(g0), w1 = .125 * k(g1), w2 = .125 * k(g2), w3 = .125 * k(g3), w4 = .125 * k(g4);
        gl_FragColor = vec4((g0 * w0 + g1 * w1 + g2 * w2 + g3 * w3 + g4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.);
      }`, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.mUp = pass(`varying vec2 vUv; uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uW;
      void main(){ vec3 s = texture2D(uT, vUv).rgb * 4.;
        s += (texture2D(uT, vUv + vec2(uPx.x, 0)).rgb + texture2D(uT, vUv - vec2(uPx.x, 0)).rgb + texture2D(uT, vUv + vec2(0, uPx.y)).rgb + texture2D(uT, vUv - vec2(0, uPx.y)).rgb) * 2.;
        s += texture2D(uT, vUv + uPx).rgb + texture2D(uT, vUv - uPx).rgb + texture2D(uT, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(uT, vUv + vec2(-uPx.x, uPx.y)).rgb;
        gl_FragColor = vec4(mix(texture2D(uB, vUv).rgb, s / 16., uW), 1.); }`,
    { uT: { value: null }, uB: { value: null }, uPx: { value: new THREE.Vector2() }, uW: { value: 0.6 } });

    const LENS = `uniform sampler2D uDepth; uniform vec3 uLensZ; uniform vec3 uFocus; float distAt(vec2 uv){ float d = textureLod(uDepth, uv, 0.).r; return uLensZ.y / max(1e-7, (uLensZ.z > .5 ? d : d * 2. - 1.) + uLensZ.x); }
      float coc(float z){ float a = clamp((1. / uFocus.x - 1. / max(z, 1.)) / (1. / uFocus.x - 1. / uFocus.y), 0., 1.); return a * uFocus.z; }`;
    this.lens = { uDepth: { value: this.main.depthTexture }, uLensZ: { value: new THREE.Vector3() }, uFocus: { value: new THREE.Vector3(200, 1200, 1) } };
    this.mFar = pass(`varying vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; ${DECODE} ${LENS}
      void main(){ vec4 s = vec4(0.); for (int i = 0; i < 4; i++) { vec2 uv = vUv + (vec2(i & 1, i >> 1) - .5) * uPx; float k = step(.001, coc(distAt(uv))) + 1e-4; s += vec4(min(dec(textureLod(uT, uv, 0.).rgb), vec3(14.)), 1.) * k; } gl_FragColor = s * .25; }`, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, ...this.lens });
    this.mBlur = pass(`varying vec2 vUv; uniform sampler2D uT; uniform vec2 uPx; uniform float uR; ${HASH} ${LENS}
      void main(){ float c = coc(distAt(vUv)); vec4 s = textureLod(uT, vUv, 0.); if (c < .002) { gl_FragColor = s; return; } float R = uR * c, a = hash12(gl_FragCoord.xy) * 6.2831853;
        for (int i = 0; i < ${blurTaps}; i++) { float r = sqrt((float(i) + .5) / float(${blurTaps})) * R, t = a + float(i) * 2.3999632; s += textureLod(uT, vUv + vec2(cos(t), sin(t)) * r * uPx, 0.); } gl_FragColor = s / float(${blurTaps + 1}); }`, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uR: { value: 5 }, ...this.lens });
    this.grade = {
      uFar: { value: null }, uFarPx: { value: new THREE.Vector2() }, ...this.lens,
      uScene: { value: null }, uBloom: { value: null }, uBloomK: { value: 0.055 }, uTimeP: { value: 0 }, uAspect: { value: 1.6 },
      uGrain: { value: 0.018 }, uVig: { value: 0.30 }, uGain: { value: 1.0 }, uSat: { value: 1.26 }, uWB: { value: new THREE.Color(1, 1, 1) }, uContrast: { value: 1.28 },
      uTintLo: { value: new THREE.Color(0.985, 0.995, 1.03) }, uTintHi: { value: new THREE.Color(1.03, 1.0, 0.955) },
      uFade: { value: 0 }, uFadeCol: { value: new THREE.Color(0.0044, 0.0037, 0.0030) }, uPxP: { value: new THREE.Vector2() }, uSharp: { value: 0.18 },
    };
    this.mOut = pass(`varying vec2 vUv; ${HASH} ${DECODE} ${LENS} uniform sampler2D uFar; uniform vec2 uFarPx;
      uniform sampler2D uScene, uBloom; uniform float uBloomK, uTimeP, uAspect, uGrain, uVig, uGain, uSat, uContrast, uFade, uSharp; uniform vec3 uTintLo, uTintHi, uFadeCol, uWB; uniform vec2 uPxP;
      // AgX (Troy Sobotka), polynomial fit by Benjamin Wrensch
      vec3 agxCurve(vec3 x){ vec3 x2 = x * x, x4 = x2 * x2; return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + .4298 * x2 + .1191 * x - .00232; }
      vec3 agx(vec3 c){
        const mat3 toR2020 = mat3(vec3(.6274, .0691, .0164), vec3(.3293, .9195, .0880), vec3(.0433, .0113, .8956));
        const mat3 inset = mat3(vec3(.856627153315983, .137318972929847, .11189821299995), vec3(.0951212405381588, .761241990602591, .0767994186031903), vec3(.0482516061458583, .101439036467562, .811302368396859));
        const mat3 outset = mat3(vec3(1.1271005818144368, -.1413297634984383, -.14132976349843826), vec3(-.11060664309660323, 1.157823702216272, -.11060664309660294), vec3(-.016493938717834573, -.016493938717834257, 1.2519364065950405));
        const mat3 fromR2020 = mat3(vec3(1.6605, -.1246, -.0182), vec3(-.5876, 1.1329, -.1006), vec3(-.0728, -.0083, 1.1187));
        c = inset * (toR2020 * c);
        c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.);
        c = agxCurve(c);
        // look: a little more contrast and colour than the neutral AgX
        c = pow(max(c, 0.), vec3(uContrast)); float l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * uSat;
        c = outset * c; c = pow(max(vec3(0.), c), vec3(2.2));
        return clamp(fromR2020 * c, 0., 1.);
      }
      vec3 toS(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      void main(){
        vec3 raw = texture2D(uScene, vUv).rgb;
        // small unsharp mask in the compressed domain: recovers what the multisample resolve softens
        vec3 nb = texture2D(uScene, vUv + vec2(uPxP.x, 0.)).rgb + texture2D(uScene, vUv - vec2(uPxP.x, 0.)).rgb + texture2D(uScene, vUv + vec2(0., uPxP.y)).rgb + texture2D(uScene, vUv - vec2(0., uPxP.y)).rgb;
        raw = clamp(raw + (raw - nb * .25) * uSharp, min(raw, nb * .25) * .85, max(raw, nb * .25) * 1.08);
        vec3 c = dec(raw);
        { float z = distAt(vUv), k = smoothstep(.0, .22, coc(z)); if (k > 0.) { vec4 f = texture2D(uFar, vUv) * 2.; for (int i = 0; i < 4; i++) f += texture2D(uFar, vUv + (vec2(i & 1, i >> 1) - .5) * 1.6 * uFarPx); if (f.a > .02) c = mix(c, f.rgb / f.a, k); } }
        c = mix(c, texture2D(uBloom, vUv).rgb, uBloomK);
        c *= uWB;                                                                 // the camera's white balance
        vec2 q = (vUv - .5) * vec2(min(uAspect, 1.9), 1.);
        c *= 1. - uVig * smoothstep(.25, 1.25, length(q));
        float l = dot(c, vec3(.25, .65, .1));
        c *= mix(uTintLo, uTintHi, smoothstep(.05, 1.1, l)) * uGain;
        c = toS(agx(c));
        float g = hash12(gl_FragCoord.xy + fract(uTimeP * 7.13) * 511.) + hash12(gl_FragCoord.yx + fract(uTimeP * 3.71) * 333.) - 1.;
        c += g * uGrain * (.35 + .65 * (1. - abs(dot(c, vec3(.333)) * 2. - 1.)));
        c = mix(c, toS(uFadeCol), uFade);
        gl_FragColor = vec4(c + (hash12(gl_FragCoord.xy) - .5) / 255., 1.);
      }`, this.grade);
  }

  setSize(w, h) {
    this.main.setSize(w, h); { const x = Math.max(2, w >> 1), y = Math.max(2, h >> 1); this.farA.setSize(x, y); this.farB.setSize(x, y); this.grade.uFarPx.value.set(1 / x, 1 / y); }
    let x = w, y = h;
    this.down.forEach((t, i) => { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); t.setSize(x, y); if (this.up[i]) this.up[i].setSize(x, y); });
    this.grade.uAspect.value = w / h; this.grade.uPxP.value.set(1 / w, 1 / h);
  }

  #draw(mat, target) {
    this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.quad, this.cam);
  }

  /** resolve happens when the renderer leaves `main`; writes the finished picture into `target` (null = canvas) */
  finish(target, time, camera) {
    const { mDown, mUp, down, up } = this;
    { const { mFar, mBlur, farA, farB, main, focus, lens } = this, P = camera.projectionMatrix.elements; lens.uLensZ.value.set(P[10], P[14], camera._reversedDepth ? 1 : 0); lens.uFocus.value.set(focus.from, focus.to, focus.size);
      mFar.uniforms.uT.value = main.texture; mFar.uniforms.uPx.value.set(1 / main.width, 1 / main.height); this.#draw(mFar, farA); mBlur.uniforms.uT.value = farA.texture; mBlur.uniforms.uPx.value.set(1 / farA.width, 1 / farA.height); mBlur.uniforms.uR.value = farA.height * 0.0085; this.#draw(mBlur, farB); this.grade.uFar.value = farB.texture; }
    let src = this.main;
    down.forEach((t, i) => {
      mDown.uniforms.uT.value = src.texture; mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height); mDown.uniforms.uFirst.value = i === 0 ? 1 : 0;
      this.#draw(mDown, t); src = t;
    });
    for (let i = down.length - 2; i >= 0; i--) {
      const small = i === down.length - 2 ? down[i + 1] : up[i + 1];
      mUp.uniforms.uT.value = small.texture; mUp.uniforms.uB.value = down[i].texture; mUp.uniforms.uPx.value.set(1 / small.width, 1 / small.height);
      this.#draw(mUp, up[i]);
    }
    this.grade.uScene.value = this.main.texture; this.grade.uBloom.value = up[0].texture; this.grade.uTimeP.value = time % 97;
    this.#draw(this.mOut, target);
  }
}
