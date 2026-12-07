/*! Liquid logo shader from paper-design/liquid-logo (github.com/paper-design/liquid-logo), used under the
 * PolyForm Shield License 1.0.0: https://polyformproject.org/licenses/shield/1.0.0 */
/* Liquid-metal brand mark: a vanilla WebGL2 port of paper-design/liquid-logo (PolyForm Shield 1.0.0, see vendor/liquid-logo/LICENSE). */
import { liquidFragSource } from './vendor/liquid-logo/liquid-frag.js';

const VERT = `#version 300 es
precision mediump float;
in vec2 a_position;
out vec2 vUv;
void main() { vUv = .5 * (a_position + 1.); gl_Position = vec4(a_position, 0.0, 1.0); }`;

const DEFAULTS = { patternScale: 2, refraction: 0.015, edge: 0.4, patternBlur: 0.005, liquid: 0.07, speed: 0.3 };

/* A solid graduation cap, drawn black on transparent. */
function drawCap(ctx, n) {
  const s = n / 256;
  ctx.save(); ctx.scale(s, s); ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.moveTo(128, 40); ctx.lineTo(240, 92); ctx.lineTo(128, 144); ctx.lineTo(16, 92); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(64, 128); ctx.lineTo(128, 158); ctx.lineTo(192, 128); ctx.lineTo(192, 178); ctx.quadraticCurveTo(128, 214, 64, 178); ctx.closePath(); ctx.fill();
  ctx.fillRect(217, 100, 11, 70);
  ctx.beginPath(); ctx.arc(222.5, 178, 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* Same steps as liquid-logo's parse-logo-image.ts: mask, boundary, Poisson bevel (C = 0.01), remap with alpha = 2.
   The original runs 300 iterations on a ~1000 px image; 40 on 256 px gives about the same bevel width relative to the shape. */
let cached = null;
function capImage() {
  if (cached) return cached;
  const W = 256, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); drawCap(ctx, W);
  const d = ctx.getImageData(0, 0, W, H).data;
  const mask = new Uint8Array(W * H), edge = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) mask[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  const inside = (x, y) => x >= 0 && x < W && y >= 0 && y < H && mask[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!mask[y * W + x]) continue;
    outer: for (let ny = y - 1; ny <= y + 1; ny++) for (let nx = x - 1; nx <= x + 1; nx++) if (!inside(nx, ny)) { edge[y * W + x] = 1; break outer; }
  }
  let u = new Float32Array(W * H), nu = new Float32Array(W * H);
  const g = (a, x, y) => (x < 0 || x >= W || y < 0 || y >= H || !mask[y * W + x]) ? 0 : a[y * W + x];
  for (let it = 0; it < 40; it++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      nu[i] = (!mask[i] || edge[i]) ? 0 : (0.01 + g(u, x + 1, y) + g(u, x - 1, y) + g(u, x, y + 1) + g(u, x, y - 1)) / 4;
    }
    const t = u; u = nu; nu = t;
  }
  let max = 0; for (let i = 0; i < W * H; i++) if (u[i] > max) max = u[i];
  const out = new ImageData(W, H);
  for (let i = 0; i < W * H; i++) {
    const v = mask[i] ? 255 * (1 - Math.pow(u[i] / max, 2)) : 255;
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v; out.data[i * 4 + 3] = 255;
  }
  return (cached = out);
}

export function mountLogo(el, opts = {}) {
  const p = { ...DEFAULTS, ...opts };
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%';
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const sh = (src, type) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; };
  const vs = sh(VERT, gl.VERTEX_SHADER), fs = sh(liquidFragSource, gl.FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const U = n => gl.getUniformLocation(prog, n);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_position'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const img = capImage();
  const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, img.width, img.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, img.data);
  gl.uniform1i(U('u_image_texture'), 0);
  gl.uniform1f(U('u_edge'), p.edge); gl.uniform1f(U('u_patternBlur'), p.patternBlur); gl.uniform1f(U('u_patternScale'), p.patternScale);
  gl.uniform1f(U('u_refraction'), p.refraction); gl.uniform1f(U('u_liquid'), p.liquid);
  gl.uniform1f(U('u_ratio'), 1); gl.uniform1f(U('u_img_ratio'), 1);
  el.appendChild(canvas);
  const size = () => { const r = el.getBoundingClientRect(); const px = Math.max(1, Math.round(Math.max(r.width, r.height) * Math.min(2, devicePixelRatio || 1))); canvas.width = canvas.height = px; gl.viewport(0, 0, px, px); };
  size(); addEventListener('resize', size);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 1200, last = performance.now(), raf = 0;
  const frame = now => { t += (now - last) * p.speed; last = now; gl.uniform1f(U('u_time'), t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (!still) raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); gl.deleteTexture(tex); gl.deleteProgram(prog); const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); canvas.remove(); };
}
