// Gera os cards SVG animados do README (tudo feito de quadradinhos de contribuição).
// Uso: node scripts/build.mjs   (com GITHUB_TOKEN no ambiente busca dados reais; sem token usa data/snapshot.json)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import * as si from 'simple-icons';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const OUT = path.join(ROOT, 'dist');

const W = 840;
const T = 12; // segundos por ciclo: monta, segura, limpa, monta de novo
const MONO = "ui-monospace,SFMono-Regular,'SF Mono',Menlo,Consolas,'Liberation Mono',monospace";
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";

const THEMES = {
  dark: {
    bg: '#0d1117', border: '#30363d', empty: '#161b22', emptyStroke: 'rgba(240,246,252,0.03)',
    g: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
    text: '#e6edf3', muted: '#7d8590', faint: '#484f58', accent: '#39d353', hash: '#d29922', ref: '#2f81f7', tag: '#d2a8ff',
  },
  light: {
    bg: '#ffffff', border: '#d0d7de', empty: '#ebedf0', emptyStroke: 'rgba(27,31,36,0.04)',
    g: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
    text: '#1f2328', muted: '#656d76', faint: '#afb8c1', accent: '#1a7f37', hash: '#9a6700', ref: '#0969da', tag: '#8250df',
  },
};

// ---------- utilidades ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n) => Math.round(n * 100) / 100;
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const reseed = (s) => { seed = 0; for (const c of String(s)) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647; if (seed <= 0) seed += 2147483646; };
const sq = (x, y, s, fill, extra = '') => `<rect x="${r2(x)}" y="${r2(y)}" width="${s}" height="${s}" rx="${s > 8 ? 2 : 1.5}" fill="${fill}"${extra}/>`;
const emptyGrid = (id, x, y, cols, rows, pitch, size, fill) =>
  `<defs><pattern id="${id}" x="${r2(x)}" y="${r2(y)}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" rx="${size > 8 ? 2 : 1.5}" fill="${fill}"/></pattern></defs><rect x="${r2(x)}" y="${r2(y)}" width="${r2(cols * pitch)}" height="${r2(rows * pitch)}" fill="url(#${id})"/>`;
const d = (sec) => ` style="animation-delay:${r2(sec)}s"`;

// keyframes em % do ciclo T. "build": aparece rápido, segura e some — o atraso de cada elemento cria a onda.
const KF = `
@keyframes pop{0%{opacity:0;transform:scale(.2)}4%{opacity:1;transform:scale(1)}62%{opacity:1;transform:scale(1)}66%,100%{opacity:0;transform:scale(.2)}}
@keyframes fade{0%{opacity:0}4%{opacity:1}62%{opacity:1}66%,100%{opacity:0}}
@keyframes slide{0%{opacity:0;transform:translateX(-14px)}4%{opacity:1;transform:translateX(0)}62%{opacity:1;transform:translateX(0)}66%,100%{opacity:0;transform:translateX(0)}}
@keyframes flip{0%{opacity:0;transform:scaleX(0)}5%{opacity:1;transform:scaleX(1)}62%{opacity:1;transform:scaleX(1)}66%,100%{opacity:0;transform:scaleX(0)}}
@keyframes drop{0%{opacity:0;transform:translateY(-220px)}3%{opacity:1}6%{transform:translateY(0)}7%{transform:translateY(-7px)}8.5%{transform:translateY(0)}62%{opacity:1;transform:translateY(0)}66%,100%{opacity:0;transform:translateY(0)}}
@keyframes noiseout{0%,18%{opacity:1}22%,88%{opacity:0}92%,100%{opacity:1}}
@keyframes letterin{0%,22%{opacity:0}26%,84%{opacity:1}88%,100%{opacity:0}}
@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}
`;

