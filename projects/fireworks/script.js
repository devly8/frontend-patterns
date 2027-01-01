// The show: rockets, sparks, letters, sound and the link. The drawing is in sky.js
const $ = (id) => document.getElementById(id);
const canvas = $("sky");
let sky = makeSky(canvas);

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// Colors as light: red, green, blue. More than 1 is brighter than white.
const GOLD = [1, 0.5, 0.12], WHITE = [1, 0.86, 0.68], ROSE = [1, 0.16, 0.3], VIOLET = [0.5, 0.2, 1], BLUE = [0.12, 0.42, 1], MINT = [0.1, 0.9, 0.5], RED = [1, 0.1, 0.07];
const COLORS = [GOLD, ROSE, VIOLET, BLUE, MINT, RED];

let W, H, horizon, unit;
let rockets = [], sparks = [], queue = [], letters = [], clock = 0, ambient = true, nextAmbient = 0.4, quality = 1, watched = 0, frames = 0, tried = 0;

/* ---------- The city, painted once ---------- */

function paintCity() {
  const c = document.createElement("canvas");
  c.width = canvas.width;
  c.height = canvas.height;
  const x = c.getContext("2d");
  x.scale(canvas.width / W, canvas.height / H);
  let seed = 11; // the same city every time
  const r = (a = 0, b = 1) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);

  // The alpha channel tells the shader what is sky (clear) and what is building (solid),
  // so the sky is almost, but not fully, transparent.
  const image = (draw, alpha) => {
    const layer = document.createElement("canvas");
    layer.width = c.width; layer.height = c.height;
    const l = layer.getContext("2d");
    l.setTransform(x.getTransform());
    draw(l);
    return { l, alpha };
  };
  const air = image((l) => {
    const g = l.createLinearGradient(0, 0, 0, horizon);
    for (const [at, color] of [[0, "#02030a"], [0.5, "#060a1c"], [0.82, "#101234"], [1, "#2a1c40"]]) g.addColorStop(at, color);
    l.fillStyle = g;
    l.fillRect(0, 0, W, horizon + 2);
    for (let i = 0; i < (W * horizon) / 1500; i++) {
      const big = r() > 0.94;
      l.globalAlpha = big ? r(0.5, 0.9) : r(0.08, 0.4);
      l.fillStyle = r() > 0.7 ? "#ffe2c4" : "#cfdcff";
      l.beginPath();
      l.arc(r(0, W), r() ** 1.3 * horizon * 0.86, big ? 0.75 : r(0.25, 0.55), 0, 7);
      l.fill();
    }
    l.globalAlpha = 1;
  });
  const town = image((l) => {
    const s = Math.max(0.8, Math.min(1.5, H / 820));
    const block = (left, w, h, color, glow, lights) => {
      const top = horizon - h, g = l.createLinearGradient(0, top, 0, horizon);
      g.addColorStop(0, color);
      g.addColorStop(1, glow);
      l.fillStyle = g;
      const roof = r();
      l.beginPath();
      l.moveTo(left, horizon + 1);
      if (roof < 0.16) { l.lineTo(left, top + w * 0.4); l.lineTo(left + w, top); }
      else if (roof < 0.34) { const i = w * 0.2; l.lineTo(left, top + 7 * s); l.lineTo(left + i, top + 7 * s); l.lineTo(left + i, top); l.lineTo(left + w - i, top); l.lineTo(left + w - i, top + 7 * s); l.lineTo(left + w, top + 7 * s); }
      else { l.lineTo(left, top); l.lineTo(left + w, top); }
      l.lineTo(left + w, horizon + 1);
      l.fill();
      if (roof > 0.86) { l.fillRect(left + w / 2 - 0.4, top - 13 * s, 0.8, 13 * s); l.fillStyle = "#ff4a3a"; l.fillRect(left + w / 2 - 0.8, top - 14 * s, 1.6, 1.6); }
      for (let wy = top + 9 * s; wy < horizon - 4; wy += 3.6 * s)
        for (let wx = left + 2.2 * s; wx < left + w - 2.4 * s; wx += 2.9 * s) if (r() < lights) {
          l.globalAlpha = r(0.25, 0.95);
          l.fillStyle = pick2(["#ffc988", "#ffb566", "#ffe6c0", "#bcd0ff"]);
          l.fillRect(wx, wy, 1.15 * s, 1.5 * s);
        }
      l.globalAlpha = 1;
    };
    const pick2 = (a) => a[Math.floor(r() * a.length)];
    const row = (min, max, low, high, color, glow, lights) => {
      for (let left = -8; left < W + 8; ) {
        const w = r(min, max) * s, middle = 1 - Math.abs((left + w / 2) / W - 0.36) * 1.1;
        block(left, w, r(low, high) * horizon * Math.max(0.35, middle), color, glow, lights);
        left += w + (r() > 0.8 ? r(1, 5) : 0);
      }
    };
    row(9, 20, 0.06, 0.17, "#151733", "#2a2046", 0.1);
    row(12, 28, 0.03, 0.115, "#0a0c1e", "#141329", 0.2);
    // a bridge with lights along its cables
    const deck = horizon - 11 * s, tall = 58 * s, a = W * 0.66, b = Math.max(W * 1.04, a + 190 * s);
    l.strokeStyle = l.fillStyle = "#1c1a34";
    l.lineWidth = 2.4 * s;
    l.fillRect(a - 90 * s, deck, W, 2.6 * s);
    for (const t of [a, b]) l.fillRect(t - 2 * s, horizon - tall, 4 * s, tall);
    const cable = (from, to, y0, y1, sag) => {
      l.lineWidth = 0.8;
      l.beginPath();
      for (let i = 0; i <= 40; i++) {
        const k = i / 40, px = from + (to - from) * k, py = y0 + (y1 - y0) * k + sag * 4 * k * (1 - k);
        i ? l.lineTo(px, py) : l.moveTo(px, py);
      }
      l.stroke();
      const n = Math.round(Math.abs(to - from) / (6 * s));
      for (let i = 0; i <= n; i++) {
        const k = i / n, px = from + (to - from) * k, py = y0 + (y1 - y0) * k + sag * 4 * k * (1 - k);
        l.globalAlpha = 0.25; l.fillRect(px - 0.2, py, 0.4, deck - py); l.globalAlpha = 1;
        l.fillStyle = "#ffd9a0"; l.beginPath(); l.arc(px, py, 0.8 * s, 0, 7); l.fill(); l.fillStyle = "#1c1a34";
      }
    };
    cable(a, b, horizon - tall, horizon - tall, tall * 0.72);
    cable(a - 88 * s, a, deck, horizon - tall, 7 * s);
    for (let px = a - 86 * s; px < W; px += 9 * s) { l.fillStyle = "#ffb566"; l.fillRect(px, deck - 1.4, 1.2, 1.2); }
  });
  // combine by hand: color from the front layer, alpha from the town
  const A = air.l.getImageData(0, 0, c.width, c.height), T = town.l.getImageData(0, 0, c.width, c.height).data, d = A.data;
  for (let i = 0; i < d.length; i += 4) {
    const k = T[i + 3] / 255;
    for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - k) + T[i + j] * k;
    d[i + 3] = T[i + 3];
  }
  return A;
}

