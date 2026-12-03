'use strict';
const obsidian = require('obsidian');
const { Plugin, ItemView } = obsidian;

const VIEW = 'brain-view';
const NONE = '(none)';

const THEMES = { Original: '#000000', Midnight: '#060a15', Graphite: '#111214', Pine: '#0a130e', Plum: '#100812', Ember: '#120805' };
const PALETTES = {
  Default: ['#ff6b6b', '#ffa94d', '#ffd43b', '#8ce99a', '#3bc9db', '#4dabf7', '#9775fa', '#f783ac'],
  Lava: ['#ff6b4a', '#ffb38a', '#e63946', '#ffd6a5', '#f4a261', '#c8553d', '#ff9f80', '#ffe8d6'],
  Ocean: ['#4cc9f0', '#90e0ef', '#4895ef', '#caf0f8', '#3a86ff', '#00b4d8', '#a2d2ff', '#48cae4'],
  Forest: ['#7cd992', '#a8e6b0', '#4fb06d', '#c8f7c5', '#2e8b57', '#9acd32', '#66cdaa', '#98fb98'],
  Aurora: ['#7bdff2', '#b2f7ef', '#c77dff', '#f7aef8', '#80ffdb', '#9d4edd', '#72efdd', '#e0aaff'],
  Mono: ['#ffffff', '#d0d0d6', '#a8a8b0', '#e8e8ee', '#bdbdc4', '#909098', '#f2f2f6', '#c4c4cc'],
  Sunset: ['#ff8fab', '#ffb703', '#fb8500', '#ffc8dd', '#e76f51', '#f4a261', '#ffafcc', '#ffd166'],
};

const TABLE = {
  form: 'clusters', dim: '3d', counts: true, links: false, scatter: false,
  a: 'month', aOrder: 'date', b: '', bOrder: 'count',
  colour: '', size: 'entries', filterField: '', filterValue: '', hidden: [], largest: 0, merges: {},
  answer: '', scale: 'sqrt', smooth: 'ema', window: 90, ownPeak: false, tree: false, morph: 1,
};
const DEFAULTS = {
  theme: 'Original', palette: 'Default', turning: true, speed: 100, links: true, outline: 100, pointSize: 100,
  morph: 0, showNotes: true, groupBy: 'space', layout: 'graph', split: false, labels: 'lit', hideUnsorted: false,
  order: 'oldest', fewer: false, pinned: [], saved: [], table: TABLE, legendCollapsed: false, colourBy: '',
};

const FORMS = [['grid', 'Grid'], ['ribbon', 'Ribbon'], ['wheel', 'Wheel'], ['spheres', 'Spheres'], ['shells', 'Shells'], ['clusters', 'Clusters'], ['folders', 'Folders']];
const FLAT = new Set(['grid', 'ribbon', 'wheel', 'folders']);
const AXIS_NAMES = {
  grid: ['Columns', 'Rows'], ribbon: ['Across', 'Stacked by'], wheel: ['Wedges', 'Rings'], spheres: ['Spheres', 'Shells'],
  shells: ['Shells', 'Sectors'], clusters: ['Clusters by', 'Then by'], folders: ['Boxes', 'Inside'],
  waves: ['Across', 'Waves'], flow: ['From', 'To'], answer: ['Across', 'Series'],
};
const ANSWERS = [
  ['stream', 'Stream', 'How did the mix of topics change over time?'],
  ['flow', 'Flow', 'How does the first axis feed into the second?'],
  ['chord', 'Chord', 'Which groups link to which?'],
  ['clock', 'Clock', 'What time of day do I write?'],
  ['calendar', 'Calendar', 'Which days did I think?'],
  ['returns', 'Returns', 'Which topics do I keep coming back to?'],
  ['lifelines', 'Lifelines', 'When did each topic start and stop?'],
  ['balance', 'Balance', 'What share of my writing went where?'],
  ['waves', 'Waves', 'When was each topic active, and which rose as another fell?'],
];
const PRESETS = [
  ['Month × Folder', { answer: '', form: 'grid', a: 'month', aOrder: 'date', b: 'space', bOrder: 'count' }],
  ['Speaker × Time', { answer: '', form: 'grid', a: 'speaker', aOrder: 'count', b: 'year', bOrder: 'date' }],
  ['Project × Intent', { answer: '', form: 'grid', a: 'project', aOrder: 'count', b: 'kind', bOrder: 'count' }],
];
const ICONS = {
  minus: '<path d="M5 10h10"/>',
  plus: '<path d="M10 5v10M5 10h10"/>',
  reset: '<path d="M4.5 10a5.5 5.5 0 1 0 1.6-3.9"/><path d="M4 4v3h3"/>',
  map: '<path d="M3 5.5l4.5-1.5 5 2 4.5-1.5v11L12.5 17l-5-2L3 16.5z"/><path d="M7.5 4v11M12.5 6v11"/>',
  sliders: '<path d="M4 6h8M15 6h1M4 14h2M9 14h7"/><circle cx="13.5" cy="6" r="1.6"/><circle cx="7.5" cy="14" r="1.6"/>',
};
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = 864e5;

// ---------- small helpers ----------
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());
const pad = (x) => String(x).padStart(2, '0');
const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const ym = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const fmtDate = (t) => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const show = (v) => (v === NONE ? 'Not yet sorted' : v);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgba = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`;
// A colour t (0–1) of the way along a palette, blending neighbouring colours; returns hex.
const ramp = (p, t) => {
  const x = Math.max(0, Math.min(1, t)) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)), f = x - i;
  const a = rgb(p[i]), b = rgb(p[i + 1]);
  return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join('');
};
// Values that have a natural order (dates, numbers) sort that way; returns null when the values are labels.
const naturalOrder = (keys, time) => {
  const vals = keys.filter((k) => k !== NONE);
  if (!time && vals.filter((k) => /^-?\d+(\.\d+)?$/.test(String(k).trim())).length < vals.length * 0.8) return null;
  return vals.slice().sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
};
const clone = (o) => JSON.parse(JSON.stringify(o));
function isoWeek(t) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return `${d.getFullYear()}-W${pad(1 + Math.round(((d - w1) / DAY - 3 + ((w1.getDay() + 6) % 7)) / 7))}`;
}
function el(tag, cls, parent, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
const clear = (e) => { while (e.firstChild) e.removeChild(e.firstChild); return e; };
// Turns the plugin's own fixed SVG markup into DOM nodes without innerHTML.
const svgNode = (inner, attrs) => document.importNode(new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${inner}</svg>`, 'image/svg+xml').documentElement, true);
function btn(parent, text, onClick, cls) { const b = el('button', 'bm-btn ' + (cls || ''), parent, text); b.type = 'button'; b.onclick = onClick; return b; }
function download(name, blob) {
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- fields: everything notes can be grouped or charted by ----------
function fmv(n, k) {
  let v = n.fm[k];
  if (Array.isArray(v)) v = v[0];
  return v == null || v === '' ? null : String(v);
}
function para(n, re) {
  const parts = n.dir.split('/'), i = parts.findIndex((p) => re.test(p.replace(/^\d+\s*/, '')));
  return i >= 0 && parts[i + 1] ? parts[i + 1] : NONE;
}
const USED_FM = new Set(['tags', 'tag', 'type', 'kind', 'status', 'date', 'created', 'area', 'project', 'hub', 'source', 'speaker', 'mode', 'aliases', 'cssclasses', 'cssclass', 'name']);
function buildFields(notes) {
  const out = [];
  const add = (key, label, section, get, time) => out.push({ key, label, section, get, time: !!time });
  const timeSet = (suffix, label, section, src) => {
    add('day' + suffix, 'Day' + label, section, (n) => ymd(n[src]), 1);
    add('week' + suffix, 'Week' + label, section, (n) => isoWeek(n[src]), 1);
    add('month' + suffix, 'Month' + label, section, (n) => ym(n[src]), 1);
    add('year' + suffix, 'Year' + label, section, (n) => String(new Date(n[src]).getFullYear()), 1);
  };
  timeSet('', '', 'Time', 'date');
  add('hour', 'Hour of the day', 'Time', (n) => pad(new Date(n.date).getHours()) + ':00', 1);
  add('weekday', 'Weekday', 'Time', (n) => { const d = new Date(n.date).getDay(); return ((d + 6) % 7) + 1 + ' ' + WD[d]; }, 1);
  add('monthOfYear', 'Month of the year', 'Time', (n) => { const m = new Date(n.date).getMonth(); return pad(m + 1) + ' ' + MON[m]; }, 1);
  timeSet('Added', ' added', 'When added', 'ctime');
  add('space', 'Folder', 'Where it is', (n) => n.dir.split('/')[0] || '(top level)');
  add('folder', 'Subfolder', 'Where it is', (n) => n.dir.split('/').slice(0, 2).join('/') || '(top level)');
  add('folderPath', 'Folder path', 'Where it is', (n) => n.dir || '(top level)');
  add('layer', 'Layer', 'Where it is', (n) => 'Level ' + (n.dir ? n.dir.split('/').length : 0));
  add('area', 'Area', 'Where it is', (n) => fmv(n, 'area') ?? para(n, /^areas?$/i));
  add('project', 'Project', 'Where it is', (n) => fmv(n, 'project') ?? para(n, /^projects?$/i));
  add('hub', 'Hub', 'Where it is', (n) => fmv(n, 'hub') ?? NONE);
  add('status', 'Project status', 'Where it is', (n) => fmv(n, 'status') ?? NONE);
  add('region', 'Function (anatomy)', 'Where it is', (n) => n.region || NONE);
  add('source', 'Source', 'Who and how', (n) => fmv(n, 'source') ?? 'Obsidian');
  add('speaker', 'Speaker', 'Who and how', (n) => fmv(n, 'speaker') ?? 'you');
  add('kind', 'What it is', 'Who and how', (n) => fmv(n, 'kind') ?? fmv(n, 'type') ?? NONE);
  add('tag', 'Tag', 'Labels', (n) => n.tags[0] || NONE);
  add('mode', 'Mode', 'Labels', (n) => fmv(n, 'mode') ?? NONE);
  // Any other frontmatter field that at least 5 notes use becomes its own option.
  const counts = {};
  for (const n of notes) for (const k of Object.keys(n.fm)) if (!USED_FM.has(k.toLowerCase())) counts[k] = (counts[k] || 0) + 1;
  Object.keys(counts).filter((k) => counts[k] >= 5).sort().forEach((k) =>
    add('fm:' + k, k[0].toUpperCase() + k.slice(1), 'From your notes', (n) => fmv(n, k) ?? NONE));
  return out;
}

// ---------- anatomy ----------
const BRAIN = { cx: 0, cy: 1.55, rx: 0.42, ry: 0.36, rz: 0.5 };
function brainPoint(r, dir, spread, minR) {
  let x = gauss(r), y = gauss(r), z = gauss(r);
  if (dir) { x = dir[0] + x * spread; y = dir[1] + y * spread; z = dir[2] + z * spread; }
  const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n;
  const wrinkle = 1 + 0.07 * Math.sin(11 * Math.atan2(z, x)) * Math.sin(9 * Math.acos(Math.max(-1, Math.min(1, y))));
  const rad = (minR + (1 - minR) * Math.cbrt(r())) * wrinkle;
  if (y < 0) y *= 0.75;
  let px = x * rad * BRAIN.rx;
  if (Math.abs(px) < 0.025) px = (px < 0 ? -1 : 1) * 0.025;
  return [BRAIN.cx + px, BRAIN.cy + y * rad * BRAIN.ry, z * rad * BRAIN.rz];
}
// Front of the head is +z. Names where a point sits on the brain.
function regionOf(x, y, z) {
  const dx = x / BRAIN.rx, dy = (y - BRAIN.cy) / BRAIN.ry, dz = z / BRAIN.rz;
  if (dz > 0.45) return dy < -0.15 ? 'Orbitofrontal cortex' : dy > 0.35 ? 'Frontopolar cortex' : 'Ventromedial prefrontal';
  if (dx < -0.55 && dz > -0.1) return "Broca's area";
  if (dz < -0.45) return dy > 0.2 ? 'Precuneus' : 'Angular gyrus';
  if (dy > 0.5) return 'Superior parietal lobule';
  return NONE;
}
const SPINE_TOP = 1.25, SPINE_BOTTOM = -1.45;
const spineAt = (t) => [0, SPINE_TOP - t * (SPINE_TOP - SPINE_BOTTOM), 0.07 * Math.sin(t * Math.PI * 2)];
const WIDTH = [[1.3, 0.05], [0.95, 0.12], [0.75, 0.62], [0.2, 0.5], [-0.4, 0.44], [-1.05, 0.56], [-1.5, 0.15]];
function widthAt(y) {
  for (let i = 0; i < WIDTH.length - 1; i++) {
    const [y0, w0] = WIDTH[i], [y1, w1] = WIDTH[i + 1];
    if (y <= y0 && y >= y1) return w0 + (w1 - w0) * (y0 - y) / (y0 - y1);
  }
  return 0.05;
}
const tOfY = (y) => Math.min(1, Math.max(0, (SPINE_TOP - y) / (SPINE_TOP - SPINE_BOTTOM)));
const nervePoint = (nv, d) => { const [sx, sy, sz] = spineAt(nv.t); return [sx + nv.side * d * nv.w, sy - nv.droop * d * d, sz + nv.depth * d]; };
// Decorative body. Each point is x, y, z, brightness, t (its height along the spine, -1 in the brain).
function buildBody() {
  const r = rng(42), pts = [], nerves = [];
  for (let i = 0; i < 2600; i++) pts.push([...brainPoint(r, null, 0, 0.8), 1, -1]);
  for (let i = 0; i < 1700; i++) {
    const t = r(), [x, y, z] = spineAt(t);
    if ((y / 0.075 - Math.floor(y / 0.075)) > 0.65 && r() > 0.25) continue;
    const a = r() * Math.PI * 2, rad = 0.055 * (1 - 0.35 * t) * Math.sqrt(r());
    pts.push([x + Math.cos(a) * rad, y, z + Math.sin(a) * rad, 0.9, t]);
  }
  for (let b = 0; b < 140; b++) {
    const t = 0.1 + 0.88 * r(), side = b % 2 ? 1 : -1;
    const nv = { t, side, w: widthAt(spineAt(t)[1]) * (0.6 + 0.4 * r()), droop: 0.1 + 0.25 * r(), depth: (r() - 0.5) * 0.5 };
    nerves.push(nv);
    for (let k = 0; k < 40; k++) {
      const d = Math.pow(r(), 0.8), p = nervePoint(nv, d);
      pts.push([p[0] + gauss(r) * 0.012, p[1] + gauss(r) * 0.012, p[2] + gauss(r) * 0.012, 0.85 * (1 - 0.5 * d), t]);
    }
  }
  for (let i = 0; i < 3000; i++) {
    const y = SPINE_BOTTOM + r() * (0.95 - SPINE_BOTTOM), w = widthAt(y), a = r() * Math.PI * 2, rad = Math.sqrt(r());
    pts.push([Math.cos(a) * w * rad, y, Math.sin(a) * w * 0.45 * rad, 0.4, tOfY(y)]);
  }
  const flat = new Float32Array(pts.length * 5);
  pts.forEach((p, i) => flat.set(p, i * 5));
  return { pts: flat, nerves };
}
const GOLD = Math.PI * (3 - Math.sqrt(5));
function fibDir(i, n) {
  const y = 1 - 2 * (i + 0.5) / n, s = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLD;
  return [Math.cos(a) * s, y, Math.sin(a) * s];
}

// ---------- sections: each group owns a brain patch, a band of the spine and that band's nerves ----------
function makeSections(groups, nerves) {
  const G = groups.length, w = groups.map((g) => Math.sqrt(g.count)), tot = w.reduce((a, b) => a + b, 0) || 1;
  let t = 0.02;
  return groups.map((g, gi) => {
    const d = G === 2 ? [gi === 0 ? -1 : 1, 0.25, 0] : fibDir(gi, G);
    if (G !== 2) d[1] = d[1] * 0.8 + 0.2;
    const len = Math.hypot(d[0], d[1], d[2]) || 1, t0 = t, t1 = t + (0.96 * w[gi]) / tot;
    t = t1;
    return { key: g.key, dir: d.map((v) => v / len), t0, t1, nerves: nerves.filter((nv) => nv.t >= t0 && nv.t < t1) };
  });
}
// Which section a body point belongs to: brain points by nearest patch direction, the rest by spine height.
function sectionOfPoint(x, y, z, t, sections) {
  if (t < 0) {
    const ux = x / BRAIN.rx, uy = (y - BRAIN.cy) / BRAIN.ry, uz = z / BRAIN.rz;
    let best = 0, bd = -Infinity;
    for (let i = 0; i < sections.length; i++) { const s = sections[i].dir, d = s[0] * ux + s[1] * uy + s[2] * uz; if (d > bd) { bd = d; best = i; } }
    return best;
  }
  for (let i = 0; i < sections.length; i++) if (t < sections[i].t1) return i;
  return sections.length - 1;
}
// groups: [{key, ids}] largest first, ids in priority order. The brain holds a budget of notes;
// each group's overflow runs down its spine band, then out along that band's nerves.
function placeAnatomy(groups, n, nerves, split) {
  const sections = makeSections(groups.map((g) => ({ key: g.key, count: g.ids.length })), nerves);
  const anat = new Float32Array(n * 3), sec = new Int16Array(n).fill(-1), tt = new Float32Array(n).fill(-1), part = new Uint8Array(n);
  const total = groups.reduce((s, g) => s + g.ids.length, 0), budget = Math.round(400 * Math.sqrt(Math.max(1, total / 400)));
  const r = rng(7), spread = split ? 0.28 : 0.55;
  groups.forEach((g, gi) => {
    const s = sections[gi], cap = total <= budget ? g.ids.length : Math.max(1, Math.round((budget * g.ids.length) / total));
    const m = g.ids.length - cap, onSpine = s.nerves.length ? Math.ceil(m * 0.3) : m, per = Math.max(1, Math.ceil((m - onSpine) / Math.max(1, s.nerves.length)));
    g.ids.forEach((id, k) => {
      sec[id] = gi;
      if (k < cap) {
        // Keep sampling until the point lands in this group's own patch, so patches never overlap.
        let p = null;
        for (let tries = 0; tries < 30 && !p; tries++) { const q = brainPoint(r, s.dir, spread, 0.55); if (sectionOfPoint(q[0], q[1], q[2], -1, sections) === gi) p = q; }
        anat.set(p || [BRAIN.cx + s.dir[0] * BRAIN.rx * 0.8, BRAIN.cy + s.dir[1] * BRAIN.ry * 0.8, s.dir[2] * BRAIN.rz * 0.8], id * 3);
        return;
      }
      const j = k - cap;
      if (j < onSpine) {
        const t = s.t0 + ((s.t1 - s.t0) * (j + 0.5)) / onSpine, [x, y, z] = spineAt(t), a = r() * Math.PI * 2, rad = 0.05 * Math.sqrt(r());
        anat.set([x + Math.cos(a) * rad, y, z + Math.sin(a) * rad], id * 3); tt[id] = t; part[id] = 1;
        return;
      }
      const q = j - onSpine, nv = s.nerves[q % s.nerves.length], p = nervePoint(nv, 0.12 + (0.86 * (Math.floor(q / s.nerves.length) + 0.5)) / per);
      anat.set([p[0] + gauss(r) * 0.01, p[1] + gauss(r) * 0.01, p[2] + gauss(r) * 0.01], id * 3); tt[id] = nv.t; part[id] = 2;
    });
  });
  return { anat, sec, tt, part, sections, budget };
}

// ---------- layout engine ----------
// Groups ids by key, ordered by name, count or earliest date. Unsorted and Others always go last.
function orderGroups(ids, key, mode, notes) {
  const m = new Map();
  for (const i of ids) {
    const k = key(i);
    let g = m.get(k);
    if (!g) m.set(k, (g = { key: k, ids: [], first: Infinity }));
    g.ids.push(i);
    if (notes[i].date < g.first) g.first = notes[i].date;
  }
  const cmp = { name: (a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }), count: (a, b) => b.ids.length - a.ids.length, date: (a, b) => a.first - b.first }[mode] || ((a, b) => b.ids.length - a.ids.length);
  const last = (g) => (g.key === NONE ? 2 : g.key === 'Others' ? 1 : 0);
  return [...m.values()].sort((a, b) => last(a) - last(b) || cmp(a, b));
}
function put(out, i, x, y, z) { out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; }
// Ball (or disc) of points; ordered places the first ids in the middle, otherwise random.
function pack(out, ids, cx, cy, cz, R, flat, r) {
  const m = ids.length;
  ids.forEach((id, k) => {
    const u = r ? r() : (k + 0.5) / m, a = r ? r() * 2 * Math.PI : k * GOLD;
    if (flat) { const rad = R * Math.sqrt(u); put(out, id, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, cz); return; }
    const rad = R * Math.cbrt(u), y = r ? r() * 2 - 1 : 1 - 2 * (k + 0.5) / m, s = Math.sqrt(Math.max(0, 1 - y * y));
    put(out, id, cx + Math.cos(a) * s * rad, cy + y * rad, cz + Math.sin(a) * s * rad);
  });
}
function fillRect(out, ids, x0, y0, x1, y1, z, r) {
  const m = ids.length, w = Math.max(1e-6, x1 - x0), h = Math.max(1e-6, y1 - y0);
  const cols = Math.max(1, Math.ceil(Math.sqrt(m * w / h))), rows = Math.max(1, Math.ceil(m / cols));
  ids.forEach((id, k) => {
    const u = r ? r() : ((k % cols) + 0.5) / cols, v = r ? r() : (Math.floor(k / cols) + 0.5) / rows;
    put(out, id, x0 + u * w, y0 + v * h, z + (r ? (r() - 0.5) * 0.04 : 0));
  });
}
// Splits a rectangle between weighted items, alternating direction so boxes stay squarish.
function treemap(items, x0, y0, x1, y1, outRects) {
  if (!items.length) return;
  if (items.length === 1) { outRects.push([x0, y0, x1, y1, items[0]]); return; }
  const total = items.reduce((s, it) => s + it.w, 0);
  let acc = 0, cut = 1;
  for (; cut < items.length - 1; cut++) { acc += items[cut - 1].w; if (acc >= total / 2) break; }
  const a = items.slice(0, cut), b = items.slice(cut), fa = a.reduce((s, it) => s + it.w, 0) / total;
  if (x1 - x0 >= y1 - y0) { const xm = x0 + (x1 - x0) * fa; treemap(a, x0, y0, xm, y1, outRects); treemap(b, xm, y0, x1, y1, outRects); }
  else { const ymid = y1 - (y1 - y0) * fa; treemap(a, x0, ymid, x1, y1, outRects); treemap(b, x0, y0, x1, ymid, outRects); }
}