function svg(w, h, theme, body, title, extraCss = '') {
  const t = THEMES[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
${KF}
.a{animation-duration:${T}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:cubic-bezier(.2,.7,.2,1);transform-box:fill-box;transform-origin:center}
.pop{animation-name:pop}.fade{animation-name:fade}.slide{animation-name:slide}.flip{animation-name:flip}.drop{animation-name:drop;transform-origin:bottom}
.noise{animation-name:noiseout}.letter{animation-name:letterin}
.mono{font-family:${MONO}}.sans{font-family:${SANS}}
${extraCss}
@media (prefers-reduced-motion:reduce){.a{animation:none!important}}
</style>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.bg}" stroke="${t.border}"/>
${body}
</svg>`;
}

function label(theme, x, y, txt) {
  const t = THEMES[theme];
  return `<text x="${x}" y="${y}" class="mono" font-size="12" fill="${t.muted}">${esc(txt)}</text>`;
}

// ---------- fonte 5x7 feita de quadrados ----------
const FONT = {
  A: '01110,10001,10001,11111,10001,10001,10001', B: '11110,10001,10001,11110,10001,10001,11110',
  C: '01110,10001,10000,10000,10000,10001,01110', D: '11110,10001,10001,10001,10001,10001,11110',
  E: '11111,10000,10000,11110,10000,10000,11111', F: '11111,10000,10000,11110,10000,10000,10000',
  G: '01110,10001,10000,10111,10001,10001,01111', H: '10001,10001,10001,11111,10001,10001,10001',
  I: '01110,00100,00100,00100,00100,00100,01110', J: '00111,00010,00010,00010,00010,10010,01100',
  K: '10001,10010,10100,11000,10100,10010,10001', L: '10000,10000,10000,10000,10000,10000,11111',
  M: '10001,11011,10101,10101,10001,10001,10001', N: '10001,10001,11001,10101,10011,10001,10001',
  O: '01110,10001,10001,10001,10001,10001,01110', P: '11110,10001,10001,11110,10000,10000,10000',
  Q: '01110,10001,10001,10001,10101,10010,01101', R: '11110,10001,10001,11110,10100,10010,10001',
  S: '01111,10000,10000,01110,00001,00001,11110', T: '11111,00100,00100,00100,00100,00100,00100',
  U: '10001,10001,10001,10001,10001,10001,01110', V: '10001,10001,10001,10001,10001,01010,00100',
  W: '10001,10001,10001,10101,10101,10101,01010', X: '10001,10001,01010,00100,01010,10001,10001',
  Y: '10001,10001,01010,00100,00100,00100,00100', Z: '11111,00001,00010,00100,01000,10000,11111',
  ' ': '00000,00000,00000,00000,00000,00000,00000', '-': '00000,00000,00000,11111,00000,00000,00000',
  '.': '00000,00000,00000,00000,00000,01100,01100',
};
function textMask(lines) {
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const widths = lines.map((l) => norm(l).length * 6 - 1);
  const cols = Math.max(...widths);
  const rows = lines.length * 7 + (lines.length - 1) * 2;
  const m = Array.from({ length: rows }, () => Array(cols).fill(0));
  lines.forEach((line, li) => {
    [...norm(line)].forEach((ch, ci) => {
      const g = (FONT[ch] || FONT[' ']).split(',');
      g.forEach((row, ry) => [...row].forEach((b, rx) => { if (b === '1') m[li * 9 + ry][ci * 6 + rx] = 1; }));
    });
  });
  return { m, cols, rows };
}

// ---------- foto -> grade 40x40 ----------
async function photoGrid() {
  const N = 40;
  const file = path.join(ROOT, cfg.photo.file);
  // se "url" estiver definido, baixa a foto (ex.: seu avatar do GitHub) e guarda em photo.file
  if (cfg.photo.url) {
    try {
      const res = await fetch(cfg.photo.url, { signal: AbortSignal.timeout(15000) });
      if (res.ok) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(await res.arrayBuffer())); }
    } catch { /* sem rede: usa o arquivo que já está no repo */ }
  }
  const img = sharp(file).greyscale();
  const meta = await img.metadata();
  const s = Math.min(meta.width, meta.height);
  const c = cfg.photo.crop || { x: (meta.width - s) / 2 / meta.width, y: (meta.height - s) / 2 / meta.height, size: s / Math.max(meta.width, meta.height) };
  const size = Math.round(c.size * Math.min(meta.width, meta.height));
  const left = Math.min(meta.width - size, Math.round(c.x * meta.width));
  const top = Math.min(meta.height - size, Math.round(c.y * meta.height));
  const raw = await sharp(file).greyscale().extract({ left, top, width: size, height: size })
    .resize(N, N, { kernel: 'lanczos3' }).raw().toBuffer();
  const vals = [...raw].sort((a, b) => a - b);
  const lo = vals[Math.floor(vals.length * 0.01)], hi = vals[Math.floor(vals.length * 0.995)];
  const norm = [...raw].map((r) => Math.max(0, Math.min(1, (r - lo) / Math.max(1, hi - lo))));
  // abaixo do "fundo" fica vazio; o resto é equalizado em 4 tons de verde para preservar olhos, barba, contornos
  const floor = cfg.photo.background ?? 0.08;
  const lit = norm.filter((v) => v >= floor).sort((a, b) => a - b);
  const q = (p) => lit[Math.floor(lit.length * p)] ?? 1;
  const th = [floor, q(0.3), q(0.58), q(0.82)];
  const grid = [];
  for (let y = 0; y < N; y++) {
    grid.push([]);
    for (let x = 0; x < N; x++) {
      const v = norm[y * N + x];
      grid[y].push(v < th[0] ? 0 : v < th[1] ? 1 : v < th[2] ? 2 : v < th[3] ? 3 : 4);
    }
  }
  return grid;
}

// ---------- dados do GitHub ----------
async function loadData() {
  const snapPath = path.join(ROOT, 'data', 'snapshot.json');
  const token = process.env.GH_STATS_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) return JSON.parse(fs.readFileSync(snapPath, 'utf8'));
  const q = `query($login:String!){user(login:$login){
    repositories(ownerAffiliations:OWNER,privacy:PUBLIC,first:100,orderBy:{field:PUSHED_AT,direction:DESC}){totalCount nodes{name isFork description stargazerCount primaryLanguage{name} languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}
    pullRequests{totalCount} issues{totalCount}
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST', headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'squares-readme' },
    body: JSON.stringify({ query: q, variables: { login: cfg.username } }),
  });
  const j = await res.json();
  if (!j.data?.user) { console.warn('GraphQL falhou, usando snapshot:', JSON.stringify(j).slice(0, 300)); return JSON.parse(fs.readFileSync(snapPath, 'utf8')); }
  const u = j.data.user;
  const own = u.repositories.nodes.filter((r) => !r.isFork);
  const languages = {};
  own.forEach((r) => r.languages.edges.forEach((e) => { languages[e.node.name] = (languages[e.node.name] || 0) + e.size; }));
  const cal = u.contributionsCollection.contributionCalendar;
  const data = {
    fetchedAt: new Date().toISOString().slice(0, 10), source: 'github',
    calendar: cal.weeks.flatMap((w) => w.contributionDays.map((x) => ({ date: x.date, count: x.contributionCount }))),
    totalContributions: cal.totalContributions,
    pullRequests: u.pullRequests.totalCount, issues: u.issues.totalCount,
    stars: own.reduce((a, r) => a + r.stargazerCount, 0), repos: u.repositories.totalCount, languages,
    repos_meta: Object.fromEntries(u.repositories.nodes.map((r) => [r.name, { desc: r.description || '', lang: r.primaryLanguage?.name || '', stars: r.stargazerCount }])),
  };
  fs.writeFileSync(snapPath, JSON.stringify(data, null, 1));
  return data;
}

// ---------- cards ----------
function header(theme, grid) {
  const t = THEMES[theme];
  const H = 330, P = 7, S = 6, ox = 26, oy = 25;
  let base = emptyGrid('pg', ox, oy, 40, 40, P, S, t.empty), px = '';
  const cx = 0, cy = 0; // a construção varre a diagonal a partir do canto superior esquerdo
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    const lv = grid[y][x];
    if (lv) {
      const delay = ((x - cx) + (y - cy)) / 78 * 3.6 + rand() * 0.35;
      // no tema claro os verdes escurecem com o nível; invertemos para a foto não virar um negativo
      const tone = theme === 'light' ? 5 - lv : lv;
      px += sq(ox + x * P, oy + y * P, S, t.g[tone], ` class="a pop"${d(delay)}`);
    }
  }
  // nome: começa como um gráfico de contribuição aleatório, depois os quadrados certos acendem
  const { m, cols, rows } = textMask(cfg.name);
  const NP = 10, NS = 8.5, gc = cols + 2, gr = rows + 2;
  const nx = 340 + (474 - gc * NP) / 2, ny = 34;
  let nb = emptyGrid('ng', nx, ny, gc, gr, NP, NS, t.empty), noise = '', letters = '';
  for (let y = 0; y < gr; y++) for (let x = 0; x < gc; x++) {
    const X = nx + x * NP, Y = ny + y * NP;
    const r = rand();
    const lv = r < 0.55 ? 0 : r < 0.75 ? 1 : r < 0.88 ? 2 : r < 0.96 ? 3 : 4;
    const delay = x / gc * 1.6 + rand() * 0.4;
    if (lv) noise += sq(X, Y, NS, t.g[lv], ` class="a noise"${d(delay)}`);
    const on = y >= 1 && y <= rows && x >= 1 && x <= cols && m[y - 1][x - 1];
    if (on) letters += sq(X, Y, NS, t.g[4], ` class="a letter"${d(delay)}`);
  }
  const ty = ny + gr * NP + 34;
  const info = `
<g class="a fade"${d(0.6)}>
  <text x="${nx}" y="${ty}" class="sans" font-size="17" font-weight="600" fill="${t.text}">${esc(cfg.tagline)}</text>
  <text x="${nx}" y="${ty + 26}" class="mono" font-size="13" fill="${t.muted}">@${esc(cfg.username)} · ${esc(cfg.location)}</text>
</g>`;
  return svg(W, H, theme, `<g>${base}</g><g>${px}</g><g>${nb}</g><g>${noise}</g><g>${letters}</g>${info}`, `${cfg.name.join(' ')} — ${cfg.tagline}`);
}

