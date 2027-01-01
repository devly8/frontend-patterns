// A fogged up window at night. Nothing here is a photo or a video:
// city = out of focus light discs, glass = a fog mask plus a map of water drops.
export const W = 1080, H = 1920;
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function random(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- sprites ---------- */
// A drop stored as a normal map: red and green say how the surface leans, blue how thick it is.
function dropSprite(n, wobble, rnd) {
  const c = canvas2d(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), p = [rnd() * 9, rnd() * 9];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, a = Math.atan2(v, u);
    const edge = .88 + wobble * (Math.sin(a * 2 + p[0]) * .07 + Math.sin(a * 3 + p[1]) * .045);
    const r = Math.hypot(u, v) / edge, i = (y * n + x) * 4, k = Math.min(1, r);
    im.data[i] = 127.5 + 127.5 * Math.cos(a) * k; im.data[i + 1] = 127.5 + 127.5 * Math.sin(a) * k;
    im.data[i + 2] = 255 * Math.sqrt(Math.max(0, 1 - k * k)); im.data[i + 3] = 255 * clamp((1.08 - r) * n / 9);
  }
  g.putImageData(im, 0, 0); return c;
}
function softBrush(n, hard, rnd) {
  const c = canvas2d(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), q = [rnd() * 9, rnd() * 9, rnd() * 9];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + .5) / n * 2 - 1, v = (y + .5) / n * 2 - 1, a = Math.atan2(v, u);
    const r = Math.hypot(u, v) * (1 + .05 * Math.sin(a * 3 + q[0]) + .035 * Math.sin(a * 7 + q[1]) + .02 * Math.sin(a * 13 + q[2]));
    im.data[(y * n + x) * 4 + 3] = 255 * clamp((1 - r) / (1 - hard));
  }
  g.putImageData(im, 0, 0); return c;
}

