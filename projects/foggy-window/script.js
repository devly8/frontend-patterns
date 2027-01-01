import { Window, stroke, W, H } from './glass.js';

const $ = id => document.getElementById(id), canvas = $('window');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const places = [[80, 712], [328, 724], [572, 706], [822, 718]];
let win, last = performance.now(), t = 3, acc = 0, frames = 0, breath = 0, touched = false, slow = 0;
const pens = new Map(), queue = [];

function where(e) {                                // screen position to window position
  const b = canvas.getBoundingClientRect(), fit = getComputedStyle(canvas).objectFit === 'cover' ? Math.max : Math.min;
  const k = fit(b.width / W, b.height / H);
  return [(e.clientX - b.left - b.width / 2) / k + W / 2, (e.clientY - b.top - b.height / 2) / k + H / 2];
}
canvas.onpointerdown = e => { if (!win) return; canvas.setPointerCapture(e.pointerId); const p = where(e); pens.set(e.pointerId, p); win.water.finger(...p, p[0] + .1, p[1], 25); if (!touched) { touched = true; queue.length = 0; $('title').className = 'done'; } };
canvas.onpointermove = e => {
  if (!pens.has(e.pointerId)) return;
  for (const q of e.getCoalescedEvents?.() ?? [e]) { const p = where(q); win.water.finger(...pens.get(e.pointerId), ...p, 25); pens.set(e.pointerId, p); }
};
canvas.onpointerup = canvas.onpointercancel = e => {   // water gathers where the finger leaves
  const p = pens.get(e.pointerId); pens.delete(e.pointerId);
  if (p && win.water.sliders.length < 24) win.water.drip(p[0], p[1] + 20, 9 + Math.random() * 5, .4 + Math.random());
};
$('breathe').onclick = () => { breath = 1.4; queue.length = 0; };

function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000); slow = slow * .95 + (now - last) * .05; last = now; t += calm ? 0 : dt; acc += dt; frames++;
  const w = win.water;
  for (let i = 0; i < 3 && queue.length; i++) { const s = queue.shift(); s.drip ? w.drip(...s.drip) : w.finger(...s, 25); }   // writes 2027 first
  if (breath > 0) { breath -= dt; for (const y of [300, 900, 1500]) w.breathe(W / 2, y, 760, .085); }
  else if (frames % 14 === 0) { w.fogG.fillStyle = 'rgba(255,255,255,.005)'; w.fogG.fillRect(0, 0, W, H); }              // the fog slowly comes back
  while (acc >= 1 / 60) { w.step(1 / 60); acc -= 1 / 60; }
  if (!calm && frames % 420 === 200) win.city.burst(t, 200 + Math.random() * 680, 330 + Math.random() * 260, 240 + Math.random() * 110, [[1, .62, .2], [1, .25, .42], [.35, .6, 1]][Math.floor(Math.random() * 3)]);
  if (win.city.bursts.length > 4) win.city.bursts.shift();
  if (frames > 90 && slow > 30 && canvas.width > 480) { canvas.width = Math.round(canvas.width * .75); canvas.height = canvas.width * 16 / 9; frames = 0; }
  win.draw(t); requestAnimationFrame(tick);
}
try {
  win = new Window(canvas, .5);
  [...'2027'].forEach((ch, i) => { const p = stroke(ch, ...places[i], 330); for (let k = 1; k < p.length; k++) queue.push([...p[k - 1], ...p[k]]); const e = p.at(-1); queue.push({ drip: [e[0], e[1] + 22, 11, .3] }); });
  requestAnimationFrame(tick);
} catch { $('title').textContent = 'This page needs WebGL2, and this browser does not have it.'; $('breathe').hidden = true; }