function about(theme) {
  const t = THEMES[theme];
  const lines = cfg.about, LH = 30, top = 62, gx = 40;
  const H = top + lines.length * LH + 24;
  reseed('about');
  let out = label(theme, 24, 32, '~/allan $ git log --oneline --graph');
  const y0 = top, y1 = top + (lines.length - 1) * LH, len = y1 - y0;
  const step = 0.55;
  out += `<line x1="${gx}" y1="${y0}" x2="${gx}" y2="${y1}" stroke="${t.g[3]}" stroke-width="2" stroke-dasharray="${len}" stroke-dashoffset="${len}">
  <animate attributeName="stroke-dashoffset" values="${len};${len};0;0;${len};${len}" keyTimes="0;0.02;${r2((lines.length - 1) * step / T + 0.02)};0.62;0.66;1" dur="${T}s" repeatCount="indefinite"/></line>`;
  const typeColor = { feat: t.accent, wip: t.hash, learn: t.ref, init: t.tag, fix: '#f85149' };
  lines.forEach((l, i) => {
    const y = top + i * LH;
    const hash = Array.from({ length: 7 }, () => '0123456789abcdef'[Math.floor(rand() * 16)]).join('');
    const ref = l.ref ? `<tspan fill="${t.hash}">(</tspan><tspan fill="${l.ref.startsWith('tag') ? t.tag : t.ref}">${esc(l.ref)}</tspan><tspan fill="${t.hash}">) </tspan>` : '';
    out += `<g class="a slide"${d(i * step)}>
  ${sq(gx - 6, y - 6, 12, t.g[4])}
  <text x="${gx + 20}" y="${y + 4.5}" class="mono" font-size="13.5" xml:space="preserve"><tspan fill="${t.hash}">${hash}</tspan> ${ref}<tspan fill="${typeColor[l.type] || t.accent}" font-weight="700">${esc(l.type)}:</tspan><tspan fill="${t.text}"> ${esc(l.msg)}</tspan></text>
</g>`;
  });
  return svg(W, H, theme, out, 'Sobre mim — git log');
}

