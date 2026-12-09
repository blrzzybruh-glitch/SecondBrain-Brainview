'use strict';
const obsidian = require('obsidian');
const { Plugin, ItemView } = obsidian;

const VIEW = 'brain-view';
const NONE = '(none)';

const THEMES = { Original: '#000000', Midnight: '#060a15', Graphite: '#111214', Pine: '#0a130e', Plum: '#100812', Ember: '#120805' };
const PALETTES = {
  Neural: ['#ff8a2a', '#ff3b3b', '#ffc83a', '#ff4fa3', '#ff6f5e', '#5fe36a', '#ffb02e'], // orange, red, gold, pink, coral, green, amber: saturated and distinct per folder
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
  theme: 'Original', palette: 'Neural', neuralMigrated: false, sidebarArt: 'network', turning: true, speed: 100, links: true, outline: 100, pointSize: 100,
  morph: 0, showNotes: true, groupBy: 'space', layout: 'graph', split: false, labels: 'lit', hideUnsorted: false,
  order: 'oldest', fewer: false, pinned: [], saved: [], table: TABLE, legendCollapsed: false, colourBy: '',
  mode: 'brain', sideCollapsed: false, claudeKey: '', claudeModel: 'claude-sonnet-5-5',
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
  brain: '<path d="M9.5 4.5H8A2.5 2.5 0 0 0 5.5 7a2.7 2.7 0 0 0-1.2 2.4A2.5 2.5 0 0 0 5.6 12 2.5 2.5 0 0 0 8 15.5h1.5z"/><path d="M10.5 4.5H12A2.5 2.5 0 0 1 14.5 7a2.7 2.7 0 0 1 1.2 2.4A2.5 2.5 0 0 1 14.4 12 2.5 2.5 0 0 1 12 15.5h-1.5z"/>',
  universe: '<circle cx="10" cy="10" r="2.2"/><ellipse cx="10" cy="10" rx="7.5" ry="3" transform="rotate(-28 10 10)"/><circle cx="15.6" cy="6.2" r="0.9"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H8l1.5 2h6A1.5 1.5 0 0 1 17 8.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5z"/>',
  timeline: '<path d="M3 16h14"/><path d="M4 12l4-4 3 3 5-6"/>',
  table: '<rect x="3.5" y="4.5" width="13" height="11" rx="1.5"/><path d="M3.5 9h13M9 9v6.5"/>',
  ask: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6a1.5 1.5 0 0 1-1.5 1.5H9l-3 3v-3h-.5A1.5 1.5 0 0 1 4 11.5z"/>',
  send: '<path d="M10 16V5M5.5 9.5L10 5l4.5 4.5"/>',
  sidebar: '<rect x="3.5" y="4.5" width="13" height="11" rx="2"/><path d="M8 4.5v11"/>',
  calendar: '<rect x="3.5" y="4.5" width="13" height="12" rx="1.5"/><path d="M3.5 8.5h13M7 3v3M13 3v3"/>',
  journal: '<path d="M5 3.5h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5z"/><path d="M8 7.5h4M8 10.5h4"/>',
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
const icon = (name, size = 16, w = 1.6) => svgNode(ICONS[name], `viewBox="0 0 20 20" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`);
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
// Half-width of the torso: narrow neck, shoulders, then a cloak that widens towards the hips.
const ROLL = 0.35; // about +20 degrees (the head leans to the upper right, the spine runs to the lower left) of screen-space roll for the brain view
const WIDTH = [[1.3, 0.07], [1.06, 0.1], [0.98, 0.46], [0.5, 0.53], [-0.2, 0.72], [-1.0, 0.95], [-1.3, 0.9], [-1.5, 0.3]];
const spineR = (t) => 0.09 - 0.03 * t; // the spine column's radius, thicker at the neck
function widthAt(y) {
  for (let i = 0; i < WIDTH.length - 1; i++) {
    const [y0, w0] = WIDTH[i], [y1, w1] = WIDTH[i + 1];
    if (y <= y0 && y >= y1) return w0 + (w1 - w0) * (y0 - y) / (y0 - y1);
  }
  return 0.05;
}
const tOfY = (y) => Math.min(1, Math.max(0, (SPINE_TOP - y) / (SPINE_TOP - SPINE_BOTTOM)));
// A nerve strand, d from 0 (at the spine) to 1 (its tip): it sweeps out to the side, then droops, with a little wobble and curl.
const nervePoint = (nv, d) => {
  const [sx, sy, sz] = spineAt(nv.t), e = d * nv.len, out = nv.w * Math.pow(Math.sin(Math.min(1, e) * Math.PI * 0.5), 0.8);
  return [sx + nv.side * (out - nv.curl * e * e * 0.3) + 0.04 * e * Math.sin(nv.f1 * e * 6 + nv.p1), sy - nv.droop * Math.pow(e, 1.6), sz + nv.depth * e + 0.05 * e * Math.sin(nv.f2 * e * 6 + nv.p2)];
};
// Decorative body, about 3,800 sharp dots. Each point is x, y, z, brightness, t (its height along the spine, -1 in the brain).
// Structure is carried by continuous dotted lines (even spacing, jitter of at most 0.006): a spine curve with 24 bright horizontal rungs, 10 pairs of
// ribs, a short neck, and 28 nerve strands, 8 of them long cape edges that sweep out and down from the shoulders (more of them, and longer, on the
// left). The interior stays dark. The strands also place a folder's notes (via nervePoint). Per point: brightness, size factor and drift phase
// (pf, psz, phs); `sr` lists each strand's dot range, `hot` the points that can flash.
function buildBody() {
  const r = rng(42), pts = [], nerves = [], sr = [], hot = [], rungIdx = [], add = (x, y, z, b, t) => pts.push([x, y, z, b, t]), jit = () => (r() - 0.5) * 0.012;
  for (let i = 0; i < 720; i++) { const p = brainPoint(r, null, 0, 0.8); add(BRAIN.cx + (p[0] - BRAIN.cx) * 1.3, BRAIN.cy + (p[1] - BRAIN.cy) * 1.3, p[2] * 1.3, 1, -1); if (i < 30) hot.push(i); }
  for (let q = 0; q < 40; q++) { const y = 1.28 - (0.3 * q) / 39; add(jit() / 2, y, 0.04 + jit() / 2, 0.7, tOfY(y)); }
  for (let q = 0; q < 110; q++) { const t = (q + 0.5) / 110, [x, y, z] = spineAt(t); add(x - 0.008, y + jit() / 2, z + jit() / 2, 0.95, t); add(x + 0.008, y + jit() / 2, z + jit() / 2, 0.95, t); } // the spine line, two dots wide
  for (let k = 0; k < 24; k++) { // the ladder: short horizontal bars, the brightest dots in the body
    const t = (k + 0.5) / 24, [x, y, z] = spineAt(t), R = spineR(t) * 2.5;
    hot.push(pts.length);
    for (let q = 0; q < 10; q++) { rungIdx.push(pts.length); add(x + R * ((q / 9) * 2 - 1), y + jit() / 2, z + jit() / 2, 1, t); }
  }
  for (let i = 0; i < 10; i++) { // ribs: dotted arcs out to the side, then forwards and slightly down; shorter lower down
    const t = 0.08 + (0.37 * i) / 9, [, y0, z0] = spineAt(t);
    for (const side of [-1, 1]) {
      const A = (0.5 - 0.025 * i) * (0.8 + 0.4 * r()), B = (0.3 - 0.012 * i) * (0.8 + 0.4 * r());
      for (let q = 0; q < 36; q++) { const u = q / 35; add(side * A * Math.sin(u * 1.2) + jit() / 3, y0 - 0.12 * u + jit() / 3, z0 + B * u * u + jit() / 3, 0.65, t); }
    }
  }
  for (let b = 0; b < 28; b++) { // nerve strands: 8 long cape edges from the shoulders (5 left, 3 right), then 20 shorter ones
    const cape = b < 8, t = cape ? 0.06 + 0.08 * r() : 0.1 + 0.55 * r(), side = cape ? (b < 5 ? -1 : 1) : r() < 0.55 ? -1 : 1;
    const nv = { t, side, w: cape ? (side < 0 ? 0.9 + 0.5 * r() : 0.55 + 0.3 * r()) : widthAt(spineAt(t)[1]) * (0.9 + 0.6 * r()), droop: cape ? (side < 0 ? 1.1 + 0.5 * r() : 0.7 + 0.3 * r()) : 0.3 + 0.6 * r(), depth: (r() - 0.5) * 0.45, len: 0.8 + 0.2 * r(), curl: 0.5 * r(), f1: 1 + 2 * r(), p1: 6.28 * r(), f2: 1 + 2 * r(), p2: 6.28 * r() };
    nerves.push(nv);
    const K = cape ? 70 : 45;
    sr.push(pts.length, K);
    for (let k = 0; k < K; k++) { const d = (k + 0.5) / K, p = nervePoint(nv, d); add(p[0] + jit() / 2, p[1] + jit() / 2, p[2] + jit() / 2, 1 - 0.2 * d, t); if (k === K - 1 && b % 3 === 0) hot.push(pts.length - 1); }
  }
  const flat = new Float32Array(pts.length * 5), N = pts.length, pf = new Float32Array(N), psz = new Float32Array(N), phs = new Float32Array(N);
  pts.forEach((p, i) => flat.set(p, i * 5));
  for (let i = 0; i < N; i++) { pf[i] = 0.55 + 0.45 * r(); psz[i] = 0.7 + 0.6 * r(); phs[i] = r() * 6.283; }
  const rung = new Uint8Array(N); for (const i of rungIdx) { rung[i] = 1; pf[i] = 1; psz[i] = 1.4; } // rungs: the brightest and biggest dots
  return { pts: flat, nerves, rung, pf, psz, phs, hot: Int32Array.from(hot), sr: Int32Array.from(sr) };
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
function placeAnatomy(groups, n, nerves, split, all) {
  const sections = makeSections(groups.map((g) => ({ key: g.key, count: g.ids.length })), nerves);
  const anat = new Float32Array(n * 3), sec = new Int16Array(n).fill(-1), tt = new Float32Array(n).fill(-1), part = new Uint8Array(n);
  const total = groups.reduce((s, g) => s + g.ids.length, 0), budget = all ? total : Math.min(Math.round(400 * Math.sqrt(Math.max(1, total / 400))), Math.round(total * 0.5)); // about half stay in the brain (small vaults too), the rest fill the body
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
        if (p) p = [BRAIN.cx + (p[0] - BRAIN.cx) * 1.3, BRAIN.cy + (p[1] - BRAIN.cy) * 1.3, p[2] * 1.3]; // spread wider, with dark gaps between notes
        anat.set(p || [BRAIN.cx + s.dir[0] * BRAIN.rx * 0.8, BRAIN.cy + s.dir[1] * BRAIN.ry * 0.8, s.dir[2] * BRAIN.rz * 0.8], id * 3);
        return;
      }
      const j = k - cap;
      if (j < onSpine) {
        // A tube around the spine: golden-angle spacing across the vertebra's width (equal area), a little jitter along its length.
        const step = (s.t1 - s.t0) / onSpine, t = s.t0 + step * (j + 0.5), [x, y, z] = spineAt(t), R = 0.85 * spineR(t), a = j * GOLD, rad = R * Math.sqrt((j * 0.618) % 1);
        anat.set([x + Math.cos(a) * rad, y + (r() - 0.5) * step * (SPINE_TOP - SPINE_BOTTOM) * 0.8, z + Math.sin(a) * rad], id * 3); tt[id] = t; part[id] = 1;
        return;
      }
      const q = j - onSpine, nv = s.nerves[q % s.nerves.length], p = nervePoint(nv, Math.min(0.98, 0.12 + (0.86 * (Math.floor(q / s.nerves.length) + 0.5 + (r() - 0.5) * 0.8)) / per));
      anat.set([p[0] + gauss(r) * 0.03, p[1] + gauss(r) * 0.03, p[2] + gauss(r) * 0.03], id * 3); tt[id] = nv.t; part[id] = 2; // notes hug their strand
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
  const sideHead = el('div', 'bm-side-head', side);
  const mark = el('div', 'bm-mark', sideHead);
  const colBtn = btn(sideHead, '', () => toggleSide(), 'bm-icon bm-collapse');
  colBtn.replaceChildren(icon('sidebar'));
  mark.setAttribute('aria-label', 'second brain');
  const searchWrap = el('div', 'bm-search', side);
  const search = el('input', null, searchWrap); search.placeholder = 'Ask or search'; search.setAttribute('aria-label', 'Search notes');
  el('kbd', null, searchWrap, '⌘K');
  const results = el('div', 'bm-results', searchWrap);
  const nav = el('nav', 'bm-nav', side);
  const folders = el('div', 'bm-folders', side);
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
  const crumb = el('div', 'bm-crumb', main);
  const stats = el('div', 'bm-stats', main);
  const dispBtn = btn(main, 'Disperse', () => { if (dispGoal) { hold = false; setGoal(0); lastInput = performance.now(); } else { hold = true; setGoal(1); } wake(); }, 'bm-disperse');
  dispBtn.title = 'Scatter the brain into a cloud (it reforms when you move)';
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
  const iconBtn = (name, label, onClick, cls) => {
    const b = btn(tools, '', onClick, 'bm-icon ' + (cls || ''));
    b.setAttribute('aria-label', label); b.title = label;
    b.replaceChildren(icon(name));
    return b;
  };
  iconBtn('minus', 'Zoom out', () => { zoomT = Math.max(0.3, zoomT / 1.3); wake(); });
  iconBtn('plus', 'Zoom in', () => { zoomT = Math.min(25, zoomT * 1.3); wake(); });
  iconBtn('reset', 'Reset view (0)', () => resetView());
  const mapBtn = iconBtn('map', 'Brain map', () => (mapOpen ? closeMap() : openMap()));
  iconBtn('sliders', 'View settings', () => toggleView(), 'bm-view-btn');
  const rec = btn(tools, '', () => toggleRecord(), 'bm-rec');
  el('i', 'bm-rec-dot', rec);
  const recText = el('span', null, rec, 'Record');

  // State
  const body = buildBody(), D = body.pts.length / 5, dproj = new Float32Array(D * 3);
  // Body dots are counting-sorted each frame into (colour, brightness) buckets in preallocated arrays.
  let dCnt = new Int32Array(1);
  const dBk = new Uint16Array(D), dOrd = new Int32Array(D), dmix = new Float32Array(D * 5), bcloud = new Float32Array(D * 3);
  let dustCol = [], lineRgb = [255, 255, 255], hubSty = [], hubN = new Uint8Array(0), hubL = new Float32Array(0), bodyLinks = [];
  let ncols = [], nci = new Uint16Array(0), nBk = new Int32Array(0), nOrd = new Int32Array(0), nCnt = new Int32Array(1); // note buckets (colour x brightness), reused every frame
  // Idle dispersion: after ~15 s without input the same dots drift apart into a floating cloud (disp 0 formed .. 1 cloud); input reforms them.
  let disp = 0, dispGoal = 0, hold = false, lastInput = performance.now(), shown = true, dState = 'formed', lastDraw = 0, realMoveLast = true, interact = true, rehover = false, lastCX = 0, lastCY = 0, nextHs = 0, nextPulse = 0, statT = 0, hsI = 0, hsHist = [];
  const nStr = body.sr.length / 2, NSP = 150, spS = new Int16Array(NSP), spU = new Float32Array(NSP), spV = new Float32Array(NSP), BG = 300, bgx = new Float32Array(BG), bgy = new Float32Array(BG), bgv = new Float32Array(BG);
  const hsSlots = [0, 1, 2].map(() => ({ t0: -1e9, idx: 0, green: false, nb: new Int32Array(48), nbc: 0 })), pulse = { s: -1, t0: 0 };
  let nf = new Float32Array(0), nb = nf, nph = nf, ncloud = nf, nmix = nf;
  { const r = rng(11); for (let k = 0; k < D; k++) { bcloud[k * 3] = gauss(r) * 0.5; bcloud[k * 3 + 1] = 0.3 + gauss(r) * 0.75; bcloud[k * 3 + 2] = gauss(r) * 0.4; }
    for (let i = 0; i < NSP; i++) { spS[i] = Math.floor(r() * nStr); spU[i] = r(); spV[i] = 0.15 + 0.3 * r(); }
    for (let i = 0; i < BG; i++) { bgx[i] = r(); bgy[i] = r(); bgv[i] = 0.004 + 0.012 * r(); } }
  let notes = [], links = [], adj = [], degree = null, fields = [], F = {}, n = 0;
  let anat = null, lay = null, cur = null, vis = null, colour = [], sizes = null, proj = null;
  let legend = [], labels = [], rects = [], segs = [], spokesOn = false, ans = null, hits = [];
  let sel = null, selName = '', focus = -1, lit = [], hover = -1, hoverHit = null, hoverSec = -1;
  let pitch = -0.25, angle = 0.9, angleT = null, zoom = 1, zoomT = 1, pan = [0, CY], panT = [0, CY], follow = null, flown = null;
  let drag = null, overlay = '', demo = false, stale = 0;
  // Universe mode: per-note twinkle phase and glow sprite, cloud centres; fz is the folder being focused (null = whole universe).
  let lodIn = false, hubs = new Int32Array(0), hoverCloud = -1, uni = { phase: new Float32Array(0), spr: [], cent: [], cols: [], ci: null, b: null, ord: null, cnt: null, t: 0, depth: null, cl: null, cc: null, sf: null, sfKey: '' }, fz = null, recorder = null, recTimer = 0, recT0 = 0;
  const sprites = new Map(), chat = [];
  let asking = false;
  let raf = 0, last = performance.now(), dpr = 1, walkStep = -1, detailOf = null;
  // Anatomy sections, per-dust-point section, section colours, the hit-test grid and caches.
  let A = null, dustSec = new Int16Array(D), secRgb = [], secCol = [], secCount = [], grid = null, gridDirty = true, settled = false;
  let labelCache = null, linkKeep = null, colourFn = () => '', cache = {}, legendRamp = false;
  function wake() { settled = false; interact = true; if (!raf) raf = requestAnimationFrame(frame); startMini(); }
  function setGoal(g) { dispGoal = g; dispBtn.textContent = g ? 'Reform' : 'Disperse'; }
  const navState = { scope: 'everything', query: '', sort: 'newest', limit: 150, collapsed: false, open: new Set() };
  const snippets = new Map();

  const tableOn = () => overlay === 'table';
  // Anatomy (0) to layout (1): the Table builder has its own value so it never moves the brain view's.
  const isUni = () => S.mode === 'universe' && !tableOn();
  // Brain mode opens zoomed in on the head; zooming out past a threshold swaps every note to the full-body layout (the dots ease across).
  const homeZ = () => (isUni() || tableOn() ? 1 : 3.2), homeP = () => (isUni() || tableOn() ? CY : BRAIN.cy);
  const morph = () => (tableOn() ? S.table.morph : isUni() ? 1 : S.morph);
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
    hubs = Int32Array.from([...Array(n).keys()].sort((a, b) => degree[b] - degree[a]).slice(0, 3).filter((i) => degree[i] >= 8)); // the top 3 notes by links, at least 8
    hubN = Uint8Array.from(hubs, (h) => 12 + Math.min(12, degree[h] - 8)); hubL = Float32Array.from(hubs, (h) => (8 + 4 * Math.sqrt(degree[h])) * 0.6);
    fields = buildFields(notes); F = Object.fromEntries(fields.map((f) => [f.key, f]));
    { const r = rng(13); nf = new Float32Array(n); nb = new Float32Array(n); nph = new Float32Array(n); ncloud = new Float32Array(n * 3); nmix = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { nf[i] = 0.6 + r(); nb[i] = 0.4 + 0.6 * r(); nph[i] = r() * 6.283; ncloud[i * 3] = gauss(r) * 0.5; ncloud[i * 3 + 1] = 0.3 + gauss(r) * 0.75; ncloud[i * 3 + 2] = gauss(r) * 0.4; } } // a stable size, brightness and drift phase per note
    cur = null; sel = null; focus = -1; lit = []; stale = 0; cache = {}; flown = null; follow = null; fz = null; renderCrumb();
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
      A.flare = groups.length ? groups[0].ids[0] : -1; // the biggest folder's most-linked note
      A.head = placeAnatomy(groups, n, body.nerves, S.split, true).anat; // zoomed-in layout: every note inside the brain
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
    } else if (isUni()) placeUniverse(ids, kA);
    else if (S.layout === 'graph') {
      // The force graph is the slow step (~0.5 s at 10k notes): reuse it until its inputs change.
      const gkey = S.groupBy + '|' + S.split + '|' + ids.length + '|' + ids[0] + '|' + ids[ids.length - 1] + '|' + links.length;
      if (cache.graphKey === gkey) lay = cache.graph.slice();
      else { forceGraph(lay, ids, notes, links, vis, kA, S.split); cache.graphKey = gkey; cache.graph = lay.slice(); }
    } else {
      ({ labels, segs } = runForm(S.layout, ids, notes, kA, null, { out: lay, aOrder: 'count', split: S.split, flat: false, newest: S.order === 'newest' }));
      spokesOn = S.layout === 'clusters';
    }
    if (!cur || cur.length !== n * 3) cur = (lodIn ? A.head : anat).slice();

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
    if (isUni()) {
      uni.spr = colour.map((c) => glowSprite(c));
      for (const c of uni.cent) c.haze = glowSprite(colour[c.first], true);
      uni.cols = [...new Set(colour)]; uni.ci = Uint8Array.from(colour, (c) => uni.cols.indexOf(c)); uni.t = 0; uni.b = new Uint16Array(n); uni.ord = new Int32Array(n); uni.cnt = new Int32Array(uni.cols.length * 8 + 1);
      if (fz) for (let i = 0; i < n; i++) if (!fz.mask[i]) vis[i] = 0;
    }
    sizes = new Float32Array(n);
    const sm = tableOn() ? t.size : 'links';
    for (let i = 0; i < n; i++) sizes[i] = (sm === 'length' ? Math.min(4, 0.8 + Math.sqrt(notes[i].words) / 14) : sm === 'entries' ? 1.3 : Math.min(5, 1 + Math.sqrt(degree[i]) * 0.45)) * nf[i];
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
    // Body dots take the colour of the folder whose spine band they belong to, in four brightness levels.
    dustCol = []; // per section, then its rung colour (30% toward gold-white); four brightness levels, never fainter than 0.45
    for (const c of secCol) for (const m of [c, c.map((v, k) => Math.round(v * 0.7 + [255, 225, 160][k] * 0.3))]) dustCol.push([0.45, 0.6, 0.78, 0.95].map((al) => `rgba(${m.join(',')},${al})`));
    dCnt = new Int32Array(secCol.length * 8 + 1);
    lineRgb = rgb(p[0]);
    { const idx = new Map(); ncols = []; nci = new Uint16Array(n); for (let i = 0; i < n; i++) { let k = idx.get(colour[i]); if (k === undefined) { k = ncols.length; idx.set(colour[i], k); ncols.push(colour[i]); } nci[i] = k; }
      nBk = new Int32Array(n); nOrd = new Int32Array(n); nCnt = new Int32Array(ncols.length * 6 + 1); }
    // Fibres: every link between two notes placed in the body (spine or torso), grouped by the colour of its first note; an even sample of at most 3000.
    { const by = new Map(), want = []; for (let li = 0; li < links.length; li++) if (A.part[links[li][0]] && A.part[links[li][1]]) want.push(li);
      const stride = Math.max(1, Math.ceil(want.length / 1800));
      for (let q = 0; q < want.length; q += stride) { const li = want[q], c = colour[links[li][0]]; let a = by.get(c); if (!a) by.set(c, (a = [])); a.push(li); }
      bodyLinks = [...by].map(([c, idx]) => ({ style: `rgba(${rgb(c).join(',')},0.07)`, idx: Int32Array.from(idx) })); }
    hubSty = Array.from(hubs, (h) => [`rgba(${rgb(colour[h]).join(',')},0.28)`, `rgba(${rgb(colour[h]).join(',')},0.55)`]); // rays in the folder's colour, fading towards the tip
    if (mapOpen) closeMap(false); // its regions may have changed
    proj = new Float32Array(n * 3);
    labelCache = null; gridDirty = true;
    applyAccent();
    renderLegend();
    renderBanner();
    renderLogo();
    renderFolders();
    wake();
  }

  // ----- universe: each top-level group is a soft gaussian cloud, clouds sit on a flattened golden-angle spiral -----
  // A star sprite (bright core, soft glow), or with haze=true a large soft nebula blob tinted by the colour.
  function glowSprite(hex, haze) {
    const key = (haze ? 'h' : '') + hex;
    let c = sprites.get(key);
    if (!c) {
      c = el('canvas'); c.width = c.height = haze ? 64 : 32;
      const h = c.width / 2, g = c.getContext('2d'), gr = g.createRadialGradient(h, h, 0, h, h, h);
      if (haze) { for (const [o, k] of [[0, 0.6], [0.2, 0.38], [0.45, 0.14], [0.7, 0.04], [1, 0]]) gr.addColorStop(o, rgba(hex, k)); }
      else { gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.15, rgba(hex, 0.85)); gr.addColorStop(0.45, rgba(hex, 0.22)); gr.addColorStop(1, rgba(hex, 0)); }
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.width); sprites.set(key, c);
    }
    return c;
  }
  // Faint static stars, drawn once per canvas size.
  function starfield(W, H) {
    const key = W + 'x' + H;
    if (uni.sfKey !== key) {
      const c = uni.sf || (uni.sf = el('canvas')), r = rng(11);
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      for (let i = 0, N = (W * H) / 3500; i < N; i++) {
        g.fillStyle = `rgba(${r() < 0.3 ? '190,210,255' : '255,255,255'},${(0.06 + 0.3 * r() * r()).toFixed(2)})`;
        const z = (r() < 0.05 ? 1.7 : 1) * dpr; g.fillRect(r() * W, r() * H, z, z);
      }
      uni.sfKey = key;
    }
    return uni.sf;
  }
  function placeUniverse(ids) {
    const r = rng(7);
    if (uni.phase.length !== n) { uni.phase = new Float32Array(n); uni.depth = new Float32Array(n); for (let i = 0; i < n; i++) { uni.phase[i] = r() * 6.283; uni.depth[i] = 0.55 + 0.45 * r(); } }
    uni.cent = [];
    if (fz) {
      // Folder focus: a force graph of this folder's own links, shrunk to fit the view and flattened.
      forceGraph(lay, fz.ids, notes, links, fz.mask, () => fz.key, false);
      for (const i of fz.ids) { lay[i * 3] *= 0.65; lay[i * 3 + 1] = CY + (lay[i * 3 + 1] - CY) * 0.65; lay[i * 3 + 2] *= 0.65; }
      return;
    }
    const G = A.sections.length, cnt = new Float32Array(G);
    for (const i of ids) cnt[A.sec[i]]++;
    const order = [...Array(G).keys()].filter((k) => cnt[k]).sort((a, b) => cnt[b] - cnt[a]), m = order.length, mx = cnt[order[0]] || 1, byGroup = [];
    uni.cent = order.map((k, j) => {
      const rr = Math.sqrt(j / Math.max(1, m - 0.5)), th = j * 2.39996, sig = (0.26 * Math.sqrt(cnt[k] / mx)) / Math.sqrt(1 + m / 8);
      return (byGroup[k] = { j, first: -1, w: (0.02 + 0.03 * ((j * 7) % 5) / 4) * (j % 2 ? 1 : -1), p: j * 1.7, key: A.sections[k].key, x: 1.3 * rr * Math.cos(th), y: CY + 0.68 * rr * Math.sin(th), z: 0.12 * rr * Math.sin(th * 1.7), sx: sig, sy: sig, count: cnt[k] });
    });
    if (!uni.cl || uni.cl.length !== n) uni.cl = new Int16Array(n);
    uni.cl.fill(-1); uni.cc = new Float32Array(m * 6);
    for (const i of ids) { const c = byGroup[A.sec[i]]; if (c.first < 0) c.first = i; uni.cl[i] = c.j; lay[i * 3] = c.x + gauss(r) * c.sx; lay[i * 3 + 1] = c.y + gauss(r) * c.sy; lay[i * 3 + 2] = c.z + gauss(r) * c.sx * 0.45; }
  }
  // The cloud under a screen point (within about 1.6 sigma), or -1.
  function cloudAt(mx, my) {
    let best = -1, bd = 2.5; // squared distance in sigmas, measured from the drifted screen centre drawn this frame
    uni.cent.forEach((c, k) => { const o = k * 6, sg = c.sx * scale, sh = sg * (0.45 + 0.55 * Math.abs(cosA)), d = ((mx - uni.cc[o + 2]) / sh) ** 2 + ((my - uni.cc[o + 3]) / (sg * (0.45 + 0.55 * Math.abs(cosP)))) ** 2; if (d < bd) { bd = d; best = k; } });
    return best;
  }
  function setMode(v) {
    angleT = v === 'universe' ? 0 : null;
    S.mode = v; fz = null; flown = null; follow = null; focus = -1; lit = []; zoomT = homeZ(); panT = [0, homeP()]; lodIn = v !== 'universe'; settled = false; pitch = v === 'universe' ? 0 : -0.25; if (v !== 'universe') angleT = 0.9;
    renderCrumb(); renderSide();
  }
  function renderCrumb() {
    clear(crumb); crumb.classList.toggle('is-open', !!fz && isUni());
    if (!fz) return;
    const back = btn(crumb, '← Whole universe', () => backOut(), 'bm-crumb-back'); back.setAttribute('aria-label', 'Back to the whole universe');
    el('i', 'bm-dot', crumb).style.background = fz.color;
    el('span', null, crumb, show(fz.key.split('/').pop()));
    el('span', 'bm-count', crumb, `${fz.ids.length} ${fz.ids.length === 1 ? 'note' : 'notes'}`);
  }
  function enterFocus(key, ids) {
    const mask = new Uint8Array(n); for (const i of ids) mask[i] = 1;
    fz = { key, ids, mask, color: colour[ids[0]] || accent(), top: ids.slice().sort((a, b) => degree[b] - degree[a]).slice(0, 400) };
    zoomT = 1; panT = [0, CY]; follow = null; focus = -1; lit = []; detail.classList.remove('is-open'); detailOf = null;
    relayout(); renderCrumb();
    announce(`Opened ${show(key)}, ${ids.length} notes`);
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
  let cosA = 1, sinA = 0, cosP = 1, sinP = 0, cosR = 1, sinR = 0, sBase = 1, scale = 1, cx = 0, cyS = 0, areaL = 0, areaW = 1;
  // For the few labels and boxes; the per-dot loops below inline the same maths into typed arrays.
  function project(x, y, z) {
    // Yaw about the vertical axis, then pitch about the horizontal one (about the camera's target), then perspective.
    const xr = x * cosA + z * sinA, zr = -x * sinA + z * cosA, yr = y - pan[1], yp = yr * cosP - zr * sinP, zp = yr * sinP + zr * cosP, persp = 3 / (3 - zr); // perspective from the yaw depth only, so a pitch tilt never magnifies the lower body
    const sx = (xr - pan[0]) * scale * persp, sy = -yp * scale * persp; // then a screen-space roll about the view centre (brain mode only)
    return [cx + sx * cosR - sy * sinR, cyS + sx * sinR + sy * cosR, Math.min(1, Math.max(0.25, 0.6 + zp * 0.6))];
  }
  function projectInto(src, stride, count, out) {
    const p0 = pan[0], p1 = pan[1];
    for (let i = 0, s = 0, o = 0; i < count; i++, s += stride, o += 3) {
      const x = src[s], z = src[s + 2], xr = x * cosA + z * sinA, zr = -x * sinA + z * cosA, yr = src[s + 1] - p1, yp = yr * cosP - zr * sinP, zp = yr * sinP + zr * cosP, k = (3 / (3 - zr)) * scale, d = 0.6 + zp * 0.6;
      const sx = (xr - p0) * k, sy = -yp * k;
      out[o] = cx + sx * cosR - sy * sinR; out[o + 1] = cyS + sx * sinR + sy * cosR; out[o + 2] = d < 0.25 ? 0.25 : d > 1 ? 1 : d;
    }
  }
  function flatNow() { return tableOn() && (S.table.dim === '2d' || FLAT.has(S.table.form)) && morph() > 0.5; }

  // Small readout in the corner: nodes, connections, activity and the dispersion state.
  function updateStats(now) {
    while (hsHist.length && hsHist[0] < now - 60000) hsHist.shift();
    stats.textContent = `nodes ${n.toLocaleString()}\nlinks ${links.length.toLocaleString()}\nactivity ${hsHist.length} flashes/min\nstate ${dState}`;
  }
  // Ambient activity on the body dots: hotspots that flash and fade, a pulse down a strand, and travelling sparks. Capped: 3 hotspots of at most 48 dots, 150 sparks.
  function drawActivity(now, dt) {
    ctx.globalCompositeOperation = 'lighter';
    const bp = body.pts, sr = body.sr, w1 = 2 * dpr;
    if (now > nextHs) { // a random junction or brain point lights up, its neighbours within a small radius brighten
      nextHs = now + 1000 + Math.random() * 2000;
      const sl = hsSlots[hsI++ % 3], c = body.hot[Math.floor(Math.random() * body.hot.length)];
      sl.t0 = now; sl.idx = c; sl.green = Math.random() < 0.15; sl.nbc = 0; hsHist.push(now);
      for (let k = 0; k < D && sl.nbc < 48; k++) { const dx = bp[k * 5] - bp[c * 5], dy = bp[k * 5 + 1] - bp[c * 5 + 1], dz = bp[k * 5 + 2] - bp[c * 5 + 2]; if (dx * dx + dy * dy + dz * dz < 0.0036) sl.nb[sl.nbc++] = k; }
    }
    for (const sl of hsSlots) {
      const f = 1 - (now - sl.t0) / 1500;
      if (f <= 0) continue;
      ctx.fillStyle = sl.green ? `rgba(120,255,170,${0.85 * f})` : `rgba(255,175,215,${0.85 * f})`; ctx.beginPath();
      for (let q = 0; q < sl.nbc; q++) { const k = sl.nb[q]; ctx.rect(dproj[k * 3] - w1 / 2, dproj[k * 3 + 1] - w1 / 2, w1, w1); }
      ctx.fill();
      const rr = 18 * dpr * (1.2 - 0.4 * f); ctx.globalAlpha = 0.7 * f; ctx.drawImage(glowSprite(sl.green ? '#6bff9e' : '#ff8cc8'), dproj[sl.idx * 3] - rr, dproj[sl.idx * 3 + 1] - rr, rr * 2, rr * 2); ctx.globalAlpha = 1;
    }
    if (now > nextPulse) { pulse.s = Math.floor(Math.random() * nStr); pulse.t0 = now; nextPulse = now + 3000 + Math.random() * 3000; }
    const u = (now - pulse.t0) / 1400;
    if (pulse.s >= 0 && u < 1) { // a pulse runs down one strand from the spine outwards, lighting its dots in sequence
      const st = sr[pulse.s * 2], K = sr[pulse.s * 2 + 1], head = u * K;
      ctx.fillStyle = 'rgba(255,215,235,0.8)'; ctx.beginPath();
      for (let j = Math.max(0, Math.floor(head) - 8); j <= head && j < K; j++) { const k = st + j; ctx.rect(dproj[k * 3] - w1 / 2, dproj[k * 3 + 1] - w1 / 2, w1, w1); }
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,205,230,0.75)'; ctx.beginPath(); // sparks travelling along strands
    for (let i = 0; i < NSP; i++) {
      spU[i] += spV[i] * dt;
      if (spU[i] >= 1) { spU[i] = 0; spS[i] = Math.floor(Math.random() * nStr); spV[i] = 0.15 + 0.3 * Math.random(); }
      const k = sr[spS[i] * 2] + Math.floor(spU[i] * sr[spS[i] * 2 + 1]);
      ctx.rect(dproj[k * 3] - dpr * 0.6, dproj[k * 3 + 1] - dpr * 0.6, dpr * 1.2, dpr * 1.2);
    }
    ctx.fill();
  }
  // Draws one frame and asks for another only while something is moving (turning, easing, flying, dragging).
  function frame(now) {
    raf = 0;
    const force = interact; interact = false; // input, resize and wake() always get a frame: neither the cap nor the hidden check may swallow them
    if (!force && (document.hidden || !shown)) return; // nothing is drawn while the view is hidden; the observers wake it again
    if (!force && !realMoveLast && !drag && now - lastDraw < 30) { raf = requestAnimationFrame(frame); return; } // ambient motion alone is capped at about 30 fps
    const dt = Math.min(0.1, (now - last) / 1000); last = now; lastDraw = now;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let moving = false;
    const U = isUni(), brainLook = !U && !tableOn() && !ans, tt = now / 1000, wasDisp = disp;
    if (dispBtn.hidden !== (!brainLook || reduce)) dispBtn.hidden = !brainLook || reduce; // brain mode only, and live with reduced motion
    if (stats.hidden !== !brainLook) stats.hidden = !brainLook;
    if (brainLook && !reduce) {
      // Idle dispersal (one time base: performance.now, like lastInput) never happens with an overlay open, a focus, a fly-to, a recording or a drag.
      if (!hold && !dispGoal && performance.now() - lastInput > 15000 && !overlay && focus < 0 && !flown && !follow && !recorder && !drag) setGoal(1);
      disp = Math.max(0, Math.min(1, disp + (dispGoal ? dt / 4 : -dt / 1.2)));
      dState = dispGoal ? (disp >= 1 ? 'cloud' : 'dispersing') : (disp <= 0 ? 'formed' : 'reforming');
      if (disp > 0 && disp < 1) moving = true;
      if (wasDisp > 0 && disp === 0) rehover = true;
    } else { disp = 0; hold = false; if (dispGoal) setGoal(0); dState = 'formed'; }
    const ease = disp * disp * (3 - 2 * disp);
    if (flatNow()) { if (Math.abs(angle) > 1e-4) { angle *= 0.85; moving = true; } }
    else if (angleT != null) {
      const d = Math.atan2(Math.sin(angleT - angle), Math.cos(angleT - angle));
      angle += d * 0.12; moving = true;
      if (Math.abs(d) < 1e-3) angleT = null;
    } else if (S.turning && !U && !drag && !reduce && !flown) { angle += dt * 0.25 * S.speed / 100; moving = true; }
    if (Math.abs(zoomT - zoom) > zoomT * 1e-4) { zoom += (zoomT - zoom) * 0.15; moving = true; } else zoom = zoomT;
    const m = morph();
    // Ease every dot toward its blend of anatomy and layout, so changes stream across; skipped once settled.
    // Level of detail: zoomed in, notes sit in the brain; zoomed out (or flying to a folder) they take the body layout.
    const want = U || flown || tableOn() ? false : zoomT > 2.2 ? true : zoomT < 1.6 ? false : lodIn;
    if (want !== lodIn) { lodIn = want; settled = false; }
    if (!settled) {
      const tg = lodIn && A.head ? A.head : anat;
      let most = 0;
      for (let k = 0; k < n * 3; k++) { const d = (tg[k] * (1 - m) + lay[k] * m - cur[k]) * 0.12; cur[k] += d; if (d > most) most = d; else if (-d > most) most = -d; }
      if (most < 0.0005) settled = true; else moving = true;
      labelCache = null;
    }
    cosA = Math.cos(angle); sinA = Math.sin(angle);
    const pp = flatNow() || ans ? 0 : pitch; cosP = Math.cos(pp); sinP = Math.sin(pp);
    const rl = !U && !tableOn() && !ans ? ROLL : 0; cosR = Math.cos(rl); sinR = Math.sin(rl); // the figure leans diagonally in brain mode
    const Wp = canvas.width, Hp = canvas.height;
    // Centre the drawing in the space the open panels leave free.
    const left = overlay && !overlayEl.classList.contains('is-collapsed') ? (overlayEl.offsetWidth + 24) * dpr : 0;
    const right = detail.classList.contains('is-open') ? (detail.offsetWidth + 24) * dpr : viewPanel.classList.contains('is-open') ? (viewPanel.offsetWidth + 24) * dpr : 0;
    const free = Math.max(Wp * 0.3, Wp - left - right);
    scale = (U ? Math.min(free / 4.2, Hp / 2.4) : Math.min(free / 1.9, Hp / 4.5)) * zoom; cx = left + free / 2; cyS = Hp / 2; areaL = left; areaW = free;
    if (brainLook && !reduce) scale *= 1 + 0.015 * Math.sin(tt * 0.94); // gentle breathing, about 0.15 Hz
    sBase = scale / (zoom || 1);
    if (follow) { const f = follow(); panT[0] = f[0] * cosA + f[2] * sinA; panT[1] = f[1]; }
    for (let k = 0; k < 2; k++) { const d = panT[k] - pan[k]; if (Math.abs(d) > 1e-4) { pan[k] += d * 0.12; moving = true; } else pan[k] = panT[k]; }

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = THEMES[S.theme] || '#000'; ctx.fillRect(0, 0, Wp, Hp);
    if (U) ctx.drawImage(starfield(Wp, Hp), 0, 0);
    else if (brainLook) { // faint dust drifting across the canvas
      ctx.fillStyle = 'rgba(255,225,205,0.14)'; ctx.beginPath();
      for (let i = 0; i < BG; i++) { if (!reduce) { bgy[i] -= bgv[i] * dt; if (bgy[i] < 0) bgy[i] += 1; } ctx.rect(bgx[i] * Wp + (reduce ? 0 : Math.sin(tt * 0.2 + i) * 4 * dpr), bgy[i] * Hp, dpr, dpr); }
      ctx.fill();
    }
    hits.length = 0; gridDirty = true;
    if (ans) { drawAnswer(Wp, Hp); if (moving || drag) raf = requestAnimationFrame(frame); return; }
    ctx.globalCompositeOperation = 'lighter';
    const line = lineRgb;

    // Body dust, tinted by section and batched into 4 brightness levels per section.
    const outline = (S.outline / 100) * (1 - m), dot = 1.1 * dpr * S.pointSize / 100 * Math.pow(zoom, 0.35);
    if (!U) {
      let src = body.pts;
      if (disp > 0) { const bp = body.pts, cy0 = pan[1] - 0.3; for (let k = 0; k < D; k++) { const o = k * 5, q = k * 3; dmix[o] = bp[o] + (bcloud[q] - bp[o]) * ease; dmix[o + 1] = bp[o + 1] + (bcloud[q + 1] + cy0 - bp[o + 1]) * ease; dmix[o + 2] = bp[o + 2] + (bcloud[q + 2] - bp[o + 2]) * ease; } src = dmix; } // the cloud floats where the camera is looking
      projectInto(src, 5, D, dproj);
    }
    if (outline > 0.01 && secRgb.length) {
      // Body: dim, sharp round dots; nearer points are a little bigger and brighter, so rotation reads as 3D. Plain alpha, not additive.
      // Points are counting-sorted into (section, depth/brightness level) buckets in preallocated arrays: one fill per bucket.
      ctx.globalCompositeOperation = 'source-over';
      const thin = n > 5000, cnt = dCnt, ord = dOrd, bk = dBk, dsz = 1.0 * dpr * Math.pow(zoom, 0.3) * S.pointSize / 100, B = secCol.length * 8, rg = body.rung, pf = body.pf, psz = body.psz, phs = body.phs, drift = reduce ? 0 : 0.8 * dpr;
      cnt.fill(0);
      for (let k = 0; k < D; k++) {
        if (thin && k % 5 >= 2) { dproj[k * 3 + 2] = -1; bk[k] = 65535; continue; } // above 5k notes the notes draw the body, so keep 40% of the dust
        if (drift) { dproj[k * 3] += drift * Math.sin(tt * 0.7 + phs[k]); dproj[k * 3 + 1] += drift * Math.cos(tt * 0.6 + phs[k]); } // a tiny wobble with its own phase
        if (dproj[k * 3] < -8 || dproj[k * 3] > Wp + 8 || dproj[k * 3 + 1] < -8 || dproj[k * 3 + 1] > Hp + 8) { bk[k] = 65535; continue; } // off-screen: not drawn
        const dd = dproj[k * 3 + 2], a = Math.min(1, body.pts[k * 5 + 3] * pf[k] * dd * (0.4 + 0.6 * dd) * 1.5 * outline * (dustSec[k] === hoverSec ? 1.7 : 1)); // further is dimmer
        if (a > 0.02) { bk[k] = (dustSec[k] * 2 + rg[k]) * 4 + Math.min(3, Math.floor(a * 4)); cnt[bk[k] + 1]++; } else bk[k] = 65535;
      }
      for (let b = 0; b < B; b++) cnt[b + 1] += cnt[b];
      for (let k = 0; k < D; k++) if (bk[k] !== 65535) ord[cnt[bk[k]]++] = k; // afterwards cnt[b] is the end of bucket b
      for (let b = 0, from = 0; b < B; b++) {
        const to = cnt[b]; if (to === from) continue;
        ctx.fillStyle = dustCol[b >> 2][b & 3]; ctx.beginPath();
        for (let q = from; q < to; q++) { const k = ord[q], w = dsz * psz[k]; ctx.rect(dproj[k * 3] - w / 2, dproj[k * 3 + 1] - w / 2, w, w); }
        ctx.fill();
        from = to;
      }
      ctx.globalCompositeOperation = 'lighter'; // links, rays and the flare are additive
    }
    if (disp > 0) { const cy0 = pan[1] - 0.3; for (let k = 0; k < n * 3; k++) nmix[k] = cur[k] + (ncloud[k] + (k % 3 === 1 ? cy0 : 0) - cur[k]) * ease; projectInto(nmix, 3, n, proj); } else projectInto(cur, 3, n, proj);
    if (brainLook && !reduce) { const A = 0.8 * dpr; for (let i = 0; i < n; i++) { proj[i * 3] += A * Math.sin(tt * 0.7 + nph[i]); proj[i * 3 + 1] += A * Math.cos(tt * 0.6 + nph[i]); } }
    if (brainLook && !reduce && outline > 0.01) drawActivity(now, dt);
    if (U && uni.cent.length) {
      // Each cloud drifts a little and turns slowly about its own centre (screen space, preallocated arrays).
      const tm = reduce ? 0 : now / 1000, cc = uni.cc, ncl = uni.cent.length, cl = uni.cl;
      for (let k = 0; k < ncl; k++) {
        const c = uni.cent[k], o = k * 6, xr = c.x * cosA + c.z * sinA, zr = c.z * cosA - c.x * sinA, yr = c.y - pan[1], yp = yr * cosP - zr * sinP, kz = (3 / (3 - zr)) * scale, a = tm * c.w, bx = cx + (xr - pan[0]) * kz, by = cyS - yp * kz;
        cc[o] = bx; cc[o + 1] = by; cc[o + 2] = bx + Math.sin(tm * 0.07 + c.p) * 8 * dpr; cc[o + 3] = by + Math.cos(tm * 0.05 + c.p) * 6 * dpr; cc[o + 4] = Math.cos(a); cc[o + 5] = Math.sin(a);
      }
      for (let i = 0; i < n; i++) {
        const k = cl[i]; if (k < 0) continue;
        const o = k * 6, dx = proj[i * 3] - cc[o], dy = proj[i * 3 + 1] - cc[o + 1];
        proj[i * 3] = cc[o + 2] + dx * cc[o + 4] - dy * cc[o + 5]; proj[i * 3 + 1] = cc[o + 3] + dx * cc[o + 5] + dy * cc[o + 4];
      }
    }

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

    const la = brainLook ? Math.max(0, 1 - disp * 1.3) : 1; // links, fibres and rays fade out as the body disperses
    ctx.globalAlpha = la;
    const showLinks = U ? !!fz : tableOn() ? S.table.links : S.links, lstep = U || tableOn() ? 1 : Math.max(1, Math.ceil(links.length / 6000));
    if (showLinks && S.showNotes && la > 0.02) {
      ctx.lineWidth = 0.6 * dpr;
      ctx.strokeStyle = `rgba(${line[0]},${line[1]},${line[2]},${U ? 0.2 : (n > 3000 ? 0.02 : 0.035) * (lodIn ? 1 : 0.6)})`;
      ctx.beginPath();
      for (let li = 0; li < links.length; li++) {
        const a = links[li][0], b = links[li][1];
        if (!vis[a] || !vis[b]) continue;
        if (linkKeep && !linkKeep[li] && !(sel && (sel[a] || sel[b])) && a !== hover && b !== hover) continue;
        if (lstep > 1 && li % lstep && !(sel && (sel[a] || sel[b])) && a !== hover && b !== hover) continue; // big link counts: draw an even sample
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

    // Fibres: thin coloured lines between body notes run lengthwise along the spine and torso (zoomed out only; the head view has its own rays).
    if (!U && !tableOn() && !lodIn && S.links && S.showNotes && bodyLinks.length && la > 0.02) {
      ctx.lineWidth = 0.9 * dpr;
      for (const g of bodyLinks) {
        ctx.strokeStyle = g.style; ctx.beginPath();
        for (let q = 0; q < g.idx.length; q++) {
          const l = links[g.idx[q]], a = l[0], b = l[1];
          if (vis[a] && vis[b]) { ctx.moveTo(proj[a * 3], proj[a * 3 + 1]); ctx.lineTo(proj[b * 3], proj[b * 3 + 1]); }
        }
        ctx.stroke();
      }
    }
    // Starbursts: each hub (the top 2% of notes by links) draws 12 to 24 short rays in its folder's colour, longer with more links, and a pink-white core.
    if (!U && !tableOn() && S.showNotes && hubs.length && hubSty.length && la > 0.02) {
      const zs = Math.pow(zoom, 0.3) * dpr;
      for (let pass = 0; pass < 2; pass++) {
        ctx.lineWidth = 0.6 * dpr;
        for (let q = 0; q < hubs.length; q++) {
          const h = hubs[q]; if (!vis[h] || (sel && !sel[h])) continue;
          const x0 = proj[h * 3], y0 = proj[h * 3 + 1], nr = hubN[q], L = hubL[q] * zs * (pass ? 0.5 : 1);
          ctx.strokeStyle = hubSty[q][pass]; ctx.beginPath();
          for (let e = 0; e < nr; e++) { const ang = e * 2.39996 + q, len = L * (0.55 + 0.45 * ((e * 0.618) % 1)); ctx.moveTo(x0, y0); ctx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); }
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(255,79,163,0.95)'; ctx.beginPath(); // a pink-magenta centre
      for (let q = 0; q < hubs.length; q++) { const h = hubs[q]; if (vis[h]) ctx.rect(proj[h * 3] - dpr * 1.3, proj[h * 3 + 1] - dpr * 1.3, dpr * 2.6, dpr * 2.6); }
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    // Notes are batched by colour and brightness; small vaults also get a soft glow. Dots grow a little with zoom.
    const glow = n <= 2500, ps = dpr * S.pointSize / 100 * Math.pow(zoom, 0.35) * (U ? 1 : 0.55);
    ctx.globalCompositeOperation = U ? 'lighter' : 'source-over';
    if (U) {
      // Additive glow sprites with a gentle twinkle from each note's own phase; no per-frame allocation.
      const tt = now / 1000, spr = uni.spr, ph = uni.phase, dep = uni.depth;
      if (!fz) for (let k = 0; k < uni.cent.length; k++) {
        const c = uni.cent[k], o = k * 6, rx = c.sx * scale * 3.2 * (0.45 + 0.55 * Math.abs(cosA)), ry = c.sx * scale * 3.2 * (0.45 + 0.55 * Math.abs(cosP));
        ctx.globalAlpha = 0.11 + 0.03 * Math.sin(tt * 0.3 + c.p); ctx.drawImage(c.haze, uni.cc[o + 2] - rx, uni.cc[o + 3] - ry, rx * 2, ry * 2);
      }
      if (n <= 4000) {
        for (let i = 0; i < n; i++) {
          if (!vis[i]) continue;
          const f = Math.sin(tt * 1.4 + ph[i]), s = sizes[i] * ps * (3.4 + 0.6 * f) * (0.6 + 0.4 * dep[i]);
          ctx.globalAlpha = (0.65 + 0.25 * f) * (0.5 + 0.5 * dep[i]) * (sel && !sel[i] ? 0.15 : 1);
          ctx.drawImage(spr[i], proj[i * 3] - s, proj[i * 3 + 1] - s, s * 2, s * 2);
        }
      } else {
        // Big vaults: per-sprite draws are too slow, so stars are batched by colour and one of eight twinkle levels, each with a faint halo.
        // Notes are counting-sorted into those buckets about 15 times a second (twinkle needs no more); drawing reads the buckets.
        const K = uni.cols.length * 8, cnt = uni.cnt, bk = uni.b, ord = uni.ord;
        if (now - uni.t > 66) {
          uni.t = now; cnt.fill(0);
          for (let i = 0; i < n; i++) {
            if (!vis[i]) { bk[i] = 65535; continue; }
            bk[i] = uni.ci[i] * 8 + (sel && !sel[i] ? 0 : Math.floor((0.5 + 0.5 * Math.sin(tt * 1.4 + ph[i])) * dep[i] * 7.99)); cnt[bk[i] + 1]++;
          }
          for (let k = 0; k < K; k++) cnt[k + 1] += cnt[k];
          for (let i = 0; i < n; i++) if (bk[i] !== 65535) ord[cnt[bk[i]]++] = i; // afterwards cnt[k] is the end of bucket k
        }
        const core = 2 * ps, halo = 5 * ps;
        for (let k = 0, from = 0; k < K; k++) {
          const to = cnt[k]; if (to === from) continue;
          ctx.fillStyle = uni.cols[k >> 3];
          for (let pass = 0; pass < 2; pass++) {
            const w = pass ? core : halo, l = k & 7;
            ctx.globalAlpha = pass ? 0.12 + 0.06 * l : 0.015 + 0.01 * l; ctx.beginPath();
            for (let q = from; q < to; q++) { const i = ord[q]; ctx.rect(proj[i * 3] - w / 2, proj[i * 3 + 1] - w / 2, w, w); }
            ctx.fill();
          }
          from = to;
        }
      }
      if (!reduce || recorder) moving = true;
    }
    if (!U) {
      // Notes are counting-sorted into (colour, brightness) buckets in preallocated arrays (off-screen ones skipped): one fill per bucket.
      const K6 = ncols.length * 6, cnt = nCnt, bk = nBk, ord = nOrd;
      cnt.fill(0);
      for (let i = 0; i < n; i++) {
        const x = proj[i * 3], y = proj[i * 3 + 1];
        if (!vis[i] || x < -20 || x > Wp + 20 || y < -20 || y > Hp + 20) { bk[i] = -1; continue; }
        const a = proj[i * 3 + 2] * (0.5 + 0.5 * nb[i]) * (sel && !sel[i] ? 0.12 : 1);
        bk[i] = nci[i] * 6 + Math.min(5, Math.floor(a * 6)); cnt[bk[i] + 1]++;
      }
      for (let b = 0; b < K6; b++) cnt[b + 1] += cnt[b];
      for (let i = 0; i < n; i++) if (bk[i] >= 0) ord[cnt[bk[i]]++] = i; // afterwards cnt[b] is the end of bucket b
      for (let b = 0, from = 0; b < K6; b++) {
        const to = cnt[b]; if (to === from) continue;
        const ga = (((b % 6) + 0.5) / 6) * 0.85;
        ctx.fillStyle = ncols[(b / 6) | 0];
        if (glow) {
          ctx.globalAlpha = 0.08 * ga; ctx.beginPath();
          for (let q = from; q < to; q++) { const i = ord[q], s = sizes[i] * ps * 2.2; ctx.moveTo(proj[i * 3] + s, proj[i * 3 + 1]); ctx.arc(proj[i * 3], proj[i * 3 + 1], s, 0, Math.PI * 2); }
          ctx.fill();
        }
        ctx.globalAlpha = ga; ctx.beginPath();
        for (let q = from; q < to; q++) {
          const i = ord[q], s = sizes[i] * ps;
          if (glow) { ctx.moveTo(proj[i * 3] + s, proj[i * 3 + 1]); ctx.arc(proj[i * 3], proj[i * 3 + 1], s, 0, Math.PI * 2); }
          else ctx.rect(proj[i * 3] - s / 2, proj[i * 3 + 1] - s / 2, s, s);
        }
        ctx.fill();
        from = to;
      }
    }
    // Hovered and focused notes drawn on top, larger.
    for (let h = 0; h < 2; h++) {
      const i = h ? focus : hover;
      if (i < 0 || !vis[i]) continue;
      ctx.globalAlpha = 1; ctx.fillStyle = colour[i]; ctx.beginPath(); ctx.arc(proj[i * 3], proj[i * 3 + 1], sizes[i] * ps * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (U) drawUniLabels(ps); else if (disp < 0.05) drawLabels();
    if (recorder) moving = true;
    realMoveLast = moving || !!drag;
    if (rehover && disp === 0) { rehover = false; if (pointerIn) canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: lastCX, clientY: lastCY, bubbles: true })); } // the body has reformed: find what is under the pointer again
    if (brainLook && !reduce && now - statT > 500) { statT = now; updateStats(now); }
    if (moving || drag || (brainLook && !reduce)) raf = requestAnimationFrame(frame); // brain mode keeps its ambient motion going while visible
  }

  // Universe labels: cloud names in the overview; in a folder, every note's title beside its star.
  function drawUniLabels(ps) {
    if (S.labels === 'none') return;
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#e8ece9';
    if (fz) {
      ctx.font = `${10 * dpr}px -apple-system, system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.globalAlpha = 0.8;
      for (const i of fz.ids.length > 400 && zoom < 3 ? fz.top : fz.ids) if (vis[i]) ctx.fillText(notes[i].name, proj[i * 3] + ps * 4 + 3 * dpr, proj[i * 3 + 1]);
    } else {
      ctx.textAlign = 'center';
      uni.cent.slice(0, 40).forEach((c, k) => {
        const x = uni.cc[k * 6 + 2], y = uni.cc[k * 6 + 3], hot = k === hoverCloud;
        ctx.font = `${hot ? 600 : 400} ${12 * dpr}px -apple-system, system-ui, sans-serif`; ctx.globalAlpha = hot ? 1 : 0.8;
        ctx.fillText(show(c.key.split('/').pop()), x, y);
        ctx.font = `${10 * dpr}px -apple-system, system-ui, sans-serif`; ctx.globalAlpha = 0.5; ctx.fillText(c.count, x, y + 14 * dpr);
      });
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';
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
      if (drag.pan) { follow = null; { const ux = dx * cosR + dy * sinR, uy = -dx * sinR + dy * cosR; panT[0] -= (ux * dpr) / scale; panT[1] += (uy * dpr) / (scale * Math.max(0.3, cosP)); } pan[0] = panT[0]; pan[1] = panT[1]; }
      else if (!flatNow() && !ans) { if (drag.moved) { focus = -1; follow = null; } angle += dx * 0.008; angleT = null; pitch = Math.max(-1.2, Math.min(1.2, pitch + dy * 0.006)); }
      drag.x = e.clientX; drag.y = e.clientY; wake();
    }
    const [mx, my] = at(e), before = hover, beforeSec = hoverSec, beforeCloud = hoverCloud;
    lastMx = mx; lastMy = my; lastCX = e.clientX; lastCY = e.clientY; pointerIn = true;
    if (disp > 0) { hover = -1; hoverHit = null; hoverCloud = -1; hoverSec = -1; tip.style.display = 'none'; if (before !== hover) wake(); return; } // no hover or hit-testing while dispersed or reforming
    hoverHit = hitAt(mx, my);
    hoverCloud = isUni() && !fz && !hoverHit ? cloudAt(mx, my) : -1;
    hover = ans || hoverHit || (isUni() && !fz) ? -1 : nearest(mx, my);
    if (!mapOpen) hoverSec = hoverHit ? -1 : sectionAt(mx, my);
    if (hoverHit) { showTip(e, hoverHit.text); canvas.style.cursor = 'pointer'; }
    else if (hover >= 0) {
      const nt = notes[hover];
      const cf = !tableOn() && S.colourBy && F[S.colourBy];
      showTip(e, `${nt.name} · ${show(F.kind.get(nt))} · ${fmtDate(nt.date)} · ${F.folder.get(nt)}${cf ? ` · ${cf.label}: ${show(cf.get(nt))}` : ''}`);
      canvas.style.cursor = 'pointer';
    } else if (hoverCloud >= 0) {
      const c = uni.cent[hoverCloud];
      showTip(e, `${show(c.key)} · ${c.count} notes · click to open`); canvas.style.cursor = 'pointer';
    } else if (hoverSec >= 0) {
      showTip(e, `${show(A.sections[hoverSec].key)} · ${secCount[hoverSec]} notes · double-click to open`);
      canvas.style.cursor = 'zoom-in';
    } else { tip.style.display = 'none'; canvas.style.cursor = ans ? 'default' : drag ? 'grabbing' : 'grab'; }
    if (hover !== before || hoverSec !== beforeSec || hoverCloud !== beforeCloud) wake();
  });
  canvas.addEventListener('pointerup', (e) => {
    if (drag && !drag.moved && !drag.pan) {
      if (disp === 0) { // redo the hit-test at the click, so a stale hover never swallows it
        const [mx, my] = at(e); hoverHit = hitAt(mx, my);
        hoverCloud = isUni() && !fz && !hoverHit ? cloudAt(mx, my) : -1;
        hover = ans || hoverHit || (isUni() && !fz) ? -1 : nearest(mx, my);
      }
      if (hoverCloud >= 0) { const c = uni.cent[hoverCloud]; openSection(c.key, (i) => anatField().get(notes[i]), anatField().key); }
      else if (hoverHit && hoverHit.group != null) selectGroup(hoverHit.group, tableOn() ? axisKey : null);
      else if (hoverHit && hoverHit.test) selectWhere(hoverHit.test, hoverHit.text.split(' · ')[0]);
      else if (hover >= 0 && (e.metaKey || e.ctrlKey)) host.open(notes[hover].path);
      else if (hover >= 0) openDetail(hover);
    }
    drag = null; wake();
  });
  // Double-click a part of the body to fly to its folder; double-click empty space to fly back.
  canvas.addEventListener('dblclick', (e) => {
    if (ans) return;
    if (isUni()) { if (hover < 0 && !backOut()) resetPanZoom(); return; }
    const [mx, my] = at(e), s = sectionAt(mx, my);
    if (s >= 0) { openSection(A.sections[s].key, (i) => anatField().get(notes[i]), anatField().key); return; }
    if (morph() >= 0.5) { const i = nearest(mx, my); if (i >= 0) { openSection(colourFn(i), colourFn, tableOn() ? '' : colourKey()); return; } }
    if (!backOut()) resetPanZoom();
  });
  canvas.addEventListener('pointerleave', () => { pointerIn = false; hover = -1; hoverCloud = -1; hoverHit = null; hoverSec = -1; tip.style.display = 'none'; wake(); });
  // Wheel and trackpad pinch zoom toward the cursor: the point under it stays put.
  let padUntil = 0;
  // Pinch (ctrl + wheel) and a notched mouse wheel zoom toward the pointer; a trackpad's two-finger scroll pans.
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    // Zoom for pinch (ctrl), line-mode wheels, or a notched mouse wheel (wheelDeltaY a multiple of 120). Any fractional or sideways delta marks a
    // trackpad for 400 ms, so a flick and its inertia pan instead of zooming.
    const stamp = performance.now();
    if (e.deltaX !== 0 || e.deltaX % 1 !== 0 || e.deltaY % 1 !== 0) padUntil = stamp + 400;
    if (e.ctrlKey || e.deltaMode === 1 || (stamp > padUntil && e.deltaX === 0 && e.wheelDeltaY && e.wheelDeltaY % 120 === 0)) {
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const z2 = Math.min(25, Math.max(0.5, zoomT * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015))));
      const [mx, my] = at(e), ux = (mx - cx) * cosR + (my - cyS) * sinR, uy = -(mx - cx) * sinR + (my - cyS) * cosR, base = sBase, z1 = zoom, wx = pan[0] + ux / (base * z1), wy = pan[1] - uy / (base * z1 * Math.max(0.3, cosP)), s2 = base * z2; // (ux, uy): the pointer with the roll undone // sBase: scale per unit zoom from the last frame, so several wheel events between frames stay consistent
      zoom = zoomT = z2; follow = null;
      pan[0] = panT[0] = Math.max(-4, Math.min(4, wx - ux / s2)); pan[1] = panT[1] = Math.max(CY - 4, Math.min(CY + 4, wy + uy / (s2 * Math.max(0.3, cosP))));
      if (!isUni() && !tableOn() && !flown) { // in the brain view, zooming also eases the camera between the head (zoomed in) and the body's centre (zoomed out)
        const ty = CY + (BRAIN.cy - CY) * Math.max(0, Math.min(1, (z2 - 1) / 2.2));
        pan[0] = panT[0] *= 0.5; pan[1] = panT[1] += (ty - pan[1]) * 0.6;
      }
    } else {
      follow = null;
      const ux = e.deltaX * cosR + e.deltaY * sinR, uy = -e.deltaX * sinR + e.deltaY * cosR;
      pan[0] = panT[0] = Math.max(-4, Math.min(4, pan[0] + (ux * dpr) / scale));
      pan[1] = panT[1] = Math.max(CY - 4, Math.min(CY + 4, pan[1] - (uy * dpr) / (scale * Math.max(0.3, cosP))));
    }
    wake();
  }, { passive: false });
  function resetPanZoom() { zoomT = homeZ(); panT = [0, homeP()]; follow = null; wake(); }

  function resetView() {
    angleT = isUni() ? 0 : 0.9; pitch = isUni() ? 0 : -0.25; zoomT = homeZ(); panT = [0, homeP()]; follow = null; flown = null; focus = -1;
    announce('View reset'); wake();
  }
  // Fly to a group's notes, light them, and open its folder in the Navigator.
  function openSection(key, keyFn, fieldKey) {
    if (fz && isUni()) { fz = null; relayout(); } // vis is masked to the focused folder; restore it before picking another
    const ids = [];
    for (let i = 0; i < n; i++) if (vis[i] && keyFn(i) === key) ids.push(i);
    if (!ids.length) return;
    if (isUni()) { enterFocus(key, ids); return; }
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
    if (fz) { fz = null; zoomT = 1; panT = [0, CY]; relayout(); renderCrumb(); announce('Back to the whole universe'); return true; }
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
    sel = mask; selName = name; uni.t = 0;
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
  function applySide() {
    side.classList.toggle('is-collapsed', !!S.sideCollapsed);
    const t = S.sideCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
    colBtn.title = t; colBtn.setAttribute('aria-label', t); colBtn.setAttribute('aria-expanded', String(!S.sideCollapsed));
  }
  function toggleSide() { S.sideCollapsed = !S.sideCollapsed; applySide(); save(); resize(); startMini(); }
  side.addEventListener('transitionend', (e) => { if (e.target === side && e.propertyName === 'width') { resize(); drawMini(); } });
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
    const items = [['brain', 'Brain', 'brain'], ['navigator', 'Navigator', 'folder'], ['calendar', 'Calendar', 'calendar'], ['journal', 'Journal', 'journal'], ['timeline', 'Timeline', 'timeline'], ['table', 'Table builder', 'table'], ['ask', 'Ask Claude', 'ask']];
    for (const [k, label, ic] of items) {
      const b = btn(nav, '', () => setOverlay(k === 'brain' ? '' : k), 'bm-nav-item');
      b.replaceChildren(icon(ic), el('span', null, null, label));
      b.title = label; b.setAttribute('aria-label', label);
      if ((overlay || 'brain') === k) { b.classList.add('is-on'); b.setAttribute('aria-current', 'page'); }
    }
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
  // Pinned notes, then the top-level folders with their colour and count; a folder click flies there.
  function renderFolders() {
    clear(folders);
    if (!A) return;
    el('div', 'bm-sect', folders, 'Pinned');
    const pinned = S.pinned.map((p) => notes.findIndex((x) => x.path === p)).filter((i) => i >= 0);
    if (!pinned.length) el('div', 'bm-faint', folders, 'Pin a note to keep it here');
    for (const i of pinned) { const b = btn(folders, '', () => openDetail(i), 'bm-frow bm-pin'); el('span', 'bm-fname', b, notes[i].name); b.title = notes[i].path; }
    el('div', 'bm-sect', folders, 'Folders');
    const cols = new Map(legend.map((g) => [g.key, g.color]));
    A.sections.slice(0, 80).forEach((sec, k) => {
      const b = btn(folders, '', () => openSection(sec.key, (i) => anatField().get(notes[i]), anatField().key), 'bm-frow');
      b.title = show(sec.key);
      if (fz && fz.key === sec.key) b.classList.add('is-on');
      el('i', 'bm-dot', b).style.background = cols.get(sec.key) || pal()[k % pal().length];
      el('span', 'bm-fname', b, show(sec.key).split('/').pop());
      el('span', 'bm-count', b, String(secCount[k]));
    });
  }
  function renderStatus() {
    clear(status);
    updateStats(performance.now());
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
    if (S.sidebarArt !== 'hands') { drawNet(c, w, h, t); return; }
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
  // Sidebar art 'Network': about 30 coloured nodes with thin links and a slow drift.
  const NET = (() => { const r = rng(21), pal = PALETTES.Neural, nodes = Array.from({ length: 30 }, () => ({ x: r(), y: r(), p: r() * 6.283, s: 1.2 + 1.6 * r(), c: pal[Math.floor(r() * pal.length)] })), pairs = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if ((nodes[i].x - nodes[j].x) ** 2 + ((nodes[i].y - nodes[j].y) * 0.5) ** 2 < 0.05) pairs.push([i, j]);
    return { nodes, pairs }; })();
  function drawNet(c, w, h, t) {
    const pos = (nd) => [(nd.x + 0.025 * Math.sin(t * 0.25 + nd.p)) * w, (nd.y + 0.04 * Math.cos(t * 0.2 + nd.p)) * h];
    c.globalCompositeOperation = 'lighter'; c.lineWidth = 0.5;
    for (const [i, j] of NET.pairs) { const a = pos(NET.nodes[i]), b = pos(NET.nodes[j]); c.strokeStyle = rgba(NET.nodes[i].c, 0.3); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    for (const nd of NET.nodes) { const a = pos(nd); c.fillStyle = rgba(nd.c, 0.9); c.beginPath(); c.arc(a[0], a[1], nd.s * (1 + 0.15 * Math.sin(t + nd.p)), 0, Math.PI * 2); c.fill(); }
    c.globalCompositeOperation = 'source-over';
  }
  // About 12 frames a second while the sidebar is visible; one still frame with reduced motion.
  function miniTick(now) {
    miniRaf = 0;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (S.sideCollapsed) return; // the rail is hidden: draw nothing; expanding it restarts the loop
    if (now - miniLast > (S.sidebarArt === 'hands' ? 80 : 66)) { miniLast = now; drawMini(now); }
    if (!reduce && mini.isConnected && !document.hidden && shown) miniRaf = requestAnimationFrame(miniTick);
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
if (!legend.length || fz) return;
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

  // ----- record: the canvas to a .webm download -----
  function recLabel() {
    const t = Math.floor((Date.now() - recT0) / 1000);
    rec.classList.toggle('is-rec', !!recorder);
    recText.textContent = recorder ? `Stop ${Math.floor(t / 60)}:${pad(t % 60)}` : 'Record';
    rec.setAttribute('aria-label', recorder ? 'Stop recording' : 'Record a video of the view');
  }
  function toggleRecord() {
    if (recorder) { recorder.stop(); return; }
    if (!window.MediaRecorder || !canvas.captureStream) { new obsidian.Notice('Recording is not supported here.'); return; }
    const type = ['video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)), chunks = [];
    const r = (recorder = new MediaRecorder(canvas.captureStream(30), type ? { mimeType: type } : undefined));
    r.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    r.onstop = () => {
      clearInterval(recTimer); recorder = null; recLabel();
      if (chunks.length) download(`brain-${ymd(Date.now())}.webm`, new Blob(chunks, { type: 'video/webm' }));
    };
    recT0 = Date.now(); r.start(); recLabel(); recTimer = setInterval(recLabel, 500); wake();
  }
  recLabel();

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
      selectInput(ap, 'Style', [['brain', 'Brain'], ['universe', 'Universe']], () => S.mode, change((v) => setMode(v), true));
      selectInput(ap, 'Sidebar art', [['network', 'Network'], ['hands', 'Hands']], () => S.sidebarArt, change((v) => { S.sidebarArt = v; drawMini(); }, false));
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
    const cl = section(viewPanel, 'CLAUDE'), key = el('input', 'bm-key');
    key.type = 'password'; key.autocomplete = 'off'; key.spellcheck = false; key.placeholder = 'sk-ant-…'; key.value = S.claudeKey; key.setAttribute('aria-label', 'Claude API key');
    row(cl, 'API key', key);
    key.oninput = () => { S.claudeKey = key.value.trim(); save(); };
    key.onchange = () => { if (overlay === 'ask') renderOverlay(); };
    selectInput(cl, 'Model', [['claude-sonnet-5-5', 'Sonnet 5.5'], ['claude-haiku-5-5', 'Haiku 5.5'], ['claude-opus-5-5', 'Opus 5.5']], () => S.claudeModel, change((v) => { S.claudeModel = v; }, false));
    el('div', 'bm-note', cl, "Stored only in this vault's plugin settings. Get a key at console.anthropic.com. Don't share or sync data.json.");
    btn(cl, 'Clear key', () => { S.claudeKey = ''; save(); renderView(); if (overlay === 'ask') renderOverlay(); }, 'bm-link');
    const foot = el('div', 'bm-foot', viewPanel);
    btn(foot, S.fewer ? 'More options' : 'Fewer options', change(() => { S.fewer = !S.fewer; }, false), 'bm-link');
    btn(foot, 'Walkthrough', () => startWalk(), 'bm-link');
    btn(foot, demo ? 'Back to your record' : 'Show a demo brain', () => setDemo(!demo), 'bm-link');
    btn(foot, 'Reset', change(() => { const keep = { pinned: S.pinned, saved: S.saved, claudeKey: S.claudeKey, claudeModel: S.claudeModel }; Object.assign(S, clone(DEFAULTS), keep); root.dataset.theme = S.theme; renderLegend(); setMode(S.mode); applySide(); }), 'bm-link');
  }

  // ----- detail panel -----
  function closeDetail() {
    detail.classList.remove('is-open'); detailOf = null; lit = [];
    if (focus >= 0 && !flown) { zoomT = homeZ(); panT = [0, homeP()]; follow = null; }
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
    btn(acts, pinned ? 'Unpin' : 'Pin', () => { S.pinned = pinned ? S.pinned.filter((p) => p !== nt.path) : [...S.pinned, nt.path]; save(); renderFolders(); openDetail(i); });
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
    if (jio) { jio.disconnect(); jio = null; }
    clear(overlayEl);
    overlayEl.className = 'bm-overlay' + (overlay ? ' is-open bm-ov-' + overlay : '');
    if (overlay === 'navigator') renderNavigator();
    else if (overlay === 'timeline') renderTimeline();
    else if (overlay === 'table') renderTable();
    else if (overlay === 'ask') renderAsk();
    else if (overlay === 'calendar') renderCalendar();
    else if (overlay === 'journal') renderJournal();
  }

  // ----- Calendar and Journal share one month grid (Monday first); st = {y, m, day} -----
  const cal = { y: new Date().getFullYear(), m: new Date().getMonth(), day: null }, jcal = { y: cal.y, m: cal.m, day: null };
  function monthGrid(parent, st, cellFn) {
    const bar = el('div', 'bm-cal-nav', parent), step = (d) => { const t = new Date(st.y, st.m + d, 1); st.y = t.getFullYear(); st.m = t.getMonth(); renderOverlay(); };
    btn(bar, '‹', () => step(-1), 'bm-x').setAttribute('aria-label', 'Previous month');
    el('b', null, bar, `${MON[st.m]} ${st.y}`);
    btn(bar, '›', () => step(1), 'bm-x').setAttribute('aria-label', 'Next month');
    btn(bar, 'Today', () => { const t = new Date(); st.y = t.getFullYear(); st.m = t.getMonth(); st.day = ymd(t); renderOverlay(); }, 'bm-small');
    const grid = el('div', 'bm-cal', parent), dim = new Date(st.y, st.m + 1, 0).getDate(), first = (new Date(st.y, st.m, 1).getDay() + 6) % 7, today = ymd(Date.now());
    for (const d of ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']) el('span', 'bm-cal-h', grid, d);
    for (let k = 0; k < first; k++) el('span', null, grid);
    for (let d = 1; d <= dim; d++) {
      const key = `${st.y}-${pad(st.m + 1)}-${pad(d)}`, b = btn(grid, '', null, 'bm-cal-day');
      el('span', null, b, String(d));
      if (key === st.day) b.classList.add('is-on');
      if (key === today) b.classList.add('is-today');
      cellFn(b, d, key);
      b.setAttribute('aria-label', `${d} ${MON[st.m]} ${st.y}${b.title ? ', ' + b.title : ''}`);
    }
  }
  function dayMap() {
    if (!cache.days) {
      const m = new Map();
      for (let i = 0; i < n; i++) { const k = ymd(notes[i].date); let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(i); }
      cache.days = m;
    }
    return cache.days;
  }
  function renderCalendar() {
    overlayHead('Calendar');
    const days = dayMap(), count = (k) => (days.get(k) || []).length;
    let mx = 1; for (let d = 1; d <= 31; d++) mx = Math.max(mx, count(`${cal.y}-${pad(cal.m + 1)}-${pad(d)}`));
    monthGrid(overlayEl, cal, (b, d, key) => {
      const c = count(key);
      if (c) { const dot = el('i', 'bm-heat', b), q = Math.sqrt(c / mx); dot.style.opacity = 0.35 + 0.65 * q; dot.style.transform = `scale(${0.6 + 0.6 * q})`; }
      b.title = `${c} ${c === 1 ? 'note' : 'notes'}`;
      b.onclick = () => { cal.day = key; renderOverlay(); };
    });
    if (cal.day) {
      const ids = days.get(cal.day) || [];
      el('div', 'bm-nav-title', overlayEl, `${fmtDate(Date.parse(cal.day + 'T12:00:00'))} · ${ids.length} ${ids.length === 1 ? 'note' : 'notes'}`);
      for (const i of ids.slice(0, 100)) btn(overlayEl, notes[i].name, () => host.open(notes[i].path), 'bm-result');
    }
  }

  // ----- Journal: a month grid of daily notes (a date as the name, or in a Journal/Daily folder) -----
  const previews = new Map(), jcards = new Map();
  let jio = null;
  // A date matching the Daily notes format (or YYYY-MM-DD / DD-MM-YYYY) in the name wins; the file's date is used only for notes in a
  // Journal/Journals/Daily folder whose name has no date.
  function dailyDate(nt, cfg) {
    const mo = window.moment;
    if (mo && cfg && cfg.format) {
      let rel = nt.path.replace(/\.md$/i, '');
      if (cfg.folder && rel.startsWith(cfg.folder + '/')) rel = rel.slice(cfg.folder.length + 1);
      for (const c of [rel, nt.name]) { const m = mo(c, cfg.format, true); if (m.isValid()) return m.hour(12).valueOf(); }
    }
    let m, t = NaN;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nt.name))) t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T12:00:00`);
    else if ((m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(nt.name))) t = Date.parse(`${m[3]}-${m[2]}-${m[1]}T12:00:00`);
    return !Number.isNaN(t) || !/^(journals?|daily)$/i.test(nt.dir.split('/')[0]) ? t : nt.date;
  }
  function journalList() {
    if (!cache.journal) {
      const l = [], cfg = host.dailyConfig ? host.dailyConfig() : null;
      for (let i = 0; i < n; i++) { const t = dailyDate(notes[i], cfg); if (!Number.isNaN(t)) l.push([i, t]); }
      cache.journal = l.sort((a, b) => b[1] - a[1]);
      cache.jmap = new Map();
      for (const [i, t] of cache.journal) if (!cache.jmap.has(ymd(t))) cache.jmap.set(ymd(t), i);
    }
    return cache.journal;
  }
  function renderJournal() {
    overlayHead('Journal');
    const list = journalList(), jm = cache.jmap;
    monthGrid(overlayEl, jcal, (b, d, key) => {
      const i = jm.get(key), ms = Date.parse(key + 'T12:00:00');
      if (i != null) el('i', 'bm-heat', b);
      b.title = i != null ? notes[i].name : `Create journal for ${fmtDate(ms)}`;
      b.onclick = () => {
        if (i != null) host.open(notes[i].path);
        else if (host.createDaily) host.createDaily(ms);
        else new obsidian.Notice('Creating a journal note works inside Obsidian.');
      };
    });
    const prefix = `${jcal.y}-${pad(jcal.m + 1)}`, month = list.filter(([, t]) => ymd(t).startsWith(prefix)).slice(0, 62);
    el('div', 'bm-nav-title', overlayEl, `${month.length} ${month.length === 1 ? 'entry' : 'entries'} in ${MON[jcal.m]} ${jcal.y}`);
    // Previews load only for rows that scroll into view.
    if (jio) jio.disconnect();
    jcards.clear();
    jio = window.IntersectionObserver ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { jio.unobserve(e.target); e.target._load(); } }, { root: overlayEl }) : null;
    for (const [i, t] of month) {
      const nt = notes[i], b = el('button', 'bm-card', overlayEl); b.type = 'button'; b.onclick = () => host.open(nt.path);
      const top = el('div', 'bm-card-top', b); el('b', null, top, nt.name); el('span', 'bm-count', top, fmtDate(t));
      const pv = el('div', 'bm-snip', b, previews.get(nt.path) || '');
      b._load = () => {
        if (previews.has(nt.path)) return;
        Promise.resolve(host.read(nt.path)).then((tx) => {
          const line = String(tx || '').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').split(/\r?\n/).map((x) => x.replace(/^[#>*\-\s]+/, '').trim()).find(Boolean) || '';
          previews.set(nt.path, line.slice(0, 120)); pv.textContent = previews.get(nt.path);
        }).catch(() => { previews.set(nt.path, ''); });
      };
      jcards.set(nt.path, b);
      if (jio) jio.observe(b); else b._load();
    }
  }

  // ----- Ask Claude: the notes most related to the question go to the model; the chat lives in memory only -----
  function relevantNotes(q) {
    const words = (q.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []), score = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const nm = notes[i].name.toLowerCase(), tg = notes[i].tags.join(' ').toLowerCase(), pa = notes[i].dir.toLowerCase();
      for (const w of words) score[i] += (nm.includes(w) ? 3 : 0) + (tg.includes(w) ? 2 : 0) + (pa.includes(w) ? 1 : 0);
    }
    const top = [...Array(n).keys()].sort((a, b) => score[b] - score[a] || degree[b] - degree[a]).slice(0, 8);
    return top.filter((i, k) => score[i] > 0 || k < 4);
  }
  async function sendAsk(q) {
    q = q.trim();
    if (!q || asking) return;
    chat.push({ role: 'user', text: q }); asking = true; renderChat();
    const fail = (text) => chat.push({ role: 'assistant', text, err: true });
    try {
      if (!host.ask) throw new Error('local');
      const picked = relevantNotes(q);
      const docs = await Promise.all(picked.map(async (i) => `## [[${notes[i].name}]]\n${String((await host.read(notes[i].path)) || '').slice(0, 3000)}`));
      const msgs = chat.filter((m) => !m.err).slice(-10).map((m) => ({ role: m.role, content: m.text }));
      while (msgs.length && msgs[0].role !== 'user') msgs.shift();
      msgs[msgs.length - 1].content = `Notes:\n\n${docs.join('\n\n---\n\n')}\n\nQuestion: ${q}`;
      const text = await host.ask({ model: S.claudeModel, key: S.claudeKey, system: "You answer questions about the user's Obsidian notes. Use only the notes given. Cite notes as [[Note name]]. UK spelling. Be brief.", messages: msgs });
      chat.push({ role: 'assistant', text: text || '(No answer.)', src: picked.map((i) => notes[i]) });
    } catch (e) {
      const m = String(e && e.message || e).replace(/sk-ant-[\w-]+/g, '[key]');
      fail(m === 'local' ? 'Ask Claude works inside Obsidian.' : /^401/.test(m) ? 'Key rejected, check it in View → Claude.' : 'Claude could not answer: ' + m.slice(0, 200));
    }
    asking = false; if (overlay === 'ask') renderChat(true);
  }
  let askList = null, askInput = null;
  function renderChat(focusInput) {
    if (!askList) return;
    clear(askList);
    if (!chat.length) el('div', 'bm-note', askList, 'Ask a question and the most relevant notes are sent to Claude with it.');
    for (const m of chat) {
      const b = el('div', 'bm-msg is-' + m.role + (m.err ? ' is-err' : ''), askList);
      if (m.role === 'user' || m.err) b.textContent = m.text;
      else {
        b.classList.add('markdown-rendered'); host.renderMarkdown(m.text, b, '');
        if (m.src && m.src.length) {
          const sr = el('div', 'bm-sources', b, 'Sources: ');
          for (const nt of m.src) btn(sr, nt.name, () => host.open(nt.path), 'bm-link');
        }
      }
    }
    if (asking) { const t = el('div', 'bm-msg is-assistant', askList); el('i', 'bm-think', t); el('span', null, t, ' Thinking…'); }
    askList.scrollTop = askList.scrollHeight;
    if (askInput) askInput.disabled = asking;
    if (focusInput && askInput) askInput.focus();
  }
  function renderAsk() {
    overlayHead('Ask Claude');
    if (!S.claudeKey) {
      el('p', 'bm-note', overlayEl, 'Add your Claude API key to ask questions about your notes. Get one at console.anthropic.com, then paste it in View → Claude. It is stored only in this vault\'s plugin settings.');
      btn(overlayEl, 'Open View settings', () => toggleView(true), 'bm-small');
      askList = askInput = null;
      return;
    }
    askList = el('div', 'bm-chat', overlayEl);
    askList.setAttribute('role', 'log'); askList.setAttribute('aria-live', 'polite');
    askList.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a.internal-link');
      if (a) { e.preventDefault(); host.open(a.getAttribute('data-href') || a.textContent); }
    });
    const bar = el('div', 'bm-ask-bar', overlayEl);
    askInput = el('textarea', 'bm-ask-input', bar); askInput.rows = 1; askInput.placeholder = 'Ask about your notes…'; askInput.setAttribute('aria-label', 'Ask about your notes');
    const send = () => { const q = askInput.value; askInput.value = ''; sendAsk(q); };
    askInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } });
    const sb = btn(bar, '', send, 'bm-send'); sb.setAttribute('aria-label', 'Send');
    sb.replaceChildren(icon('send', 16, 1.8));
    renderChat(true);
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
      // Read the box when it changes, not when the list is drawn.
      cb.onchange = () => set({ hidden: cb.checked ? t.hidden.filter((x) => x !== g.key) : [...t.hidden, g.key] })();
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
    else if (fz || flown) backOut();
    else if (detail.classList.contains('is-open')) closeDetail();
    else if (overlay) setOverlay('');
    else if (viewPanel.classList.contains('is-open')) toggleView(false);
    else if (sel) setSelection(null, '');
    else if (zoomT !== homeZ() || panT[0] !== 0 || panT[1] !== homeP()) resetPanZoom();
    else return;
    e.preventDefault();
  });

  // Data normally refreshes only on request; Journal and Calendar reload straight away so a new daily note appears.
  let reloadT = 0;
  const reload = () => { clearTimeout(reloadT); reloadT = setTimeout(() => { const st = overlayEl.scrollTop; load(); renderOverlay(); overlayEl.scrollTop = st; }, 300); };

  // Any input counts as activity (it reforms a dispersed body); a hidden view stops drawing, and wakes when shown again.
  const poke = () => { lastInput = performance.now(); if (!hold && dispGoal) setGoal(0); wake(); };
  for (const ev of ['pointermove', 'pointerdown', 'wheel', 'keydown']) root.addEventListener(ev, poke, { passive: true });
  const onVis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);
  const vio = window.IntersectionObserver ? new IntersectionObserver((es) => { shown = es[es.length - 1].isIntersecting || root.getBoundingClientRect().width > 0; if (shown) wake(); }) : null; // hidden only if it is off-screen and has no size
  if (vio) vio.observe(root);

  // ----- start -----
  root.dataset.theme = S.theme;
  if (S.mode === 'universe') { angle = 0; pitch = 0; }
  else { zoom = zoomT = 3.2; pan = [0, BRAIN.cy]; panT = [0, BRAIN.cy]; lodIn = true; }
  applySide();
  const ro = new ResizeObserver(resize);
  ro.observe(main);
  resize();
  load();
  renderOverlay();
  wake();

  return {
    changed() { stale++; renderStatus(); if (overlay === 'journal' || overlay === 'calendar') reload(); },
    resync: reload,
    // A note's text changed: only its journal preview is stale, so refresh that one card.
    modified(path) { stale++; renderStatus(); previews.delete(path); const b = jcards.get(path); if (overlay === 'journal' && b && b.isConnected) b._load(); },
    reload,
    focusSearch() { search.focus(); search.select(); },
    toggleMap() { if (mapOpen) closeMap(); else openMap(); },
    destroy() { for (const ev of ['pointermove', 'pointerdown', 'wheel', 'keydown']) root.removeEventListener(ev, poke); document.removeEventListener('visibilitychange', onVis); if (vio) vio.disconnect(); clearTimeout(reloadT); if (jio) jio.disconnect(); if (recorder) { recorder.onstop = null; recorder.stop(); clearInterval(recTimer); } cancelAnimationFrame(raf); raf = -1; cancelAnimationFrame(miniRaf); miniRaf = -1; ro.disconnect(); clear(root); },
    _debug: () => ({ hubs, dispGoal: () => dispGoal, n, vis, cur, lay, labels, legend, ans, hits, sel, overlay, S, A, zoom, pan, flown, raf, hoverSec, navState, sectionAt, proj, dproj, mapOpen: () => mapOpen, mapFocus: () => mapFocus, mapGeo: () => mapGeo }),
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

function dailyConfig(app, full) {
  const dn = app.internalPlugins && app.internalPlugins.getPluginById && app.internalPlugins.getPluginById('daily-notes');
  const o = (dn && dn.instance && dn.instance.options) || {}, c = { folder: String(o.folder || '').replace(/^\/+|\/+$/g, ''), format: o.format || 'YYYY-MM-DD' };
  if (full) c.template = o.template;
  return c;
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
      // The Daily notes core plugin's folder and date format, so the Journal recognises the same notes createDaily makes.
      dailyConfig: () => dailyConfig(app),
      // The only place the plugin writes a note, and only on the user's click: it makes the Daily notes file for a date, then opens it.
      createDaily: async (ms) => {
        try {
          const o = dailyConfig(app, true), mo = window.moment || obsidian.moment, name = mo(ms).format(o.format);
          const path = obsidian.normalizePath(o.folder ? o.folder + '/' + name + '.md' : name + '.md');
          if (!app.vault.getAbstractFileByPath(path)) {
            const dir = path.split('/').slice(0, -1);
            for (let k = 1; k <= dir.length; k++) { const p = dir.slice(0, k).join('/'); if (!app.vault.getAbstractFileByPath(p)) { try { await app.vault.createFolder(p); } catch (e) { /* folder exists */ } } }
            let content = '';
            if (o.template) {
              const tp = obsidian.normalizePath(/\.md$/.test(o.template) ? o.template : o.template + '.md'), tf = app.vault.getAbstractFileByPath(tp);
              if (tf && tf.extension) {
                const title = name.split('/').pop();
                content = (await app.vault.read(tf)).replace(/{{\s*(date|time)\s*(?::([^}]*?))?\s*}}/gi, (_, kind, fmt) => mo(ms).format(fmt || (kind.toLowerCase() === 'date' ? o.format : 'HH:mm'))).replace(/{{\s*title\s*}}/gi, title);
              }
            }
            await app.vault.create(path, content);
          }
          await app.workspace.openLinkText(path, '', false);
          if (this.brain) this.brain.reload();
        } catch (e) { new obsidian.Notice('Could not create the journal note: ' + String(e && e.message || e).slice(0, 120)); }
      },
      ask: async ({ model, key, system, messages }) => {
        const r = await obsidian.requestUrl({ url: 'https://api.anthropic.com/v1/messages', method: 'POST', throw: false, headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model, max_tokens: 1024, system, messages }) });
        let j = null, txt = '';
        try { j = r.json; } catch (e) { /* not JSON */ }
        try { txt = String(r.text || '').slice(0, 200); } catch (e) { /* no body */ }
        if (r.status >= 400 || !j || !Array.isArray(j.content)) throw new Error(r.status + ' ' + ((j && j.error && j.error.message) || txt));
        return j.content.map((c) => c.text || '').join('');
      },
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
    // New, deleted and renamed files reload Journal/Calendar; edits only refresh that note's preview.
    const edited = (f) => this.brain && f && this.brain.modified(f.path);
    // Opened before Obsidian finished indexing: links were missing, so rebuild once when they resolve.
    if (!app.metadataCache.resolved) { const once = app.metadataCache.on('resolved', () => { app.metadataCache.offref(once); if (this.brain) this.brain.resync(); }); this.registerEvent(once); }
    this.registerEvent(app.metadataCache.on('changed', edited));
    this.registerEvent(app.vault.on('modify', edited));
    this.registerEvent(app.vault.on('create', changed));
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
    // One-time: installs still on the grey Mono palette move to Neural (nothing else is touched).
    if (saved.palette === 'Mono' && !saved.neuralMigrated) { this.settings.palette = 'Neural'; this.settings.neuralMigrated = true; await this.saveData(this.settings); }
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
module.exports._test = { DEFAULTS, PALETTES, runForm, orderGroups, dayStats, buildFields, makeDemo, smooth, treemap, regionOf, buildBody, makeSections, sectionOfPoint, placeAnatomy, spineAt, BRAIN };
