// Draws every card in light and dark into profile/cards, then writes README.md. Edit config.json, not this file.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import subset from 'subset-font';
import * as logos from 'simple-icons';

const here = new URL('.', import.meta.url), cfg = JSON.parse(readFileSync(new URL('config.json', here))), need = createRequire(import.meta.url);
const font = w => readFileSync(need.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`)), FONTS = { 400: font(400), 700: font(700) };
const data = new URL('data/github.json', here), real = existsSync(data), gh = real ? JSON.parse(readFileSync(data)) : sample();
const today = Date.now(), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), n1 = v => +v.toFixed(1);
// Repeatable "random" numbers, so a card only changes when its content does.
function dice(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7); };
function sample() {
  const r = dice(4), weeks = []; let total = 0; for (let w = 52; w >= 0; w--) weeks.push(Array.from({ length: 7 }, (_, d) => { const count = r() < .55 ? 0 : Math.ceil(r() * 8); total += count; return { date: new Date(Date.now() - (w * 7 + 6 - d) * 864e5).toISOString().slice(0, 10), count, level: Math.ceil(count / 2) }; }));
  return { commits: 240, pulls: 12, issues: 5, repos: 9, stars: 14, languages: [['TypeScript', '#3178c6', 60], ['JavaScript', '#f1e05a', 25], ['CSS', '#663399', 15]].map(([name, color, size]) => ({ name, color, size })), total, weeks };
}

// ---------- drawing ----------
const CSS = `.p{transform-box:fill-box;transform-origin:50% 50%;animation:pop var(--t) infinite backwards}@keyframes pop{0%{opacity:0;transform:scale(.2)}2.5%{opacity:1;transform:scale(1.12)}3.500%{transform:none}90%{opacity:1;transform:none}93%,100%{opacity:0;transform:scale(.2)}}
.f{animation:fade var(--t) infinite backwards}@keyframes fade{0%{opacity:0}3%,90%{opacity:1}93%,100%{opacity:0}}
.d{animation:drop var(--t) infinite backwards}@keyframes drop{0%{opacity:0;transform:translateY(-90px)}2.500%{opacity:1;transform:none}3.200%{transform:translateY(-5px)}4%,90%{opacity:1;transform:none}93%,100%{opacity:0;transform:none}}
.c{transform-box:fill-box;transform-origin:50% 50%;animation:flip var(--t) infinite backwards}@keyframes flip{0%{opacity:0;transform:scaleX(0)}4%,90%{opacity:1;transform:none}93%,100%{opacity:0;transform:scaleX(0)}}
.g{transform-origin:0 0;transform-box:fill-box;animation:grow var(--t) infinite backwards}@keyframes grow{0%{transform:scaleY(0)}16%,90%{transform:none;opacity:1}93%{opacity:0}100%{opacity:0;transform:scaleY(0)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}.x{display:none}}`;
const at = s => `style="animation-delay:${n1(s * 10) / 10}s"`;
class Card {
  constructor(name, w, h, mode, alt, t = 12) { Object.assign(this, { name, w, h, mode, alt, t, c: cfg.colours[mode], used: { 400: '', 700: '' }, out: [] }); }
  add(...s) { this.out.push(...s); return this; }
  text(x, y, s, size, { bold, fill = this.c.text, anchor, delay, cls = 'f' } = {}) { this.used[bold ? 700 : 400] += s; return this.add(`<text x="${n1(x)}" y="${n1(y)}" font-size="${size}"${bold ? ' font-weight="700"' : ''} fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ''}${delay === undefined ? '' : ` class="${cls}" ${at(delay)}`}>${esc(s)}</text>`); }
  sq(x, y, s, fill, delay, cls = 'p') { return this.add(`<rect x="${n1(x)}" y="${n1(y)}" width="${n1(s)}" height="${n1(s)}" rx="${n1(s * .18)}" fill="${fill}"${delay === undefined ? '' : ` class="${cls}" ${at(delay)}`}/>`); }
  title(a, b) { this.sq(40, 37, 14, this.c.squares[3]).text(66, 51, a, 22, { bold: 1 }); if (b) this.text(66 + a.length * 13.2 + 18, 51, b, 18, { fill: this.c.dim }); return this; }
  sampled() { if (!real) this.text(this.w - 40, 51, 'Sample data', 18, { fill: this.c.accent, anchor: 'end' }); return this; }
  async save() {
    const faces = []; for (const w of [400, 700]) if (this.used[w]) faces.push(`@font-face{font-family:J;font-weight:${w};src:url(data:font/woff2;base64,${(await subset(FONTS[w], this.used[w], { targetFormat: 'woff2' })).toString('base64')})}`);
    const body = this.out.join(''), css = CSS.split('\n').filter((l, i, a) => i === a.length - 1 || body.includes(`class="${l[1]}"`)).join('');
    writeFileSync(new URL(`cards/${this.name}-${this.mode}.svg`, here), `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.alt)}" style="--t:${this.t}s"><style>${faces.join('')}text{font-family:J,monospace;white-space:pre}${css}</style><rect x="1" y="1" width="${this.w - 2}" height="${this.h - 2}" rx="20" fill="${this.c.card}" stroke="${this.c.border}" stroke-width="2"/>${body}</svg>\n`);
  }
}
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function logo(card, name, x, y, size) {
  const i = Object.values(logos).find(l => l.title === name), own = i && '#' + i.hex, fill = own && contrast(own, card.c.tile) > 1.9 ? own : card.c.text;
  // simple-icons has no LinkedIn logo, so draw a plain one.
  return i ? `<path transform="translate(${x} ${y}) scale(${size / 24})" fill="${fill}" d="${i.path}"/>` : `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${card.c.text}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="4"/><path d="M7 10.500V17M7 7v.01M11.500 17v-6.500M11.500 13.500a2.750 2.750 0 0 1 5.500 0V17"/></g>`;
}
const wrap = (s, n) => s.split(' ').reduce((l, w) => { if ((l.at(-1) + ' ' + w).trim().length > n) l.push(w); else l[l.length - 1] = (l.at(-1) + ' ' + w).trim(); return l; }, ['']);