function resize(repaint = true) {
  if (repaint && W === innerWidth && document.activeElement?.tagName === "INPUT") return; // the phone keyboard opened
  W = innerWidth;
  H = innerHeight;
  const sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / (W * H))) * quality;
  horizon = Math.round(H * 0.68);
  unit = Math.max(0.85, Math.min(Math.min(W, H * 0.85) / 420, 1.9)); // 1 on a phone, bigger on a laptop
  canvas.width = Math.round(W * sharp);
  canvas.height = Math.round(H * sharp);
  sky?.size(W, H, horizon, repaint && paintCity());
}

/* ---------- Sparks ---------- */

function spark(o) {
  sparks.push({ vx: 0, vy: 0, drag: 1.6, g: 42 * unit, age: 0, life: 1.6, size: 1, light: 1.6, color: GOLD, seed: Math.random() * 6.28, ox: o.x, oy: o.y, ...o });
}

function launch(x, y, onTop, time = 1.15) {
  rockets.push({ x0: x + rand(-36, 36) * unit, x, y, t: 0, time, onTop });
  whistle(x);
}

function flashOf(x, y, color, power) {
  spark({ x, y, color: mix(color, WHITE, 0.5), size: 13 * unit * power, light: 3.2 * power, life: 0.32, g: 0, still: true });
}

