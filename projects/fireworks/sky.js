// The drawing part: sparks go in, a night sky comes out. Plain WebGL2, no libraries.
// 1. sparks are drawn as thin streaks into a buffer that slowly fades (the trails)
// 2. that light is blurred at six sizes (the glow)
// 3. the air: the city and the smoke, lit by the glow
// 4. the last pass copies the air to the screen and mirrors it in the water

const QUAD = `#version 300 es
in vec2 a; out vec2 uv;
void main() { uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

const SHADERS = {
  spark: [`#version 300 es
    in vec2 a; in vec4 line; in vec4 ink; // line: from, to. ink: color, size
    uniform vec2 res; out vec3 c; out vec2 q; out float len; out float size;
    void main() {
      vec2 d = line.zw - line.xy; len = length(d); size = ink.w; c = ink.rgb;
      vec2 t = len > .001 ? d / len : vec2(1., 0.), n = vec2(-t.y, t.x);
      float r = size * 3.;
      q = vec2(a.x > 0. ? len + r : -r, a.y * r);
      vec2 p = (line.xy + t * q.x + n * q.y) / res * 2. - 1.;
      gl_Position = vec4(p.x, -p.y, 0., 1.);
    }`, `#version 300 es
    precision highp float;
    in vec3 c; in vec2 q; in float len; in float size; uniform float gain; out vec4 o;
    void main() {
      vec2 d = vec2(q.x - clamp(q.x, 0., len), q.y) / size;
      o = vec4(c * exp(-dot(d, d) * 1.1) * gain / (1. + len / (size * 5.)), 1.);
    }`],
  copy: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D t0; uniform float gain; out vec4 o;
    void main() { o = vec4(texture(t0, uv).rgb * gain, 1.); }`],
  down: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D t0; uniform vec2 px; out vec4 o;
    void main() {
      vec3 s = texture(t0, uv).rgb * 4.;
      s += texture(t0, uv + px * vec2(1, 1)).rgb + texture(t0, uv + px * vec2(-1, 1)).rgb;
      s += texture(t0, uv + px * vec2(1, -1)).rgb + texture(t0, uv - px).rgb;
      o = vec4(s / 8., 1.);
    }`],
  up: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D t0; uniform vec2 px; uniform float gain; out vec4 o;
    void main() {
      vec3 s = vec3(0);
      for (int i = 0; i < 8; i++) { float k = float(i) * .7854; s += texture(t0, uv + px * vec2(cos(k), sin(k)) * (i % 2 == 0 ? 2. : 1.4)).rgb; }
      o = vec4(s / 8. * gain, 1.);
    }`],
  smoke: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform vec2 res; uniform float time; out vec4 o;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    void main() {
      vec2 p = vec2(uv.x, 1. - uv.y) * res / 150. + vec2(time * .035, time * .012);
      float s = noise(p) * .5 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .2;
      o = vec4(vec3(s * s * .55 + .04), 1.);
    }`],
  air: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D t0, t1, t2, t3, t4; // trails, glow, wide glow, painted city, smoke
    uniform vec2 res; out vec4 o;
    void main() {
      vec4 city = texture(t3, vec2(uv.x, 1. - uv.y)); // alpha marks buildings
      vec2 h = fract(uv * res * vec2(.1234, .4562)); h += dot(h, h + 45.32);
      vec3 wide = texture(t2, uv).rgb;
      vec3 c = pow(max(city.rgb + (fract(h.x * h.y) - .5) / 255., 0.), vec3(2.2)) * (1. + wide * mix(1.2, 5., city.a));
      c += wide * texture(t4, uv).r * (1. - city.a * .8);
      o = vec4(c + texture(t1, uv).rgb * .34 + texture(t0, uv).rgb * (1. - city.a * .6), 1.);
    }`],
  scene: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D t0; uniform vec2 res; uniform float sea, time; out vec4 o;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    void main() {
      vec2 p = vec2(uv.x, 1. - uv.y);
      vec3 c;
      if (p.y < sea) c = texture(t0, uv).rgb;
      else {
        float d = (p.y - sea) / (1. - sea);              // 0 at the far shore, 1 at our feet
        float far = 1. / (d + .07);
        float w = noise(vec2(p.x * res.x * .02 + time * .3, far * 11. + time * .9)) - .5;
        w += (noise(vec2(p.x * res.x * .045 - time * .4, far * 31. - time * 1.7)) - .5) * .8;
        c = vec3(0);
        float jitter = hash(uv * res);
        for (int i = 0; i < 5; i++) {
          float k = (float(i) + jitter) / 5. - .5;
          vec2 q = vec2(p.x + w * (.004 + d * .035) * 420. / res.x, sea - (p.y - sea) * 1.55 + w * d * .035 + k * (.005 + d * .05));
          c += texture(t0, vec2(q.x, 1. - clamp(q.y, 0., sea - .002))).rgb;
        }
        c *= vec3(.34, .38, .48) / 5. * mix(1., .35, d);
        c += vec3(.002, .003, .009);
      }
      vec2 e = (uv - .5) * vec2(.9, .75); c *= 1. - dot(e, e) * .75;
      c = 1. - exp(-c * 1.55);
      c = pow(c, vec3(1. / 2.2)) + (hash(uv * res + fract(time)) - .5) / 90.;
      o = vec4(c, 1.);
    }`],
};

function makeSky(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const small = gl.getExtension("EXT_color_buffer_float"); // compact light: 4 bytes a pixel
  const float = small || gl.getExtension("EXT_color_buffer_half_float");
  const program = {};
  for (const [name, [vs, fs]] of Object.entries(SHADERS)) {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(name + ": " + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    const at = {};
    program[name] = { p, u: (n) => (at[n] ??= gl.getUniformLocation(p, n)) };
  }

  const MAX = 14000, FIELDS = 8;
  const data = new Float32Array(MAX * FIELDS);
  const square = gl.createBuffer(), many = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const flat = gl.createVertexArray(), crowd = gl.createVertexArray();
  for (const vao of [flat, crowd]) {
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, many);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  ["line", "ink"].forEach((n, i) => {
    const at = gl.getAttribLocation(program.spark.p, n);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 4, gl.FLOAT, false, FIELDS * 4, i * 16);
    gl.vertexAttribDivisor(at, 1);
  });

  let W, H, sea, trail, air, smoke, levels = [], city;
  const texture = (w, h, fine) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (w && small && !fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, w, h, 0, gl.RGB, gl.HALF_FLOAT, null);
    else if (w) gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]);
    return t;
  };
  const target = (w, h, fine) => {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    const t = texture(w, h, fine), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  };
  const drop = (x) => { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } };
  const use = (name, to, textures = [], values = {}) => {
    const s = program[name];
    gl.useProgram(s.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    textures.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(s.u("t" + i), i); });
    for (const [k, v] of Object.entries(values)) Array.isArray(v) ? gl.uniform2f(s.u(k), ...v) : gl.uniform1f(s.u(k), v);
  };
  const full = (name, to, textures, values, add) => {
    use(name, to, textures, values);
    add ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindVertexArray(flat);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  return {
    size(w, h, horizon, painted) {
      W = w; H = h; sea = horizon / h;
      [trail, air, smoke, ...levels].forEach(drop);
      const cw = canvas.width, ch = canvas.height;
      trail = target(cw, ch);
      air = target(cw, ch, true);
      smoke = target(cw / 10, ch / 10);
      levels = [1, 2, 3, 4, 5, 6].map((i) => target(cw / 2 ** i, ch / 2 ** i));
      if (!painted) return; // only the sharpness changed
      if (city) gl.deleteTexture(city);
      city = texture();
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painted);
    },
    // every spark: x, y before, x, y now, red, green, blue, size
    draw(list, dt, time) {
      const n = Math.min(list.length, MAX);
      for (let i = 0; i < n; i++) data.set(list[i], i * FIELDS);
      gl.bindBuffer(gl.ARRAY_BUFFER, many);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FIELDS);
      const sparks = (to, gain) => {
        use("spark", to, [], { res: [W, H], gain });
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.enable(gl.BLEND);
        gl.bindVertexArray(crowd);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      };
      // the trails fade in place: what is there, times a bit less than one
      const fade = Math.exp(-dt * 5.5);
      use("copy", trail, [smoke.t], { gain: 0 });
      gl.enable(gl.BLEND);
      gl.blendColor(fade, fade, fade, 1);
      gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR);
      gl.bindVertexArray(flat);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      sparks(trail, (1 - fade) * 3.2);

      let from = trail;
      levels.forEach((to, i) => {
        full("down", to, [from.t], { px: [1 / from.w, 1 / from.h] });
        if (!i) sparks(to, 1);
        from = to;
      });
      const wide = levels[5];
      for (let i = 4; i >= 1; i--) full("up", levels[i], [levels[i + 1].t], { px: [0.6 / levels[i + 1].w, 0.6 / levels[i + 1].h], gain: 0.85 }, true);
      full("smoke", smoke, [], { res: [W, H], time });
      // only the part above the water is needed here
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, Math.floor(air.h * (1 - sea)) - 1, air.w, air.h);
      full("air", air, [trail.t, levels[1].t, wide.t, city, smoke.t], { res: [W, H] });
      sparks(air, 1);
      gl.disable(gl.SCISSOR_TEST);
      full("scene", null, [air.t], { res: [W, H], sea, time });
    },
  };
}