/* ---------- water on the glass ---------- */
export class Water {
  constructor(res, seed = 11) {
    this.res = res; this.rnd = random(seed); const r = this.rnd;
    this.fog = canvas2d(W * res, H * res); this.beads = canvas2d(W * res, H * res); this.drops = canvas2d(W * res, H * res);
    for (const k of ['fog', 'beads', 'drops']) { const g = this[k].getContext('2d', { willReadFrequently: false }); g.scale(res, res); this[k + 'G'] = g; }
    this.round = Array.from({ length: 10 }, () => dropSprite(64, 1, r)); this.wild = Array.from({ length: 8 }, () => dropSprite(64, 2.1, r));
    this.brush = Array.from({ length: 6 }, () => softBrush(96, .74, r));
    this.clear = Array.from({ length: 6 }, () => softBrush(64, .45, r));
    this.sliders = []; this.fogG.fillStyle = '#fff'; this.fogG.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) this.bead(r() * W, r() * H, 1.6 + r() ** 3 * 5);
    for (let i = 0; i < 95; i++) this.bead(r() * W, r() * H, 5 + r() ** 2 * 7, 1);
  }
  bead(x, y, s, wild) { const list = wild ? this.wild : this.round; this.beadsG.drawImage(list[Math.floor(this.rnd() * list.length)], x - s, y - s * 1.06, s * 2, s * 2.12); }
  erase(x, y, s) { const g = this.beadsG; g.globalCompositeOperation = 'destination-out'; g.drawImage(this.brush[0], x - s, y - s, s * 2, s * 2); g.globalCompositeOperation = 'source-over'; }
  wipe(x, y, s, a = 1, kind = 'brush') {
    const g = this.fogG; g.globalCompositeOperation = 'destination-out'; g.globalAlpha = a;
    g.drawImage(this[kind][Math.floor(this.rnd() * 6)], x - s, y - s, s * 2, s * 2);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // a fingertip dragged from a to b pushes the water to the sides of the stroke
  finger(x0, y0, x1, y1, size = 30) {
    const r = this.rnd, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 4)), nx = d ? -(y1 - y0) / d : 0, ny = d ? (x1 - x0) / d : 1;
    for (let i = 1; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, s = size * (.95 + r() * .09);
      this.wipe(x, y, s, .55); this.erase(x, y, s);
      if (r() < .30) { const k = r() < .5 ? -1 : 1, o = s * (.9 + r() * .2), down = ny * k > 0 ? 1.45 : .8; this.bead(x + nx * k * o, y + ny * k * o, (1.5 + r() ** 2 * 4.2) * down); }
      if (r() < .045) this.bead(x + (r() - .5) * s, y + (r() - .5) * s, 1.3 + r() * 1.6);
    }
  }
  breathe(x, y, s, a, wide = 1) {
    const g = this.fogG, b = this.beadsG;
    for (const c of [g, b]) { c.save(); c.translate(x, 0); c.scale(wide, 1); c.translate(-x, 0); }
    const gr = g.createRadialGradient(x, y, 0, x, y, s);
    gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.55, `rgba(255,255,255,${a * .8})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
    b.globalCompositeOperation = 'destination-out'; const br = b.createRadialGradient(x, y, 0, x, y, s * .8);
    br.addColorStop(0, `rgba(0,0,0,${a * .5})`); br.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = br; b.fillRect(x - s, y - s, s * 2, s * 2); b.globalCompositeOperation = 'source-over';
    g.restore(); b.restore();
  }
  drip(x, y, s, wait = 0) { this.sliders.push({ x, y, s, wait, v: 0, want: 0, left: 0, k: Math.floor(this.rnd() * 10), drift: 0 }); }
  step(dt) {
    const r = this.rnd;
    for (const d of this.sliders) {
      if ((d.wait -= dt) > 0) { d.s += dt * .5; continue; }
      if (r() < dt * 3.2) d.want = r() < .3 ? 0 : (30 + r() * 190) * (d.s / 11);
      d.v += (d.want - d.v) * Math.min(1, dt * (d.want > d.v ? 5 : 9));
      if (r() < dt * 4) d.drift = (r() - .5) * .35;
      const dy = d.v * dt; if (dy < .01) continue;
      d.y += dy; d.x += d.drift * dy; d.s -= dy * .0062; d.left += dy;
      this.wipe(d.x, d.y - d.s * .5, d.s * .86, .5, 'clear'); this.erase(d.x, d.y, d.s * .95);
      if (d.left > d.s * 1.5) { d.left = -r() * d.s * 2.5; this.bead(d.x + (r() - .5) * d.s * .7, d.y - d.s * 2.1, 1.3 + r() ** 2 * d.s * .34); }
    }
    this.sliders = this.sliders.filter(d => { if (d.s < 4.4) this.bead(d.x, d.y, d.s); return d.s >= 4.4 && d.y < H + 40; });
  }
  compose() {
    const g = this.dropsG; g.globalCompositeOperation = 'copy'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.beads, 0, 0); g.restore(); g.globalCompositeOperation = 'source-over';
    for (const d of this.sliders) { const t = 1.12 + Math.min(.5, d.v / 420), grow = clamp(d.wait > 0 ? 1 - d.wait * .6 : 1, .35); const s = d.s * grow; g.drawImage(this.round[d.k], d.x - s, d.y - s * t * 1.15, s * 2, s * 2 * t); }
  }
}

/* ---------- the city ---------- */
const WARM = [1, .56, .2], AMBER = [1, .42, .1], WHITE = [1, .86, .68], RED = [1, .07, .05], GREEN = [.1, 1, .52], BLUE = [.28, .5, 1], PINK = [1, .3, .5];
export class City {
  constructor(seed = 5) {
    const r = this.r = random(seed); this.still = []; this.data = new Float32Array(1600 * 7);
    for (let b = 0; b < 9; b++) {                       // lit windows, grouped into buildings
      const x = b * 128 + r() * 40 - 20, top = 380 + r() * 420, tint = r() < .7 ? WARM : r() < .5 ? WHITE : BLUE;
      for (let y = top; y < 1190; y += 58) for (let k = 0; k < 2; k++) if (r() < .36)
        this.still.push([x + k * 52 + r() * 8, y + r() * 6, 19 + r() * 9, tint, .10 + r() ** 2 * .42, r() * 9]);
    }
    for (const [x, y, s, i] of [[95, 905, 74, 2.3], [318, 1010, 56, 1.9], [455, 1072, 42, 1.6], [650, 1075, 41, 1.5], [800, 1000, 58, 2.0], [1000, 880, 78, 2.5]]) this.still.push([x, y, s, AMBER, i * .44, 0]);
    for (let i = 0; i < 22; i++) this.still.push([330 + r() * 420, 1110 + r() * 70, 20 + r() * 12, r() < .5 ? WARM : WHITE, .2 + r() * .5, r() * 9]);
    this.cars = Array.from({ length: 11 }, (_, i) => ({ u: r(), v: .018 + r() * .03, side: i % 2 }));
    this.snow = Array.from({ length: 70 }, () => [r() * W, r() * H, 7 + r() * 15, 130 + r() * 260, r() * 9]);
    this.bursts = [];
  }
  burst(t, x, y, size, color) { const r = this.r; this.bursts.push({ t, x, y, color, p: Array.from({ length: 64 }, (_, i) => { const a = i * 2.39996, k = Math.sqrt((i + .5) / 64) * size; return [Math.cos(a) * k, Math.sin(a) * k, 22 + r() * 14, r() * 9]; }) }); }
  lights(t) {
    const d = this.data; let n = 0;
    const put = (x, y, s, c, i, sq = 1) => { if (i > .004 && n < 1600) { d.set([x, y, s, c[0] * i, c[1] * i, c[2] * i, sq], n * 7); n++; } };
    for (const [x, y, s, c, i, f] of this.still) { put(x, y, s, c, i * (f ? .93 + .07 * Math.sin(t * (1 + f % 2) + f) : 1)); if (!f) put(x, 2330 - y, s * 1.25, c, i * .085, 3.4); }
    for (const c of this.cars) {                        // two lanes, towards us and away
      const u = (c.u + t * c.v * (c.side ? 1 : -1) + 9) % 1, z = u * u, x = 560 + (c.side ? 1 : -1) * (30 + z * 470), y = 1165 + z * 330, s = 15 + z * 50, gap = 15 + z * 85;
      const col = c.side ? WHITE : RED, i = (c.side ? 1.35 : 1.0) * Math.min(1, u * 8, (1 - u) * 6);
      for (const k of [-1, 1]) { put(x + k * gap / 2, y, s, col, i); put(x + k * gap / 2, y + s * 3.6, s * 1.1, col, i * .11, 3.6); }
    }
    put(212, 1028, 36, Math.floor(t / 5) % 2 ? RED : GREEN, .9);
    for (const b of this.bursts) {
      const a = t - b.t; if (a < 0 || a > 3.2) continue;
      const e = 1 - Math.exp(-a * 3.1), fade = Math.min(1, a * 9) * Math.exp(-Math.max(0, a - .35) * 1.55);
      if (a < .28) put(b.x, b.y, 130, [1, .85, .6], (1 - a / .28) * .9);
      for (const [px, py, s, f] of b.p) put(b.x + px * e, b.y + py * e + a * a * 26, s * (.8 + e * .35), b.color, fade * (.62 + .38 * Math.sin(a * 17 + f))* .62);
    }
    for (const [x, y, s, v, f] of this.snow) put((x + Math.sin(t * .8 + f) * 28 + t * 26) % (W + 60) - 30, (y + t * v) % (H + 60) - 30, s, [.62, .7, .9], .05);
    return n;
  }
}

/* ---------- shaders ---------- */
const HEAD = '#version 300 es\nprecision highp float;\n';
const QUAD = HEAD + 'in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }';
const SKY = HEAD + `in vec2 uv; out vec4 o; void main(){ float y = 1. - uv.y;
  vec3 c = mix(vec3(.006,.010,.026), vec3(.040,.030,.040), smoothstep(0., .55, y));
  c += vec3(.060,.026,.014) * exp(-pow((y - .585) * 6., 2.)) ; c = mix(c, vec3(.022,.018,.022), smoothstep(.62, .74, y)); o = vec4(c, 1.); }`;
const DISC_V = HEAD + `in vec3 a; in vec4 b; out vec3 col; out float sq; uniform vec2 shift; uniform float px;
  void main(){ vec2 q = (a.xy + shift) / vec2(1080., 1920.); gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); gl_PointSize = a.z * 2. * max(1., b.w) * px; col = b.rgb; sq = b.w; }`;
const DISC_F = HEAD + `in vec3 col; in float sq; out vec4 o; void main(){ vec2 q = (gl_PointCoord * 2. - 1.) * vec2(max(1., sq), 1.); float r = length(q);
  float a = sq > 1.5 ? pow(max(0., 1. - r), 1.5) * 1.8 : smoothstep(1., .93, r) * (.70 + .34 * smoothstep(.55, .97, r)); if (a <= 0.) discard; o = vec4(col * a, 1.); }`;
const BLUR = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D t; uniform vec2 d; uniform float lod; void main(){ vec3 s = vec3(0.); float w = 0.;
  for (int i = -8; i <= 8; i++){ float g = exp(-float(i * i) / 26.); s += textureLod(t, uv + d * float(i), lod).rgb * g; w += g; } o = vec4(s / w, 1.); }`;