function burst(x, y, kind = pick(["peony", "peony", "crown", "ring", "willow", "palm"]), color = pick(COLORS), size = 1) {
  const s = unit * size;
  flashOf(x, y, color, size);
  bang(size * 0.85, x);
  // a direction on a ball, seen from the front; z is towards us
  const ball = () => { const z = rand(-1, 1), a = rand(0, 6.283), q = Math.sqrt(1 - z * z); return [Math.cos(a) * q, Math.sin(a) * q, z]; };
  const throwOne = (dir, speed, o) => {
    const near = 1 + dir[2] * 0.16;
    spark({ x, y, vx: dir[0] * speed * s * near, vy: dir[1] * speed * s * near, size: 0.95 * near * Math.sqrt(unit), ...o });
  };
  if (kind === "heart") {
    for (let i = 0; i < 260; i++) {
      const a = (i / 260) * 6.283, k = rand(0.93, 1.03);
      const hx = 16 * Math.sin(a) ** 3, hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      throwOne([(hx / 17) * k, (hy / 17) * k, 0], 330, { color: ROSE, drag: 2.5, life: rand(1.7, 2.5), g: 20 * unit, light: 2.1 });
    }
  } else if (kind === "ring") {
    const tilt = rand(0.2, 0.9), turn = rand(-0.6, 0.6);
    for (let i = 0; i < 150; i++) {
      const a = (i / 150) * 6.283, px = Math.cos(a), py = Math.sin(a) * tilt;
      throwOne([px * Math.cos(turn) - py * Math.sin(turn), px * Math.sin(turn) + py * Math.cos(turn), Math.sin(a) * 0.8], 400, { color, drag: 2.5, life: rand(1.3, 1.9), light: 2 });
    }
    for (let i = 0; i < 70; i++) throwOne(ball(), 130 * rand(0.8, 1), { color: WHITE, drag: 2.4, life: rand(0.8, 1.4) });
  } else if (kind === "willow" || kind === "crown") {
    const long = kind === "willow";
    for (let i = 0; i < 230; i++) throwOne(ball(), (long ? 270 : 350) * rand(0.88, 1.05), { color: GOLD, drag: long ? 1.75 : 1.9, life: long ? rand(2.6, 3.8) : rand(2, 2.8), g: (long ? 48 : 36) * unit, light: 1.35, glitter: long ? 0.5 : 0.85 });
  } else if (kind === "palm") {
    for (let arm = 0; arm < 13; arm++) {
      const d = ball();
      for (let i = 0; i < 15; i++) throwOne([d[0] + rand(-0.03, 0.03), d[1] + rand(-0.03, 0.03), d[2]], 380 * (1 - i * 0.045), { color, drag: 2, life: rand(1.5, 2.3), light: 1.8, size: 1.15 * Math.sqrt(unit) });
    }
  } else {
    const inner = pick(COLORS), change = Math.random() > 0.5 ? pick(COLORS) : null;
    for (let i = 0; i < 300; i++) throwOne(ball(), 430 * rand(0.93, 1.03), { color, next: change, drag: 2.7, life: rand(1.3, 2.1), light: 1.9 });
    for (let i = 0; i < 90; i++) throwOne(ball(), 190 * rand(0.85, 1.05), { color: inner, drag: 2.6, life: rand(1, 1.6), light: 1.7 });
  }
}

/* ---------- Letters made of sparks ---------- */

const FONT = (size) => `italic 700 ${size}px Fraunces, Georgia, serif`;