const CY = 0.22, W = 3.2, H = 3.2;
// Places visible ids for a form. Returns labels [{t, x, y, z, g, c}], rects, segs (line segments), spokes.
function runForm(form, ids, notes, kA, kB, o) {
  const out = o.out, r = o.scatter ? rng(11) : null, labels = [], rects = [], segs = [];
  const A = orderGroups(ids, kA, o.aOrder, notes);
  const within = (g) => (kB ? orderGroups(g.ids, kB, o.bOrder, notes) : [{ key: '', ids: g.ids }]);
  const byDate = (list) => (r ? list : list.slice().sort((a, b) => (o.newest ? notes[b].date - notes[a].date : notes[a].date - notes[b].date)));
  const flat = o.flat, sp = o.split ? 1.35 : 1;
  const lab = (t, x, y, z, g, c) => labels.push({ t, x, y, z, g, c });
  if (!ids.length) return { labels, rects, segs };

  if (form === 'grid') {
    const B = kB ? orderGroups(ids, kB, o.bOrder, notes).map((g) => g.key) : [''];
    const cols = A.length, rows = B.length, cw = (W * sp) / cols, ch = (H * sp) / rows;
    const cells = new Map();
    for (const g of A) for (const s of within(g)) cells.set(g.key + '\u0000' + s.key, s.ids);
    const max = Math.max(...[...cells.values()].map((v) => v.length));
    A.forEach((g, ci) => {
      const x = -W * sp / 2 + cw * (ci + 0.5);
      lab(g.key, x, CY + H * sp / 2 + 0.12, 0, g.key, g.ids.length);
      B.forEach((b, ri) => {
        const list = cells.get(g.key + '\u0000' + b);
        if (!list) return;
        const y = CY + H * sp / 2 - ch * (ri + 0.5);
        pack(out, byDate(list), x, y, 0, Math.max(0.015, 0.45 * Math.min(cw, ch) * Math.sqrt(list.length / max)), flat, r);
      });
    });
    if (kB) B.forEach((b, ri) => lab(b, -W * sp / 2 - 0.2, CY + H * sp / 2 - ch * (ri + 0.5), 0, null, 0));
  } else if (form === 'ribbon') {
    const cols = A.length, cw = (W * sp) / cols, max = Math.max(...A.map((g) => g.ids.length));
    A.forEach((g, ci) => {
      const x0 = -W * sp / 2 + cw * ci, list = within(g).flatMap((s) => byDate(s.ids));
      fillRect(out, list, x0 + cw * 0.1, CY - H / 2, x0 + cw * 0.9, CY - H / 2 + H * list.length / max, 0, flat ? null : r);
      lab(g.key, x0 + cw / 2, CY - H / 2 - 0.12, 0, g.key, g.ids.length);
    });
  } else if (form === 'wheel') {
    const B = kB ? orderGroups(ids, kB, o.bOrder, notes).map((g) => g.key) : [''];
    const r0 = 0.3, r1 = 1.55 * sp, ringW = (r1 - r0) / B.length, wedge = (2 * Math.PI) / A.length;
    A.forEach((g, ai) => {
      const a0 = ai * wedge - Math.PI / 2;
      within(g).forEach((s) => {
        const ri = Math.max(0, B.indexOf(s.key)), list = byDate(s.ids), m = list.length;
        const cols = Math.max(1, Math.ceil(Math.sqrt(m * 3))), rows = Math.max(1, Math.ceil(m / cols));
        list.forEach((id, k) => {
          const u = r ? r() : ((k % cols) + 0.5) / cols, v = r ? r() : (Math.floor(k / cols) + 0.5) / rows;
          const ang = a0 + wedge * (0.08 + 0.84 * u), rad = r0 + ringW * (ri + 0.1 + 0.8 * v);
          put(out, id, Math.cos(ang) * rad, CY + Math.sin(ang) * rad, flat ? 0 : (v - 0.5) * 0.08);
        });
      });
      const mid = a0 + wedge / 2;
      lab(g.key, Math.cos(mid) * (r1 + 0.18), CY + Math.sin(mid) * (r1 + 0.18), 0, g.key, g.ids.length);
    });
    for (let i = 0; i <= B.length; i++) {
      const rad = r0 + ringW * i;
      for (let k = 0; k < 96; k++) {
        const a = (k / 96) * 2 * Math.PI, b = ((k + 1) / 96) * 2 * Math.PI;
        segs.push([Math.cos(a) * rad, CY + Math.sin(a) * rad, 0, Math.cos(b) * rad, CY + Math.sin(b) * rad, 0]);
      }
    }
  } else if (form === 'spheres') {
    const cols = Math.ceil(Math.sqrt(A.length * 1.2)), rows = Math.ceil(A.length / cols), cell = Math.min((W * sp) / cols, (H * sp) / rows);
    const max = Math.max(...A.map((g) => g.ids.length));
    A.forEach((g, i) => {
      const x = (-(cols - 1) / 2 + (i % cols)) * cell, y = CY + ((rows - 1) / 2 - Math.floor(i / cols)) * cell;
      const R = 0.42 * cell * Math.cbrt(g.ids.length / max);
      pack(out, within(g).flatMap((s) => byDate(s.ids)), x, y, 0, R, flat, r);
      lab(g.key, x, y - 0.5 * cell + 0.02, 0, g.key, g.ids.length);
    });
  } else if (form === 'shells') {
    const B = kB ? orderGroups(ids, kB, o.bOrder, notes).map((g) => g.key) : [''];
    A.forEach((g, ai) => {
      const rad = (0.25 + (1.35 * (ai + 0.5)) / A.length) * sp, rr = r || rng(ai + 3);
      for (const s of within(g)) {
        const dir = fibDir(Math.max(0, B.indexOf(s.key)), B.length);
        for (const id of s.ids) {
          let x = dir[0] * (kB ? 1 : 0) + gauss(rr) * 0.6, y = dir[1] * (kB ? 1 : 0) + gauss(rr) * 0.6, z = flat ? 0 : dir[2] * (kB ? 1 : 0) + gauss(rr) * 0.6;
          const len = Math.hypot(x, y, z) || 1;
          put(out, id, (x / len) * rad, CY + (y / len) * rad, (z / len) * rad);
        }
      }
      lab(g.key, 0, CY + rad, 0, g.key, g.ids.length);
    });
  } else if (form === 'clusters') {
    const Rc = 1.25 * sp, max = Math.max(...A.map((g) => g.ids.length));
    A.forEach((g, i) => {
      let c;
      if (flat || A.length < 3) { const rad = A.length === 1 ? 0 : Rc * Math.sqrt((i + 0.5) / A.length), a = i * GOLD; c = [Math.cos(a) * rad, Math.sin(a) * rad, 0]; }
      else c = fibDir(i, A.length).map((v) => v * Rc);
      const cr = 0.1 + 0.32 * Math.cbrt(g.ids.length / max), subs = within(g);
      subs.forEach((s, j) => {
        const d = subs.length === 1 ? [0, 0, 0] : fibDir(j, subs.length).map((v) => v * cr * 0.7);
        if (flat) d[2] = 0;
        pack(out, byDate(s.ids), c[0] + d[0], CY + c[1] + d[1], c[2] + d[2], Math.max(0.03, cr * 0.55 * Math.cbrt(s.ids.length / g.ids.length)), flat, r);
        if (kB && subs.length > 1 && o.subLabels) lab(s.key, c[0] + d[0], CY + c[1] + d[1] - 0.06, c[2] + d[2], g.key, s.ids.length);
      });
      lab(g.key, c[0], CY + c[1] + cr + 0.06, c[2], g.key, g.ids.length);
      segs.push([0, CY, 0, c[0], CY + c[1], c[2]]);
    });
  } else if (form === 'folders' && o.tree) {
    // Folder tree: depth runs top to bottom, leaves spread across, notes hang under their folder.
    const root = { name: 'Vault', kids: new Map(), ids: [] };
    for (const id of ids) {
      let nd = root;
      for (const p of notes[id].dir ? notes[id].dir.split('/') : []) { if (!nd.kids.has(p)) nd.kids.set(p, { name: p, kids: new Map(), ids: [] }); nd = nd.kids.get(p); }
      nd.ids.push(id);
    }
    const leaves = [], walk = (nd, depth) => { nd.depth = depth; if (nd.ids.length || !nd.kids.size) leaves.push(nd); for (const k of nd.kids.values()) walk(k, depth + 1); };
    walk(root, 0);
    const maxDepth = Math.max(...leaves.map((l) => l.depth), 1);
    leaves.forEach((l, i) => { l.x = -W / 2 + (W * (i + 0.5)) / leaves.length; });
    const place = (nd) => {
      const kids = [...nd.kids.values()];
      kids.forEach(place);
      if (nd.x == null) nd.x = kids.reduce((s, k) => s + k.x, 0) / kids.length;
      nd.y = CY + H / 2 - (H * 0.7 * nd.depth) / maxDepth;
      for (const k of kids) segs.push([nd.x, nd.y, 0, k.x, k.y, 0]);
      if (nd.ids.length) pack(out, byDate(nd.ids), nd.x, nd.y - 0.22, 0, Math.min(0.2, 0.03 + 0.012 * Math.sqrt(nd.ids.length)), true, r);
      lab(nd.name, nd.x, nd.y + 0.05, 0, null, nd.ids.length);
    };
    place(root);
  } else if (form === 'folders') {
    const boxes = [];
    treemap(A.map((g) => ({ w: g.ids.length, g })), -W / 2, CY - H / 2, W / 2, CY + H / 2, boxes);
    for (const [x0, y0, x1, y1, it] of boxes) {
      const g = it.g, subs = within(g);
      rects.push([x0, y0, x1, y1, g.key]);
      lab(g.key, x0 + 0.02, y1 - 0.05, 0, g.key, g.ids.length);
      const inner = [];
      treemap(subs.map((s) => ({ w: s.ids.length, s })), x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.1, inner);
      for (const [a0, b0, a1, b1, si] of inner) {
        if (kB) rects.push([a0, b0, a1, b1, null]);
        fillRect(out, byDate(si.s.ids), a0 + 0.01, b0 + 0.01, a1 - 0.01, b1 - 0.01, 0, r);
      }
    }
  }
  return { labels, rects, segs };
}

// Force graph seeded from clusters. shortcut: repulsion only within a hash-grid cell, fine to ~20k notes; use Barnes–Hut beyond that.
function forceGraph(out, ids, notes, links, vis, kA, split) {
  runForm('clusters', ids, notes, kA, null, { out, aOrder: 'count', split, flat: false });
  const n = notes.length, vx = new Float32Array(n * 3), cell = 0.3;
  for (let it = 0; it < 60; it++) {
    const cool = 1 - it / 60;
    vx.fill(0);
    for (const [a, b] of links) {
      if (!vis[a] || !vis[b]) continue;
      const dx = out[b * 3] - out[a * 3], dy = out[b * 3 + 1] - out[a * 3 + 1], dz = out[b * 3 + 2] - out[a * 3 + 2];
      const len = Math.hypot(dx, dy, dz) || 1e-3, f = (0.03 * (len - 0.18)) / len;
      vx[a * 3] += dx * f; vx[a * 3 + 1] += dy * f; vx[a * 3 + 2] += dz * f; vx[b * 3] -= dx * f; vx[b * 3 + 1] -= dy * f; vx[b * 3 + 2] -= dz * f;
    }
    const grid = new Map();
    for (const i of ids) {
      const key = Math.floor(out[i * 3] / cell) + ',' + Math.floor(out[i * 3 + 1] / cell) + ',' + Math.floor(out[i * 3 + 2] / cell);
      let b = grid.get(key); if (!b) grid.set(key, (b = [])); if (b.length < 40) b.push(i);
    }
    for (const b of grid.values()) for (let p = 0; p < b.length; p++) for (let q = p + 1; q < b.length; q++) {
      const i = b[p], j = b[q];
      const dx = out[i * 3] - out[j * 3], dy = out[i * 3 + 1] - out[j * 3 + 1], dz = out[i * 3 + 2] - out[j * 3 + 2];
      const d2 = dx * dx + dy * dy + dz * dz + 1e-3, f = Math.min(0.5, 0.0015 / d2);
      vx[i * 3] += dx * f; vx[i * 3 + 1] += dy * f; vx[i * 3 + 2] += dz * f;
      vx[j * 3] -= dx * f; vx[j * 3 + 1] -= dy * f; vx[j * 3 + 2] -= dz * f;
    }
    for (const i of ids) for (let k = 0; k < 3; k++) out[i * 3 + k] += Math.max(-0.05, Math.min(0.05, vx[i * 3 + k])) * cool;
  }
  // Fit the result into the same space as the other layouts, ignoring the farthest 2% of outliers.
  if (!ids.length) return;
  const c = [0, 0, 0];
  for (const i of ids) for (let k = 0; k < 3; k++) c[k] += out[i * 3 + k] / ids.length;
  const dist = ids.map((i) => Math.hypot(out[i * 3] - c[0], out[i * 3 + 1] - c[1], out[i * 3 + 2] - c[2])).sort((p, q) => p - q);
  const f = 1.6 / (dist[Math.floor(dist.length * 0.98)] || 1);
  for (const i of ids) { out[i * 3] = (out[i * 3] - c[0]) * f; out[i * 3 + 1] = CY + (out[i * 3 + 1] - c[1]) * f; out[i * 3 + 2] = (out[i * 3 + 2] - c[2]) * f; }
}

// ---------- answers (charts drawn on the main canvas) ----------
function buildSeries(notes, ids, F, t, palette) {
  const across = F[t.a] && F[t.a].time ? F[t.a] : F.week;
  const series = F[t.b] || F.folder;
  const cyclic = ['hour', 'weekday', 'monthOfYear'].includes(across.key);
  let xs;
  if (cyclic) xs = [...new Set(ids.map((i) => across.get(notes[i])))].sort();
  else {
    let lo = Infinity, hi = -Infinity;
    for (const i of ids) { lo = Math.min(lo, notes[i].date); hi = Math.max(hi, notes[i].date); }
    const seen = new Set(); xs = [];
    // Step day by day so empty weeks or months still get a column.
    for (let d = lo; d <= hi + DAY; d += DAY) { const k = across.get({ date: d, ctime: d }); if (!seen.has(k)) { seen.add(k); xs.push(k); } }
  }
  const xi = new Map(xs.map((k, i) => [k, i]));
  const groups = orderGroups(ids, (i) => series.get(notes[i]), 'count', notes);
  const top = groups.slice(0, 12), rest = groups.slice(12).flatMap((g) => g.ids);
  if (rest.length) top.push({ key: 'Others', ids: rest });
  const S = top.map((g, s) => {
    const vals = new Float32Array(xs.length);
    for (const i of g.ids) { const x = xi.get(across.get(notes[i])); if (x != null) vals[x]++; }
    return { key: g.key, ids: g.ids, vals, color: g.key === NONE ? '#777777' : palette[s % palette.length] };
  });
  const bucketDays = { day: 1, week: 7, month: 30.4, year: 365 }[across.key.replace('Added', '')] || 1;
  return { xs, series: S, across, seriesField: series, bucketDays };
}
function smooth(vals, mode, n) {
  if (mode === 'none' || n <= 1) return vals;
  const out = new Float32Array(vals.length);
  if (mode === 'ema') { const a = 2 / (n + 1); let s = vals[0] || 0; for (let i = 0; i < vals.length; i++) { s = a * vals[i] + (1 - a) * s; out[i] = s; } return out; }
  const h = Math.floor(n / 2);
  for (let i = 0; i < vals.length; i++) { let s = 0, c = 0; for (let j = Math.max(0, i - h); j <= Math.min(vals.length - 1, i + h); j++) { s += vals[j]; c++; } out[i] = s / c; }
  return out;
}
const scaleFn = (mode) => (mode === 'sqrt' ? Math.sqrt : mode === 'log' ? Math.log1p : (v) => v);
// Days written and the longest run of consecutive days.
function dayStats(dates) {
  const days = [...new Set(dates.map(ymd))].sort();
  let best = 0, bestEnd = null, run = 0, prev = null;
  for (const d of days) {
    const t = Date.parse(d + 'T12:00:00');
    run = prev != null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
    if (run > best) { best = run; bestEnd = t; }
    prev = t;
  }
  return { days: days.length, best, bestEnd };
}

// ---------- demo data ----------
function makeDemo(count) {
  const r = rng(99), now = Date.now(), spaces = ['Projects', 'Areas', 'Resources', 'Archive'];
  const subs = { Projects: ['Thesis', 'App launch', 'Kitchen'], Areas: ['Health', 'Money', 'Family'], Resources: ['Papers', 'Recipes', 'Design'], Archive: ['2023'] };
  const kinds = ['conversation', 'question', 'decision', 'idea', 'hub', 'concept', 'plan'];
  const notes = [];
  for (let i = 0; i < count; i++) {
    const sp = spaces[Math.floor(r() * r() * 4)], sub = subs[sp][Math.floor(r() * subs[sp].length)];
    const date = now - Math.pow(r(), 0.6) * 3 * 365 * DAY;
    notes.push({
      path: `${sp}/${sub}/Demo note ${i}.md`, name: `Demo note ${i}`, dir: `${sp}/${sub}`,
      fm: { type: r() < 0.85 ? kinds[Math.floor(r() * kinds.length)] : undefined, speaker: r() < 0.4 ? 'assistant' : r() < 0.1 ? 'other' : 'you', status: sp === 'Projects' ? (r() < 0.6 ? 'active' : 'paused') : undefined },
      tags: r() < 0.5 ? ['demo'] : [], ctime: date + r() * 5 * DAY, size: 300 + r() * 6000, body: 'No words from any record. This is a generated sample note.',
    });
  }
  const links = [];
  for (let i = 1; i < count; i++) for (let k = 0; k < 2; k++) {
    const j = r() < 0.7 ? Math.max(0, i - 1 - Math.floor(r() * 30)) : Math.floor(r() * i);
    if (j !== i) links.push([i, j]);
  }
  return { notes, links };
}