const GLASS = HEAD + `in vec2 uv; out vec4 o;
uniform sampler2D city, haze, fogT, dropT, microT; uniform float time, aspectPx; uniform vec2 sway;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 C(vec2 u, float l){ return textureLod(city, clamp(u, .002, .998), l).rgb; }
vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec2 g = (uv - .5) * .985 + .5 + sway;                  // the glass plane, drifting like a hand held phone
  vec2 k = vec2(g.x, 1. - g.y);                           // canvas textures start at the top
  vec3 hz = texture(haze, g).rgb;
  float f = texture(fogT, k).a;
  float fx = texture(fogT, k + vec2(.0012, 0.)).a - texture(fogT, k - vec2(.0012, 0.)).a, fy = texture(fogT, k + vec2(0., .0007)).a - texture(fogT, k - vec2(0., .0007)).a;
  vec4 m = texture(microT, k * vec2(1.35, 2.4)); vec4 m2 = texture(microT, k * vec2(2.3, 4.09) + .37);
  // clear glass still holds a thin, streaky film of water
  vec2 wob = vec2(sin(k.y * 70. + sin(k.x * 50.) * 2.), cos(k.x * 90. + k.y * 30.)) * .0016;
  vec3 clear = C(g + wob + vec2(fx, -fy) * .03, 0.) * .92 + hz * .03;
  // fog: thousands of tiny drops, each bending the lights a little
  vec2 mn = (m.rg * 2. - 1.) * m.a, mn2 = (m2.rg * 2. - 1.) * m2.a;
  vec3 wide = texture(haze, g + vec2(-mn.x, mn.y) * .10).rgb, near = C(g + vec2(-mn2.x, mn2.y) * .035, 4.2);
  vec3 fog = wide * .86 + near * .20 + vec3(.0085, .0105, .015) + dot(hz, vec3(.33)) * vec3(.10, .11, .13);
  fog *= .80 + .30 * m.b * m.a + .17 * m2.b * m2.a - .22 * smoothstep(.55, .95, length(mn));
  float soft = smoothstep(.08, .92, f + (hash(floor(k * vec2(1080., 1920.) / 2.)) - .5) * .16 * f * (1. - f) * 4.);
  vec3 col = mix(clear, fog, soft * .97);
  col += hz * .55 * smoothstep(.02, .30, length(vec2(fx, fy))) * clamp(fy * 2. + .35, 0., 1.);  // wet rim of a stroke
  // drops: small lenses that show the street upside down
  vec4 d = texture(dropT, k); float a = smoothstep(.30, .62, d.a);
  if (a > 0.) {
    vec2 n = (d.rg / max(d.a, .001) * d.a) * 2. - 1.; float r = length(n);
    vec3 lens = C(g + vec2(-n.x * .15, n.y * .20), 2.1) * 1.15 + texture(haze, g + vec2(-n.x * .2, n.y * .2)).rgb * .35;
    lens *= mix(1.12, .16, smoothstep(.50, 1., r)); lens *= .72 + .55 * clamp(n.y, -.6, 1.);
    float spec = smoothstep(.24, .05, length(n - vec2(-.34, -.46)));
    lens += (hz * 2.4 + .10) * spec;
    col = mix(col * (1. - .25 * smoothstep(0., .3, d.a)), lens, a);
  }
  vec2 v = uv - .5; col *= 1. - dot(v, v) * .85;
  col = film(col * 1.12); col = mix(vec3(dot(col, vec3(.3, .55, .15))), col, 1.16); col = max(col, 0.); col = pow(col, vec3(1. / 2.2));
  col += (hash(uv * 917. + fract(time) * 31.) - .5) * .030;    // sensor noise
  o = vec4(col, 1.);
}`;

