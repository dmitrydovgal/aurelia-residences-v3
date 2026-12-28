/*
 * DEV only, /v2/?strict: every operation GLSL leaves undefined (pow of a negative number, atan(0, 0), normalize(0) …) returns NaN, as it may on Apple and mobile
 * chips, and the safety net aurSafe() is off. `await __v2.audit()` then counts the broken pixels. An ordinary desktop card hides such faults.
 */
(() => {
  const T = ['float', 'vec2', 'vec3', 'vec4'], C = ['x', 'y', 'z', 'w'], NaN_ = 'uintBitsToFloat(0x7fc00000u)';
  const each = (t, f) => (t === 'float' ? f('') : `${t}(${C.slice(0, +t[3]).map((c) => f(`.${c}`)).join(', ')})`), one = (n, ok, t) => `${t} S_${n}(${t} a){ return ${each(t, (c) => `(${ok(`a${c}`)} ? ${n}(a${c}) : ${NaN_})`)}; }`;
  const F = [];
  for (const t of T) {
    F.push(one('sqrt', (a) => `${a} >= 0.`, t), one('inversesqrt', (a) => `${a} > 0.`, t), one('log', (a) => `${a} > 0.`, t), one('log2', (a) => `${a} > 0.`, t), one('asin', (a) => `abs(${a}) <= 1.`, t), one('acos', (a) => `abs(${a}) <= 1.`, t));
    F.push(`${t} S_pow(${t} a, ${t} b){ return ${each(t, (c) => `((a${c} > 0. || (a${c} == 0. && b${c} > 0.)) ? pow(a${c}, b${c}) : ${NaN_})`)}; }`);
    F.push(`${t} S_atan(${t} a, ${t} b){ return ${each(t, (c) => `((a${c} != 0. || b${c} != 0.) ? atan(a${c}, b${c}) : ${NaN_})`)}; }`, `${t} S_atan(${t} a){ return atan(a); }`);
    F.push(`${t} S_normalize(${t} a){ return dot(a, a) > 0. ? normalize(a) : ${t}(${NaN_}); }`, `${t} S_mod(${t} a, ${t} b){ return ${each(t, (c) => `(b${c} != 0. ? mod(a${c}, b${c}) : ${NaN_})`)}; }`);
    F.push(`${t} S_smoothstep(${t} a, ${t} b, ${t} x){ return ${each(t, (c) => `(a${c} != b${c} ? smoothstep(a${c}, b${c}, x${c}) : ${NaN_})`)}; }`);
    if (t !== 'float') F.push(`${t} S_mod(${t} a, float b){ return b != 0. ? mod(a, b) : ${t}(${NaN_}); }`, `${t} S_smoothstep(float a, float b, ${t} x){ return a != b ? smoothstep(a, b, x) : ${t}(${NaN_}); }`);
  }
  const names = /\b(pow|sqrt|inversesqrt|log|log2|asin|acos|atan|normalize|mod|smoothstep)(\s*\()/g, seen = { shaders: 0, open: 0 };
  const strict = (src) => {
    if (!src.startsWith('#version 300 es')) return src; seen.shaders++;
    let at = 0; for (const m of src.matchAll(/^precision\s+\w+\s+\w+;.*$/gm)) at = m.index + m[0].length; if (!at) return src;
    const body = src.slice(at).split(/(\bconst\s[^;]*;)/).map((s, i) => (i % 2 ? s : s.replace(names, 'S_$1$2'))).join('').replace(/vec3 aurSafe\(vec3 c\)\{[^}]*\}/, () => { seen.open++; return 'vec3 aurSafe(vec3 c){ return c; }'; });
    return `${src.slice(0, at)}\n${F.join('\n')}\n${body}`;
  };
  const P = WebGL2RenderingContext.prototype, put = P.shaderSource; P.shaderSource = function (s, src) { put.call(this, s, strict(src)); };
  window.__strict = seen;
})();
