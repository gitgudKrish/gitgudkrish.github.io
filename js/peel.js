// Draws one sticker as a real sheet: a mesh rolled around a cylinder wherever your finger pulls it.
// One WebGL canvas is shared by every sticker, because you only ever hold one or two.
window.Peel = (() => {
"use strict";
const VS = `#version 300 es
in vec2 uv; uniform vec2 size, origin, dir, view, shift; uniform float at, radius, shadow, lift, spin, scale, bend;
out vec2 vUv; out vec3 vN; out float vZ;
void main(){
  vec2 p = (uv - .5) * size; float z = 0.; vec3 n = vec3(0., 0., 1.);
  float d = dot(p - origin, dir) - at;                 // how far past the fold this point is
  if (d > 0.) { float a = d / radius;
    if (a < 3.14159) { p += dir * (radius * sin(a) - d); z = radius * (1. - cos(a)); n = vec3(-dir * sin(a), cos(a)); }
    else { p += dir * (-(d - 3.14159 * radius) - d); z = 2. * radius; n = vec3(0., 0., -1.); } }
  float b = p.x * .9 + p.y * .45, k = bend / size.y;   // a loose sticker sags a little while you carry it
  z += k * b * b * .5; n = normalize(n - vec3(.9, .45, 0.) * k * b * sign(n.z + .001));
  z += lift; float c = cos(spin), s = sin(spin);
  p = mat2(c, s, -s, c) * p * scale; n.xy = mat2(c, s, -s, c) * n.xy;
  p += shift; if (shadow > .5) p += vec2(z * .22 + 1., z * .5 + 2.);
  else p *= 1. + z / 1600.;
  vUv = uv; vN = n; vZ = z;
  gl_Position = vec4(p.x / view.x * 2., -p.y / view.y * 2., shadow > .5 ? .9 : .5 - z / 2000., 1.);
}`;
const FS = `#version 300 es
precision highp float; in vec2 vUv; in vec3 vN; in float vZ; out vec4 o;
uniform sampler2D art; uniform float shadow, shine; uniform vec2 light;
vec3 hue(float h){ return .5 + .5 * cos(6.283 * (h + vec3(0., .33, .67))); }
void main(){
  if (shadow > .5) { float blur = clamp(log2(1. + vZ * .35), .6, 5.); float a = textureLod(art, vUv, blur).a;
    vec2 e = min(vUv, 1. - vUv); a *= smoothstep(0., .012 * blur, min(e.x, e.y));   // no hard edge where the picture ends
   
    a *= mix(.34, .15, clamp(vZ / 90., 0., 1.)); o = vec4(vec3(.05, .035, .02) * a, a); return; }
  vec4 t = texture(art, vUv); if (t.a < .35) discard;
  vec3 c = t.rgb / max(t.a, .001); vec3 n = normalize(vN), L = normalize(vec3(-.45, -.6, .9));
  float l = dot(gl_FrontFacing ? n : -n, L);
  if (n.z < 0.) { c = mix(vec3(.965, .955, .93), c, .07); l = dot(-n, L); c *= .72 + .3 * clamp(l, 0., 1.); }
  else { c *= .8 + .25 * clamp(l, 0., 1.2);
    float g = pow(max(0., 1. - abs(dot(n.xy, normalize(vec2(-.5, -.8))) * 1.4 - .75)), 6.); c += g * .3;
    float band = dot(vUv - light, vec2(.8, .6)), s = exp(-band * band * 26.) * shine;
    c = mix(c, 1. - (1. - c) * (1. - hue(band * 1.7 + vUv.y * .6) * .75), s * .55) + exp(-band * band * 210.) * shine * .22; }
  o = vec4(c, 1.) * smoothstep(.35, .7, t.a);
}`;
const N = 44;
let gl, prog, U = {}, cv, count, textures = new Map(), ok = null;
function init() {
  if (ok !== null) return ok;
  cv = document.createElement("canvas"); cv.className = "peel"; cv.setAttribute("aria-hidden", "true");
  gl = cv.getContext("webgl2", {alpha: true, antialias: true, premultipliedAlpha: true});
  if (!gl) return ok = false;
  prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return ok = false; } gl.attachShader(prog, s); }
  gl.linkProgram(prog); gl.useProgram(prog);
  const grid = [], idx = [];
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) grid.push(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "uv"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ["size", "origin", "dir", "view", "shift", "at", "radius", "shadow", "lift", "spin", "scale", "bend", "shine", "light"]) U[n] = gl.getUniformLocation(prog, n);
  count = idx.length; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  cv.addEventListener("webglcontextlost", () => { ok = false; cv.remove(); });
  return ok = true;
}
function texture(img) {
  let t = textures.get(img); if (t) return t;
  t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);   // throws on file://, the caller falls back
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  textures.set(img, t); return t;
}
// s: {w, h, view, origin:[x,y], dir:[x,y], at, radius, lift, spin, scale, bend, shine, light}. all in css px from the centre
function draw(img, s) {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(s.view * dpr);
  if (cv.width !== W) { cv.width = cv.height = W; cv.style.width = cv.style.height = s.view + "px"; }
  gl.viewport(0, 0, W, W); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, texture(img));
  gl.uniform2f(U.size, s.w, s.h); gl.uniform2f(U.view, s.view, s.view); gl.uniform2f(U.origin, ...s.origin); gl.uniform2f(U.dir, ...s.dir); gl.uniform2f(U.shift, 0, 0);
  for (const k of ["at", "lift", "spin", "scale", "bend", "shine"]) gl.uniform1f(U[k], s[k] || 0);
  gl.uniform1f(U.radius, Math.max(2, s.radius)); gl.uniform2f(U.light, ...(s.light || [.5, .5]));
  gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.shadow, 1); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  gl.enable(gl.DEPTH_TEST); gl.uniform1f(U.shadow, 0); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
}
return {init, draw, get canvas() { return cv; }};
})();
