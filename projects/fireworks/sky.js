// The drawing part: sparks go in, a night sky comes out. Plain WebGL2, no libraries.
// 1. sparks are drawn as thin streaks into a buffer that slowly fades (the trails)
// 2. that light is blurred at six sizes and added back (the glow)
// 3. one last shader lights the city, the smoke and the water with it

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
  scene: [QUAD, `#version 300 es
    precision highp float;
    in vec2 uv; uniform sampler2D t0, t1, t2, t3; // light, glow, wide glow, painted city
    uniform vec2 res; uniform float sea, time; out vec4 o;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    float smoke(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .2; }
    vec3 look(vec2 p) { // everything above the water, y measured down from the top
      vec2 t = vec2(p.x, 1. - p.y);
      vec4 city = texture(t3, p); // alpha marks buildings
      city.rgb = pow(city.rgb + (hash(p * res) - .5) / 255., vec3(2.2));
      vec3 wide = texture(t2, t).rgb;
      float s = smoke(vec2(p.x * res.x, p.y * res.y) / 150. + vec2(time * .035, time * .012));
      vec3 c = city.rgb * (1. + wide * mix(1.2, 5., city.a));
      c += wide * (s * s * .55 + .04) * (1. - city.a * .8);
      return c + texture(t1, t).rgb * .34 + texture(t0, t).rgb * (1. - city.a * .6);
    }
    void main() {
      vec2 p = vec2(uv.x, 1. - uv.y);
      vec3 c;
      if (p.y < sea) c = look(p);
      else {
        float d = (p.y - sea) / (1. - sea);              // 0 at the far shore, 1 at our feet
        float far = 1. / (d + .07);
        float w = noise(vec2(p.x * res.x * .02 + time * .3, far * 11. + time * .9)) - .5;
        w += (noise(vec2(p.x * res.x * .045 - time * .4, far * 31. - time * 1.7)) - .5) * .8;
        c = vec3(0);
        for (int i = 0; i < 6; i++) {
          float k = (float(i) + hash(uv * res + float(i))) / 6. - .5;
          vec2 q = vec2(p.x + w * (.004 + d * .035) * 420. / res.x, sea - (p.y - sea) * 1.55 + w * d * .035 + k * (.005 + d * .05));
          q.y = clamp(q.y, .0, sea - .002);
          c += look(q);
        }
        c *= vec3(.34, .38, .48) / 6. * mix(1., .35, d);
        c += vec3(.002, .003, .009);
      }
      float v = length((uv - .5) * vec2(.9, .75)); c *= 1. - v * v * .75;
      c = 1. - exp(-c * 1.55);
      c = pow(c, vec3(1. / 2.2)) + (hash(uv * res + fract(time)) - .5) / 90.;
      o = vec4(c, 1.);
    }`],
};

function makeSky(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const float = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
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

  let W, H, sea, trail, spare, light, levels = [], city;
  const texture = (w, h) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]);
    return t;
  };
  const target = (w, h) => {
    w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    const t = texture(w, h), f = gl.createFramebuffer();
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
    gl.bindVertexArray(flat);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  gl.blendFunc(gl.ONE, gl.ONE);

  return {
    size(w, h, horizon, painted) {
      W = w; H = h; sea = horizon / h;
      [trail, spare, light, ...levels].forEach(drop);
      const cw = canvas.width, ch = canvas.height;
      trail = target(cw, ch); spare = target(cw, ch); light = target(cw, ch);
      levels = [1, 2, 3, 4, 5, 6].map((i) => target(cw / 2 ** i, ch / 2 ** i));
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
        gl.enable(gl.BLEND);
        gl.bindVertexArray(crowd);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      };
      const fade = Math.exp(-dt * 5.5);
      full("copy", spare, [trail.t], { gain: fade });
      sparks(spare, (1 - fade) * 3.2);
      [trail, spare] = [spare, trail];
      full("copy", light, [trail.t], { gain: 1 });
      sparks(light, 1);

      let from = light;
      for (const to of levels) { full("down", to, [from.t], { px: [1 / from.w, 1 / from.h] }); from = to; }
      const wide = levels[5];
      for (let i = 4; i >= 0; i--) full("up", levels[i], [levels[i + 1].t], { px: [0.6 / levels[i + 1].w, 0.6 / levels[i + 1].h], gain: 0.85 }, true);
      full("scene", null, [light.t, levels[0].t, wide.t, city], { res: [W, H], sea, time });
    },
  };
}