// ---------- the photo as 40 x 40 squares ----------
const N = 40, photo = await (async () => {
  const src = await sharp(readFileSync(new URL('avatar.jpg', here))).extract(cfg.crop || { left: 62, top: 8, width: 312, height: 312 }).resize(N, N, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer(), px = i => [src[i * 3], src[i * 3 + 1], src[i * 3 + 2]], L = Array.from({ length: N * N }, (_, i) => { const [r, g, b] = px(i); return .299 * r + .587 * g + .114 * b; });
  // The plain background is whatever connects to the top edge with nearly the same colour.
  const back = new Set(), todo = Array.from({ length: N }, (_, i) => i), first = px(0), far = i => Math.hypot(...px(i).map((v, k) => v - first[k])); while (todo.length) { const i = todo.pop(); if (back.has(i) || far(i) > 42) continue; back.add(i); const x = i % N; if (x) todo.push(i - 1); if (x < N - 1) todo.push(i + 1); if (i >= N) todo.push(i - N); if (i < N * (N - 1)) todo.push(i + N); }
  // Squares on the outline mix hair with background and would glow, so count them as background.
  for (const i of [...L.keys()].filter(i => !back.has(i) && [i - 1, i + 1, i - N, i + N].some(j => back.has(j)) && (far(i) < 95 || (i < N * 27 && L[i] > 105)))) back.add(i);
  const face = L.map((l, i) => [l, i]).filter(([, i]) => !back.has(i)).sort((a, b) => a[0] - b[0]), rank = new Map(face.map(([, i], k) => [i, k / (face.length - 1)])), lo = face[Math.floor(face.length * .02)][0], hi = face[Math.floor(face.length * .97)][0];
  // Real brightness mixed with ranking: keeps the features clear on any skin tone.
  return L.map((l, i) => back.has(i) ? -1 : .5 * Math.max(0, Math.min(1, (l - lo) / (hi - lo))) ** .75 + .5 * rank.get(i));
})();
const FONT = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '11111 00100 00100 00100 00100 00100 11111', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 01010 00100 00100 00100 01010 10001', Y: '10001 01010 00100 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111' };

// ---------- the cards ----------
async function header(mode) {
  const k = new Card('header', 1280, 420, mode, `${cfg.name}. ${cfg.role}. ${cfg.location}. ${cfg.note}.`, 14), S = k.c.squares, cell = 9, x0 = 44, y0 = 30, r = dice(11);
  const ramp = mode === 'dark' ? [S[1], mix(S[1], S[2], .5), S[2], mix(S[2], S[3], .5), S[3], mix(S[3], S[4], .6), mix(S[4], '#FFFFFF', .35)] : [S[4], mix(S[4], S[3], .5), S[3], mix(S[3], S[2], .5), S[2], mix(S[2], S[1], .5), S[1]];
  const paths = {}, dot = (x, y) => `M${n1(x + 1.8)} ${y}h4.400a1.800 1.800 0 0 1 1.800 1.800v4.400a1.800 1.800 0 0 1-1.800 1.800h-4.400a1.800 1.800 0 0 1-1.800-1.800v-4.400a1.800 1.800 0 0 1 1.800-1.800z`; let grid = '';
  photo.forEach((v, i) => { const x = i % N, y = Math.floor(i / N), d = dot(x0 + x * cell, y0 + y * cell); grid += d; if (v < 0) return; const shade = Math.min(6, Math.floor(v * 7)), wave = Math.min(29, Math.floor((x + y) / 78 * 24 + r() * 6)); (paths[`${wave}/${shade}`] ||= []).push(d); });
  k.add(`<path fill="${S[0]}" d="${grid}"/>`); for (const [key, d] of Object.entries(paths)) { const [w, s] = key.split('/'); k.add(`<path class="f" ${at(w * .06)} fill="${ramp[s]}" d="${d.join('')}"/>`); }
  const word = cfg.name.toUpperCase().slice(0, 8), cols = Math.max(27, word.length * 6 + 3), left = 460, p = (1236 - left) / cols, rows = 9, lit = new Set(), start = Math.floor((cols - (word.length * 6 - 1)) / 2);
  [...word].forEach((c, n) => FONT[c]?.split(' ').forEach((row, y) => [...row].forEach((b, x) => b === '1' && lit.add(`${start + n * 6 + x},${y + 1}`))));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const px = left + x * p, py = 30 + y * p, s = p * .86; k.sq(px, py, s, S[0]);
    if (r() < .42) k.add(`<rect class="x n" x="${n1(px)}" y="${n1(py)}" width="${n1(s)}" height="${n1(s)}" rx="${n1(s * .18)}" fill="${S[1 + Math.floor(r() * 2)]}" opacity="0" ${at(r() * .7)}/>`);
    if (lit.has(`${x},${y}`)) k.sq(px, py, s, S[3], 1.7 + x * .055 + y * .02); }
  k.add(`<style>.n{animation:noise 14s infinite backwards}@keyframes noise{0%{opacity:0}3%,12%{opacity:1}19%,100%{opacity:0}}.s{animation:sweep 14s infinite backwards}@keyframes sweep{0%,28%{transform:translateX(-160px)}42%,100%{transform:translateX(900px)}}</style><clipPath id="w"><path d="${[...lit].map(q => { const [x, y] = q.split(',').map(Number); return `M${n1(left + x * p)} ${n1(30 + y * p)}h${n1(p * .86)}v${n1(p * .86)}h-${n1(p * .86)}z`; }).join('')}"/></clipPath><linearGradient id="l"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><g clip-path="url(#w)" class="x"><rect class="s" x="${left}" y="0" width="130" height="330" fill="url(#l)"/></g>`);
  const y = 30 + rows * p; k.text(left, y + 40, cfg.role, Math.min(27, Math.floor(776 / cfg.role.length / .6)), { bold: 1, delay: 2.6 }).sq(left, y + 65, 12, S[3], 2.9).text(left + 24, y + 77, `${cfg.location}. ${cfg.note}`, 19, { fill: k.c.dim, delay: 2.9 }); await k.save();
}
const ago = d => { const n = Math.floor((today + 288e5) / 864e5) - Math.floor(Date.parse(d) / 864e5), t = new Date(d); return n <= 0 ? 'today' : n < 7 ? 'this week' : n < 14 ? 'last week' : t.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
async function about(mode) {
  const L = cfg.about, k = new Card('about', 1280, 96 + L.length * 46 + 8, mode, 'About, as a git log: ' + L.map(l => `${l.text} (${ago(l.date)})`).join('; ') + '.', 13).title('about', 'git log --graph'), y = i => 104 + i * 46;
  k.add(`<rect class="g" x="55" y="${y(0)}" width="4" height="${(L.length - 1) * 46}" fill="${k.c.squares[3]}"/>`);
  L.forEach((l, i) => { const d = .2 + i * .36, c = k.c; k.add(`<rect x="48" y="${y(i) - 9}" width="18" height="18" rx="4" fill="${i ? c.squares[3] : c.card}" stroke="${c.squares[3]}" stroke-width="3" class="p" ${at(d)}/>`).text(92, y(i) + 7, hash(l.text + l.date), 20, { fill: c.dim, delay: d }); let x = 92 + 8 * 12; if (!i) { k.text(x, y(i) + 7, '(HEAD -> main)', 20, { fill: c.accent, bold: 1, delay: d }); x += 15 * 12; } k.text(x, y(i) + 7, l.text, 20, { delay: d + .1 }).text(1240, y(i) + 7, ago(l.date), 18, { fill: c.dim, anchor: 'end', delay: d + .2 }); }); await k.save();
}
async function stack(mode) {
  const L = cfg.stack.slice(0, 16), rows = Math.ceil(L.length / 8), k = new Card('stack', 1280, 84 + rows * 148 + 20, mode, `Stack: ${L.join(', ')}.`).title('stack', `ls ~/stack | wc -l  ${L.length}`);
  L.forEach((s, i) => { const x = 40 + (i % 8) * 151, y = 84 + Math.floor(i / 8) * 148; k.add(`<g class="c" ${at(i * .13)}><rect x="${x}" y="${y}" width="143" height="138" rx="14" fill="${k.c.tile}" stroke="${k.c.border}" stroke-width="2"/>${logo(k, s, x + 45.5, y + 26, 52)}`).text(x + 71.5, y + 114, s.replace('HTML5', 'HTML').replace(' CSS', ''), 18, { bold: 1, anchor: 'middle' }).add('</g>'); }); await k.save();
}
const days = gh.weeks.flat(), streaks = (() => { let best = [], run = [], now = []; for (const d of days) { if (d.count) { run.push(d); if (run.length >= best.length) best = [...run]; } else run = []; } let i = days.length - 1; if (i >= 0 && !days[i].count) i--; while (i >= 0 && days[i].count) now.unshift(days[i--]); return { best, now }; })();
async function stats(mode) {
  // Pull requests and issues join in as soon as there are some.
  const all = [['Commits', gh.commits], ['Repos', gh.repos], ['Stars', gh.stars], ['PRs', gh.pulls], ['Issues', gh.issues], ['Active days', days.filter(d => d.count).length], ['Languages', gh.languages.length]], L = all.filter(([, v]) => v > 0).slice(0, 5), k = new Card('stats', 630, 430, mode, 'Public GitHub numbers: ' + L.map(([a, b]) => `${b} ${a.toLowerCase()}`).join(', ') + '.').title('stats', 'public work').sampled();
  const top = Math.max(...L.map(([, v]) => Math.log2(v + 1))), step = 550 / L.length; L.forEach(([a, v], i) => { const n = Math.max(1, Math.round(Math.log2(v + 1) / Math.max(top, 5) * 9)), x = 40 + i * step + (step - 62) / 2, base = 366; for (let b = 0; b < n; b++) for (const q of [0, 1]) k.sq(x + q * 32, base - b * 26 - 22, 29 - 5, k.c.squares[Math.min(4, 2 + Math.floor(b / n * 3))], i * .22 + b * .09, 'd'); k.text(x + 28, base - n * 26 - 12, String(v), 28, { bold: 1, anchor: 'middle', delay: i * .22 + n * .09 + .2 }).text(x + 28, 398, a, 16, { fill: k.c.dim, anchor: 'middle' }); }); await k.save();
}
async function languages(mode) {
  const sum = gh.languages.reduce((n, l) => n + l.size, 0) || 1; let L = gh.languages.slice(0, 5).map(l => ({ ...l, pc: l.size / sum * 100 })); const rest = 100 - L.reduce((n, l) => n + l.pc, 0); if (rest > .5) L.push({ name: 'Other', color: '#8b8b8b', pc: rest });
  // Whole squares that always add up to 100.
  L.forEach(l => l.n = Math.floor(l.pc)); [...L].sort((a, b) => b.pc % 1 - a.pc % 1).slice(0, 100 - L.reduce((n, l) => n + l.n, 0)).forEach(l => l.n++); L = L.filter(l => l.n);
  const k = new Card('languages', 630, 430, mode, 'Languages in public code: ' + L.map(l => `${l.name} ${l.n}%`).join(', ') + '.').title('languages', '1 square = 1%').sampled(); let i = 0; for (const l of L) for (let q = 0; q < l.n; q++, i++) k.sq(40 + (i % 10) * 31, 84 + Math.floor(i / 10) * 31, 27, l.color, i * .028);
  L.forEach((l, j) => { const y = 108 + j * 46; k.sq(376, y - 14, 16, l.color).text(404, y, l.name, 18, { bold: 1 }).text(590, y, l.n + '%', 18, { fill: k.c.dim, anchor: 'end' }); }); await k.save();
}
const nice = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), span = l => l.length ? l.length > 1 ? `${nice(l[0].date)} to ${nice(l.at(-1).date)}` : nice(l[0].date) : 'starts with the next one', dayS = n => `${n} ${n === 1 ? 'day' : 'days'}`;
async function streak(mode) {
  const { best, now } = streaks, k = new Card('streak', 1280, 300, mode, `${gh.total} contributions in the last year. Current streak ${dayS(now.length)}. Longest streak ${dayS(best.length)}.`, 14).title('streak', 'the last 12 months').sampled(), p = 17.2, hot = new Map(best.map((d, i) => [d.date, i]));
  gh.weeks.forEach((w, x) => w.forEach(d => { const y = new Date(d.date).getUTCDay(), px = 40 + x * p, py = 112 + y * p; k.sq(px, py, 14, k.c.squares[Math.min(3, d.level)], .1 + x * .022, 'f'); if (hot.has(d.date)) k.add(`<rect x="${n1(px - 1.5)}" y="${n1(py - 1.5)}" width="17" height="17" rx="4" fill="${k.c.squares[mode === 'dark' ? 4 : 3]}" stroke="${k.c.text}" stroke-width="2" class="p" ${at(2 + Math.min(4, hot.get(d.date) * .3))}/>`); }));
  let last = ''; gh.weeks.forEach((w, x) => { const m = new Date(w[0].date).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }); if (m !== last && x < 51 && (last || new Date(w[0].date).getUTCDate() < 15)) k.text(40 + x * p, 100, m, 14, { fill: k.c.dim }); last = m; });
  [[String(gh.total), 'contributions', 'in the last year'], [dayS(now.length), 'current streak', span(now)], [dayS(best.length), 'longest streak', span(best)]].forEach(([a, b, c], i) => { const y = 84 + i * 70; k.text(976, y + 10, a, 28, { bold: 1, fill: k.c.accent, delay: .6 + i * .4 }).text(976, y + 33, `${b}, ${c}`, 14, { fill: k.c.dim }); }); await k.save();
}
const COLOR = { JavaScript: '#f1e05a', TypeScript: '#3178c6', PHP: '#777bb4', Python: '#3572A5', HTML: '#e34c26', CSS: '#663399' };
async function projects(mode) {
  await new Card('projects', 1280, 88, mode, 'Projects').title('projects', `ls ~/projects | wc -l  ${cfg.projects.length}`).save();
  for (const [i, p] of cfg.projects.entries()) { const wide = !i && cfg.projects.length % 2, W = wide ? 1280 : 630, H = wide ? 200 : 250, k = new Card('project-' + (i + 1), W, H, mode, `${p.name}: ${p.text} ${p.language}.`), S = k.c.squares, r = dice(parseInt(hash(p.name), 16)); k.sq(36, 40, 16, S[3], 0).text(66, 57, p.name, 27, { bold: 1 });
    // A small mirrored pattern made from the project's name.
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { const on = r() < .55, f = on ? S[2 + Math.floor(r() * 2)] : S[0]; for (const q of x === 2 ? [2] : [x, 4 - x]) k.sq(W - 124 + q * 18, 32 + y * 18, 15, f, .3 + (q + y) * .09); }
    wrap(p.text, wide ? 78 : 33).slice(0, 4).forEach((l, j) => k.text(36, 97 + j * 27, l, 19, { fill: k.c.dim })); let x = 36; k.add(`<circle cx="${x + 7}" cy="${H - 32}" r="7" fill="${COLOR[p.language] || S[3]}"/>`).text(x + 22, H - 26, p.language, 17, {}); x += 22 + p.language.length * 10.2 + 24;
    for (const t of p.tags) { const w = t.length * 9 + 22; k.add(`<rect x="${n1(x)}" y="${H - 46}" width="${w}" height="28" rx="7" fill="${k.c.tile}" stroke="${k.c.border}"/>`).text(x + 11, H - 27, t, 15, { fill: k.c.accent }); x += w + 8; } await k.save(); }
}
async function links(mode) { for (const l of cfg.links) { const k = new Card('link-' + l.name.toLowerCase(), 300, 96, mode, l.name), w = 40 + 16 + l.name.length * 16.8, x = (300 - w) / 2; k.add(logo(k, l.name, x, 28, 40)).text(x + 56, 58, l.name, 28, { bold: 1 }); await k.save(); } }
async function footer(mode) {
  const k = new Card('footer', 1280, 190, mode, 'git push origin main. Everything up-to-date.').text(40, 58, '$', 22, { fill: k0(mode), bold: 1 }).text(66, 58, 'git push origin main', 22, { bold: 1 }), n = 48, p = 25; for (let i = 0; i < n; i++) k.sq(40 + i * p, 84, 21, k.c.squares[0]).sq(40 + i * p, 84, 21, k.c.squares[Math.min(4, 2 + Math.floor(i / n * 2))], .3 + i * .055); k.text(40, 154, 'Everything up-to-date', 22, { fill: k.c.accent, delay: 3.2 }); await k.save();
}
const k0 = m => cfg.colours[m].dim;