function iconFor(name) {
  if (name.startsWith('text:')) { const [, txt, hex] = name.split(':'); return { text: txt, hex: hex ? '#' + hex : null, path: '' }; }
  if (si[name]) return { path: si[name].path, hex: '#' + si[name].hex };
  const custom = {
    linkedin: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z',
    mail: 'M2 5h20v14H2V5zm2 2v.5l8 5 8-5V7H4zm16 2.86-8 5-8-5V17h16V9.86z',
    globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.7 15.7 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.07 16zm2.95-8H5.07a7.99 7.99 0 0 1 4.33-3.56A15.7 15.7 0 0 0 8.02 8zM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96zM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38z',
  };
  return { path: custom[name] || custom.globe, hex: null };
}
function lum(hex) { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function contrast(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

function stack(theme) {
  const t = THEMES[theme];
  const items = cfg.stack, per = 7, gap = 12, bw = (W - 48 - gap * (per - 1)) / per, bh = 92;
  const rows = Math.ceil(items.length / per), top = 52;
  const H = top + rows * (bh + gap) + 12;
  let out = label(theme, 24, 32, '~/allan $ cat stack.txt');
  items.forEach((it, i) => {
    const col = i % per, row = Math.floor(i / per);
    const x = 24 + col * (bw + gap), y = top + row * (bh + gap);
    const ic = iconFor(it.icon);
    let color = ic.hex || t.text;
    if (contrast(color, t.empty) < 1.9) color = t.text;
    const s = 30 / 24;
    out += `<g class="a flip"${d(i * 0.22)}>
  <rect x="${r2(x)}" y="${y}" width="${r2(bw)}" height="${bh}" rx="6" fill="${t.empty}" stroke="${t.border}"/>
  ${sq(x + 6, y + 6, 6, t.g[2])}${sq(x + 14, y + 6, 6, t.g[1])}
  ${ic.text ? `<text x="${r2(x + bw / 2)}" y="${y + 43}" text-anchor="middle" class="sans" font-size="24" font-weight="800" letter-spacing="-1" fill="${color}">${esc(ic.text)}</text>` : `<path d="${ic.path}" fill="${color}" transform="translate(${r2(x + bw / 2 - 15)} ${y + 18}) scale(${s})"/>`}
  <text x="${r2(x + bw / 2)}" y="${y + bh - 14}" text-anchor="middle" class="sans" font-size="12" font-weight="600" fill="${t.text}">${esc(it.name)}</text>
</g>`;
  });
  return svg(W, H, theme, out, 'Stack — ferramentas');
}

function stats(theme, data) {
  const t = THEMES[theme];
  const items = [
    ['Contribuições', data.totalContributions, 'último ano'],
    ['Pull requests', data.pullRequests, 'total'],
    ['Issues', data.issues, 'total'],
    ['Estrelas', data.stars, 'nos meus repos'],
    ['Repositórios', data.repos, 'públicos'],
  ];
  const H = 330, base = 262, P = 15, S = 13, cw = (W - 48) / items.length;
  let out = label(theme, 24, 32, '~/allan $ gh api user --stats');
  out += `<line x1="24" y1="${base + 4}" x2="${W - 24}" y2="${base + 4}" stroke="${t.border}"/>`;
  items.forEach(([name, v, sub], i) => {
    const n = v <= 0 ? 0 : Math.min(12, Math.round(1 + 3.2 * Math.log2(v + 1)));
    const x0 = 24 + i * cw + cw / 2 - (3 * P) / 2;
    for (let k = 0; k < n; k++) {
      const row = k; // de baixo para cima
      const lv = Math.max(1, 4 - Math.floor(row / 4));
      for (let c = 0; c < 3; c++) {
        out += sq(x0 + c * P, base - (row + 1) * P, S, t.g[lv], ` class="a drop"${d(i * 0.35 + row * 0.13 + c * 0.03)}`);
      }
    }
    if (n === 0) for (let c = 0; c < 3; c++) out += sq(x0 + c * P, base - P, S, t.empty, ` class="a pop"${d(i * 0.35)}`);
    const topY = base - Math.max(1, n) * P - 14;
    out += `<g class="a fade"${d(i * 0.35 + n * 0.13 + 0.3)}>
  <text x="${r2(x0 + 1.5 * P - 1)}" y="${topY}" text-anchor="middle" class="sans" font-size="24" font-weight="700" fill="${t.text}">${v.toLocaleString('pt-BR')}</text></g>
<text x="${r2(x0 + 1.5 * P - 1)}" y="${base + 30}" text-anchor="middle" class="sans" font-size="13" font-weight="600" fill="${t.text}">${esc(name)}</text>
<text x="${r2(x0 + 1.5 * P - 1)}" y="${base + 48}" text-anchor="middle" class="mono" font-size="11" fill="${t.muted}">${esc(sub)}</text>`;
  });
  return svg(W, H, theme, out, 'Estatísticas do GitHub');
}

const LANG_COLORS = { JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5', Java: '#b07219', HTML: '#e34c26', CSS: '#663399', Shell: '#89e051', Go: '#00ADD8', Less: '#1d365d', Vue: '#41b883', Dockerfile: '#384d54', 'Jupyter Notebook': '#DA5B0B', Kotlin: '#A97BFF', 'C#': '#178600', Outros: '#8b949e' };
function languages(theme, data) {
  const t = THEMES[theme];
  const ex = new Set(cfg.languages?.exclude || []);
  const entries = Object.entries(data.languages).filter(([k]) => !ex.has(k)).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((a, b) => a + b[1], 0) || 1;
  const top = cfg.languages?.top || 6;
  let list = entries.slice(0, top);
  const rest = entries.slice(top).reduce((a, b) => a + b[1], 0);
  if (rest) list.push(['Outros', rest]);
  // maior resto: garante 100 quadrados
  let parts = list.map(([k, v]) => ({ k, exact: (v / total) * 100 }));
  parts.forEach((p) => (p.n = Math.floor(p.exact)));
  let left = 100 - parts.reduce((a, p) => a + p.n, 0);
  [...parts].sort((a, b) => (b.exact - b.n) - (a.exact - a.n)).slice(0, left).forEach((p) => p.n++);
  parts = parts.filter((p) => p.n > 0);
  const H = 360, P = 27, S = 23, ox = 24, oy = 54;
  let out = label(theme, 24, 32, '~/allan $ linguist --breakdown   # 1 quadrado = 1% do código');
  let idx = 0;
  const cells = [];
  parts.forEach((p, pi) => { for (let k = 0; k < p.n; k++) cells.push(pi); });
  for (let i = 0; i < 100; i++) {
    // ordem serpente, coluna por coluna, como o gráfico de contribuições
    const col = Math.floor(i / 10), row = col % 2 ? 9 - (i % 10) : i % 10;
    const x = ox + col * P, y = oy + row * P;
    out += sq(x, y, S, t.empty);
    const color = LANG_COLORS[parts[cells[i]].k] || t.g[3];
    out += sq(x, y, S, color, ` class="a pop"${d(i * 0.035)}`);
  }
  const lx = ox + 10 * P + 40;
  let acc = 0;
  parts.forEach((p, pi) => {
    const y = oy + 8 + pi * 38;
    const delay = acc * 0.035; acc += p.n;
    const color = LANG_COLORS[p.k] || t.g[3];
    const barW = 260 * (p.n / parts[0].n);
    out += `<g class="a fade"${d(delay)}>
  ${sq(lx, y, 14, color)}
  <text x="${lx + 24}" y="${y + 12}" class="sans" font-size="14" font-weight="600" fill="${t.text}">${esc(p.k)}</text>
  <text x="${lx + 400}" y="${y + 12}" text-anchor="end" class="mono" font-size="13" fill="${t.muted}">${p.exact.toFixed(1).replace('.', ',')}%</text>
  ${Array.from({ length: Math.max(1, Math.round(barW / 9)) }, (_, k) => sq(lx + 24 + k * 9, y + 20, 7, color, ' opacity="0.55"')).join('')}
</g>`;
  });
  return svg(W, H, theme, out, 'Linguagens');
}

function streak(theme, data) {
  const t = THEMES[theme];
  const cal = data.calendar;
  // agrupar em semanas começando no domingo
  const first = new Date(cal[0].date + 'T00:00:00Z');
  const pad = first.getUTCDay();
  const cells = [...Array(pad).fill(null), ...cal];
  const weeks = Math.ceil(cells.length / 7);
  const max = Math.max(1, ...cal.map((c) => c.count));
  const lvl = (c) => (c === 0 ? 0 : c >= max * 0.75 ? 4 : c >= max * 0.5 ? 3 : c >= max * 0.25 ? 2 : 1);
  // sequências
  let best = { len: 0, end: -1 }, cur = 0;
  cal.forEach((c, i) => { cur = c.count > 0 ? cur + 1 : 0; if (cur > best.len) best = { len: cur, end: i }; });
  let current = 0;
  for (let i = cal.length - 1; i >= 0; i--) { if (cal[i].count > 0) current++; else if (i === cal.length - 1) continue; else break; }
  const bestStart = best.end - best.len + 1;
  const P = 14.6, S = 11, ox = 24 + 26, oy = 64;
  const H = 250;
  let out = label(theme, 24, 32, '~/allan $ git streak --year');
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  let lastM = -1;
  const highlight = [];
  for (let w = 0; w < weeks; w++) {
    for (let dd = 0; dd < 7; dd++) {
      const c = cells[w * 7 + dd];
      if (!c) continue;
      const i = w * 7 + dd - pad;
      const x = ox + w * P, y = oy + dd * P;
      const dt = new Date(c.date + 'T00:00:00Z');
      if (dt.getUTCDate() <= 7 && dd === 0 && dt.getUTCMonth() !== lastM) {
        lastM = dt.getUTCMonth();
        if (w < weeks - 2) out += `<text x="${r2(x)}" y="${oy - 10}" class="sans" font-size="11" fill="${t.muted}">${months[lastM]}</text>`;
      }
      out += sq(x, y, S, t.empty);
      const lv = lvl(c.count);
      if (lv) out += sq(x, y, S, t.g[lv], ` class="a pop"${d(w * 0.045 + dd * 0.01)}`);
      if (best.len && i >= bestStart && i <= best.end) highlight.push([x, y, i - bestStart]);
    }
  }
  ['', 'seg', '', 'qua', '', 'sex', ''].forEach((s, i) => { if (s) out += `<text x="24" y="${oy + i * P + 9.5}" class="sans" font-size="10" fill="${t.muted}">${s}</text>`; });
  const stepH = Math.min(0.18, 1.4 / Math.max(1, highlight.length));
  const hBase = weeks * 0.045 + 0.4;
  highlight.forEach(([x, y, k]) => {
    out += `<rect x="${r2(x - 1.5)}" y="${r2(y - 1.5)}" width="${S + 3}" height="${S + 3}" rx="3" fill="${t.g[4]}" stroke="${t.text}" stroke-width="1.2" class="a pop"${d(hBase + k * stepH)}/>`;
  });
  const fmt = (i) => { const [y, m, dd] = cal[i].date.split('-'); return `${dd}/${m}`; };
  const sy = oy + 7 * P + 34;
  const blocks = [
    [`${data.totalContributions}`, 'contribuições no último ano'],
    [`${best.len} ${best.len === 1 ? 'dia' : 'dias'}`, best.len ? `maior sequência · ${fmt(bestStart)} – ${fmt(best.end)}` : 'maior sequência'],
    [`${current} ${current === 1 ? 'dia' : 'dias'}`, 'sequência atual'],
  ];
  blocks.forEach(([big, small], i) => {
    const x = 24 + i * 264;
    out += `<g class="a fade"${d(hBase + 0.2 + i * 0.25)}>
  <text x="${x}" y="${sy}" class="sans" font-size="22" font-weight="700" fill="${i === 1 ? t.accent : t.text}">${esc(big)}</text>
  <text x="${x}" y="${sy + 20}" class="mono" font-size="11.5" fill="${t.muted}">${esc(small)}</text></g>`;
  });
  return svg(W, H, theme, out, 'Contribuições e sequência');
}

function wrap(text, max) {
  const words = String(text).split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }
  if (cur.trim()) lines.push(cur.trim());
  if (lines.length > 2) { lines.length = 2; lines[1] = lines[1].replace(/\s*\S*$/, '') + '…'; }
  return lines;
}
function project(theme, p, data, idx) {
  const t = THEMES[theme];
  const w = 410, h = 132;
  const meta = (p.repo && data.repos_meta?.[p.repo]) || {};
  const desc = p.desc || meta.desc || '';
  const lang = p.lang || meta.lang || '';
  reseed(p.title);
  let out = '';
  // mini gráfico de contribuição no canto
  for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) {
    const X = w - 24 - 9 * 9 + x * 9, Y = 18 + y * 9;
    out += sq(X, Y, 7, t.empty);
    const r = rand();
    if (r > 0.5) out += sq(X, Y, 7, t.g[r > 0.92 ? 4 : r > 0.8 ? 3 : r > 0.65 ? 2 : 1], ` class="a pop"${d(0.2 + (x + y) * 0.06 + idx * 0.15)}`);
  }
  out += `<g class="a slide"${d(idx * 0.15)}>
  <text x="22" y="38" class="sans" font-size="16" font-weight="700" fill="${t.ref}">${esc(p.title)}</text>
  ${wrap(desc, 38).map((l, i) => `<text x="22" y="${64 + i * 19}" class="sans" font-size="13" fill="${t.muted}">${esc(l)}</text>`).join('')}
  ${lang ? `<rect x="22" y="${h - 28}" width="10" height="10" rx="2" fill="${LANG_COLORS[lang] || t.g[3]}"/><text x="38" y="${h - 19}" class="sans" font-size="12" fill="${t.muted}">${esc(lang)}${meta.stars ? `   ★ ${meta.stars}` : ''}</text>` : ''}
</g>`;
  return svg(w, h, theme, out, `Projeto: ${p.title}`);
}

function linkButton(theme, l, idx) {
  const t = THEMES[theme];
  const w = 172, h = 44;
  const ic = iconFor(l.icon);
  let out = '';
  for (let k = 0; k < 5; k++) out += sq(w - 16 - (4 - k) * 7, h / 2 - 2.5, 5, t.g[k], ` class="a pop"${d(idx * 0.2 + k * 0.12)}`);
  out += `<path d="${ic.path}" fill="${t.text}" transform="translate(16 13) scale(${18 / 24})"/>
<text x="44" y="27" class="sans" font-size="13.5" font-weight="600" fill="${t.text}">${esc(l.label)}</text>`;
  return svg(w, h, theme, out, l.label);
}

function footer(theme) {
  const t = THEMES[theme];
  const H = 168;
  const cmd = 'git push origin main';
  const cw = 8.43; // largura aproximada do caractere mono em 14px
  const k1 = 0.02, k2 = k1 + 0.12; // digitando
  let out = `<clipPath id="type"><rect x="46" y="20" height="30" width="0">
  <animate attributeName="width" values="0;0;${r2(cmd.length * cw + 4)};${r2(cmd.length * cw + 4)};0;0" keyTimes="0;${k1};${k2};0.62;0.66;1" dur="${T}s" repeatCount="indefinite"/></rect></clipPath>
<text x="24" y="40" class="mono" font-size="14" fill="${t.accent}" font-weight="700">$</text>
<text x="46" y="40" class="mono" font-size="14" fill="${t.text}" clip-path="url(#type)">${cmd}</text>`;
  const lines = ['Enumerating objects: 42, done.', 'Writing objects: 100% (42/42), done.'];
  lines.forEach((l, i) => { out += `<text x="24" y="${66 + i * 20}" class="mono a fade" font-size="12.5" fill="${t.muted}"${d(1.8 + i * 0.35)}>${esc(l)}</text>`; });
  const n = 48, P = 15.5;
  for (let i = 0; i < n; i++) {
    out += sq(24 + i * P, 104, 12, t.empty);
    out += sq(24 + i * P, 104, 12, t.g[1 + Math.min(3, Math.floor((i / n) * 4))], ` class="a pop"${d(2.6 + i * 0.03)}`);
  }
  out += `<text x="24" y="146" class="mono a fade" font-size="13.5" font-weight="700" fill="${t.accent}"${d(4.2)}>Everything up-to-date</text>
<text x="${W - 24}" y="146" text-anchor="end" class="mono a fade" font-size="11" fill="${t.muted}"${d(4.4)}>feito de quadradinhos · atualizado diariamente</text>`;
  return svg(W, H, theme, out, 'git push origin main — Everything up-to-date');
}

// ---------- main ----------
const data = await loadData();
const grid = await photoGrid();
for (const theme of ['dark', 'light']) {
  const dir = path.join(OUT, theme);
  fs.mkdirSync(dir, { recursive: true });
  reseed('header');
  const files = {
    'header.svg': header(theme, grid),
    'about.svg': about(theme),
    'stack.svg': stack(theme),
    'stats.svg': stats(theme, data),
    'languages.svg': languages(theme, data),
    'streak.svg': streak(theme, data),
    'footer.svg': footer(theme),
  };
  cfg.projects.forEach((p, i) => (files[`project-${i + 1}.svg`] = project(theme, p, data, i)));
  cfg.links.filter((l) => l.url).forEach((l, i) => (files[`link-${l.label.toLowerCase().replace(/[^a-z0-9]+/g, '')}.svg`] = linkButton(theme, l, i)));
  for (const [f, s] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), s);
}