export class Window {
  constructor(canvas, res) {
    const gl = this.gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no webgl2');
    this.canvas = canvas; this.water = new Water(res); this.city = new City();
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = (v, f, names = ['p']) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    this.sky = pr(QUAD, SKY); this.disc = pr(DISC_V, DISC_F, ['a', 'b']); this.blur = pr(QUAD, BLUR); this.glass = pr(QUAD, GLASS);
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.dots = gl.createVertexArray(); gl.bindVertexArray(this.dots); this.dotBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf); gl.bufferData(gl.ARRAY_BUFFER, this.city.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    const target = (w, h, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 7 : 1, gl.RGBA16F, w, h); this.sampling(mip); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    this.cityT = target(720, 1280, true); this.h1 = target(90, 160); this.h2 = target(90, 160);
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); return t; };
    this.fogTex = tex(); this.sampling(false); this.dropTex = tex(); this.sampling(false);
    const mc = canvas2d(1024, 1024), mg = mc.getContext('2d'), r = random(77), sp = Array.from({ length: 6 }, () => dropSprite(24, 1.4, r));
    for (let i = 0; i < 21000; i++) { const s = 1.5 + r() ** 2 * 3.6, x = r() * 1024, y = r() * 1024; mg.drawImage(sp[i % 6], x - s, y - s, s * 2, s * 2); }
    this.micro = tex(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  }
  sampling(mip) { const gl = this.gl; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  pass(prog, to, binds = {}) {
    const gl = this.gl; gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : this.canvas.width, to ? to.h : this.canvas.height);
    Object.entries(binds).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u[n], i); });
  }
  draw(t) {
    const gl = this.gl, sx = Math.sin(t * .7) * .6 + Math.sin(t * 1.9 + 1) * .25, sy = Math.cos(t * .55) * .6 + Math.sin(t * 1.6) * .25;
    gl.bindVertexArray(this.quad); gl.disable(gl.BLEND); this.pass(this.sky, this.cityT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const n = this.city.lights(t); gl.bindVertexArray(this.dots); gl.bindBuffer(gl.ARRAY_BUFFER, this.dotBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.city.data, 0, n * 7);
    this.pass(this.disc, this.cityT); gl.uniform2f(this.disc.u.shift, sx * -9, sy * -7); gl.uniform1f(this.disc.u.px, this.cityT.w / W); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cityT.t); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindVertexArray(this.quad);
    for (const [from, to, x, y, l] of [[this.cityT, this.h1, 1 / 90, 0, 3], [this.h1, this.h2, 0, 1 / 160, 0], [this.h2, this.h1, 1.3 / 90, 0, 0], [this.h1, this.h2, 0, 1.3 / 160, 0]]) { this.pass(this.blur, to, { t: from.t }); gl.uniform2f(this.blur.u.d, x, y); gl.uniform1f(this.blur.u.lod, l); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    this.water.compose(); gl.activeTexture(gl.TEXTURE0);
    for (const [tx, c] of [[this.fogTex, this.water.fog], [this.dropTex, this.water.drops]]) { gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }
    this.pass(this.glass, null, { city: this.cityT.t, haze: this.h2.t, fogT: this.fogTex, dropT: this.dropTex, microT: this.micro });
    gl.uniform1f(this.glass.u.time, t); gl.uniform2f(this.glass.u.sway, sx * .0016, sy * .0011); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* ---------- handwriting ---------- */
const SHAPES = {                                         // points of one finger stroke, in a 100 x 170 box
  2: [[8, 42], [14, 16], [42, 3], [74, 14], [82, 44], [66, 82], [36, 122], [6, 160], [40, 157], [70, 160], [94, 154]],
  0: [[58, 4], [26, 16], [7, 62], [9, 116], [34, 160], [66, 154], [90, 108], [90, 52], [72, 12], [48, 3]],
  6: [[74, 4], [42, 34], [16, 82], [9, 126], [30, 160], [64, 160], [84, 130], [74, 98], [44, 90], [16, 112]],
  7: [[4, 13], [34, 8], [64, 9], [92, 5], [78, 48], [58, 98], [42, 166]],
};
export function stroke(ch, x, y, size) {
  const p = SHAPES[ch], out = [], s = size / 170;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < 14; k++) { const t = k / 14, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push([x + f(0) * s, y + f(1) * s]); }
  }
  out.push([x + p.at(-1)[0] * s, y + p.at(-1)[1] * s]); return out;
}