// ---------- the view ----------
function createBrain(root, host) {
  const S = host.settings;
  const save = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => host.save(), 300); wake(); }; })();
  clear(root);
  root.classList.add('bm');
  root.tabIndex = 0;

  // DOM skeleton
  const side = el('aside', 'bm-side', root);
  const main = el('div', 'bm-main', root);
  const mark = el('div', 'bm-mark', side);
  mark.setAttribute('aria-label', 'second brain');
  const searchWrap = el('div', 'bm-search', side);
  const search = el('input', null, searchWrap); search.placeholder = 'Ask or search'; search.setAttribute('aria-label', 'Search notes');
  el('kbd', null, searchWrap, '⌘K');
  const results = el('div', 'bm-results', searchWrap);
  const nav = el('nav', 'bm-nav', side);
  const sideBottom = el('div', 'bm-side-bottom', side);
  const mini = el('canvas', 'bm-mini', sideBottom);
  mini.setAttribute('role', 'img');
  mini.setAttribute('aria-label', 'Two hands reaching toward the Claude logo, drawn in text characters');
  const meters = el('div', 'bm-meters', sideBottom);
  const status = el('div', 'bm-status', sideBottom);
  const chip = el('div', 'bm-chip', sideBottom);

  const canvas = el('canvas', 'bm-canvas', main);
  const ctx = canvas.getContext('2d');
  const banner = el('div', 'bm-banner', main);
  const tools = el('div', 'bm-tools', main);
  const overlayEl = el('div', 'bm-overlay', main);
  const viewPanel = el('div', 'bm-panel bm-view', main);
  const detail = el('div', 'bm-panel bm-detail', main);
  const legendEl = el('div', 'bm-legend', main);
  const spark = el('canvas', 'bm-spark', main);
  const tip = el('div', 'bm-tip', main);
  const walk = el('div', 'bm-walk', main);
  const live = el('div', 'bm-live', main); live.setAttribute('aria-live', 'polite');
  const announce = (text) => { live.textContent = text; };
  const iconBtn = (icon, label, onClick, cls) => {
    const b = btn(tools, '', onClick, 'bm-icon ' + (cls || ''));
    b.setAttribute('aria-label', label); b.title = label;
    b.replaceChildren(svgNode(ICONS[icon], 'viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"'));
    return b;
  };
  iconBtn('minus', 'Zoom out', () => { zoomT = Math.max(0.3, zoomT / 1.3); wake(); });
  iconBtn('plus', 'Zoom in', () => { zoomT = Math.min(25, zoomT * 1.3); wake(); });
  iconBtn('reset', 'Reset view (0)', () => resetView());
  const mapBtn = iconBtn('map', 'Brain map', () => (mapOpen ? closeMap() : openMap()));
  iconBtn('sliders', 'View settings', () => toggleView(), 'bm-view-btn');

  // State
  const body = buildBody(), D = body.pts.length / 5, dproj = new Float32Array(D * 3);
  let notes = [], links = [], adj = [], degree = null, fields = [], F = {}, n = 0;
  let anat = null, lay = null, cur = null, vis = null, colour = [], sizes = null, proj = null;
  let legend = [], labels = [], rects = [], segs = [], spokesOn = false, ans = null, hits = [];
  let sel = null, selName = '', focus = -1, lit = [], hover = -1, hoverHit = null, hoverSec = -1;
  let angle = 0.6, angleT = null, zoom = 1, zoomT = 1, pan = [0, CY], panT = [0, CY], follow = null, flown = null;
  let drag = null, overlay = '', demo = false, stale = 0;
  let raf = 0, last = performance.now(), dpr = 1, walkStep = -1, detailOf = null;
  // Anatomy sections, per-dust-point section, section colours, the hit-test grid and caches.
  let A = null, dustSec = new Int16Array(D), secRgb = [], secCol = [], secCount = [], grid = null, gridDirty = true, settled = false;
  let labelCache = null, linkKeep = null, colourFn = () => '', cache = {}, legendRamp = false;
  function wake() { settled = false; if (!raf) raf = requestAnimationFrame(frame); startMini(); }
  const navState = { scope: 'everything', query: '', sort: 'newest', limit: 150, collapsed: false, open: new Set() };
  const snippets = new Map();

  const tableOn = () => overlay === 'table';
  // Anatomy (0) to layout (1): the Table builder has its own value so it never moves the brain view's.
  const morph = () => (tableOn() ? S.table.morph : S.morph);
  const setMorph = (v) => { if (tableOn()) S.table.morph = v; else S.morph = v; };
  const pal = () => PALETTES[S.palette] || PALETTES.Default;
  // Accent: the palette's lead colour. Menus, switches, sliders and the Claude mark use it.
  const accent = () => pal()[0];
  function applyAccent() {
    const a = accent(), [r, g, b] = rgb(a);
    root.style.setProperty('--bm-accent', a);
    root.style.setProperty('--bm-accent-soft', `rgba(${r},${g},${b},0.16)`);
    root.style.setProperty('--bm-accent-line', `rgba(${r},${g},${b},0.4)`);
    // Text on the accent: dark on light accents, light on dark ones.
    root.style.setProperty('--bm-on-accent', 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111' : '#fff');
  }
  const groupKey = () => (tableOn() ? S.table.a : S.groupBy);
  const colourKey = () => (tableOn() ? S.table.colour || S.table.a : S.colourBy && F[S.colourBy] ? S.colourBy : S.groupBy);
  const field = (k) => F[k] || F.folder;

  // ----- data -----
  function load() {
    const d = demo ? makeDemo(3000) : host.getData();
    notes = d.notes; links = d.links; n = notes.length;
    for (const nt of notes) {
      const raw = nt.fm.date ?? nt.fm.created;
      const t = raw != null ? Date.parse(String(Array.isArray(raw) ? raw[0] : raw)) : NaN;
      nt.hasDate = !Number.isNaN(t);
      nt.date = nt.hasDate ? t : nt.ctime;
      nt.words = Math.round((nt.size || 0) / 6); // shortcut: words estimated from file size, read files if exact counts matter
    }
    degree = new Uint32Array(n); adj = Array.from({ length: n }, () => []);
    for (const [a, b] of links) { degree[a]++; degree[b]++; adj[a].push(b); adj[b].push(a); }
    fields = buildFields(notes); F = Object.fromEntries(fields.map((f) => [f.key, f]));
    cur = null; sel = null; focus = -1; lit = []; stale = 0; cache = {}; flown = null; follow = null;
    // Huge vaults draw a fixed 30% sample of links (plus any touching the selection or hover).
    linkKeep = null;
    if (links.length > 20000) { const r = rng(3); linkKeep = new Uint8Array(links.length); for (let k = 0; k < links.length; k++) linkKeep[k] = r() < 0.3 ? 1 : 0; }
    relayout();
    renderSide();
    renderStatus();
  }

  const anatField = () => field(S.groupBy === 'region' ? 'space' : S.groupBy);
  const anat_ = (i, k) => A.anat[i * 3 + k];
  function axisKey(i) {
    const t = S.table, v = field(t.a).get(notes[i]);
    return t.merges[v] || v;
  }

  function relayout() {
    // Anatomy: each group owns a brain patch plus its own stretch of spine and nerves (cached until grouping changes).
    const gk = anatField(), akey = gk.key + '|' + S.split;
    if (cache.anatKey !== akey) {
      const groups = orderGroups([...Array(n).keys()], (i) => gk.get(notes[i]), 'count', notes);
      for (const g of groups) g.ids.sort((a, b) => degree[b] - degree[a] || notes[b].date - notes[a].date);
      A = placeAnatomy(groups, n, body.nerves, S.split);
      for (let i = 0; i < n; i++) {
        const key = A.sections[A.sec[i]].key;
        notes[i].region = A.part[i] === 0 ? regionOf(anat_(i, 0), anat_(i, 1), anat_(i, 2)) : (A.part[i] === 1 ? 'Spine · ' : 'Nerve · ') + key;
      }
      for (let k = 0; k < D; k++) dustSec[k] = sectionOfPoint(body.pts[k * 5], body.pts[k * 5 + 1], body.pts[k * 5 + 2], body.pts[k * 5 + 4], A.sections);
      secCount = A.sections.map(() => 0);
      for (let i = 0; i < n; i++) secCount[A.sec[i]]++;
      cache.anatKey = akey; cache.graphKey = null;
    }
    anat = A.anat;

    // Which notes show.
    const t = S.table, hidden = new Set(t.hidden), ff = t.filterField && F[t.filterField], uk = field(groupKey());
    vis = new Uint8Array(n);
    const ids = [];
    for (let i = 0; i < n; i++) {
      const nt = notes[i];
      const ok = S.showNotes && !hidden.has(F.folder.get(nt)) && (!ff || !t.filterValue || ff.get(nt) === t.filterValue) && !(S.hideUnsorted && uk.get(nt) === NONE);
      if (ok) { vis[i] = 1; ids.push(i); }
    }

    // Largest N: fold the small groups of the first axis into "Others".
    let kA = (i) => field(groupKey()).get(notes[i]);
    if (tableOn()) {
      kA = axisKey;
      if (t.largest) {
        const keep = new Set(orderGroups(ids, axisKey, 'count', notes).slice(0, t.largest).map((g) => g.key));
        kA = (i) => { const v = axisKey(i); return keep.has(v) ? v : 'Others'; };
      }
    }
    const kB = tableOn() && t.b && F[t.b] ? (i) => F[t.b].get(notes[i]) : null;

    lay = anat.slice();
    labels = []; rects = []; segs = []; spokesOn = false; ans = null;
    const flat = tableOn() && (t.dim === '2d' || FLAT.has(t.form));
    if (tableOn() && t.answer) ans = buildAnswer(ids, kA, kB);
    else if (tableOn()) {
      ({ labels, rects, segs } = runForm(t.form, ids, notes, kA, kB, { out: lay, aOrder: t.aOrder, bOrder: t.bOrder, scatter: t.scatter, flat, split: S.split, newest: S.order === 'newest', tree: t.tree, subLabels: ids.length < 4000 }));
      spokesOn = t.form === 'clusters';
    } else if (S.layout === 'graph') {
      // The force graph is the slow step (~0.5 s at 10k notes): reuse it until its inputs change.
      const gkey = S.groupBy + '|' + S.split + '|' + ids.length + '|' + ids[0] + '|' + ids[ids.length - 1] + '|' + links.length;
      if (cache.graphKey === gkey) lay = cache.graph.slice();
      else { forceGraph(lay, ids, notes, links, vis, kA, S.split); cache.graphKey = gkey; cache.graph = lay.slice(); }
    } else {
      ({ labels, segs } = runForm(S.layout, ids, notes, kA, null, { out: lay, aOrder: 'count', split: S.split, flat: false, newest: S.order === 'newest' }));
      spokesOn = S.layout === 'clusters';
    }
    if (!cur || cur.length !== n * 3) cur = anat.slice();

    // Colours and legend from the colour field.
    const ck = tableOn() && !t.colour ? kA : (i) => field(colourKey()).get(notes[i]);
    let cg = orderGroups(ids, ck, 'count', notes);
    const p = pal(), cf = tableOn() && !t.colour ? null : field(colourKey());
    // Dates and numbers get a gradient in their natural order (oldest/lowest first); labels get distinct colours.
    const order = cf && naturalOrder(cg.map((g) => g.key), cf.time);
    if (order) { const at = new Map(order.map((k, j) => [k, j])); cg = cg.slice().sort((a, b) => (at.get(a.key) ?? 1e9) - (at.get(b.key) ?? 1e9)); }
    colour = new Array(n).fill(p[0]);
    legendRamp = !!order && order.length > 8;
    legend = cg.map((g, i) => {
      // Step 3 through the palette so neighbouring groups (and a vault with just two) get contrasting colours.
      const c = g.key === NONE ? '#6b6b6b' : order ? ramp(p, order.length > 1 ? order.indexOf(g.key) / (order.length - 1) : 0) : p[(i * 3) % p.length];
      let l = 0;
      for (const id of g.ids) { colour[id] = c; l += degree[id]; }
      return { key: g.key, ids: g.ids, notes: g.ids.length, links: l, color: c };
    });
    sizes = new Float32Array(n);
    const sm = tableOn() ? t.size : 'links';
    for (let i = 0; i < n; i++) sizes[i] = sm === 'length' ? Math.min(4, 0.8 + Math.sqrt(notes[i].words) / 14) : sm === 'entries' ? 1.3 : 1.1 + Math.sqrt(degree[i]) * 0.3;
    // Charts colour by their series, so the legend follows them.
    if (ans && !ans.series && ans.type !== 'flow') legend = [];
    if (ans && ans.series) legend = ans.series.map((s) => ({ key: s.key, ids: s.ids, notes: s.ids.length, links: s.ids.reduce((a, i) => a + degree[i], 0), color: s.color }));
    colourFn = ck;
    // Each section's dust is tinted a quarter of the way toward its group's legend colour.
    const dust = [0, 1, 2].map((k) => Math.round((p.reduce((s2, c) => s2 + rgb(c)[k], 0) / p.length) * 0.8));
    const byKey = new Map(legend.map((g) => [g.key, g.color]));
    secRgb = A.sections.map((s, i) => {
      const c = rgb(byKey.get(s.key) || p[i % p.length]);
      return [0.25, 0.55].map((f) => dust.map((v, k) => Math.round(v * (1 - f) + c[k] * f)));
    });
    secCol = A.sections.map((s, i) => rgb(byKey.get(s.key) || p[i % p.length]));
    if (mapOpen) closeMap(false); // its regions may have changed
    proj = new Float32Array(n * 3);
    labelCache = null; gridDirty = true;
    applyAccent();
    renderLegend();
    renderBanner();
    renderLogo();
    wake();
  }

  function buildAnswer(ids, kA, kB) {
    const t = S.table, type = t.answer;
    if (type === 'flow') {
      const left = orderGroups(ids, kA, t.aOrder, notes).slice(0, 14), right = orderGroups(ids, kB || ((i) => F.kind.get(notes[i])), t.bOrder, notes).slice(0, 14);
      const rk = new Map(right.map((g, j) => [g.key, j])), flows = [];
      for (const [li, g] of left.entries()) {
        const c = new Map();
        for (const i of g.ids) { const j = rk.get((kB || ((x) => F.kind.get(notes[x])))(i)); if (j != null) c.set(j, (c.get(j) || 0) + 1); }
        for (const [j, v] of c) flows.push([li, j, v]);
      }
      return { type, left, right, flows };
    }
    if (type === 'chord') {
      const sk = kB || ((i) => F.folder.get(notes[i]));
      const gs = orderGroups(ids, sk, 'count', notes).slice(0, 16), gi = new Map(gs.map((g, i) => [g.key, i]));
      const m = gs.map(() => new Float32Array(gs.length));
      for (const [a, b] of links) {
        if (!vis[a] || !vis[b]) continue;
        const x = gi.get(sk(a)), y = gi.get(sk(b));
        if (x != null && y != null && x !== y) { m[x][y]++; m[y][x]++; }
      }
      return { type, groups: gs, m };
    }
    if (type === 'calendar') return { type, ids, stats: dayStats(ids.map((i) => notes[i].date)) };
    if (type === 'clock') {
      const h = new Float32Array(24), byH = Array.from({ length: 24 }, () => []);
      for (const i of ids) { const k = new Date(notes[i].date).getHours(); h[k]++; byH[k].push(i); }
      return { type, h, byH };
    }
    return { type, ...buildSeries(notes, ids, F, t, pal()) };
  }

  // ----- drawing -----
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, main.clientWidth * dpr);
    canvas.height = Math.max(1, main.clientHeight * dpr);
    if (typeof mapOpen !== 'undefined' && mapOpen) { placeMap(); drawMap(); }
    wake();
  }
  let cosA = 1, sinA = 0, scale = 1, cx = 0, cyS = 0, areaL = 0, areaW = 1;
  // For the few labels and boxes; the per-dot loops below inline the same maths into typed arrays.
  function project(x, y, z) {
    const xr = x * cosA + z * sinA, zr = -x * sinA + z * cosA, persp = 3 / (3 - zr);
    return [cx + (xr - pan[0]) * scale * persp, cyS - (y - pan[1]) * scale * persp, Math.min(1, Math.max(0.25, 0.6 + zr * 0.6))];
  }
  function projectInto(src, stride, count, out) {
    const p0 = pan[0], p1 = pan[1];
    for (let i = 0, s = 0, o = 0; i < count; i++, s += stride, o += 3) {
      const x = src[s], z = src[s + 2], xr = x * cosA + z * sinA, zr = -x * sinA + z * cosA, k = (3 / (3 - zr)) * scale, d = 0.6 + zr * 0.6;
      out[o] = cx + (xr - p0) * k; out[o + 1] = cyS - (src[s + 1] - p1) * k; out[o + 2] = d < 0.25 ? 0.25 : d > 1 ? 1 : d;
    }
  }
  function flatNow() { return tableOn() && (S.table.dim === '2d' || FLAT.has(S.table.form)) && morph() > 0.5; }

  // Draws one frame and asks for another only while something is moving (turning, easing, flying, dragging).
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let moving = false;
    if (flatNow()) { if (Math.abs(angle) > 1e-4) { angle *= 0.85; moving = true; } }
    else if (angleT != null) {
      const d = Math.atan2(Math.sin(angleT - angle), Math.cos(angleT - angle));
      angle += d * 0.12; moving = true;
      if (Math.abs(d) < 1e-3) angleT = null;
    } else if (S.turning && !drag && !reduce && !flown) { angle += dt * 0.25 * S.speed / 100; moving = true; }
    if (Math.abs(zoomT - zoom) > zoomT * 1e-4) { zoom += (zoomT - zoom) * 0.15; moving = true; } else zoom = zoomT;
    const m = morph();
    // Ease every dot toward its blend of anatomy and layout, so changes stream across; skipped once settled.
    if (!settled) {
      let most = 0;
      for (let k = 0; k < n * 3; k++) { const d = (anat[k] * (1 - m) + lay[k] * m - cur[k]) * 0.12; cur[k] += d; if (d > most) most = d; else if (-d > most) most = -d; }
      if (most < 0.0005) settled = true; else moving = true;
      labelCache = null;
    }
    cosA = Math.cos(angle); sinA = Math.sin(angle);
    const Wp = canvas.width, Hp = canvas.height;
    // Centre the drawing in the space the open panels leave free.
    const left = overlay && !overlayEl.classList.contains('is-collapsed') ? (overlayEl.offsetWidth + 24) * dpr : 0;
    const right = detail.classList.contains('is-open') ? (detail.offsetWidth + 24) * dpr : viewPanel.classList.contains('is-open') ? (viewPanel.offsetWidth + 24) * dpr : 0;
    const free = Math.max(Wp * 0.3, Wp - left - right);
    scale = Math.min(free / 1.9, Hp / 4.5) * zoom; cx = left + free / 2; cyS = Hp / 2; areaL = left; areaW = free;
    if (follow) { const f = follow(); panT[0] = f[0] * cosA + f[2] * sinA; panT[1] = f[1]; }
    for (let k = 0; k < 2; k++) { const d = panT[k] - pan[k]; if (Math.abs(d) > 1e-4) { pan[k] += d * 0.12; moving = true; } else pan[k] = panT[k]; }

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = THEMES[S.theme] || '#000'; ctx.fillRect(0, 0, Wp, Hp);
    hits = []; gridDirty = true;
    if (ans) { drawAnswer(Wp, Hp); if (moving || drag) raf = requestAnimationFrame(frame); return; }
    ctx.globalCompositeOperation = 'lighter';
    const p = pal(), line = rgb(p[0]);

    // Body dust, tinted by section and batched into 4 brightness levels per section.
    const outline = (S.outline / 100) * (1 - m), dot = 1.1 * dpr * S.pointSize / 100;
    projectInto(body.pts, 5, D, dproj);
    if (outline > 0.01 && secRgb.length) {
      const thin = n > 5000, buckets = secRgb.map(() => [[], [], [], []]);
      for (let k = 0; k < D; k++) {
        if (thin && k % 5 >= 2) { dproj[k * 3 + 2] = -1; continue; } // above 5k notes the notes draw the body, so keep 40% of the dust
        const s = dustSec[k], a = Math.min(1, body.pts[k * 5 + 3] * dproj[k * 3 + 2] * 0.9 * outline * (s === hoverSec ? 1.7 : 1));
        if (a > 0.02) buckets[s][Math.min(3, Math.floor(a * 4))].push(dproj[k * 3], dproj[k * 3 + 1]);
      }
      buckets.forEach((levels, s) => levels.forEach((b, bi) => {
        if (!b.length) return;
        const c = secRgb[s][s === hoverSec ? 1 : 0];
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${(bi + 0.5) / 4})`;
        ctx.beginPath();
        for (let q = 0; q < b.length; q += 2) ctx.rect(b[q], b[q + 1], dot, dot);
        ctx.fill();
      }));
    }
    projectInto(cur, 3, n, proj);

    // Table structure: boxes, rings, tree edges, cluster spokes.
    ctx.lineWidth = dpr;
    if (m > 0.05 && (rects.length || segs.length)) {
      ctx.strokeStyle = `rgba(${line[0]},${line[1]},${line[2]},${0.25 * m})`;
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of rects) {
        const a = project(x0, y0, 0), b = project(x1, y1, 0);
        ctx.rect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
      }
      for (const s of segs) {
        const a = project(s[0], s[1], s[2]), b = project(s[3], s[4], s[5]);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
    }

    const showLinks = tableOn() ? S.table.links : S.links;
    if (showLinks && S.showNotes) {
      ctx.lineWidth = 0.6 * dpr;
      ctx.strokeStyle = `rgba(${line[0]},${line[1]},${line[2]},${n > 3000 ? 0.05 : 0.12})`;
      ctx.beginPath();
      for (let li = 0; li < links.length; li++) {
        const a = links[li][0], b = links[li][1];
        if (!vis[a] || !vis[b]) continue;
        if (linkKeep && !linkKeep[li] && !(sel && (sel[a] || sel[b])) && a !== hover && b !== hover) continue;
        ctx.moveTo(proj[a * 3], proj[a * 3 + 1]); ctx.lineTo(proj[b * 3], proj[b * 3 + 1]);
      }
      ctx.stroke();
    }
    // Lit path from the clicked note, coloured by how many hops away.
    if (lit.length) {
      ctx.lineWidth = 1.6 * dpr;
      for (const [a, b, depth] of lit) {
        ctx.strokeStyle = `hsla(${(depth * 70 + 330) % 360},90%,65%,0.9)`;
        ctx.beginPath(); ctx.moveTo(proj[a * 3], proj[a * 3 + 1]); ctx.lineTo(proj[b * 3], proj[b * 3 + 1]); ctx.stroke();
      }
    }

    // Notes are batched by colour and brightness; small vaults also get a soft glow. Dots grow a little with zoom.
    const glow = n <= 2500, ps = dpr * S.pointSize / 100 * Math.pow(zoom, 0.35), groups = new Map();
    for (let i = 0; i < n; i++) {
      if (!vis[i]) continue;
      const a = proj[i * 3 + 2] * (sel && !sel[i] ? 0.12 : 1), lvl = Math.min(5, Math.floor(a * 6)), key = colour[i] + '|' + lvl;
      let g = groups.get(key); if (!g) groups.set(key, (g = { c: colour[i], a: (lvl + 0.5) / 6, ids: [] }));
      g.ids.push(i);
    }
    for (const g of groups.values()) {
      ctx.fillStyle = g.c;
      if (glow) {
        ctx.globalAlpha = 0.18 * g.a; ctx.beginPath();
        for (const i of g.ids) { const s = sizes[i] * ps * 2.2; ctx.moveTo(proj[i * 3] + s, proj[i * 3 + 1]); ctx.arc(proj[i * 3], proj[i * 3 + 1], s, 0, Math.PI * 2); }
        ctx.fill();
      }
      ctx.globalAlpha = g.a; ctx.beginPath();
      for (const i of g.ids) {
        const s = sizes[i] * ps;
        if (glow) { ctx.moveTo(proj[i * 3] + s, proj[i * 3 + 1]); ctx.arc(proj[i * 3], proj[i * 3 + 1], s, 0, Math.PI * 2); }
        else ctx.rect(proj[i * 3] - s / 2, proj[i * 3 + 1] - s / 2, s, s);
      }
      ctx.fill();
    }
    // Hovered and focused notes drawn on top, larger.
    for (const i of [hover, focus]) {
      if (i < 0 || !vis[i]) continue;
      ctx.globalAlpha = 1; ctx.fillStyle = colour[i]; ctx.beginPath(); ctx.arc(proj[i * 3], proj[i * 3 + 1], sizes[i] * ps * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawLabels();
    if (moving || drag) raf = requestAnimationFrame(frame);
  }

  function drawLabels() {
    if (S.labels === 'none') return;
    let list = labels;
    // In the brain view, labels sit at each group's centre.
    if (!tableOn() && legend.length <= 40) {
      // Centres only change while dots are moving, so they are recomputed only then.
      if (!labelCache) labelCache = legend.map((g) => {
        let x = 0, y = 0, z = 0;
        for (const i of g.ids) { x += cur[i * 3]; y += cur[i * 3 + 1]; z += cur[i * 3 + 2]; }
        const c = g.ids.length || 1;
        return { t: g.key, x: x / c, y: y / c, z: z / c, g: g.key, c: g.ids.length };
      });
      list = labelCache;
    }
    const litGroups = new Set();
    const ck = field(tableOn() ? S.table.a : S.groupBy);
    if (sel) for (let i = 0; i < n; i++) if (sel[i]) litGroups.add(tableOn() ? axisKey(i) : ck.get(notes[i]));
    if (hover >= 0) litGroups.add(tableOn() ? axisKey(hover) : ck.get(notes[hover]));
    if (S.labels === 'lit' && litGroups.size) list = list.filter((l) => l.g == null || litGroups.has(l.g));
    else if (S.labels === 'lit' && morph() < 0.5 && zoom < 3) list = [];
    else if (S.labels === 'lit' && list.length > 60) list = list.filter((l, i) => i % Math.ceil(list.length / 60) === 0);
    const fade = tableOn() ? Math.max(0.2, morph()) : 1;
    ctx.font = `${10 * dpr}px -apple-system, system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    for (const l of list) {
      const [x, y] = project(l.x, l.y, l.z);
      const text = show(l.t) + (S.table.counts && tableOn() && l.c ? '  ' + l.c : '');
      const w = ctx.measureText(text).width + 10 * dpr, h = 16 * dpr;
      ctx.globalAlpha = 0.85 * fade;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - w / 2, y - h / 2, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = dpr; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
      ctx.fillStyle = '#e8ece9'; ctx.textAlign = 'center'; ctx.fillText(text, x, y);
      if (l.g != null) hits.push({ x: x - w / 2, y: y - h / 2, w, h, text: show(l.t) + ' · ' + l.c + ' notes', group: l.g });
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
  }

  // Answers: each chart draws into the main canvas and records hover/click hits.
  function drawAnswer(Wp, Hp) {
    const pad0 = 60 * dpr, x0 = areaL + pad0, x1 = areaL + areaW - pad0, y0 = 70 * dpr, y1 = Hp - 90 * dpr;
    const cw = x1 - x0, chh = y1 - y0, text = '#c9cfcb', a = ans;
    ctx.font = `${10 * dpr}px -apple-system, system-ui, sans-serif`;
    ctx.fillStyle = text; ctx.textBaseline = 'alphabetic';
    const axisLabels = (xs) => {
      const step = Math.max(1, Math.ceil(xs.length / 10));
      ctx.fillStyle = text; ctx.textAlign = 'center';
      xs.forEach((k, i) => { if (i % step === 0) ctx.fillText(k, x0 + (cw * (i + 0.5)) / xs.length, y1 + 16 * dpr); });
      ctx.textAlign = 'left';
    };
    if (a.type === 'waves' || a.type === 'stream' || a.type === 'balance') {
      const t = S.table, N = Math.max(1, t.window / a.bucketDays), sc = scaleFn(a.type === 'waves' ? t.scale : 'linear');
      const ser = a.series.map((s) => ({ ...s, v: smooth(s.vals, a.type === 'waves' ? t.smooth : 'ema', a.type === 'waves' ? N : 3) }));
      const X = a.xs.length, xAt = (i) => x0 + (cw * (i + 0.5)) / X;
      if (a.type === 'waves') {
        const gmax = Math.max(1e-6, ...ser.map((s) => sc(Math.max(...s.v))));
        for (const s of ser) {
          const mx = t.ownPeak ? Math.max(1e-6, sc(Math.max(...s.v))) : gmax;
          ctx.beginPath();
          for (let i = 0; i < X; i++) ctx.lineTo(xAt(i), y1 - (sc(s.v[i]) / mx) * chh);
          ctx.strokeStyle = rgba(s.color, 0.9); ctx.lineWidth = dpr; ctx.stroke();
        }
      } else {
        const tot = new Float32Array(X);
        for (const s of ser) for (let i = 0; i < X; i++) tot[i] += s.v[i];
        const mx = Math.max(1e-6, ...tot);
        const base = new Float32Array(X);
        for (let i = 0; i < X; i++) base[i] = a.type === 'stream' ? (chh - (tot[i] / mx) * chh) / 2 : 0;
        for (const s of ser) {
          const top = new Float32Array(X);
          for (let i = 0; i < X; i++) top[i] = base[i] + (a.type === 'balance' ? (tot[i] ? s.v[i] / tot[i] : 0) * chh : (s.v[i] / mx) * chh);
          ctx.beginPath();
          for (let i = 0; i < X; i++) ctx.lineTo(xAt(i), y1 - top[i]);
          for (let i = X - 1; i >= 0; i--) ctx.lineTo(xAt(i), y1 - base[i]);
          ctx.closePath(); ctx.fillStyle = rgba(s.color, 0.75); ctx.fill();
          base.set(top);
        }
      }
      for (let i = 0; i < X; i++) {
        const top = ser.map((s) => [s.key, s.vals[i]]).filter((q) => q[1]).sort((p, q) => q[1] - p[1]).slice(0, 3);
        hits.push({ x: x0 + (cw * i) / X, y: y0, w: cw / X, h: chh, text: a.xs[i] + (top.length ? ' · ' + top.map((q) => show(q[0]) + ' ' + q[1]).join(', ') : ' · nothing'), test: (j) => a.across.get(notes[j]) === a.xs[i] });
      }
      axisLabels(a.xs);
    } else if (a.type === 'lifelines' || a.type === 'returns') {
      const rows = a.series, rh = Math.min(28 * dpr, chh / rows.length);
      let lo = Infinity, hi = -Infinity;
      for (const s of rows) for (const i of s.ids) { lo = Math.min(lo, notes[i].date); hi = Math.max(hi, notes[i].date); }
      const xd = (t) => x0 + 150 * dpr + ((t - lo) / Math.max(1, hi - lo)) * (cw - 150 * dpr);
      const weeks = rows.map((s) => new Set(s.ids.map((i) => isoWeek(notes[i].date))).size), wmax = Math.max(1, ...weeks);
      const order = a.type === 'returns' ? rows.map((s, i) => i).sort((p, q) => weeks[q] - weeks[p]) : rows.map((s, i) => i);
      order.forEach((si, r) => {
        const s = rows[si], y = y0 + rh * (r + 0.5);
        ctx.fillStyle = text; ctx.fillText(show(s.key).slice(0, 24), x0, y + 3 * dpr);
        if (a.type === 'returns') {
          ctx.fillStyle = rgba(s.color, 0.8); ctx.fillRect(x0 + 150 * dpr, y - rh * 0.3, ((cw - 150 * dpr) * weeks[si]) / wmax, rh * 0.6);
          hits.push({ x: x0, y: y - rh / 2, w: cw, h: rh, text: `${show(s.key)} · came back in ${weeks[si]} different weeks`, test: (j) => s.ids.includes(j) });
        } else {
          const ds = s.ids.map((i) => notes[i].date), f = Math.min(...ds), l = Math.max(...ds);
          ctx.strokeStyle = rgba(s.color, 0.6); ctx.lineWidth = dpr; ctx.beginPath(); ctx.moveTo(xd(f), y); ctx.lineTo(xd(l), y); ctx.stroke();
          ctx.fillStyle = s.color;
          for (const d of ds) ctx.fillRect(xd(d) - 0.5 * dpr, y - 5 * dpr, dpr, 10 * dpr);
          hits.push({ x: x0, y: y - rh / 2, w: cw, h: rh, text: `${show(s.key)} · ${fmtDate(f)} to ${fmtDate(l)} · ${ds.length} notes`, test: (j) => s.ids.includes(j) });
        }
      });
    } else if (a.type === 'calendar') {
      drawCalendar(ctx, x0, y0, cw, chh, a.ids, true);
      ctx.fillStyle = text;
      const st = a.stats;
      ctx.fillText(`Written on ${st.days.toLocaleString()} days, the longest run ${st.best} days in a row${st.bestEnd ? ', to ' + fmtDate(st.bestEnd) : ''}.`, x0, y0 - 16 * dpr);
    } else if (a.type === 'clock') {
      const R = Math.min(cw, chh) / 2 - 20 * dpr, ccx = x0 + cw / 2, ccy = y0 + chh / 2, mx = Math.max(1, ...a.h);
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * 2 * Math.PI - Math.PI / 2, len = R * 0.25 + R * 0.75 * (a.h[k] / mx);
        ctx.strokeStyle = rgba(pal()[k % pal().length], 0.85); ctx.lineWidth = 8 * dpr;
        ctx.beginPath(); ctx.moveTo(ccx + Math.cos(ang) * R * 0.25, ccy + Math.sin(ang) * R * 0.25); ctx.lineTo(ccx + Math.cos(ang) * len, ccy + Math.sin(ang) * len); ctx.stroke();
        ctx.fillStyle = text; ctx.textAlign = 'center';
        ctx.fillText(pad(k), ccx + Math.cos(ang) * (R + 12 * dpr), ccy + Math.sin(ang) * (R + 12 * dpr) + 3 * dpr);
        const hx = ccx + Math.cos(ang) * R * 0.6, hy = ccy + Math.sin(ang) * R * 0.6;
        hits.push({ x: hx - 14 * dpr, y: hy - 14 * dpr, w: 28 * dpr, h: 28 * dpr, text: `${pad(k)}:00 · ${a.h[k]} notes`, test: (j) => a.byH[k].includes(j) });
      }
      ctx.textAlign = 'left';
    } else if (a.type === 'flow') {
      const tot = a.left.reduce((s, g) => s + g.ids.length, 0) || 1, gap = 6 * dpr;
      const colH = (list) => list.map((g) => (g.ids.length / tot) * (chh - gap * list.length));
      const place = (list, hs) => { let y = y0; return list.map((g, i) => { const r = [y, hs[i]]; y += hs[i] + gap; return r; }); };
      const L = place(a.left, colH(a.left)), Rt = a.right.reduce((s, g) => s + g.ids.length, 0) || 1;
      const R = place(a.right, a.right.map((g) => (g.ids.length / Rt) * (chh - gap * a.right.length)));
      const lx = x0 + 120 * dpr, rx = x1 - 120 * dpr, lOff = L.map(() => 0), rOff = R.map(() => 0), p = pal();
      for (const [li, rj, v] of a.flows) {
        const hL = (v / a.left[li].ids.length) * L[li][1], hR = (v / a.right[rj].ids.length) * R[rj][1];
        const ya = L[li][0] + lOff[li], yb = R[rj][0] + rOff[rj]; lOff[li] += hL; rOff[rj] += hR;
        ctx.beginPath(); ctx.moveTo(lx, ya);
        ctx.bezierCurveTo((lx + rx) / 2, ya, (lx + rx) / 2, yb, rx, yb); ctx.lineTo(rx, yb + hR);
        ctx.bezierCurveTo((lx + rx) / 2, yb + hR, (lx + rx) / 2, ya + hL, lx, ya + hL); ctx.closePath();
        ctx.fillStyle = rgba(p[li % p.length], 0.35); ctx.fill();
      }
      const bars = (list, pos, x, side) => list.forEach((g, i) => {
        ctx.fillStyle = side ? '#d0d6d2' : p[i % p.length]; ctx.fillRect(x - 3 * dpr, pos[i][0], 6 * dpr, Math.max(dpr, pos[i][1]));
        ctx.fillStyle = text; ctx.textAlign = side ? 'left' : 'right';
        ctx.fillText(show(g.key).slice(0, 18) + ' ' + g.ids.length, x + (side ? 10 : -10) * dpr, pos[i][0] + pos[i][1] / 2 + 3 * dpr);
        hits.push({ x: x - 100 * dpr, y: pos[i][0], w: 200 * dpr, h: Math.max(6 * dpr, pos[i][1]), text: `${show(g.key)} · ${g.ids.length} notes`, test: (j) => g.ids.includes(j) });
      });
      bars(a.left, L, lx, false); bars(a.right, R, rx, true); ctx.textAlign = 'left';
    } else if (a.type === 'chord') {
      const gs = a.groups, tot = gs.reduce((s, g) => s + g.ids.length, 0) || 1, R = Math.min(cw, chh) / 2 - 40 * dpr;
      const ccx = x0 + cw / 2, ccy = y0 + chh / 2, gap = 0.02, p = pal();
      let ang = -Math.PI / 2;
      const arcs = gs.map((g) => { const span = (g.ids.length / tot) * (2 * Math.PI - gap * gs.length); const r = [ang, ang + span]; ang += span + gap; return r; });
      const mx = Math.max(1, ...a.m.flatMap((row) => [...row]));
      for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
        if (!a.m[i][j]) continue;
        const ai = (arcs[i][0] + arcs[i][1]) / 2, aj = (arcs[j][0] + arcs[j][1]) / 2;
        ctx.strokeStyle = rgba(p[i % p.length], 0.15 + 0.6 * (a.m[i][j] / mx)); ctx.lineWidth = Math.max(dpr, (6 * dpr * a.m[i][j]) / mx);
        ctx.beginPath(); ctx.moveTo(ccx + Math.cos(ai) * R, ccy + Math.sin(ai) * R); ctx.quadraticCurveTo(ccx, ccy, ccx + Math.cos(aj) * R, ccy + Math.sin(aj) * R); ctx.stroke();
      }
      gs.forEach((g, i) => {
        ctx.strokeStyle = p[i % p.length]; ctx.lineWidth = 10 * dpr;
        ctx.beginPath(); ctx.arc(ccx, ccy, R + 8 * dpr, arcs[i][0], arcs[i][1]); ctx.stroke();
        const mid = (arcs[i][0] + arcs[i][1]) / 2, lx = ccx + Math.cos(mid) * (R + 24 * dpr), ly = ccy + Math.sin(mid) * (R + 24 * dpr);
        ctx.fillStyle = text; ctx.textAlign = Math.cos(mid) < 0 ? 'right' : 'left'; ctx.fillText(show(g.key).slice(0, 20), lx, ly);
        hits.push({ x: lx - 40 * dpr, y: ly - 10 * dpr, w: 80 * dpr, h: 20 * dpr, text: `${show(g.key)} · ${g.ids.length} notes`, test: (j) => g.ids.includes(j) });
      });
      ctx.textAlign = 'left';
    }
  }

  // Heat grid of days: one block per year, columns are weeks, rows are weekdays.
  function drawCalendar(c, x0, y0, w, h, ids, record) {
    if (!ids.length) return;
    const counts = new Map(), top = new Map();
    let lo = Infinity, hi = -Infinity;
    for (const i of ids) { const d = ymd(notes[i].date); counts.set(d, (counts.get(d) || 0) + 1); if (!top.has(d) || degree[i] > degree[top.get(d)]) top.set(d, i); lo = Math.min(lo, notes[i].date); hi = Math.max(hi, notes[i].date); }
    const y1 = new Date(lo).getFullYear(), y2 = new Date(hi).getFullYear(), years = y2 - y1 + 1;
    const unit = record ? dpr : 1, labelW = 34 * unit;
    const cell = Math.min((w - labelW) / 54, h / (years * 8.6));
    const mx = Math.max(...counts.values()), base = pal()[0];
    for (let yr = y1; yr <= y2; yr++) {
      const by = y0 + (yr - y1) * cell * 8.6, jan1 = new Date(yr, 0, 1, 12), off = (jan1.getDay() + 6) % 7;
      c.fillStyle = '#9aa29d'; c.fillText(String(yr), x0, by + cell * 4.5);
      for (let d = 0; d < 366; d++) {
        const t = jan1.getTime() + d * DAY, dt = new Date(t);
        if (dt.getFullYear() !== yr) break;
        const k = ymd(t), v = counts.get(k) || 0, wk = Math.floor((d + off) / 7), wd = (d + off) % 7;
        const x = x0 + labelW + wk * cell, y = by + cell + wd * cell;
        c.fillStyle = v ? rgba(base, 0.25 + 0.75 * Math.sqrt(v / mx)) : 'rgba(255,255,255,0.05)';
        c.fillRect(x, y, cell * 0.82, cell * 0.82);
        if (dt.getDate() === 1 && yr === y1 && cell * 4 > 16 * unit) { c.fillStyle = '#9aa29d'; c.fillText(MON[dt.getMonth()], x, by + cell * 0.6); }
        if (record && v) hits.push({ x, y, w: cell, h: cell, text: `${fmtDate(t)} · ${v} note${v > 1 ? 's' : ''} · top: ${notes[top.get(k)].name}`, test: (j) => ymd(notes[j].date) === k });
      }
    }
  }

  // ----- pointer -----
  function at(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; }
  // Screen grid of notes (code i) and body dust (code -k-1), rebuilt lazily after a frame moved things.
  function buildGrid() {
    const cs = 24 * dpr, g = new Map();
    const add = (x, y, code) => { const key = Math.floor(x / cs) * 65536 + Math.floor(y / cs); let a = g.get(key); if (!a) g.set(key, (a = [])); a.push(code); };
    if (!ans) {
      for (let i = 0; i < n; i++) if (vis[i]) add(proj[i * 3], proj[i * 3 + 1], i);
      if (morph() < 0.5) for (let k = 0; k < D; k++) if (dproj[k * 3 + 2] > 0) add(dproj[k * 3], dproj[k * 3 + 1], -k - 1);
    }
    grid = { g, cs }; gridDirty = false;
  }
  function pick(mx, my) {
    if (gridDirty || !grid) buildGrid();
    const { g, cs } = grid, gx = Math.floor(mx / cs), gy = Math.floor(my / cs);
    let note = -1, nd = (10 * dpr) ** 2, dust = -1, dd = (18 * dpr) ** 2;
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const a = g.get((gx + ox) * 65536 + gy + oy);
      if (a) for (const c of a) {
        if (c >= 0) { const d = (proj[c * 3] - mx) ** 2 + (proj[c * 3 + 1] - my) ** 2; if (d < nd) { nd = d; note = c; } }
        else { const k = -c - 1, d = (dproj[k * 3] - mx) ** 2 + (dproj[k * 3 + 1] - my) ** 2; if (d < dd) { dd = d; dust = k; } }
      }
    }
    return { note, dust };
  }
  const nearest = (mx, my) => pick(mx, my).note;
  // Section under the pointer, in the anatomy view only.
  function sectionAt(mx, my) {
    if (ans || morph() >= 0.5 || !A) return -1;
    const p = pick(mx, my);
    return p.note >= 0 ? A.sec[p.note] : p.dust >= 0 ? dustSec[p.dust] : -1;
  }
  function hitAt(mx, my) { for (let k = hits.length - 1; k >= 0; k--) { const h = hits[k]; if (mx >= h.x && mx <= h.x + h.w && my >= h.y && my <= h.y + h.h) return h; } return null; }
  function showTip(e, text) {
    const r = main.getBoundingClientRect();
    tip.textContent = text; tip.style.left = e.clientX - r.left + 12 + 'px'; tip.style.top = e.clientY - r.top - 28 + 'px'; tip.style.display = 'block';
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false, pan: e.shiftKey || e.button === 1 || e.button === 2 };
    canvas.setPointerCapture(e.pointerId); root.focus(); wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
      if (drag.pan) { follow = null; panT[0] -= (dx * dpr) / scale; panT[1] += (dy * dpr) / scale; pan[0] = panT[0]; pan[1] = panT[1]; }
      else if (!flatNow() && !ans) { if (drag.moved) { focus = -1; follow = null; } angle += dx * 0.008; angleT = null; }
      drag.x = e.clientX; drag.y = e.clientY; wake();
    }
    const [mx, my] = at(e), before = hover, beforeSec = hoverSec;
    lastMx = mx; lastMy = my; pointerIn = true;
    hoverHit = hitAt(mx, my);
    hover = ans || hoverHit ? -1 : nearest(mx, my);
    if (!mapOpen) hoverSec = hoverHit ? -1 : sectionAt(mx, my);
    if (hoverHit) { showTip(e, hoverHit.text); canvas.style.cursor = 'pointer'; }
    else if (hover >= 0) {
      const nt = notes[hover];
      const cf = !tableOn() && S.colourBy && F[S.colourBy];
      showTip(e, `${nt.name} · ${show(F.kind.get(nt))} · ${fmtDate(nt.date)} · ${F.folder.get(nt)}${cf ? ` · ${cf.label}: ${show(cf.get(nt))}` : ''}`);
      canvas.style.cursor = 'pointer';
    } else if (hoverSec >= 0) {
      showTip(e, `${show(A.sections[hoverSec].key)} · ${secCount[hoverSec]} notes · double-click to open`);
      canvas.style.cursor = 'zoom-in';
    } else { tip.style.display = 'none'; canvas.style.cursor = ans ? 'default' : drag ? 'grabbing' : 'grab'; }
    if (hover !== before || hoverSec !== beforeSec) wake();
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && !drag.moved && !drag.pan) {
      if (hoverHit && hoverHit.group != null) selectGroup(hoverHit.group, tableOn() ? axisKey : null);
      else if (hoverHit && hoverHit.test) selectWhere(hoverHit.test, hoverHit.text.split(' · ')[0]);
      else if (hover >= 0 && (e.metaKey || e.ctrlKey)) host.open(notes[hover].path);
      else if (hover >= 0) openDetail(hover);
    }
    drag = null; wake();
  });
  // Double-click a part of the body to fly to its folder; double-click empty space to fly back.
  canvas.addEventListener('dblclick', (e) => {
    if (ans) return;
    const [mx, my] = at(e), s = sectionAt(mx, my);
    if (s >= 0) { openSection(A.sections[s].key, (i) => anatField().get(notes[i]), anatField().key); return; }
    if (morph() >= 0.5) { const i = nearest(mx, my); if (i >= 0) { openSection(colourFn(i), colourFn, tableOn() ? '' : colourKey()); return; } }
    backOut();
  });
  canvas.addEventListener('pointerleave', () => { pointerIn = false; hover = -1; hoverHit = null; hoverSec = -1; tip.style.display = 'none'; wake(); });
  // Wheel and trackpad pinch zoom toward the cursor: the point under it stays put.
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const z2 = Math.min(25, Math.max(0.3, zoomT * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
    const [mx, my] = at(e), base = scale / zoom, wx = pan[0] + (mx - cx) / scale, wy = pan[1] - (my - cyS) / scale, s2 = base * z2;
    zoom = zoomT = z2; follow = null;
    pan[0] = panT[0] = wx - (mx - cx) / s2; pan[1] = panT[1] = wy + (my - cyS) / s2;
    wake();
  }, { passive: false });

  function resetView() {
    angleT = 0.6; zoomT = 1; panT = [0, CY]; follow = null; flown = null; focus = -1;
    announce('View reset'); wake();
  }
  // Fly to a group's notes, light them, and open its folder in the Navigator.
  function openSection(key, keyFn, fieldKey) {
    const ids = [];
    for (let i = 0; i < n; i++) if (vis[i] && keyFn(i) === key) ids.push(i);
    if (!ids.length) return;
    if (!flown) flown = { angle, zoomT, panT: panT.slice(), follow, overlay, scope: navState.scope };
    const m = morph(), c = [0, 0, 0], tp = (i, k) => anat[i * 3 + k] * (1 - m) + lay[i * 3 + k] * m;
    for (const i of ids) for (let k = 0; k < 3; k++) c[k] += tp(i, k) / ids.length;
    const dist = ids.map((i) => Math.hypot(tp(i, 0) - c[0], tp(i, 1) - c[1], tp(i, 2) - c[2])).sort((a, b) => a - b);
    const ext = Math.max(0.06, dist[Math.floor(dist.length * 0.95)] || 0);
    angleT = flatNow() ? null : Math.atan2(-c[0], c[2]); // turn the section to face the camera
    follow = () => c; zoomT = Math.min(12, Math.max(1, 1.35 / ext));
    detail.classList.remove('is-open'); detailOf = null; focus = -1; lit = [];
    const set = new Set(ids);
    selectWhere((i) => set.has(i), show(key));
    if (!tableOn()) {
      const isDir = ['folder', 'space', 'folderPath'].includes(fieldKey) && key !== '(top level)';
      navState.scope = isDir ? 'dir:' + key : 'everything'; navState.limit = 150; navState.collapsed = false;
      setOverlay('navigator');
    }
    announce(`Opened ${show(key)}, ${ids.length} notes`);
    wake();
  }
  function backOut() {
    if (!flown) return false;
    angleT = flown.angle; zoomT = flown.zoomT; panT = flown.panT; follow = flown.follow;
    navState.scope = flown.scope;
    if (overlay === 'navigator' && flown.overlay !== 'navigator') setOverlay(flown.overlay);
    flown = null; setSelection(null, '');
    announce('Back to the whole body'); wake();
    return true;
  }

  // ----- brain map: a small 3D copy of the body, seen slightly from above and coloured by folder -----
  const MAP = { w: 360, h: 430, pitch: 0.42, yc: 0.3 };
  const mapEl = el('div', 'bm-map', main);
  mapEl.setAttribute('role', 'dialog'); mapEl.setAttribute('aria-label', 'Brain map');
  const mapHead = el('div', 'bm-head', mapEl), mapTitle = el('div', null, mapHead);
  el('div', 'bm-label', mapTitle, 'BRAIN MAP');
  const mapSub = el('div', 'bm-count', mapTitle);
  btn(mapHead, '×', () => closeMap(), 'bm-x').setAttribute('aria-label', 'Close brain map');
  const mapCanvas = el('canvas', 'bm-map-canvas', mapEl);
  mapCanvas.style.width = MAP.w + 'px'; mapCanvas.style.height = MAP.h + 'px'; // sized up front so the panel can be centred before the first draw
  const mapList = el('div', 'bm-map-list', mapEl);
  el('div', 'bm-note', mapEl, 'Drag to turn · click a folder to fly there · Esc to close');
  let mapOpen = false, mapHover = -1, mapFocus = -1, mapGeo = null, pointerIn = false, lastMx = 0, lastMy = 0;
  let mapAngle = 0.6, mapAngleT = null, mapRaf = 0, mapLast = 0, mapDrag = null;
  const mapProj = new Float32Array(D * 3);

  // Each folder's label spot (the centre of its brain dust) and its brain/body counts; rebuilt when the sections change.
  function buildMapGeo() {
    if (mapGeo && mapGeo.A === A) return mapGeo;
    const sum = A.sections.map(() => [0, 0, 0, 0]), any = A.sections.map(() => [0, 0, 0, 0]);
    for (let k = 0; k < D; k++) {
      const q = body.pts[k * 5 + 4] < 0 ? sum[dustSec[k]] : any[dustSec[k]];
      q[0] += body.pts[k * 5]; q[1] += body.pts[k * 5 + 1]; q[2] += body.pts[k * 5 + 2]; q[3]++;
    }
    const cent = A.sections.map((s, i) => { const q = sum[i][3] ? sum[i] : any[i]; return q[3] ? [q[0] / q[3], q[1] / q[3], q[2] / q[3]] : [0, BRAIN.cy, 0]; });
    const stats = A.sections.map(() => ({ brain: 0, body: 0 }));
    for (let i = 0; i < n; i++) { if (A.part[i] === 0) stats[A.sec[i]].brain++; else stats[A.sec[i]].body++; }
    mapGeo = { A, cent, stats };
    return mapGeo;
  }
  const mapText = (i) => { const st = buildMapGeo().stats[i]; return `${show(A.sections[i].key)} · ${secCount[i]} ${secCount[i] === 1 ? 'note' : 'notes'} · ${st.brain} in brain, ${st.body} down the nerves`; };

  // Turn by the map's angle, tilt toward the viewer, then perspective; writes screen x, y and a depth shade.
  function mapProject(x, y, z, out, o) {
    const ca = Math.cos(mapAngle), sa = Math.sin(mapAngle), cp = Math.cos(MAP.pitch), sp = Math.sin(MAP.pitch);
    const xr = x * ca + z * sa, zr = -x * sa + z * ca, yy = y - MAP.yc, y2 = yy * cp - zr * sp, z2 = yy * sp + zr * cp;
    const k = (3.4 / (3.4 - z2)) * ((MAP.h * 0.82) / 3.7) * dpr, d = 0.55 + z2 * 0.35;
    out[o] = (MAP.w / 2) * dpr + xr * k; out[o + 1] = MAP.h * 0.5 * dpr - y2 * k; out[o + 2] = d < 0.2 ? 0.2 : d > 1 ? 1 : d;
  }
  function drawMap() {
    if (!mapOpen || !A) return;
    const g = buildMapGeo(), c = mapCanvas;
    if (c.width !== Math.round(MAP.w * dpr)) { c.width = Math.round(MAP.w * dpr); c.height = Math.round(MAP.h * dpr); }
    const x = c.getContext('2d'), hot = (i) => i === mapHover || i === mapFocus, G = A.sections.length;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    // Body dust in each folder's colour, batched by folder and 4 depth shades; hovered or focused folders glow brighter.
    const bk = A.sections.map(() => [[], [], [], []]);
    for (let k = 0; k < D; k++) {
      mapProject(body.pts[k * 5], body.pts[k * 5 + 1], body.pts[k * 5 + 2], mapProj, k * 3);
      const a = Math.min(1, body.pts[k * 5 + 3] * mapProj[k * 3 + 2] * 1.1);
      if (a > 0.05) bk[dustSec[k]][Math.min(3, Math.floor(a * 4))].push(mapProj[k * 3], mapProj[k * 3 + 1]);
    }
    x.globalCompositeOperation = 'lighter';
    const dot = 1.5 * dpr;
    for (let s = 0; s < G; s++) {
      const col = secCol[s] || [200, 200, 200], f = mapFocus < 0 && mapHover < 0 ? 0.8 : hot(s) ? 1 : 0.35;
      bk[s].forEach((pts, lvl) => {
        if (!pts.length) return;
        x.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${((lvl + 0.5) / 4) * f})`;
        x.beginPath();
        for (let q = 0; q < pts.length; q += 2) x.rect(pts[q], pts[q + 1], dot, dot);
        x.fill();
      });
    }
    x.globalCompositeOperation = 'source-over';
    // Labels at each folder's brain centre; with many folders only the hovered or focused one is named.
    const font = getComputedStyle(root).fontFamily || 'system-ui', p = new Float32Array(3);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,0.9)';
    A.sections.forEach((s, i) => {
      if (!hot(i) && G > 8) return;
      const cc = g.cent[i]; mapProject(cc[0], cc[1], cc[2], p, 0);
      const lx = p[0] / dpr, ly = p[1] / dpr, name = show(s.key).split('/').pop();
      x.shadowBlur = 5; x.font = `600 ${hot(i) ? 12 : 11}px ${font}`; x.fillStyle = '#f4f6f5'; x.fillText(name, lx, ly - 7);
      x.font = `10px ${font}`; x.fillStyle = 'rgba(244,246,245,0.82)'; x.fillText(`${secCount[i]} ${secCount[i] === 1 ? 'note' : 'notes'}`, lx, ly + 7);
      x.shadowBlur = 0;
    });
  }
  // Keeps the map turning while it is open (unless reduced motion), easing to a folder when one is picked.
  function mapTick(now) {
    mapRaf = 0;
    if (!mapOpen) return;
    const dt = Math.min(0.1, (now - mapLast) / 1000); mapLast = now;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let moving = false;
    if (mapAngleT != null) {
      const d = Math.atan2(Math.sin(mapAngleT - mapAngle), Math.cos(mapAngleT - mapAngle));
      mapAngle += d * 0.15; moving = true;
      if (Math.abs(d) < 1e-3) mapAngleT = null;
    } else if (!mapDrag && !reduce && mapFocus < 0 && mapHover < 0) { mapAngle += dt * 0.3; moving = true; }
    drawMap();
    if (moving) mapRaf = requestAnimationFrame(mapTick);
  }
  function mapWake() { if (mapOpen && !mapRaf) { mapLast = performance.now(); mapRaf = requestAnimationFrame(mapTick); } }
  function mapHit(e) {
    const r = mapCanvas.getBoundingClientRect(), mx = (e.clientX - r.left) * dpr, my = (e.clientY - r.top) * dpr;
    let best = -1, bd = (14 * dpr) ** 2;
    for (let k = 0; k < D; k++) { const d = (mapProj[k * 3] - mx) ** 2 + (mapProj[k * 3 + 1] - my) ** 2; if (d < bd) { bd = d; best = k; } }
    return best >= 0 ? dustSec[best] : -1;
  }
  mapCanvas.addEventListener('pointerdown', (e) => {
    mapDrag = { x: e.clientX, moved: false };
    try { mapCanvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone: dragging still works without capture */ }
  });
  mapCanvas.addEventListener('pointermove', (e) => {
    if (mapDrag) {
      const dx = e.clientX - mapDrag.x;
      if (Math.abs(dx) > 2) mapDrag.moved = true;
      mapAngle += dx * 0.01; mapAngleT = null; mapDrag.x = e.clientX;
    }
    const i = mapDrag && mapDrag.moved ? mapHover : mapHit(e);
    if (i !== mapHover) { mapHover = i; hoverSec = i >= 0 ? i : mapFocus; wake(); }
    if (i >= 0 && !(mapDrag && mapDrag.moved)) showTip(e, mapText(i)); else tip.style.display = 'none';
    mapCanvas.style.cursor = mapDrag && mapDrag.moved ? 'grabbing' : i >= 0 ? 'pointer' : 'grab';
    drawMap(); mapWake();
  });
  mapCanvas.addEventListener('pointerup', (e) => {
    const click = mapDrag && !mapDrag.moved;
    mapDrag = null;
    if (click) { const i = mapHit(e); if (i >= 0) openRegion(i); }
    mapWake();
  });
  mapCanvas.addEventListener('pointerleave', () => { mapHover = -1; hoverSec = mapFocus; tip.style.display = 'none'; drawMap(); wake(); mapWake(); });
  // Arrow keys step through the folders; the map turns to face each one.
  mapEl.addEventListener('keydown', (e) => {
    const step = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    const G = A.sections.length;
    focusRegion((Math.max(0, mapFocus) + step + G) % G);
  });
  function placeMap() {
    const w = mapEl.offsetWidth || 392, h = mapEl.offsetHeight || 520;
    mapEl.style.left = Math.max(8, areaL / dpr + (areaW / dpr - w) / 2) + 'px';
    mapEl.style.top = Math.max(8, Math.min(main.clientHeight - h - 8, (main.clientHeight - h) / 2)) + 'px';
  }
  function openMap() {
    if (!A || !A.sections.length) return;
    const pre = pointerIn && !overlayEl.contains(document.activeElement) ? sectionAt(lastMx, lastMy) : -1;
    mapOpen = true; mapHover = -1; mapFocus = -1; mapAngle = angle;
    buildMapGeo();
    clear(mapList);
    A.sections.forEach((s, i) => {
      const b = btn(mapList, `${show(s.key)}, ${secCount[i]} notes`, () => openRegion(i), 'bm-map-item');
      b.onfocus = () => { if (mapFocus !== i) markRegion(i); };
    });
    const G = A.sections.length;
    mapSub.textContent = `${G} ${['space', 'folder', 'folderPath'].includes(anatField().key) ? (G === 1 ? 'folder' : 'folders') : 'areas'}`;
    mapEl.classList.add('is-open'); placeMap();
    if (pre >= 0) focusRegion(pre); else { mapList.children[0].focus(); drawMap(); announce(`Brain map, ${G} ${G === 1 ? 'folder' : 'folders'}`); }
    mapWake();
  }
  // Highlight a folder (map and 3D body), turn the map to face it and announce it; focusRegion also moves keyboard focus.
  function markRegion(i) {
    mapFocus = i; hoverSec = i;
    const c = buildMapGeo().cent[i]; mapAngleT = Math.atan2(-c[0], c[2]);
    drawMap(); wake(); mapWake(); announce(mapText(i));
  }
  function focusRegion(i) { markRegion(i); mapList.children[i].focus(); }
  function closeMap(refocus = true) {
    if (!mapOpen) return;
    mapOpen = false; mapEl.classList.remove('is-open');
    if (mapRaf) { cancelAnimationFrame(mapRaf); mapRaf = 0; }
    mapHover = mapFocus = -1; hoverSec = -1; mapDrag = null; tip.style.display = 'none';
    if (refocus) root.focus();
    wake();
  }
  function openRegion(i) {
    const key = A.sections[i].key;
    closeMap();
    openSection(key, (j) => anatField().get(notes[j]), anatField().key);
  }

  // Clicking anywhere outside the map closes it.
  root.addEventListener('pointerdown', (e) => { if (mapOpen && !mapEl.contains(e.target) && !mapBtn.contains(e.target)) closeMap(false); }, true);

  // ----- selection -----
  function setSelection(mask, name) {
    sel = mask; selName = name;
    renderChip(); wake();
  }
  function selectWhere(test, name) {
    const mask = new Uint8Array(n); let c = 0;
    for (let i = 0; i < n; i++) if (vis[i] && test(i)) { mask[i] = 1; c++; }
    setSelection(c ? mask : null, name);
  }
  function selectGroup(key, keyFn) {
    if (selName === show(key) && sel) { setSelection(null, ''); return; }
    const g = legend.find((l) => l.key === key);
    if (keyFn || !g) { const f = keyFn || ((i) => field(colourKey()).get(notes[i])); selectWhere((i) => f(i) === key, show(key)); }
    else { const ids = new Set(g.ids); selectWhere((i) => ids.has(i), show(key)); }
    if (g) openGroupDetail(g);
  }
  function renderChip() {
    clear(chip);
    if (!sel) return;
    let c = 0; for (let i = 0; i < n; i++) c += sel[i];
    el('span', null, chip, `${c} ${selName}`);
    btn(chip, 'Clear', () => setSelection(null, ''), 'bm-link');
  }

  // ----- sidebar -----
// Logo: two hemispheres of dots in the palette's first two colours, next to the wordmark.
function renderLogo() {
  const p = pal(), dots = [];
  for (const side of [-1, 1]) {
    const cxl = 10 + side * 4.1;
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; dots.push(`<circle cx="${(cxl + Math.cos(a) * 4.6).toFixed(2)}" cy="${(10 + Math.sin(a) * 5.6).toFixed(2)}" r="0.95" fill="${side < 0 ? p[0] : p[1]}"/>`); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.6; dots.push(`<circle cx="${(cxl + Math.cos(a) * 2.1).toFixed(2)}" cy="${(10 + Math.sin(a) * 2.6).toFixed(2)}" r="0.8" fill="currentColor" opacity="0.55"/>`); }
  }
  const word = el('span', 'bm-logo-text', null, 'second ');
  el('b', null, word, 'brain');
  mark.replaceChildren(svgNode(dots.join(''), 'viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"'), word);
}
  function renderSide() {
    clear(nav);
    const items = [['brain', 'Brain'], ['navigator', 'Navigator'], ['timeline', 'Timeline'], ['table', 'Table builder']];
    for (const [k, label] of items) {
      const b = btn(nav, label, () => setOverlay(k === 'brain' ? '' : k), 'bm-nav-item');
      if ((overlay || 'brain') === k) b.classList.add('is-on');
    }
    const pinned = btn(nav, `Pinned  ${S.pinned.length}`, () => { navState.scope = 'pinned'; setOverlay('navigator'); }, 'bm-nav-item');
    pinned.classList.toggle('is-dim', !S.pinned.length);
    renderLogo();
    drawMini(); startMini();
    clear(meters);
    const tagged = notes.filter((x) => x.tags.length).length, sorted = notes.filter((x) => F.kind.get(x) !== NONE).length;
    for (const [label, v] of [['Tags', tagged], ['Sorted', sorted]]) {
      const row = el('div', 'bm-meter', meters), pct = n ? Math.round((100 * v) / n) : 0;
      el('span', null, row, label);
      el('i', null, el('span', 'bm-bar', row)).style.width = pct + '%';
      el('span', null, row, pct + '%');
    }
    drawSpark();
  }
  function renderStatus() {
    clear(status);
    el('div', null, status, demo ? 'Built from a generated sample, no words from your notes.' : `Built from ${n} notes and ${links.length} links.`);
    if (stale) btn(status, `${stale} change${stale > 1 ? 's' : ''}, refresh to show`, () => load(), 'bm-link');
  }
  // Sidebar art: the hands from Michelangelo's Creation of Adam (public domain), traced from the fresco into a grid of
  // brightness levels and drawn in terminal code-art style: a density ramp of characters, sepia tones and glitch flicker,
  // with the Claude logo glowing in the gap between the fingertips. The arms run off both edges of the sidebar.
  const ART_RAMP = ' .:;-=+*xo%#&@', ART_GLITCH = '01<>()[]#$%&*', ART_W = 184, ART_H = 68.95, ART_FS = 2.6;
  // One string per row of character cells: '.' is background, 'A'..'P' are 16 brightness levels from shadow to highlight.
  const ART_GRID = [
    '......................................................................................................................',
    '........KLKKKKKJJKKKL.................................................................................................',
    '....MMLLMMMMLKKKKKKKKKKKK.........O...................................................................................',
    '..JKMNOOOONNMLLKKKKKKLLLLLKJJJJJJJJKKJJ...............................................................................',
    '.LLMMNNNNNNMMLLLMLLLLLMMNNNMLLLLKJKJJJJH..........................................................................OOO.',
    '.LLLKJKKKKKKKKLMNNMMLLLMOOONNMLMMMMLLLKIGF.....................................................................OOOOOO.',
    '.KJIHHHGGGGGHILMNNONNMLLMNOONNLLLMNNNMLKKIHGGH........................................................MMNOOOONOOOOONN.',
    '.HGGGGGHHHHGGFHLMMNOONMLLLMMLJJKKKLMNNNMLKKKJIHGHI.............................................PONNNMMMMMNNNMLLLMMMLL.',
    '.GGGGHGGGGGGGGFHLLMNOONNMLLKKHGGGIKJJLMLKLLMMLLKJIG......................................OONOOOOONNNMMMNMMLKJJJIJJJJJ.',
    '.GGHGFFGGGGGFFFGKKLLMNNNNNMLLIFGHHFFGGHHGEGJKLMLLLIHF..............................MNNOOONNNNOONNNNMLKLMKJJJJJIIIIJJJ.',
    '.GGFFGGGFFFFE....LKKKLLMNNONNLHFEFEFFEEEEDEEEFFFIKLKIG................LLMMMLLL.OONNMMMNNMLMNONNMNMMMKIHHGHJJJIIIJJJJJ.',
    '.FFGGFFF..........KKKJKJLNNNMLJHFGKIEEEEDDEEEFEEEGJKKJG..........NNNNMLILMMMMLNPOOOMJJJJILMNNMMNNMMLJHGFFGGHIIJJJJJJJ.',
    '.FFFFEEE...........LJJI.ILMMMLKLJHGIGFEEGFEFEEFFEEJJHJJF.....NONMKIJIHGGGHHHHHLPNLMNJGGINOONLLMMMMMKIGFF..GHHHHHHHIII.',
    '.FFEEE.....................LKLLLLLKHFEE...FEEDFFFEGLJHJIF.....JHHG.............LLJHJLIIOOONLJIKMLLKIGFGF...G..GGGGGGG.',
    '.EEE.........................LKKLLKJJJHEE...EEEFFDD..KIIH.......................HGGHHKNNNMLJGGIJIIHGGGGF..........GGH.',
    '.EEF.............................KKKKIIHFF...EEEFEDF.............................HJLNNMKIHGGFFFFFGFGGFFF..............',
    '...................................IJIGIHG...JEEFFED...........................JMMLMLJHGFGGFFF....FF..................',
    '...................................IGGFIJH.....EEFFD........................KKLLLLKIGFFILMLIG.J.......................',
    '.................................................IG.........................LMLLMKIGGJIFILMLJHIKKJIG..................',
    '............................................................................KJKJHGGJKJHF..IHIKIGIJ....................',
    '.............................................................................KJHGGKIIH...LLH..........................',
    '.............................................................................LKHGHKJG...JIHG..........................',
    '.............................................................................LIGGILJH..LIGF...........................',
    '.............................................................................LKGGKIG....IJK...........................',
    '.............................................................................KMIGKL.....KLL...........................',
    '..............................................................................LJ.LL......LL...........................',
    '......................................................................................................................',
  ];
  // Midpoint between the two fingertips, in the same 184-wide art units.
  const ART_SPARK = [91.8, 34.1];
  let miniRaf = 0, miniLast = 0;
  // Claude's starburst: tapered orange rays of uneven length around a small core.
  function drawClaudeMark(c, x, y, size, t) {
    const rays = 12, pulse = 1 + 0.08 * Math.sin(t * 3);
    c.save();
    c.translate(x, y); c.rotate(t * 0.15);
    // The mark takes the accent colour (the current data palette's lead colour), like the rest of the interface.
    c.shadowColor = rgba(accent(), 0.95); c.shadowBlur = 5 * pulse;
    c.fillStyle = accent();
    for (let k = 0; k < rays; k++) {
      const a = (k / rays) * Math.PI * 2, len = size * pulse * (k % 3 === 0 ? 1 : k % 3 === 1 ? 0.78 : 0.88), wid = size * 0.17;
      c.save(); c.rotate(a);
      c.beginPath(); c.moveTo(-wid / 2, 0); c.lineTo(-wid * 0.18, -len); c.lineTo(wid * 0.18, -len); c.lineTo(wid / 2, 0); c.closePath(); c.fill();
      c.restore();
    }
    c.beginPath(); c.arc(0, 0, size * 0.2, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  function drawMini(now = performance.now()) {
    // Span the sidebar's full width (CSS pulls the canvas out over its padding) so the arms run off both edges.
    const w = ART_W, h = ART_H, full = (typeof side !== 'undefined' && side.clientWidth) || w, k = full / w;
    if (mini.width !== Math.round(full * dpr)) { mini.width = Math.round(full * dpr); mini.height = Math.round(h * k * dpr); mini.style.width = full + 'px'; mini.style.height = h * k + 'px'; }
    const c = mini.getContext('2d'), t = now / 1000, rows = ART_GRID.length, cols = ART_GRID[0].length, cw = w / cols, ch = h / rows;
    c.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); c.clearRect(0, 0, w, h);
    c.font = `${ART_FS * 1.45}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    c.textBaseline = 'top';
    for (let row = 0; row < rows; row++) {
      const line = ART_GRID[row];
      for (let col = 0; col < cols; col++) {
        const code = line.charCodeAt(col) - 65;
        if (code < 0) continue;
        // A faint shimmer keeps the texture alive; brighter levels get denser characters.
        let b = Math.min(1, ((code + 0.5) / 16) * (0.92 + 0.08 * Math.sin(col * 0.9 + row * 0.7 + t * 1.4)));
        let glyph = ART_RAMP[1 + Math.floor(b * (ART_RAMP.length - 2))];
        if (b > 0.35 && Math.random() < 0.01) { glyph = ART_GLITCH[Math.floor(Math.random() * ART_GLITCH.length)]; b = 1; }
        // Sepia: deep brown in shadow up to warm cream in the light.
        c.fillStyle = `rgb(${Math.round(92 + 150 * b)},${Math.round(64 + 160 * b)},${Math.round(40 + 158 * b)})`;
        c.fillText(glyph, col * cw, row * ch);
      }
    }
    drawClaudeMark(c, ART_SPARK[0], ART_SPARK[1], 3, t);
  }
  // About 12 frames a second while the sidebar is visible; one still frame with reduced motion.
  function miniTick(now) {
    miniRaf = 0;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (now - miniLast > 80) { miniLast = now; drawMini(now); }
    if (!reduce && mini.isConnected && !document.hidden) miniRaf = requestAnimationFrame(miniTick);
  }
  function startMini() { if (!miniRaf && miniRaf !== -1) miniRaf = requestAnimationFrame(miniTick); }
  function drawSpark() {
    const w = 150, h = 34; spark.width = w * dpr; spark.height = h * dpr; spark.style.width = w + 'px'; spark.style.height = h + 'px';
    const c = spark.getContext('2d'); c.clearRect(0, 0, spark.width, spark.height);
    if (!n) return;
    let lo = Infinity, hi = -Infinity; for (const x of notes) { lo = Math.min(lo, x.date); hi = Math.max(hi, x.date); }
    const bins = new Float32Array(60);
    for (const x of notes) bins[Math.min(59, Math.floor(((x.date - lo) / Math.max(1, hi - lo)) * 60))]++;
    const mx = Math.max(...bins);
    c.fillStyle = 'rgba(220,226,222,0.7)';
    bins.forEach((v, i) => { const bh = (v / mx) * spark.height; c.fillRect((i * spark.width) / 60, spark.height - bh, spark.width / 60 - dpr * 0.5, bh); });
  }
  function renderLegend() {
    clear(legendEl);
    const f = ans && ans.seriesField ? ans.seriesField : tableOn() && !S.table.colour ? field(S.table.a) : field(colourKey());
if (!legend.length) return;
const gid = (legendEl.id ||= 'bm-legend-' + Math.random().toString(36).slice(2, 8)) + '-grid';
const title = 'BY ' + f.label.toUpperCase(), areas = `${legend.length} ${legend.length === 1 ? 'area' : 'areas'}`;
const toggle = btn(legendEl, S.legendCollapsed ? `${title} · ${areas} ▸` : `${title} ▾`, () => {
  S.legendCollapsed = !S.legendCollapsed; save(); renderLegend(); renderView();
  legendEl.querySelector('.bm-legend-toggle').focus();
}, 'bm-legend-toggle bm-label');
toggle.setAttribute('aria-expanded', String(!S.legendCollapsed)); toggle.setAttribute('aria-controls', gid);
if (S.legendCollapsed) return;
const grid = el('div', 'bm-legend-grid', legendEl), shown = legend.slice(0, 23);
grid.id = gid;
    // Many ordered values (days, years, numbers): one gradient bar from first to last instead of rows.
    if (legendRamp) {
      const vals = legend.filter((g) => g.key !== NONE), bar = el('div', 'bm-ramp', grid);
      el('span', 'bm-count', bar, show(vals[0].key));
      el('i', null, bar).style.background = `linear-gradient(90deg, ${vals.map((g) => g.color).join(',')})`;
      el('span', 'bm-count', bar, show(vals[vals.length - 1].key));
      const unsorted = legend.length - vals.length;
      el('div', 'bm-count', grid, `${vals.length} values${unsorted ? ' · grey = not set' : ''} · hover a dot to see its value`);
      return;
    }
    for (const g of shown) {
      const row = el('button', 'bm-legend-row', grid);
      row.type = 'button';
      if (sel && selName === show(g.key)) row.classList.add('is-on');
      el('span', 'bm-dot', row).style.background = g.color;
      el('span', 'bm-legend-name', row, show(g.key));
      el('span', 'bm-count', row, `${g.notes} · ${g.links}`);
      row.onclick = () => selectGroup(g.key, tableOn() && !S.table.colour ? axisKey : null);
      row.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); openSection(g.key, colourFn, tableOn() ? '' : colourKey()); } };
      row.title = ['folder', 'space', 'folderPath'].includes(colourKey()) ? 'Click to light up · Enter to fly there and open the folder' : 'Click to light up · Enter to fly there';
    }
    el('div', 'bm-count', grid, `All ${legend.length} ${legend.length === 1 ? 'area' : 'areas'}${legend.length > 23 ? ' · ' + (legend.length - 23) + ' more' : ''}`);
  }
  function renderBanner() {
    clear(banner);
    if (demo) {
      el('span', null, banner, 'DEMO · NO WORDS FROM ANY RECORD · ');
      btn(banner, 'BACK TO YOUR RECORD', () => setDemo(false), 'bm-link');
      return;
    }
    const labelled = notes.filter((x) => F.kind.get(x) !== NONE).length;
    if (n && labelled < 100) {
      el('span', null, banner, `RICHER AT ABOUT 100 LABELLED NOTES · YOU HAVE ${labelled} · ADD type: TO MORE NOTES · `);
      btn(banner, 'SEE IT ON A SAMPLE', () => setDemo(true), 'bm-link');
    }
  }
  function setDemo(on) { demo = on; load(); renderView(); }

  // ----- search -----
  function runSearch() {
    const q = search.value.trim().toLowerCase();
    clear(results);
    if (q.length < 2) { if (selName.startsWith('“')) setSelection(null, ''); return; }
    const found = [];
    for (let i = 0; i < n && found.length < 400; i++) if (notes[i].name.toLowerCase().includes(q) || notes[i].path.toLowerCase().includes(q)) found.push(i);
    const mask = new Uint8Array(n); for (const i of found) mask[i] = 1;
    setSelection(found.length ? mask : null, `“${q}”`);
    for (const i of found.slice(0, 8)) {
      const b = btn(results, notes[i].name, () => { openDetail(i); clear(results); }, 'bm-result');
      el('small', null, b, F.folder.get(notes[i]));
    }
    if (!found.length) el('div', 'bm-count', results, 'No notes match.');
  }
  search.addEventListener('input', runSearch);
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = results.querySelector('.bm-result'); if (first) first.click(); }
    if (e.key === 'Escape') { search.value = ''; runSearch(); search.blur(); e.stopPropagation(); }
  });

  // ----- view panel -----
  function toggleView(force) { viewPanel.classList.toggle('is-open', force ?? !viewPanel.classList.contains('is-open')); renderView(); }
  function section(parent, title) { const s = el('div', 'bm-section', parent); el('div', 'bm-label', s, title); return s; }
  function row(parent, label, input) { const r = el('label', 'bm-row', parent); el('span', null, r, label); r.appendChild(input); return input; }
  // On/off switches are buttons (role="switch"), not checkboxes: Obsidian restyles every checkbox in the app,
  // which fought these switches. Clicking the switch or its label flips it.
  function makeSwitch(on, set) {
    const c = el('button', 'bm-switch'); c.type = 'button'; c.setAttribute('role', 'switch'); c.setAttribute('aria-checked', String(!!on));
    c.onclick = (e) => { e.preventDefault(); const v = c.getAttribute('aria-checked') !== 'true'; c.setAttribute('aria-checked', String(v)); set(v); };
    return c;
  }
  function toggleInput(parent, label, get, set) {
    const r = el('div', 'bm-row', parent), c = makeSwitch(get(), set); el('span', 'bm-switch-label', r, label);
    r.appendChild(c); c.setAttribute('aria-label', label); r.classList.add('bm-switch-row'); r.onclick = (e) => { if (!c.contains(e.target)) c.click(); };
    return c;
  }
  // Sliders only change state while dragging: rebuilding the panel mid-drag would replace the slider under the pointer.
  // Sliders that share a `sync` key (the two Anatomy ↔ Layout sliders) mirror each other.
  const synced = new Map();
  function sliderInput(parent, label, get, set, min, max, step, sync) {
    const s = el('input', 'slider'); s.type = 'range'; s.min = min; s.max = max; s.step = step || 1; s.value = get();
    row(parent, label, s);
    const out = el('span', 'bm-val'); s.after(out);
    s.show = () => { out.textContent = Math.round(+s.value) + '%'; };
    s.show();
    const peers = sync ? (synced.get(sync) || synced.set(sync, new Set()).get(sync)).add(s) : null;
    s.oninput = () => {
      set(+s.value); s.show();
      if (peers) for (const o of peers) { if (!o.isConnected) peers.delete(o); else if (o !== s) { o.value = s.value; o.show(); } }
    };
    return s;
  }
  function selectInput(parent, label, options, get, set) {
    const s = el('select', 'dropdown');
    for (const [v, t] of options) { const o = el('option', null, s, t); o.value = v; }
    s.value = get();
    (label ? row(parent, label, s) : parent.appendChild(s)).onchange = () => set(s.value);
    return s;
  }
  function fieldSelect(parent, label, get, set, opts = {}) {
    const s = el('select', 'dropdown');
    if (opts.none) { const o = el('option', null, s, opts.none); o.value = ''; }
    const sections = [...new Set(fields.map((f) => f.section))];
    for (const sec of sections) {
      const g = el('optgroup', null, s); g.label = sec;
      for (const f of fields.filter((x) => x.section === sec && (!opts.time || x.time))) { const o = el('option', null, g, f.label); o.value = f.key; }
    }
    s.value = get();
    (label ? row(parent, label, s) : parent.appendChild(s)).onchange = () => set(s.value);
    return s;
  }
  const change = (fn, re) => (v) => { fn(v); save(); if (re !== false) relayout(); renderView(); if (overlay === 'table') renderOverlay(); };

  function renderView() {
    clear(viewPanel);
    if (!viewPanel.classList.contains('is-open')) return;
    const head = el('div', 'bm-head', viewPanel); el('div', 'bm-label', head, 'VIEW'); btn(head, '×', () => toggleView(false), 'bm-x');
    if (!S.fewer) {
      const ap = section(viewPanel, 'APPEARANCE');
      selectInput(ap, 'Colour theme', Object.keys(THEMES).map((k) => [k, k]), () => S.theme, change((v) => { S.theme = v; root.dataset.theme = v; }, false));
      const dc = section(viewPanel, 'DATA COLOURS');
      for (const [name, cols] of Object.entries(PALETTES)) {
        const b = btn(dc, '', change(() => { S.palette = name; }), 'bm-swatch');
        if (S.palette === name) b.classList.add('is-on');
        el('span', null, b, name);
        el('i', null, b).style.background = `linear-gradient(90deg, ${cols.join(',')})`;
      }
    }
    const fo = section(viewPanel, 'FORM');
    sliderInput(fo, 'Anatomy ↔ Layout', () => morph() * 100, (v) => { setMorph(v / 100); save(); }, 0, 100, 1, 'morph');
    toggleInput(fo, 'Table builder', () => overlay === 'table', (v) => setOverlay(v ? 'table' : ''));
    toggleInput(fo, 'Notes', () => S.showNotes, change((v) => { S.showNotes = v; }));
    if (overlay === 'table') selectInput(fo, 'Order', [['oldest', 'Oldest first'], ['newest', 'Newest first']], () => S.order, change((v) => { S.order = v; }));
    const gr = section(viewPanel, 'GROUPS');
    fieldSelect(gr, 'Group by', () => S.groupBy, change((v) => { S.groupBy = v; }));
    fieldSelect(gr, 'Colour by', () => S.colourBy, change((v) => { S.colourBy = v; }), { none: 'Same as group' });
    selectInput(gr, '↳ Layout', [['graph', 'Graph'], ['spheres', 'Spheres'], ['clusters', 'Clusters']], () => S.layout, change((v) => { S.layout = v; if (S.morph < 0.5) S.morph = 1; }));
    toggleInput(gr, 'Split', () => S.split, change((v) => { S.split = v; }));
    selectInput(gr, 'Labels', [['lit', 'What is lit'], ['all', 'All'], ['none', 'None']], () => S.labels, change((v) => { S.labels = v; }, false));
    toggleInput(gr, 'Hide unsorted', () => S.hideUnsorted, change((v) => { S.hideUnsorted = v; }));
    toggleInput(gr, 'Legend', () => !S.legendCollapsed, (v) => { S.legendCollapsed = !v; save(); renderLegend(); });
    const mo = section(viewPanel, 'MOTION');
    toggleInput(mo, 'Turning', () => S.turning, change((v) => { S.turning = v; }, false));
    sliderInput(mo, 'Speed', () => S.speed, (v) => { S.speed = v; save(); }, 0, 300, 10);
    // The brain map has an Obsidian command, so its hotkey is set where all other hotkeys are.
    const ct = section(viewPanel, 'CONTROLS'), kr = el('div', 'bm-row', ct);
    el('span', null, kr, 'Brain map hotkey');
    if (host.openHotkeys) btn(kr, 'Set in Hotkeys', () => host.openHotkeys(), 'bm-small');
    el('div', 'bm-note', ct, 'Settings → Hotkeys → "SecondBrain/Brainview: Toggle brain map". The map button above the brain opens it too.');
    if (!S.fewer) {
      const dr = section(viewPanel, 'DRAWN');
      toggleInput(dr, 'Links', () => S.links, change((v) => { S.links = v; }, false));
      sliderInput(dr, 'Brain outline', () => S.outline, (v) => { S.outline = v; save(); }, 0, 200);
      sliderInput(dr, 'Point size', () => S.pointSize, (v) => { S.pointSize = v; save(); }, 20, 300);
    }
    const foot = el('div', 'bm-foot', viewPanel);
    btn(foot, S.fewer ? 'More options' : 'Fewer options', change(() => { S.fewer = !S.fewer; }, false), 'bm-link');
    btn(foot, 'Walkthrough', () => startWalk(), 'bm-link');
    btn(foot, demo ? 'Back to your record' : 'Show a demo brain', () => setDemo(!demo), 'bm-link');
    btn(foot, 'Reset', change(() => { const keep = { pinned: S.pinned, saved: S.saved }; Object.assign(S, clone(DEFAULTS), keep); root.dataset.theme = S.theme; renderLegend(); }), 'bm-link');
  }

  // ----- detail panel -----
  function closeDetail() {
    detail.classList.remove('is-open'); detailOf = null; lit = [];
    if (focus >= 0 && !flown) { zoomT = 1; panT = [0, CY]; follow = null; }
    focus = -1; wake();
  }
  function detailHead(title, sub) {
    clear(detail); detail.classList.add('is-open'); detail.scrollTop = 0;
    const head = el('div', 'bm-head', detail);
    el('h2', null, head, title);
    btn(head, '×', closeDetail, 'bm-x');
    el('div', 'bm-sub', detail, sub);
  }
  function openDetail(i) {
    const nt = notes[i];
    detailOf = i; wake();
    // Light the path out from this note, up to three hops.
    lit = []; const seen = new Set([i]); let frontier = [i];
    for (let depth = 0; depth < 3 && lit.length < 400; depth++) {
      const next = [];
      for (const a of frontier) for (const b of adj[a]) { if (seen.has(b)) continue; seen.add(b); next.push(b); lit.push([a, b, depth]); }
      frontier = next;
    }
    detailHead(nt.name, `${show(F.kind.get(nt))} · ${fmtDate(nt.date)}`);
    const badges = el('div', 'bm-badges', detail);
    const sp = F.speaker.get(nt);
    el('span', 'bm-badge', badges, sp === 'you' ? 'Your words' : sp === 'assistant' ? "An assistant's words" : sp + "'s words");
    el('span', 'bm-badge', badges, `${F.source.get(nt)} · ${F.folder.get(nt)}`);
    el('div', 'bm-sub', detail, `Written ${fmtDate(nt.date)}${nt.hasDate ? '' : ' (file date)'} · added to your vault ${fmtDate(nt.ctime)}`);
    const acts = el('div', 'bm-actions', detail);
    btn(acts, 'Open note', () => host.open(nt.path));
    const pinned = S.pinned.includes(nt.path);
    btn(acts, pinned ? 'Unpin' : 'Pin', () => { S.pinned = pinned ? S.pinned.filter((p) => p !== nt.path) : [...S.pinned, nt.path]; save(); renderSide(); openDetail(i); });
    btn(acts, 'Focus in the brain', () => { focus = i; follow = () => [cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]]; zoomT = 2.6; wake(); });
    const bodyEl = el('div', 'bm-body markdown-rendered', detail);
    Promise.resolve(host.read(nt.path)).then((text) => {
      if (detailOf !== i) return;
      host.renderMarkdown(String(text || '').replace(/^---\n[\s\S]*?\n---\n?/, ''), bodyEl, nt.path);
    }).catch(() => { bodyEl.textContent = 'Could not read this note.'; });
    if (adj[i].length) {
      const ln = section(detail, `LINKED NOTES (${adj[i].length})`);
      for (const j of adj[i].slice(0, 30)) btn(ln, notes[j].name, () => openDetail(j), 'bm-result');
    }
    const meta = section(detail, 'METADATA');
    el('div', 'bm-label', meta, 'TAGS BY SCHEMA');
    const tbl = el('table', 'bm-table', meta), hr = el('tr', null, el('thead', null, tbl));
    el('th', null, hr, 'FIELD'); el('th', null, hr, 'VALUE');
    const tb = el('tbody', null, tbl);
    const schema = [['kind', 'What it is'], ['status', 'Project status'], ['speaker', 'Speaker'], ['source', 'Source'], ['project', 'Project'], ['area', 'Area'], ['hub', 'Hub'],
      ...fields.filter((f) => f.section === 'From your notes').map((f) => [f.key, f.label])];
    for (const [k, label] of schema) {
      const tr = el('tr', null, tb), v = F[k].get(nt);
      el('td', null, tr, label); el('td', v === NONE ? 'is-dim' : null, tr, v === NONE ? 'not yet tagged' : v);
    }
    const tr = el('tr', null, tb); el('td', null, tr, 'Tags'); el('td', nt.tags.length ? null : 'is-dim', tr, nt.tags.length ? nt.tags.join(', ') : 'not yet tagged');
  }
  // An area summary built only from counts, so it never puts words in your mouth.
  function openGroupDetail(g) {
    detailOf = -1; focus = -1; lit = []; wake();
    const ds = g.ids.map((i) => notes[i].date), first = Math.min(...ds), lastD = Math.max(...ds);
    const active = Date.now() - lastD < 60 * DAY;
    detailHead(show(g.key), `${field(colourKey()).label} hub · ${active ? 'active' : 'quiet'} · ${fmtDate(first)} to ${fmtDate(lastD)}`);
    el('p', 'bm-note', detail, 'Built from counts in your notes, not written by a model.');
    const kinds = orderGroups(g.ids, (i) => F.kind.get(notes[i]), 'count', notes).slice(0, 4);
    const w1 = section(detail, 'WHAT IT IS'), ul1 = el('ul', null, w1);
    el('li', null, ul1, `${g.notes} notes with ${g.links} links between them and the rest of the vault.`);
    el('li', null, ul1, 'Mostly ' + kinds.map((k) => `${show(k.key).toLowerCase()} (${k.ids.length})`).join(', ') + '.');
    const w2 = section(detail, 'WHERE IT STANDS'), ul2 = el('ul', null, w2);
    const recent = ds.filter((d) => Date.now() - d < 30 * DAY).length;
    el('li', null, ul2, `Last note ${fmtDate(lastD)}; ${recent} in the last 30 days.`);
    const st = orderGroups(g.ids, (i) => F.status.get(notes[i]), 'count', notes).filter((s) => s.key !== NONE);
    if (st.length) el('li', null, ul2, 'Status: ' + st.map((s) => `${s.key} ${s.ids.length}`).join(', ') + '.');
    const w3 = section(detail, 'WHAT WAS FOUND'), topIds = g.ids.slice().sort((a, b) => degree[b] - degree[a]).slice(0, 6);
    el('div', 'bm-sub', w3, 'Most linked notes:');
    for (const i of topIds) btn(w3, `${notes[i].name}  ·  ${degree[i]} links`, () => openDetail(i), 'bm-result');
  }

  // ----- overlays -----
  function setOverlay(k) {
    const was = overlay;
    overlay = k;
    if (was === 'table' || k === 'table') relayout();
    renderOverlay(); renderSide(); renderView(); wake();
  }
  function overlayHead(title) {
    const head = el('div', 'bm-head', overlayEl);
    el('h2', null, head, title);
    btn(head, '×', () => setOverlay(''), 'bm-x');
    return head;
  }
  function renderOverlay() {
    clear(overlayEl);
    overlayEl.className = 'bm-overlay' + (overlay ? ' is-open bm-ov-' + overlay : '');
    if (overlay === 'navigator') renderNavigator();
    else if (overlay === 'timeline') renderTimeline();
    else if (overlay === 'table') renderTable();
  }

  // Navigator: folders on the left, cards on the right.
  function renderNavigator() {
    if (navState.collapsed) {
      overlayEl.classList.add('is-collapsed');
      btn(overlayEl, 'Navigator', () => { navState.collapsed = false; renderOverlay(); }, 'bm-vtab');
      return;
    }
    const head = overlayHead('Navigator');
    btn(head, '‹', () => { navState.collapsed = true; renderOverlay(); }, 'bm-x').setAttribute('aria-label', 'Collapse');
    const cols = el('div', 'bm-nav-cols', overlayEl), left = el('div', 'bm-nav-left', cols), right = el('div', 'bm-nav-right', cols);
    const recent = host.recent().filter((p) => notes.some((x) => x.path === p)).slice(0, 6);
    if (recent.length) {
      const r = section(left, 'RECENT');
      for (const p of recent) { const i = notes.findIndex((x) => x.path === p); btn(r, notes[i].name, () => openDetail(i), 'bm-tree-item'); }
    }
    const fs = section(left, 'FOLDERS');
    const scopeBtn = (label, scope, count, depth) => {
      const b = btn(fs, '', () => { navState.scope = scope; navState.limit = 150; renderOverlay(); }, 'bm-tree-item');
      b.style.paddingLeft = 6 + depth * 12 + 'px';
      if (navState.scope === scope) b.classList.add('is-on');
      el('span', null, b, label); el('span', 'bm-count', b, String(count));
      return b;
    };
    scopeBtn('Everything', 'everything', n, 0);
    scopeBtn('Pinned', 'pinned', S.pinned.length, 0);
    const counts = new Map();
    for (const x of notes) { const parts = x.dir ? x.dir.split('/') : []; for (let k = 1; k <= parts.length; k++) { const p = parts.slice(0, k).join('/'); counts.set(p, (counts.get(p) || 0) + 1); } }
    const paths = [...counts.keys()].sort();
    for (const p of paths) {
      const parts = p.split('/'), parent = parts.slice(0, -1).join('/');
      if (parent && !navState.open.has(parent)) continue;
      const hasKids = paths.some((q) => q.startsWith(p + '/'));
      const b = scopeBtn((hasKids ? (navState.open.has(p) ? '▾ ' : '▸ ') : '   ') + parts[parts.length - 1], 'dir:' + p, counts.get(p), parts.length - 1);
      if (hasKids) b.onclick = ((orig) => (e) => { if (navState.open.has(p)) navState.open.delete(p); else navState.open.add(p); orig(e); })(b.onclick);
    }
    // Card list
    const bar = el('div', 'bm-nav-bar', right), q = el('input', null, bar);
    q.placeholder = 'Search this list'; q.value = navState.query;
    const sorts = { newest: 'Newest', oldest: 'Oldest', name: 'Name', linked: 'Most linked' };
    btn(bar, sorts[navState.sort], () => { const k = Object.keys(sorts); navState.sort = k[(k.indexOf(navState.sort) + 1) % k.length]; renderOverlay(); }, 'bm-small');
    let list = [...Array(n).keys()];
    if (navState.scope === 'pinned') list = list.filter((i) => S.pinned.includes(notes[i].path));
    else if (navState.scope.startsWith('dir:')) { const d = navState.scope.slice(4); list = list.filter((i) => notes[i].dir === d || notes[i].dir.startsWith(d + '/')); }
    const query = navState.query.toLowerCase();
    if (query) list = list.filter((i) => notes[i].name.toLowerCase().includes(query));
    const cmp = { newest: (a, b) => notes[b].date - notes[a].date, oldest: (a, b) => notes[a].date - notes[b].date, name: (a, b) => notes[a].name.localeCompare(notes[b].name), linked: (a, b) => degree[b] - degree[a] }[navState.sort];
    list.sort(cmp);
    const scopeName = navState.scope === 'everything' ? 'Everything' : navState.scope === 'pinned' ? 'Pinned' : navState.scope.slice(4);
    el('div', 'bm-nav-title', right, `${scopeName} · ${list.length} entries`);
    const cards = el('div', 'bm-cards', right);
    for (const i of list.slice(0, navState.limit)) {
      const nt = notes[i], c = el('button', 'bm-card', cards); c.type = 'button';
      const top = el('div', 'bm-card-top', c); el('b', null, top, nt.name); el('span', 'bm-count', top, String(degree[i]));
      el('div', 'bm-count', c, fmtDate(nt.date));
      const sn = el('div', 'bm-snip', c, snippets.get(nt.path) || '');
      if (!snippets.has(nt.path)) Promise.resolve(host.read(nt.path)).then((t) => {
        const s = String(t || '').replace(/^---\n[\s\S]*?\n---\n?/, '').replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 160);
        snippets.set(nt.path, s); sn.textContent = s;
      }).catch(() => {});
      el('div', 'bm-tags', c, `${F.source.get(nt)} · ${show(F.kind.get(nt))}`.toUpperCase());
      c.onclick = () => openDetail(i);
    }
    if (list.length > navState.limit) btn(cards, `Show ${Math.min(150, list.length - navState.limit)} more`, () => { navState.limit += 150; renderOverlay(); }, 'bm-link');
    q.oninput = () => { navState.query = q.value; clearTimeout(q._t); q._t = setTimeout(() => { renderOverlay(); const nq = overlayEl.querySelector('.bm-nav-bar input'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); }, 200); };
  }

  // Timeline: small charts; drag across one, or click a mark, to light those notes in the brain.
  function timeChart(parent, title, months, draw, rowsN) {
    const s = section(parent, title);
    const c = el('canvas', 'bm-tchart', s), w = 300, h = rowsN ? 18 * rowsN + 16 : 90;
    c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
    const g = c.getContext('2d'); g.scale(dpr, dpr); g.font = '9px -apple-system, system-ui, sans-serif';
    const left = rowsN ? 90 : 0, cw = w - left, xm = (k) => left + (cw * (k + 0.5)) / months.length;
    draw(g, w, h, left, cw, xm);
    g.fillStyle = '#8a918d';
    if (months.length) { g.fillText(months[0], left, h - 2); g.textAlign = 'right'; g.fillText(months[months.length - 1], w, h - 2); g.textAlign = 'left'; }
    let start = null;
    const mi = (e) => Math.max(0, Math.min(months.length - 1, Math.floor(((e.offsetX - left) / cw) * months.length)));
    c.onpointerdown = (e) => { start = mi(e); c.setPointerCapture(e.pointerId); };
    c.onpointerup = (e) => {
      if (start == null) return;
      const a = Math.min(start, mi(e)), b = Math.max(start, mi(e)), lo = months[a], hi = months[b];
      start = null;
      selectWhere((i) => { const k = ym(notes[i].date); return k >= lo && k <= hi; }, lo === hi ? lo : `${lo} to ${hi}`);
    };
    return s;
  }
  function renderTimeline() {
    const head = overlayHead('When you wrote');
    const hu = el('div', 'bm-row bm-inline', head), cb = makeSwitch(S.hideUnsorted, (v) => { S.hideUnsorted = v; save(); relayout(); renderOverlay(); });
    hu.appendChild(cb); cb.setAttribute('aria-label', 'Hide unsorted');
    el('span', 'bm-switch-label', hu, 'Hide unsorted').onclick = () => cb.click();
    el('p', 'bm-note', overlayEl, 'What you wrote and when, by area and by what it holds. Choose a mark or drag across a chart to light it in the brain.');
    const ids = [...Array(n).keys()].filter((i) => vis[i] || !S.showNotes);
    if (!ids.length) { el('p', 'bm-note', overlayEl, 'Nothing to count yet.'); return; }
    let lo = Infinity, hi = -Infinity; for (const i of ids) { lo = Math.min(lo, notes[i].date); hi = Math.max(hi, notes[i].date); }
    const months = []; for (let d = new Date(new Date(lo).getFullYear(), new Date(lo).getMonth(), 1); d.getTime() <= hi; d.setMonth(d.getMonth() + 1)) months.push(ym(d.getTime()));
    const mIdx = new Map(months.map((m, i) => [m, i])), p = pal();
    const bySeries = (key, top) => {
      const gs = orderGroups(ids, key, 'count', notes).slice(0, top);
      return gs.map((g, s) => { const v = new Float32Array(months.length); for (const i of g.ids) v[mIdx.get(ym(notes[i].date))]++; return { key: g.key, v, color: g.key === NONE ? '#666666' : p[s % p.length] }; });
    };
    const legendRow = (parent, ser) => { const lg = el('div', 'bm-tlegend', parent); for (const s of ser) { const it = el('span', null, lg); el('i', 'bm-dot', it).style.background = s.color; it.append(' ' + show(s.key)); } };
    const range = `${fmtDate(lo).toUpperCase()} TO ${fmtDate(hi).toUpperCase()}`;

    const sp = bySeries((i) => F.speaker.get(notes[i]), 4);
    legendRow(timeChart(overlayEl, `EACH MONTH, BY SPEAKER · ${range}`, months, (g, w, h, left, cw) => {
      const tot = months.map((_, k) => sp.reduce((s, x) => s + x.v[k], 0)), mx = Math.max(1, ...tot), bw = cw / months.length;
      months.forEach((_, k) => { let y = h - 12; for (const s of sp) { const bh = (s.v[k] / mx) * (h - 16); g.fillStyle = s.color; g.fillRect(left + k * bw + 0.5, y - bh, Math.max(1, bw - 1), bh); y -= bh; } });
    }), sp);

    const ls = el('div', null, overlayEl), labelKey = S.timelineLabel && F[S.timelineLabel] ? S.timelineLabel : 'kind';
    fieldSelect(ls, 'Label', () => labelKey, (v) => { S.timelineLabel = v; save(); renderOverlay(); });
    const lser = bySeries((i) => F[labelKey].get(notes[i]), 7).filter((s) => s.key !== NONE).slice(0, 6);
    legendRow(timeChart(ls, `LABELS OVER TIME · ${F[labelKey].label.toUpperCase()}`, months, (g, w, h, left, cw, xm) => {
      const mx = Math.max(1, ...lser.flatMap((s) => [...s.v]));
      for (const s of lser) { g.strokeStyle = s.color; g.lineWidth = 1.2; g.beginPath(); months.forEach((_, k) => g.lineTo(xm(k), h - 12 - (s.v[k] / mx) * (h - 16))); g.stroke(); }
    }), lser);

    const areas = orderGroups(ids, (i) => F.space.get(notes[i]), 'count', notes).slice(0, 8);
    timeChart(overlayEl, `ACTIVITY BY AREA · ${range}`, months, (g, w, h, left, cw) => {
      areas.forEach((a, r) => {
        const y = 8 + r * 18;
        g.fillStyle = '#c9cfcb'; g.fillText(show(a.key).slice(0, 15), 0, y + 4);
        g.fillStyle = p[r % p.length];
        for (const i of a.ids) g.fillRect(left + ((notes[i].date - lo) / Math.max(1, hi - lo)) * cw, y - 4, 1, 9);
      });
    }, areas.length);

    const DQ = [['Decisions', /decision/i], ['Open questions', /question/i], ['Plans', /plan/i], ['Rejections', /reject/i]];
    const dq = DQ.map(([label, re]) => ({ label, ids: ids.filter((i) => re.test(F.kind.get(notes[i]))) }));
    if (dq.some((d) => d.ids.length)) {
      timeChart(overlayEl, `DECISIONS, QUESTIONS, PLANS AND REJECTIONS · ${range}`, months, (g, w, h, left, cw) => {
        dq.forEach((d, r) => {
          const y = 8 + r * 18;
          g.fillStyle = '#c9cfcb'; g.fillText(`${d.label} ${d.ids.length}`, 0, y + 4);
          g.fillStyle = p[(r + 2) % p.length];
          for (const i of d.ids) g.fillRect(left + ((notes[i].date - lo) / Math.max(1, hi - lo)) * cw, y - 4, 1.5, 9);
        });
      }, 4);
    } else {
      const s = section(overlayEl, 'DECISIONS, QUESTIONS, PLANS AND REJECTIONS');
      el('p', 'bm-note', s, 'None labelled yet. Add type: decision, question, plan or rejection to a note.');
    }

    const days = section(overlayEl, '');
    const st = dayStats(ids.map((i) => notes[i].date));
    const toggle = btn(days, `DAYS YOU WROTE ${S.daysOpen ? '▾' : '›'}`, () => { S.daysOpen = !S.daysOpen; save(); renderOverlay(); }, 'bm-label bm-link');
    toggle.setAttribute('aria-expanded', String(!!S.daysOpen));
    if (S.daysOpen) {
      el('p', 'bm-note', days, `Written on ${st.days} days, the longest run ${st.best} days in a row${st.bestEnd ? ', to ' + fmtDate(st.bestEnd) : ''}.`);
      const c = el('canvas', 'bm-tchart', days), w = 300, h = 70;
      c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
      const g = c.getContext('2d'); g.scale(dpr, dpr); g.font = '9px -apple-system, system-ui, sans-serif';
      drawCalendar(g, 0, 0, w, h, ids, false);
    }
    const undated = ids.filter((i) => !notes[i].hasDate).length;
    if (undated) el('p', 'bm-note', overlayEl, `${undated} notes have no date: field, so they use the file's creation date.`);
  }

  // Table builder: arrange notes by any two fields, or switch to a chart that answers a question.
  function renderTable() {
    const t = S.table, set = (patch) => change(() => Object.assign(t, patch));
    overlayHead('Table builder');
    const ar = section(overlayEl, 'ARRANGEMENT');
    sliderInput(ar, 'Anatomy ↔ Layout', () => morph() * 100, (v) => { setMorph(v / 100); save(); }, 0, 100, 1, 'morph');

    const sh = section(overlayEl, 'SHOW OR HIDE');
    if (t.hidden.length) {
      const chips = el('div', 'bm-chips', sh); el('span', 'bm-count', chips, 'Hidden');
      for (const h of t.hidden) btn(chips, h + ' ×', set({ hidden: t.hidden.filter((x) => x !== h) }), 'bm-chipbtn');
    }
    const folders = orderGroups([...Array(n).keys()], (i) => F.folder.get(notes[i]), 'name', notes);
    const fl = el('div', 'bm-list', sh);
    for (const g of folders) {
      const r = el('div', 'bm-list-row', fl), cb = el('input', null, r); cb.type = 'checkbox'; cb.checked = !t.hidden.includes(g.key);
      cb.setAttribute('aria-label', 'Show ' + g.key);
      cb.onchange = set({ hidden: cb.checked ? t.hidden.filter((x) => x !== g.key) : [...t.hidden, g.key] });
      el('span', null, r, g.key); el('span', 'bm-count', r, String(g.ids.length));
      btn(r, 'Only', set({ hidden: folders.map((f) => f.key).filter((k) => k !== g.key) }), 'bm-small');
    }
    if (t.hidden.length) btn(sh, 'Show all', set({ hidden: [] }), 'bm-link');

    const pr = section(overlayEl, 'START FROM');
    const prs = el('div', 'bm-seg', pr);
    for (const [label, patch] of PRESETS) btn(prs, label, set(patch));

    if (t.form === 'folders' && !t.answer) {
      const fo = section(overlayEl, 'FOLDERS'), seg = el('div', 'bm-seg', fo);
      btn(seg, 'Boxes', set({ tree: false }), t.tree ? '' : 'is-on');
      btn(seg, 'Tree', set({ tree: true }), t.tree ? 'is-on' : '');
    }
    let lo = Infinity, hi = -Infinity; for (const x of notes) { lo = Math.min(lo, x.date); hi = Math.max(hi, x.date); }
    if (n) el('p', 'bm-note', overlayEl, `Only ${fmtDate(lo)} to ${fmtDate(hi)}, the charts' time window.`);

    const ws = section(overlayEl, 'WHAT SHOWS');
    fieldSelect(ws, 'Colour', () => t.colour, (v) => change(() => { t.colour = v; })(v), { none: 'Same as first axis' });
    selectInput(ws, 'Size', [['entries', 'Entries'], ['length', 'Length'], ['links', 'Links']], () => t.size, (v) => change(() => { t.size = v; })(v));
    fieldSelect(ws, 'Filter', () => t.filterField, (v) => change(() => { t.filterField = v; t.filterValue = ''; })(v), { none: 'None' });
    if (t.filterField && F[t.filterField]) {
      const vals = orderGroups([...Array(n).keys()], (i) => F[t.filterField].get(notes[i]), 'count', notes).slice(0, 60);
      selectInput(ws, '↳ is', [['', 'Any value'], ...vals.map((g) => [g.key, `${show(g.key)} (${g.ids.length})`])], () => t.filterValue, (v) => change(() => { t.filterValue = v; })(v));
    }
    toggleInput(ws, 'Split', () => S.split, change((v) => { S.split = v; }));
    toggleInput(ws, 'Hide unsorted', () => S.hideUnsorted, change((v) => { S.hideUnsorted = v; }));

    const fm = section(overlayEl, 'FORM'), seg = el('div', 'bm-seg bm-wrap', fm);
    for (const [k, label] of FORMS) btn(seg, label, set({ form: k, answer: '' }), !t.answer && t.form === k ? 'is-on' : '');
    const dims = el('div', 'bm-seg', fm);
    btn(dims, '2D', set({ dim: '2d' }), t.dim === '2d' ? 'is-on' : '');
    btn(dims, '3D', set({ dim: '3d' }), t.dim === '3d' ? 'is-on' : '');
    toggleInput(fm, 'Counts', () => t.counts, (v) => change(() => { t.counts = v; }, false)(v));
    toggleInput(fm, 'Links', () => t.links, (v) => change(() => { t.links = v; }, false)(v));
    toggleInput(fm, 'Scatter', () => t.scatter, (v) => change(() => { t.scatter = v; })(v));

    const an = section(overlayEl, 'ANSWERS');
    el('div', 'bm-note', an, 'Forms that answer a question');
    const aseg = el('div', 'bm-seg bm-wrap', an);
    for (const [k, label] of ANSWERS) btn(aseg, label, set({ answer: t.answer === k ? '' : k }), t.answer === k ? 'is-on' : '');
    const picked = ANSWERS.find((x) => x[0] === t.answer);
    if (picked) el('p', 'bm-q', an, picked[2]);
    if (t.answer === 'calendar' && ans) el('p', 'bm-note', an, `Written on ${ans.stats.days.toLocaleString()} days, the longest run ${ans.stats.best} days in a row${ans.stats.bestEnd ? ', to ' + fmtDate(ans.stats.bestEnd) : ''}.`);
    if (t.answer === 'waves') {
      selectInput(an, 'Scale', [['linear', 'Linear'], ['sqrt', 'Square root'], ['log', 'Log']], () => t.scale, (v) => change(() => { t.scale = v; }, false)(v));
      selectInput(an, 'Smoothing', [['none', 'None'], ['ema', 'Exponential average'], ['moving', 'Moving average']], () => t.smooth, (v) => change(() => { t.smooth = v; }, false)(v));
      selectInput(an, 'Window', [['30', '30 days'], ['90', '90 days'], ['180', '180 days'], ['365', '1 year']], () => String(t.window), (v) => change(() => { t.window = +v; }, false)(v));
      toggleInput(an, 'Each to its own peak', () => t.ownPeak, (v) => change(() => { t.ownPeak = v; }, false)(v));
    }

    const names = AXIS_NAMES[t.answer === 'waves' ? 'waves' : t.answer === 'flow' ? 'flow' : t.answer ? 'answer' : t.form];
    const ax = section(overlayEl, 'AXES');
    const orders = [['date', 'Date'], ['name', 'Name'], ['count', 'Count']];
    const timeAxis = t.answer && !['flow', 'chord', 'calendar', 'clock'].includes(t.answer);
    if (t.answer !== 'chord' && t.answer !== 'calendar' && t.answer !== 'clock') {
      fieldSelect(ax, names[0], () => t.a, (v) => change(() => { t.a = v; })(v), timeAxis ? { time: true } : {});
      if (!t.answer) selectInput(ax, 'Order', orders, () => t.aOrder, (v) => change(() => { t.aOrder = v; })(v));
    }
    if (t.answer !== 'calendar' && t.answer !== 'clock') {
      fieldSelect(ax, names[1], () => t.b, (v) => change(() => { t.b = v; })(v), { none: t.answer ? 'Folder' : 'Nothing' });
      if (!t.answer) selectInput(ax, 'Order', orders, () => t.bOrder, (v) => change(() => { t.bOrder = v; })(v));
      if (!t.answer && t.b) btn(ax, t.answer === 'waves' ? 'Swap across and waves' : 'Swap', set({ a: t.b, b: t.a, aOrder: t.bOrder, bOrder: t.aOrder }), 'bm-link');
    }

    if (!t.answer || t.answer === 'flow') {
      const mf = section(overlayEl, 'MERGE AND FOLD');
      el('div', 'bm-note', mf, 'Merge values or keep the largest');
      const vals = orderGroups([...Array(n).keys()].filter((i) => vis[i]), axisKey, 'count', notes).slice(0, 40);
      const picked = new Set(), ml = el('div', 'bm-list', mf);
      for (const g of vals) {
        const r = el('div', 'bm-list-row', ml), cb = el('input', null, r); cb.type = 'checkbox';
        cb.setAttribute('aria-label', 'Pick ' + g.key);
        cb.onchange = () => { if (cb.checked) picked.add(g.key); else picked.delete(g.key); mb.disabled = picked.size < 2; };
        el('span', null, r, show(g.key)); el('span', 'bm-count', r, String(g.ids.length));
        if (Object.values(t.merges).includes(g.key)) btn(r, 'Unmerge', set({ merges: Object.fromEntries(Object.entries(t.merges).filter(([, v]) => v !== g.key)) }), 'bm-small');
      }
      el('div', 'bm-note', mf, 'Choose two or more of the values above to merge them.');
      const mb = btn(mf, 'Merge', () => {
        const name = [...picked].map(show).join(' + '), m = { ...t.merges };
        for (const [k, v] of Object.entries(m)) if (picked.has(v)) m[k] = name;
        for (const k of picked) m[k] = name;
        change(() => { t.merges = m; })();
      }, 'bm-small');
      mb.disabled = true;
      selectInput(mf, 'Largest', [['0', 'All'], ['5', 'Top 5'], ['10', 'Top 10'], ['20', 'Top 20']], () => String(t.largest), (v) => change(() => { t.largest = +v; })(v));
    }

    const sv = section(overlayEl, 'SAVED TABLES');
    const sr = el('div', 'bm-nav-bar', sv), name = el('input', null, sr); name.placeholder = 'Name this table';
    btn(sr, 'Save', () => {
      if (!name.value.trim()) { name.focus(); return; }
      S.saved = [...S.saved.filter((x) => x.name !== name.value.trim()), { name: name.value.trim(), table: clone(t) }];
      save(); renderOverlay();
    }, 'bm-small');
    if (!S.saved.length) el('div', 'bm-note', sv, 'None saved yet · export');
    for (const s of S.saved) {
      const r = el('div', 'bm-list-row', sv);
      btn(r, s.name, () => change(() => { S.table = Object.assign(clone(TABLE), clone(s.table)); if (s.morph != null) S.table.morph = s.morph; })(), 'bm-link');
      btn(r, '×', () => { S.saved = S.saved.filter((x) => x !== s); save(); renderOverlay(); }, 'bm-small').setAttribute('aria-label', 'Delete ' + s.name);
    }
    const foot = el('div', 'bm-foot', overlayEl);
    btn(foot, 'Export counts', exportCounts, 'bm-link');
    btn(foot, 'Export picture', () => canvas.toBlob((b) => b && download('brain.png', b)), 'bm-link');
  }
  function exportCounts() {
    const t = S.table, kb = t.b && F[t.b] ? (i) => F[t.b].get(notes[i]) : () => '';
    const counts = new Map();
    for (let i = 0; i < n; i++) if (vis[i]) { const k = axisKey(i) + '\u0000' + kb(i); counts.set(k, (counts.get(k) || 0) + 1); }
    const q = (s) => '"' + String(s).replace(/"/g, '""') + '"';
    const lines = [[field(t.a).label, t.b ? field(t.b).label : '', 'Notes'].map(q).join(',')];
    for (const [k, v] of [...counts].sort((a, b) => b[1] - a[1])) { const [a, b] = k.split('\u0000'); lines.push([q(show(a)), q(b ? show(b) : ''), v].join(',')); }
    download('brain-counts.csv', new Blob([lines.join('\n')], { type: 'text/csv' }));
  }

  // ----- walkthrough -----
  const STEPS = [
    ['.bm-search', 'Search your notes. ⌘K jumps here, Enter opens the first match.'],
    ['.bm-nav', 'Switch between the brain, the navigator, the timeline and the table builder.'],
    ['.bm-view-btn', 'View settings: colours, grouping, the anatomy to layout slider and motion.'],
    ['.bm-legend', 'Click a group to light it up and see its summary.'],
    ['.bm-canvas', 'Drag to turn, Shift-drag to pan, scroll or pinch to zoom toward the pointer. Click a dot for its details; ⌘-click opens the note.'],
    ['.bm-canvas', 'Each folder owns a patch of the brain and its own stretch of spine and nerves. Double-click any part of the body to fly there and open that folder; Esc flies back.'],
    ['.bm-tools', 'Zoom, reset the view (or press 0) and open the view settings.'],
  ];
  function startWalk() { walkStep = 0; renderWalk(); }
  function renderWalk() {
    clear(walk);
    walk.classList.toggle('is-open', walkStep >= 0);
    if (walkStep < 0) return;
    const [selector, text] = STEPS[walkStep], target = root.querySelector(selector);
    const r = target ? target.getBoundingClientRect() : null, mr = main.getBoundingClientRect();
    el('div', 'bm-count', walk, `${walkStep + 1} of ${STEPS.length}`);
    el('p', null, walk, text);
    const f = el('div', 'bm-foot', walk);
    btn(f, 'Skip', () => { walkStep = -1; renderWalk(); }, 'bm-link');
    btn(f, walkStep === STEPS.length - 1 ? 'Done' : 'Next', () => { walkStep = walkStep === STEPS.length - 1 ? -1 : walkStep + 1; renderWalk(); }, 'bm-small');
    const x = r ? Math.max(8, Math.min(mr.width - 260, r.left - mr.left + 10)) : 40, y = r ? Math.max(8, Math.min(mr.height - 130, r.bottom - mr.top + 8)) : 40;
    walk.style.left = x + 'px'; walk.style.top = y + 'px';
    root.querySelectorAll('.bm-walk-target').forEach((e) => e.classList.remove('bm-walk-target'));
    if (target) target.classList.add('bm-walk-target');
    walk.querySelector('.bm-small').focus();
  }

  // ----- keyboard -----
  root.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.focus(); search.select(); return; }
    const typing = /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(document.activeElement && document.activeElement.tagName);
    if (e.key === '0' && !typing) { e.preventDefault(); resetView(); return; }
    if (e.key === 'Enter' && !typing && detailOf != null && detailOf >= 0) { e.preventDefault(); host.open(notes[detailOf].path); return; }
    if (e.key !== 'Escape') return;
    if (mapOpen) closeMap();
    else if (walkStep >= 0) { walkStep = -1; renderWalk(); }
    else if (results.firstChild) clear(results);
    else if (flown) backOut();
    else if (detail.classList.contains('is-open')) closeDetail();
    else if (overlay) setOverlay('');
    else if (viewPanel.classList.contains('is-open')) toggleView(false);
    else if (sel) setSelection(null, '');
    else return;
    e.preventDefault();
  });

  // ----- start -----
  root.dataset.theme = S.theme;
  const ro = new ResizeObserver(resize);
  ro.observe(main);
  resize();
  load();
  renderOverlay();
  wake();

  return {
    changed() { stale++; renderStatus(); },
    focusSearch() { search.focus(); search.select(); },
    toggleMap() { if (mapOpen) closeMap(); else openMap(); },
    destroy() { cancelAnimationFrame(raf); raf = -1; cancelAnimationFrame(miniRaf); miniRaf = -1; ro.disconnect(); clear(root); },
    _debug: () => ({ n, vis, cur, lay, labels, legend, ans, hits, sel, overlay, S, A, zoom, pan, flown, raf, hoverSec, navState, sectionAt, proj, dproj, mapOpen: () => mapOpen, mapFocus: () => mapFocus, mapGeo: () => mapGeo }),
  };
}