// Splits text into letters. Scripts that join their letters stay in whole words.
function pieces(text) {
  if (/[\u0590-\u0dff]/.test(text)) return text.split(/(\s+)/).filter(Boolean);
  return window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(text)].map((s) => s.segment) : [...text];
}

// Finds the biggest size that fits, on one line or one line per word
function layout(text) {
  const c = document.createElement("canvas").getContext("2d");
  const words = text.trim().split(/\s+/);
  const fit = (lines) => {
    c.font = FONT(100);
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    return Math.min((W * 0.82 * 100) / widest, (horizon * 0.5) / lines.length, 210 * unit);
  };
  const lines = words.length > 1 && fit(words) > fit([words.join(" ")]) ? words : [words.join(" ")];
  const size = fit(lines);
  c.font = FONT(size);
  const found = [];
  lines.forEach((line, row) => {
    const y = horizon * 0.4 + (row - (lines.length - 1) / 2) * size * 1.04;
    const start = W / 2 - c.measureText(line).width / 2;
    let before = "";
    for (const piece of pieces(line)) {
      const left = start + c.measureText(before).width;
      before += piece;
      if (piece.trim()) found.push({ piece, x: left, y, width: c.measureText(piece).width, size });
    }
  });
  return found;
}

// Reads the pixels of one letter: a scatter of points inside it, with the edge marked
function points(letter) {
  const pad = Math.ceil(letter.size * 0.35), zoom = 2;
  const c = document.createElement("canvas");
  c.width = Math.ceil((letter.width + pad * 2) * zoom);
  c.height = Math.ceil(letter.size * 1.9 * zoom);
  const x = c.getContext("2d", { willReadFrequently: true });
  x.scale(zoom, zoom);
  x.font = FONT(letter.size);
  x.textBaseline = "middle";
  x.fillText(letter.piece, pad, (letter.size * 1.9) / 2);
  const data = x.getImageData(0, 0, c.width, c.height).data;
  const solid = (px, py) => data[(Math.round(py * zoom) * c.width + Math.round(px * zoom)) * 4 + 3] > 120;
  const gap = Math.max(2.1, letter.size / 44), edge = gap * 0.95, found = [];
  for (let py = edge; py < letter.size * 1.9 - edge; py += gap * 0.87)
    for (let px = edge; px < letter.width + pad * 2 - edge; px += gap) {
      const qx = px + rand(-0.38, 0.38) * gap, qy = py + rand(-0.38, 0.38) * gap;
      if (!solid(qx, qy)) continue;
      const rim = !solid(qx + edge, qy) || !solid(qx - edge, qy) || !solid(qx, qy + edge) || !solid(qx, qy - edge);
      found.push([letter.x - pad + qx, letter.y - (letter.size * 1.9) / 2 + qy, rim]);
    }
  return { found, gap };
}

// Every letter gets its own rocket
function write(text, colorAt, hold = 3.8, pause = 0.17) {
  const all = layout(text), last = all.length * pause + 1.15;
  all.forEach((letter, i) => {
    const { found, gap } = points(letter);
    const cx = letter.x + letter.width / 2, cy = letter.y;
    later(i * pause, () => launch(cx, cy, () => {
      const color = colorAt(cx / W);
      flashOf(cx, cy, color, 0.8);
      bang(0.55, cx);
      const stay = last - i * pause - 1.15 + hold;
      for (const [tx, ty, rim] of found)
        spark({ x: cx, y: cy, cx, cy, tx, ty, color: mix(colorAt(tx / W), WHITE, rim ? 0.22 : 0), rim, size: (rim ? 0.36 : 0.3) * gap, light: rim ? 0.95 : 0.36, stay: stay + rand(0, 0.5), life: 99 });
      for (let k = 0; k < 70; k++) {
        const a = rand(0, 6.283), v = rand(0.2, 1) ** 0.5 * 330 * unit;
        spark({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, drag: 2.8, life: rand(0.5, 1.3), size: 0.85 * Math.sqrt(unit) });
      }
      letters.push({ found, until: clock + stay, colorAt });
    }));
  });
  return last;
}