rmSync(new URL('cards/', here), { recursive: true, force: true }); mkdirSync(new URL('cards/', here)); const alts = {}; { const save = Card.prototype.save; Card.prototype.save = function () { alts[this.name] = this.alt; return save.call(this); }; }
for (const mode of ['light', 'dark']) for (const draw of [header, about, stack, stats, languages, streak, projects, links, footer]) await draw(mode);
const pic = (name, width, link) => { const x = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><img src="profile/cards/${name}-light.svg" width="${width}" alt="${esc(alts[name])}"></picture>`; return link ? `<a href="${esc(link)}">${x}</a>` : x; };
// With an odd number of projects the first one gets a full-width card.
const odd = cfg.projects.length % 2, P = cfg.projects.map((p, i) => pic('project-' + (i + 1), odd && !i ? '100%' : '49%', p.link)), pairs = P.reduce((a, x, i) => { (odd ? i && i % 2 === 0 : i % 2) ? a[a.length - 1] += '\n' + x : a.push(x); return a; }, []);
writeFileSync(new URL('../README.md', here), ['<!-- Drawn by profile/render.mjs. Edit profile/config.json instead of this file. -->', ...['header', 'about', 'stack'].map(n => pic(n, '100%')), pic('stats', '49%') + '\n' + pic('languages', '49%'), pic('streak', '100%'), pic('projects', '100%'), ...pairs, cfg.links.map(l => pic('link-' + l.name.toLowerCase(), '23%', l.link)).join('\n'), pic('footer', '100%')].map((s, i) => i ? `<p align="center">\n${s}\n</p>` : s).join('\n\n') + '\n');
console.log(`Drew ${Object.keys(alts).length} cards in light and dark${real ? '' : ' with sample data'}.`);