// ---------- Obsidian glue ----------
function collect(app) {
  const files = app.vault.getMarkdownFiles();
  const index = new Map(files.map((f, i) => [f.path, i]));
  const notes = files.map((f) => {
    const cache = app.metadataCache.getFileCache(f) || {};
    const tags = (obsidian.getAllTags ? obsidian.getAllTags(cache) || [] : []).map((t) => t.replace(/^#/, ''));
    return { path: f.path, name: f.basename, dir: f.parent && f.parent.path !== '/' ? f.parent.path : '', fm: cache.frontmatter || {}, tags: [...new Set(tags)], ctime: f.stat.ctime, size: f.stat.size };
  });
  const seen = new Set(), links = [];
  for (const [src, targets] of Object.entries(app.metadataCache.resolvedLinks)) {
    const a = index.get(src);
    if (a == null) continue;
    for (const dst of Object.keys(targets)) {
      const b = index.get(dst);
      if (b == null || b === a) continue;
      const key = a < b ? a + ',' + b : b + ',' + a;
      if (!seen.has(key)) { seen.add(key); links.push([a, b]); }
    }
  }
  return { notes, links };
}

class BrainView extends ItemView {
  constructor(leaf, plugin) { super(leaf); this.plugin = plugin; }
  getViewType() { return VIEW; }
  getDisplayText() { return 'Brain'; }
  getIcon() { return 'brain'; }
  async onOpen() {
    const app = this.app, plugin = this.plugin;
    this.contentEl.style.padding = '0';
    this.brain = createBrain(this.contentEl, {
      settings: plugin.settings,
      save: () => plugin.saveData(plugin.settings),
      getData: () => collect(app),
      open: (path) => app.workspace.openLinkText(path, '', false),
      read: (path) => { const f = app.vault.getAbstractFileByPath(path); return f ? app.vault.cachedRead(f) : ''; },
      recent: () => app.workspace.getLastOpenFiles(),
      // shortcut: app.setting is Obsidian's internal settings API (stable for years but undocumented); falls back to a notice.
      openHotkeys: () => {
        try {
          app.setting.open(); app.setting.openTabById('hotkeys');
          const tab = app.setting.activeTab;
          if (tab && tab.searchComponent) { tab.searchComponent.setValue('SecondBrain/Brainview'); if (tab.updateHotkeyVisibility) tab.updateHotkeyVisibility(); }
        } catch (e) { new obsidian.Notice('Open Settings → Hotkeys and search for "SecondBrain/Brainview".'); }
      },
      renderMarkdown: (md, el, path) => {
        el.replaceChildren();
        const R = obsidian.MarkdownRenderer;
        if (R.render) R.render(app, md, el, path, this); else R.renderMarkdown(md, el, path, this);
      },
    });
    // Don't redraw under the user's hands; offer a refresh instead.
    const changed = () => this.brain && this.brain.changed();
    this.registerEvent(app.metadataCache.on('changed', changed));
    this.registerEvent(app.vault.on('delete', changed));
    this.registerEvent(app.vault.on('rename', changed));
  }
  async onClose() { if (this.brain) this.brain.destroy(); }
}

class BrainPlugin extends Plugin {
  async onload() {
    const saved = (await this.loadData()) || {};
    this.settings = Object.assign(clone(DEFAULTS), saved);
    this.settings.table = Object.assign(clone(TABLE), saved.table || {});
    // Older versions moved the brain view to Layout while the Table builder was open and could save it that way.
    if ('morphBefore' in saved) { this.settings.morph = saved.morphBefore || 0; delete this.settings.morphBefore; }
    delete this.settings.mapKey;
    // Version 2 made "Folder" the top-level folder; vaults still grouped by the old two-level folder move to it once.
    if ((saved.groupVersion || 1) < 2) { if (this.settings.groupBy === 'folder') this.settings.groupBy = 'space'; this.settings.groupVersion = 2; }
    if (!('turning' in saved) && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.settings.turning = false;
    this.registerView(VIEW, (leaf) => new BrainView(leaf, this));
    this.addRibbonIcon('brain', 'Open brain', () => this.open());
    this.addCommand({ id: 'open-brain', name: 'Open brain', callback: () => this.open() });
    this.addCommand({ id: 'search-brain', name: 'Search the brain', callback: async () => { const v = await this.open(); if (v && v.brain) v.brain.focusSearch(); } });
    this.addCommand({ id: 'toggle-brain-map', name: 'Toggle brain map', callback: async () => { const v = await this.open(); if (v && v.brain) v.brain.toggleMap(); } });
  }
  async open() {
    const existing = this.app.workspace.getLeavesOfType(VIEW)[0];
    const leaf = existing || this.app.workspace.getLeaf('tab');
    if (!existing) await leaf.setViewState({ type: VIEW, active: true });
    this.app.workspace.revealLeaf(leaf);
    return leaf.view;
  }
}

module.exports = BrainPlugin;
module.exports.createBrain = createBrain;
module.exports._test = { runForm, orderGroups, dayStats, buildFields, makeDemo, smooth, treemap, regionOf, buildBody, makeSections, sectionOfPoint, placeAnatomy, spineAt, BRAIN };