/* ---------- The show ---------- */

const later = (seconds, run) => queue.push({ at: clock + seconds, run });
const nameColor = (k) => (k < 0.5 ? mix(ROSE, GOLD, k * 2) : mix(GOLD, [1, 0.2, 0.5], (k - 0.5) * 2));

function newYear() {
  const now = new Date();
  return String(now.getFullYear() + (now.getMonth() > 5 ? 1 : 0));
}

function show(name, note, done) {
  queue = [];
  letters = [];
  ambient = false;
  delete document.body.dataset.note;
  $("message").textContent = note;
  $("said").textContent = `${name}, written in fireworks. ${note}`;
  $("plain").textContent = name;
  let t = 0.5;
  later(t, () => write(name, nameColor));
  const up = t + layout(name).length * 0.17 + 1.15;
  later(up + 0.5, () => { document.body.dataset.note = "on"; });
  for (const d of [0.5, 1.5, 2.2]) later(up + d, () => sideBurst(0.5));
  t = up + 4;
  if (/year|yıl|2\d{3}/i.test(note)) {
    later(t + 0.3, () => write(newYear(), () => GOLD, 2.6, 0.13));
    t += 5;
  }
  for (let i = 0; i < 14; i++) later(t + i * 0.21, () => {
    const x = rand(0.12, 0.88) * W, y = horizon * rand(0.14, 0.58);
    launch(x, y, () => burst(x, y, undefined, undefined, rand(0.7, 1.05)), 0.85);
  });
  later(t + 3.3, () => launch(W / 2, horizon * 0.36, () => burst(W / 2, horizon * 0.36, "heart", ROSE, 1.5), 1));
  later(t + 6, () => { ambient = true; nextAmbient = clock + 0.3; delete document.body.dataset.note; done?.(); });
}

function sideBurst(size) {
  const x = pick([rand(0.06, 0.2), rand(0.8, 0.94)]) * W;
  const y = horizon * pick([rand(0.1, 0.17), rand(0.66, 0.74)]);
  launch(x, y, () => burst(x, y, pick(["peony", "ring", "crown"]), undefined, size), 0.95);
}

/* ---------- Every frame ---------- */

