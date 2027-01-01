const $ = id => document.getElementById(id);

/* Topics: a finished one has an id to jump to, the rest show their date */
const topics = [['Selectors and score', 4, 'selectors'], ['Box model', 5, 'box-model'], ['Units', 7, 'units'], ['Color and type', 8, 'color'], ['Position and z-index', 11], ['Flexbox', 12], ['Grid', 14], ['Responsive pages', 15], ['Backgrounds', 18], ['Borders, shadows, filters', 19], [':hover, ::before, :has()', 21], ['Transforms and transitions', 22], ['Animation', 25], ['Scroll effects', 26], ['Variables and nesting', 28], ['Dark mode and forms', 29]];
$('topics').innerHTML = topics.map(([name, day, id]) => id ? `<li><a href="#${id}">${name}</a></li>` : `<li class="later">${name}<time datetime="2027-01-${String(day).padStart(2, '0')}">Jan ${day}</time></li>`).join('');

/* Counts ids, classes and tags the way the browser does */
function score(selector) {
  const total = [0, 0, 0], add = s => s.forEach((n, i) => total[i] += n);
  const highest = list => list.map(score).sort(compare).pop();
  let s = selector.replace(/"[^"]*"|'[^']*'/g, '""');
  const inner = /:(is|not|has|where|nth-child|nth-last-child)\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/;
  for (let m; (m = s.match(inner)); s = s.replace(m[0], '')) {
    if (m[1] === 'where') continue;
    if (m[1].startsWith('nth')) { add([0, 1, 0]); const of = m[2].split(/\sof\s/)[1]; if (of) add(highest(split(of))); continue; }
    add(highest(split(m[2])));
  }
  const take = (re, i) => { s = s.replace(re, () => { total[i]++; return ' '; }); };
  take(/::[\w-]+(\([^)]*\))?|:(before|after|first-line|first-letter)\b/g, 2);
  take(/#[\w-]+/g, 0);
  take(/\[[^\]]*\]|\.[\w-]+|:[\w-]+(\([^)]*\))?/g, 1);
  take(/[a-z][\w-]*/gi, 2);
  return total;
}
function split(list) {                       // commas that are not inside brackets
  let depth = 0, out = [''];
  for (const c of list) { if (c === '(') depth++; if (c === ')') depth--; if (c === ',' && !depth) out.push(''); else out[out.length - 1] += c; }
  return out;
}
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const valid = s => { try { document.createDocumentFragment().querySelector(s); return s.trim() !== ''; } catch { return false; } };

function duel() {
  const rules = [$('s1').value, $('s2').value];
  const bad = rules.findIndex(r => !valid(r) || split(r).length > 1);
  const points = rules.map((r, i) => valid(r) && split(r).length === 1 ? score(r) : null);
  points.forEach((p, i) => { $('o' + (i + 1)).innerHTML = (p || ['–', '–', '–']).map(n => `<b class="${n > 0 ? 'on' : ''}">${n}</b>`).join(''); });
  if (bad > -1) return $('verdict').textContent = `Rule ${bad ? 'two' : 'one'} needs to be one valid selector, like .card or #buy.`;
  const d = compare(points[0], points[1]), col = ['ids', 'classes', 'tags'][points[0].findIndex((n, i) => n !== points[1][i])];
  $('verdict').textContent = d ? `Rule ${d > 0 ? 'one' : 'two'} wins. It has more ${col}.` : 'Same score, so rule two wins. It was written last.';
}
$('s1').oninput = $('s2').oninput = duel; duel();

/* Box model */
function box() {
  const f = $('box').elements, v = n => +f[n].value, pad = v('padding'), bor = v('border'), all = f.sizing.checked;
  const content = Math.max(0, all ? v('width') - 2 * (pad + bor) : v('width')), total = content + 2 * (pad + bor);
  for (const n of ['width', 'padding', 'border', 'margin']) f[n].parentElement.querySelector('output').textContent = v(n) + 'px';
  const q = s => document.querySelector('.stage ' + s).style;
  q('.m').padding = v('margin') + 'px'; q('.b').padding = bor + 'px'; q('.p').padding = pad + 'px'; q('.w').width = content + 'px';
  document.querySelector('.stage .w').textContent = content + 'px';
  $('sum').textContent = `You said ${v('width')}px. On the page it is ${total}px wide.`;
}
$('box').oninput = box; box();

document.querySelectorAll('.code button').forEach(b => b.onclick = async () => {
  try { await navigator.clipboard.writeText(b.nextElementSibling.innerText); b.textContent = 'Copied'; } catch { b.textContent = 'Select and copy'; }
  setTimeout(() => b.textContent = 'Copy', 1500);
});

/* Units: the clamp() from the code block, worked out for the chosen screen */
function units() {
  const w = +$('us').value, size = Math.min(64, Math.max(32, 16 + w * .04));
  $('uw').textContent = w + 'px'; $('ut').style.fontSize = size + 'px';
  $('uo').textContent = `The title is ${Math.round(size)}px. ` + (size === 32 ? 'This is the smallest it gets.' : size === 64 ? 'This is the biggest it gets.' : 'It follows the screen.');
}
$('us').oninput = units; units();

/* Contrast, as WCAG defines it */
const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
function contrast() {
  const [a, b] = [light($('c1').value), light($('c2').value)], r = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  $('ct').style.color = $('c1').value; $('ct').style.background = $('c2').value;
  $('cr').textContent = (Math.floor(r * 10) / 10).toFixed(1);
  $('cv').textContent = r >= 4.5 ? 'Passes for all text.' : r >= 3 ? 'Only for large text.' : 'Too low. Hard to read.';
}
$('c1').oninput = $('c2').oninput = contrast; contrast();