// README
const pic = (f, alt, width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="./dist/dark/${f}"><img src="./dist/light/${f}" alt="${esc(alt)}"${width ? ` width="${width}"` : ' width="100%"'}></picture>`;
const projects = cfg.projects.map((p, i) => `<a href="${p.url}">${pic(`project-${i + 1}.svg`, p.title, '49%')}</a>`);
const links = cfg.links.filter((l) => l.url).map((l) => `<a href="${l.url}">${pic(`link-${l.label.toLowerCase().replace(/[^a-z0-9]+/g, '')}.svg`, l.label, '172')}</a>`);
const readme = `<!-- Gerado por scripts/build.mjs — edite config.json, não este arquivo. -->
<div align="center">

${pic('header.svg', `${cfg.name.join(' ')} — ${cfg.tagline}`)}

${pic('about.svg', 'Sobre mim')}

${pic('stack.svg', 'Stack')}

${pic('stats.svg', 'Estatísticas do GitHub')}

${pic('languages.svg', 'Linguagens')}

${pic('streak.svg', 'Contribuições e sequência')}

${projects.slice(0, 2).join('\n')}
${projects.slice(2).join('\n')}

${links.join('\n')}

${pic('footer.svg', 'git push origin main')}

</div>
`;
fs.writeFileSync(path.join(ROOT, 'README.md'), readme);
console.log(`ok · fonte de dados: ${data.source} (${data.fetchedAt}) · ${fs.readdirSync(path.join(OUT, 'dark')).length} cards por tema`);