function step(dt) {
  clock += dt;
  const due = queue.filter((j) => j.at <= clock);
  queue = queue.filter((j) => j.at > clock);
  for (const job of due) job.run(); // a job may add new ones
  if (ambient && clock > nextAmbient) {
    nextAmbient = clock + (calm ? 5 : rand(1.1, 2.2));
    const free = document.body.dataset.view === "after"; // no title to keep clear
    const x = rand(0.14, 0.86) * W, y = horizon * (free ? rand(0.16, 0.6) : rand(0.5, 0.68));
    launch(x, y, () => burst(x, y, undefined, undefined, free ? rand(0.7, 1) : rand(0.4, 0.6)));
  }
  for (const r of rockets) {
    const px = r.px ?? r.x0, py = r.py ?? horizon;
    r.t += dt;
    const k = 1 - (1 - Math.min(1, r.t / r.time)) ** 2.3;
    r.px = r.x0 + (r.x - r.x0) * k + Math.sin(r.t * 19) * 0.7 * unit;
    r.py = horizon + (r.y - horizon) * k;
    r.from = [px, py];
    for (let i = 0; i < dt * 190; i++) {
      const q = Math.random();
      spark({ x: px + (r.px - px) * q, y: py + (r.py - py) * q, vx: rand(-13, 13) * unit, vy: rand(5, 55) * unit, life: rand(0.2, 0.75), size: rand(0.45, 0.75) * Math.sqrt(unit), light: 1.1, glitter: 0.6 });
    }
    if (r.t >= r.time) r.onTop();
  }
  rockets = rockets.filter((r) => r.t < r.time);
  // embers fall from the letters while they burn
  letters = letters.filter((l) => l.until > clock);
  for (const l of letters) for (let n = l.found.length * dt * 0.16; n > Math.random(); n--) {
    const [x, y] = pick(l.found);
    spark({ x, y, vx: rand(-9, 9) * unit, vy: rand(-6, 24) * unit, g: 46 * unit, drag: 0.8, life: rand(0.7, 1.9), size: 0.55 * Math.sqrt(unit), light: 1.3, color: mix(l.colorAt(x / W), GOLD, 0.5), glitter: 0.7 });
  }
  for (const p of sparks) {
    p.age += dt;
    p.ox = p.x;
    p.oy = p.y;
    if (p.still) continue;
    if (p.stay) {
      const k = 1 - 2 ** (-8 * Math.min(1, p.age / 1.25));
      p.x = p.cx + (p.tx - p.cx) * k + Math.sin(clock * 2.3 + p.seed) * 0.22;
      p.y = p.cy + (p.ty - p.cy) * k + Math.cos(clock * 2.9 + p.seed) * 0.22;
      if (p.age > p.stay) Object.assign(p, { stay: 0, age: 0, life: rand(0.8, 2.2), vx: rand(-20, 20) * unit, vy: rand(-26, 14) * unit, g: 50 * unit, drag: 0.8, light: 1.3, glitter: 0.6 });
      continue;
    }
    const slow = Math.exp(-p.drag * dt);
    p.vx *= slow;
    p.vy = p.vy * slow + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  sparks = sparks.filter((p) => p.age < p.life && p.y < horizon - 1);
}

function draw(dt) {
  const list = [];
  for (const r of rockets) list.push([...r.from, r.px, r.py, 3, 2.2, 1.3, 1.1 * unit]);
  for (const p of sparks) {
    const k = p.age / p.life;
    let light = p.light, color = p.color;
    if (p.stay) {
      light *= 0.75 + 0.35 * Math.sin(clock * 5 + p.seed * 9) + (Math.sin(clock * 3.1 + p.seed * 57) > 0.985 ? 3 : 0) + 2.4 * Math.exp(-p.age * 3.2);
    } else {
      // white-hot, then the color, then a dying ember
      const hot = Math.max(0, 1 - k * 7);
      if (p.next) color = mix(color, p.next, Math.min(1, Math.max(0, k * 3 - 1.1)));
      if (hot && !p.still) { color = mix(color, WHITE, hot * 0.8); light *= 1 + hot * 1.6; }
      light *= p.still ? (1 - k) ** 2 : (1 - k) ** 1.25;
      if (p.glitter && k > 0.12) light *= Math.random() < p.glitter ? 0.45 : 2.4;
      else if (k > 0.6) light *= Math.random() < 0.3 ? 0.35 : 1.25;
    }
    list.push([p.ox, p.oy, p.x, p.y, color[0] * light, color[1] * light, color[2] * light, p.size]);
  }
  sky?.draw(list, dt, clock);
}

let before = 0;
function frame(now) {
  const real = (now - before) / 1000 || 0.016, dt = Math.min(0.06, real);
  before = now;
  step(dt);
  draw(dt);
  // on a slow phone, draw fewer pixels instead of fewer frames
  if (real < 0.1) { watched += real; frames++; }
  if (watched > 0.8) {
    const average = watched / frames;
    if (tried && average > tried * 0.85) { quality = 1; tried = -1; resize(false); } // it didn't help: the browser is the limit
    else if (tried >= 0 && average > 0.023 && quality > 0.55) { tried = average; quality *= 0.75; resize(false); }
    else if (tried > 0) tried = 0;
    watched = frames = 0;
  }
  requestAnimationFrame(frame);
}

/* ---------- Sound, made from noise ---------- */

let audio, noise, out, room, soundOn = true;
function startAudio() {
  if (audio) return audio.resume();
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audio = new Audio();
  const fill = (seconds, shape) => {
    const b = audio.createBuffer(2, audio.sampleRate * seconds, audio.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / d.length); }
    return b;
  };
  noise = fill(2, () => 1);
  out = audio.createDynamicsCompressor();
  out.connect(audio.destination);
  room = audio.createConvolver(); // the echo over the water
  room.buffer = fill(2.6, (k) => (1 - k) ** 3.2);
  const wet = audio.createGain();
  wet.gain.value = 0.32;
  room.connect(wet).connect(out);
}
const canPlay = () => audio && soundOn && !document.hidden;
function send(source, volume, length, x, start) {
  const t = audio.currentTime + start, g = audio.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  let last = source.connect(g);
  if (audio.createStereoPanner) { const pan = audio.createStereoPanner(); pan.pan.value = ((x / W) * 2 - 1) * 0.6; last = last.connect(pan); }
  last.connect(out);
  last.connect(room);
}
function hiss(type, from, to, volume, length, x = W / 2, start = 0) {
  const t = audio.currentTime + start, s = audio.createBufferSource(), f = audio.createBiquadFilter();
  s.buffer = noise;
  f.type = type;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + length);
  s.connect(f);
  send(f, volume, length, x, start);
  s.start(t, Math.random());
  s.stop(t + length);
}
function bang(power, x) {
  if (!canPlay()) return;
  const t = audio.currentTime + 0.05, low = audio.createOscillator();
  low.frequency.setValueAtTime(95, t);
  low.frequency.exponentialRampToValueAtTime(30, t + 0.4);
  send(low, 0.8 * power, 0.5, x, 0.05);
  low.start(t);
  low.stop(t + 0.5);
  hiss("lowpass", 1500, 70, 0.6 * power, 0.9, x, 0.05);
  for (let i = 0; i < 9; i++) hiss("highpass", 3500, 6000, rand(0.015, 0.05) * power, 0.04, x, rand(0.35, 1.5));
}
function whistle(x) { if (canPlay()) hiss("bandpass", 900, 2600, 0.03, 0.9, x); }

/* ---------- Buttons and the link ---------- */

// The name travels after the #, so it never reaches a server
const linkFor = () => location.href.split("#")[0] + "#" + new URLSearchParams({ to: $("name").value.trim(), say: $("note").value.trim() });
const view = (name) => { document.body.dataset.view = name; };

function play() {
  startAudio();
  view("show");
  show($("name").value.trim(), $("note").value.trim(), () => view("after"));
}

$("make").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!$("name").value.trim()) return $("name").focus();
  document.activeElement.blur();
  resize();
  play();
});
$("open").onclick = $("again").onclick = $("again2").onclick = play;
$("edit").onclick = () => { view("make"); $("name").focus(); };
$("reply").onclick = () => {
  delete document.body.dataset.from;
  history.replaceState(null, "", location.pathname);
  $("name").value = "";
  $("note").value = "Happy new year";
  view("make");
};
$("copy").onclick = async () => {
  const link = linkFor(), button = $("copy"), label = "Copy the link to send";
  try {
    await navigator.clipboard.writeText(link);
    button.textContent = "Copied. Now paste it in a chat";
  } catch {
    history.replaceState(null, "", link);
    button.textContent = "Copy it from the address bar";
  }
  setTimeout(() => { button.textContent = label; }, 3000);
};
$("sound").onclick = () => {
  soundOn = !soundOn;
  $("sound").textContent = soundOn ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", soundOn);
};

function readLink() {
  const link = new URLSearchParams(location.hash.slice(1));
  const to = (link.get("to") || "").trim().slice(0, 20);
  if (link.get("name")) $("name").value = link.get("name").trim().slice(0, 20); // typed on the home page
  if (!to) return;
  $("name").value = to;
  $("note").value = (link.get("say") || "").slice(0, 60);
  document.body.dataset.from = "link";
  view("gift");
}
addEventListener("hashchange", readLink);
addEventListener("resize", () => resize());
canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); sky = null; });
canvas.addEventListener("webglcontextrestored", () => { sky = makeSky(canvas); W = 0; resize(); });
if (!sky) document.body.dataset.plain = "on"; // very old browsers: show the name as text
readLink();
resize();
document.fonts.load(FONT(40), "AğışİÇ").finally(() => requestAnimationFrame(frame));
