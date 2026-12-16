import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CONFIG_PATH = resolve(__dirname, 'config.json');
const DATA_PATH = resolve(__dirname, 'data', 'github.json');
const CARDS_DIR = resolve(__dirname, 'cards');
const README_PATH = resolve(ROOT, 'README.md');

const FONT_REGULAR_PATH = resolve(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = resolve(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

// --- 5x7 Pixel Font for Header Name (uppercase A-Z, 0-9, space, -, _) ---
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const LANG_COLORS = {
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Vue: '#41B883',
  Python: '#A78BFA',
  Java: '#ED8B00',
  Go: '#00ADD8',
  HTML: '#E34F26',
  CSS: '#F472B6',
  Other: '#8C7A77',
};

// Build lookup map of simple-icons by slug once
const ICON_BY_SLUG = new Map();
for (const value of Object.values(simpleIcons)) {
  if (value && typeof value === 'object' && value.slug && value.path) {
    ICON_BY_SLUG.set(value.slug, value);
  }
}

// Custom fallback line/vector icons for logos missing from simple-icons
const CUSTOM_ICONS = {
  linkedin: {
    hex: '0A66C2',
    type: 'line',
    svg: `<rect x="3" y="3" width="18" height="18" rx="3.2" fill="none" stroke="CURRENT" stroke-width="1.9"/>
      <line x1="7.5" y1="10.5" x2="7.5" y2="16.5" stroke="CURRENT" stroke-width="2" stroke-linecap="round"/>
      <circle cx="7.5" cy="7.5" r="1.2" fill="CURRENT"/>
      <path d="M11.5 16.5V10.5M11.5 13C11.5 11.2 13 10.3 14.5 10.3C16 10.3 16.8 11.3 16.8 13V16.5" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  mail: {
    hex: 'E1141A',
    type: 'line',
    svg: `<rect x="2.5" y="4.5" width="19" height="15" rx="2.5" fill="none" stroke="CURRENT" stroke-width="1.9"/>
      <path d="M3.5 6L12 12.8L20.5 6" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  repo: {
    hex: 'E1141A',
    type: 'line',
    svg: `<path d="M5 3.5H17.5C18.3 3.5 19 4.2 19 5V19.5C19 20.1 18.5 20.5 18 20.5H6.5C5.1 20.5 4 19.4 4 18V5.5C4 4.4 4.4 3.5 5 3.5Z" fill="none" stroke="CURRENT" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M4 17C4 16 4.9 15.2 6 15.2H19" fill="none" stroke="CURRENT" stroke-width="1.8"/>
      <line x1="8" y1="7.5" x2="15" y2="7.5" stroke="CURRENT" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="8" y1="11" x2="13" y2="11" stroke="CURRENT" stroke-width="1.8" stroke-linecap="round"/>`,
  },
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function mixHex(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let x = seed >>> 0;
  return () => {
    x = (1664525 * x + 1013904223) >>> 0;
    return x / 0xffffffff;
  };
}

function formatNumber(n) {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[(m || 1) - 1]} ${String(d || 1).padStart(2, '0')}`;
}

function formatDateRange(start, end) {
  if (!start || !end) return 'No active streak';
  if (start === end) return formatDateShort(start);
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

function wrapText(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// --- Font subsetting ---
const regularFontBuf = await readFile(FONT_REGULAR_PATH);
const boldFontBuf = await readFile(FONT_BOLD_PATH);

async function buildFontCss(regularChars, boldChars) {
  const regSet = [...new Set((regularChars + ' ').split(''))].join('');
  const boldSet = [...new Set((boldChars + ' ').split(''))].join('');

  const [regSub, boldSub] = await Promise.all([
    subsetFont(regularFontBuf, regSet, { targetFormat: 'woff2' }),
    subsetFont(boldFontBuf, boldSet, { targetFormat: 'woff2' }),
  ]);

  return `@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff2;base64,${regSub.toString('base64')}') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('data:font/woff2;base64,${boldSub.toString('base64')}') format('woff2');
}`;
}

function renderIcon(slug, x, y, size, mode, palette) {
  const si = ICON_BY_SLUG.get(slug);
  if (si) {
    let color = '#' + si.hex;
    if (slug === 'openjdk') {
      color = '#ED8B00';
    } else {
      const lum = luminance(color);
      if (mode === 'dark' && lum < 0.14) color = palette.text;
      if (mode === 'light' && lum > 0.85) color = '#C49A00';
    }
    const scale = size / 24;
    return `<g transform="translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${color}"/></g>`;
  }
  const custom = CUSTOM_ICONS[slug] || CUSTOM_ICONS.repo;
  let color = '#' + custom.hex;
  if (mode === 'dark' && luminance(color) < 0.14) color = palette.text;
  const scale = size / 24;
  return `<g transform="translate(${x.toFixed(2)}, ${y.toFixed(2)}) scale(${scale.toFixed(4)})">${custom.svg.replaceAll('CURRENT', color)}</g>`;
}

// --- Sample Data (used only when profile/data/github.json does not exist) ---
function createSampleData() {
  const rng = seededRand(20260508);
  const weeks = [];
  const endDate = new Date('2026-12-16T00:00:00Z');
  const totalDays = 52 * 7;
  const startDate = new Date(endDate.getTime() - (totalDays - 1) * 86400000);

  let totalContributions = 0;
  const streakStartIdx = 268;
  const streakLen = 19;
  const curStreakLen = 6;

  let dayIdx = 0;
  for (let w = 0; w < 52; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(startDate.getTime() + dayIdx * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      let count = 0;
      let level = 0;

      if (dayIdx >= streakStartIdx && dayIdx < streakStartIdx + streakLen) {
        level = 2 + Math.floor(rng() * 3);
        count = level * 3 + Math.floor(rng() * 3);
      } else if (dayIdx >= totalDays - curStreakLen) {
        level = 1 + Math.floor(rng() * 3);
        count = level * 2 + 1;
      } else {
        const r = rng();
        if (r > 0.56) {
          level = r > 0.93 ? 4 : r > 0.84 ? 3 : r > 0.70 ? 2 : 1;
          count = level === 4 ? 11 : level === 3 ? 6 : level === 2 ? 3 : 1;
        }
      }

      totalContributions += count;
      days.push({ date: iso, count, level });
      dayIdx++;
    }
    weeks.push(days);
  }

  const flat = weeks.flat();
  return {
    isSample: true,
    stats: {
      commits: 412,
      prs: 28,
      issues: 14,
      stars: 19,
      repos: 31,
      followers: 12,
    },
    languages: [
      { name: 'TypeScript', color: '#3178C6', percent: 34 },
      { name: 'JavaScript', color: '#F7DF1E', percent: 25 },
      { name: 'Vue', color: '#41B883', percent: 15 },
      { name: 'Java', color: '#ED8B00', percent: 12 },
      { name: 'Python', color: '#A78BFA', percent: 9 },
      { name: 'Go', color: '#00ADD8', percent: 5 },
    ],
    calendar: {
      totalContributions,
      weeks,
      longestStreak: {
        count: streakLen,
        start: flat[streakStartIdx].date,
        end: flat[streakStartIdx + streakLen - 1].date,
      },
      currentStreak: {
        count: curStreakLen,
        start: flat[totalDays - curStreakLen].date,
        end: flat[totalDays - 1].date,
      },
    },
  };
}

// --- Portrait Mosaic Generator (40x40 grid, 7 accent shades + empty background) ---
async function buildPortraitGrid(avatarConfig) {
  const GRID = 40;
  const imgPath = resolve(ROOT, avatarConfig.file);
  const meta = await sharp(imgPath).metadata();
  const crop = avatarConfig.crop || { top: 0.03, left: 0.14, width: 0.68, height: 0.68 };

  const extractOpts = {
    left: Math.max(0, Math.round(meta.width * crop.left)),
    top: Math.max(0, Math.round(meta.height * crop.top)),
    width: Math.min(meta.width, Math.round(meta.width * crop.width)),
    height: Math.min(meta.height, Math.round(meta.height * crop.height)),
  };
  if (extractOpts.left + extractOpts.width > meta.width) {
    extractOpts.width = meta.width - extractOpts.left;
  }
  if (extractOpts.top + extractOpts.height > meta.height) {
    extractOpts.height = meta.height - extractOpts.top;
  }

  const { data } = await sharp(imgPath)
    .extract(extractOpts)
    .resize(GRID, GRID, { fit: 'cover', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgb = [];
  for (let i = 0; i < GRID * GRID; i++) {
    rgb.push([data[i * 3], data[i * 3 + 1], data[i * 3 + 2]]);
  }

  // Border flood-fill background detection (works on both plain light & plain studio-gradient backgrounds)
  const isBg = new Uint8Array(GRID * GRID);
  const visited = new Uint8Array(GRID * GRID);
  const queue = [];

  // Sample average border color from top-left and top-right corners (5x5 each)
  const borderSamples = [];
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      borderSamples.push(rgb[y * GRID + x]);
      borderSamples.push(rgb[y * GRID + (GRID - 1 - x)]);
    }
  }
  const avgBg = borderSamples
    .reduce((acc, c) => [acc[0] + c[0], acc[1] + c[1], acc[2] + c[2]], [0, 0, 0])
    .map((v) => v / borderSamples.length);

  const colorDist = (c1, c2) =>
    Math.hypot(c1[0] - c2[0], c1[1] - c2[1], c1[2] - c2[2]);

  // Seed top, left, and right edges where pixels are reasonably close to corner background
  const trySeed = (x, y) => {
    const idx = y * GRID + x;
    if (visited[idx]) return;
    const c = rgb[idx];
    if (colorDist(c, avgBg) < 52) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue.push(idx);
    }
  };
  for (let x = 0; x < GRID; x++) trySeed(x, 0);
  for (let y = 0; y < GRID; y++) {
    trySeed(0, y);
    trySeed(GRID - 1, y);
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const idx = queue.shift();
    const x = idx % GRID;
    const y = Math.floor(idx / GRID);
    const cur = rgb[idx];

    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
      const nIdx = ny * GRID + nx;
      if (visited[nIdx]) continue;
      const nc = rgb[nIdx];
      // Prevent leaking into warm skin tones or very dark hair/clothing
      const isWarmSkin = nc[0] > nc[2] + 10 && nc[0] > 95;
      const luma = 0.299 * nc[0] + 0.587 * nc[1] + 0.114 * nc[2];
      const avgBgLuma = 0.299 * avgBg[0] + 0.587 * avgBg[1] + 0.114 * avgBg[2];
      const tooDark = avgBgLuma > 65 && luma < 48;

      if (!isWarmSkin && !tooDark && colorDist(nc, cur) < 22 && colorDist(nc, avgBg) < 62) {
        visited[nIdx] = 1;
        isBg[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }

  // Remove small disconnected foreground islands (e.g. stray shoulder tip) so portrait silhouette stays clean
  const compVisited = new Uint8Array(GRID * GRID);
  const components = [];
  for (let i = 0; i < GRID * GRID; i++) {
    if (isBg[i] || compVisited[i]) continue;
    const comp = [];
    const q = [i];
    compVisited[i] = 1;
    while (q.length > 0) {
      const cur = q.shift();
      comp.push(cur);
      const cx = cur % GRID;
      const cy = Math.floor(cur / GRID);
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
        const nIdx = ny * GRID + nx;
        if (!isBg[nIdx] && !compVisited[nIdx]) {
          compVisited[nIdx] = 1;
          q.push(nIdx);
        }
      }
    }
    components.push(comp);
  }
  components.sort((a, b) => b.length - a.length);
  for (let c = 1; c < components.length; c++) {
    if (components[c].length < 40) {
      for (const idx of components[c]) isBg[idx] = 1;
    }
  }

  // Compute luminance on foreground pixels and normalize with gentle percentile contrast stretch
  const fgLumas = [];
  const lumas = new Float32Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    const [r, g, b] = rgb[i];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    lumas[i] = l;
    if (!isBg[i]) fgLumas.push(l);
  }
  fgLumas.sort((a, b) => a - b);
  const lo = fgLumas[Math.floor(fgLumas.length * 0.03)] ?? 10;
  const hi = fgLumas[Math.floor(fgLumas.length * 0.97)] ?? 245;
  const span = Math.max(1, hi - lo);

  // Return 40x40 levels: 0 = background (empty), 1..7 = darkest..brightest foreground shade
  const levels = new Uint8Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    if (isBg[i]) {
      levels[i] = 0;
    } else {
      let norm = (lumas[i] - lo) / span;
      norm = Math.max(0, Math.min(1, norm));
      // Mild S-curve / gamma lift so facial features & eyes stay crisp
      norm = Math.pow(norm, 0.9);
      levels[i] = 1 + Math.min(6, Math.floor(norm * 7));
    }
  }
  return { size: GRID, levels };
}

function getPortraitPalette(palette, mode) {
  const s = palette.squares;
  // 0 = empty, 1..7 = 7 shades of accent (flipped between light & dark so face always reads clearly)
  if (mode === 'dark') {
    // Dark mode: 1 = darkest shadow/hair -> 7 = brightest skin highlight
    return [
      s[0],                         // 0: empty background square
      mixHex(s[0], s[1], 0.55),     // 1: deep hair/turtleneck shadow
      s[1],                         // 2: dark shadow
      mixHex(s[1], s[2], 0.55),     // 3: mid-dark contour
      s[2],                         // 4: midtone
      s[3],                         // 5: bright midtone
      s[4],                         // 6: highlight
      mixHex(s[4], '#FFF0EE', 0.36) // 7: brightest face specular highlight
    ];
  }
  // Light mode: inverted! 1 = darkest hair/contour (deepest crimson) -> 7 = brightest skin highlight (pale blush)
  return [
    s[0],                         // 0: empty background square
    mixHex(s[4], '#3A0406', 0.32),// 1: deep hair/glasses
    s[4],                         // 2: dark contour
    mixHex(s[3], s[4], 0.45),     // 3: shadow
    s[3],                         // 4: midtone
    s[2],                         // 5: light midtone
    s[1],                         // 6: highlight
    mixHex(s[0], s[1], 0.48),     // 7: softest skin highlight
  ];
}

// --- Shared SVG Wrapper ---
function wrapSvg({ width, height, fontCss, styleCss, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
${fontCss}
    svg { font-family: 'JetBrains Mono', monospace; shape-rendering: geometricPrecision; }
${styleCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
${body}
</svg>
`;
}

function sectionHeader(title, meta, width, palette, { isSample = false } = {}) {
  const samplePill = isSample
    ? `<g transform="translate(${width - 134}, 24)">
        <rect x="0" y="0" width="102" height="22" rx="6" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
        <text x="51" y="15" text-anchor="middle" font-size="11" font-weight="400" fill="${palette.secondary}">Sample data</text>
      </g>`
    : '';
  return `<g>
    <rect x="36" y="30" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
    <text x="56" y="40" font-size="16" font-weight="700" fill="${palette.text}">${esc(title)}</text>
    <text x="${56 + title.length * 10 + 16}" y="40" font-size="13.5" font-weight="400" fill="${palette.secondary}">${esc(meta)}</text>
    ${samplePill}
  </g>`;
}

// ============================================================================
// 1. HEADER CARD (1280 x 420)
// ============================================================================
async function renderHeaderCard(config, portrait, mode, palette) {
  const W = 1280;
  const H = 420;
  const shades = getPortraitPalette(palette, mode);

  // Left: 40x40 portrait mosaic (356x356 at x=34, y=32)
  const pX = 34;
  const pY = 32;
  const cell = 7.4;
  const step = 8.9;
  const WAVES = 20;
  const mosaicRects = [];

  for (let y = 0; y < portrait.size; y++) {
    for (let x = 0; x < portrait.size; x++) {
      const lvl = portrait.levels[y * portrait.size + x];
      const rx = (pX + x * step).toFixed(1);
      const ry = (pY + y * step).toFixed(1);
      if (lvl === 0) {
        mosaicRects.push(
          `<rect x="${rx}" y="${ry}" width="${cell}" height="${cell}" rx="1.5" fill="${shades[0]}" opacity="${mode === 'dark' ? '0.65' : '0.85'}"/>`
        );
      } else {
        const wave = Math.min(WAVES - 1, Math.floor(((x + y) / (portrait.size * 2 - 2)) * WAVES));
        mosaicRects.push(
          `<rect class="m w${wave}" x="${rx}" y="${ry}" width="${cell}" height="${cell}" rx="1.5" fill="${shades[lvl]}"/>`
        );
      }
    }
  }

  // Right: 5x7 pixel-font name on contribution grid
  const name = config.headerName.toUpperCase().slice(0, 8);
  const letterCols = name.length * 5 + Math.max(0, name.length - 1);
  const gridCols = Math.max(35, letterCols + 2);
  const gridRows = 9;
  const startCol = Math.floor((gridCols - letterCols) / 2);
  const startRow = 1;

  const isLetterCell = new Set();
  for (let i = 0; i < name.length; i++) {
    const ch = PIXEL_FONT[name[i]] || PIXEL_FONT[' '];
    const baseC = startCol + i * 6;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (ch[r][c] === '1') {
          isLetterCell.add(`${baseC + c},${startRow + r}`);
        }
      }
    }
  }

  const gAreaX = 428;
  const gAreaY = 36;
  const gAreaW = 816;
  const gPitch = gAreaW / gridCols;
  const gGap = 3.2;
  const gSize = +(gPitch - gGap).toFixed(2);
  const rng = seededRand(9001);

  const nameRects = [];
  const bgGraphRects = [];
  const letterFill = mode === 'dark' ? '#FF3B40' : '#E1141A';
  const letterGlow = mode === 'dark' ? '#FF8A8D' : '#9A0B10';

  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const cx = (gAreaX + c * gPitch).toFixed(1);
      const cy = (gAreaY + r * gPitch).toFixed(1);
      const key = `${c},${r}`;
      const randLevel = rng() > 0.62 ? (rng() > 0.85 ? 3 : rng() > 0.72 ? 2 : 1) : 0;

      // Base empty cell always visible underneath
      bgGraphRects.push(
        `<rect x="${cx}" y="${cy}" width="${gSize}" height="${gSize}" rx="3" fill="${palette.squares[0]}"/>`
      );

      if (isLetterCell.has(key)) {
        const colDelay = ((c / gridCols) * 1.9).toFixed(2);
        const sweepDelay = (3.8 + (c / gridCols) * 1.4).toFixed(2);
        nameRects.push(
          `<rect class="nm" style="animation-delay:${colDelay}s" x="${cx}" y="${cy}" width="${gSize}" height="${gSize}" rx="3" fill="${letterFill}"/>` +
          `<rect class="sw" style="animation-delay:${sweepDelay}s" x="${cx}" y="${cy}" width="${gSize}" height="${gSize}" rx="3" fill="${letterGlow}"/>`
        );
      } else if (randLevel > 0) {
        const bgDelay = ((c / gridCols) * 0.5).toFixed(2);
        bgGraphRects.push(
          `<rect class="bg-noise" style="animation-delay:${bgDelay}s" x="${cx}" y="${cy}" width="${gSize}" height="${gSize}" rx="3" fill="${palette.squares[randLevel]}"/>`
        );
      }
    }
  }

  const gridBottomY = gAreaY + gridRows * gPitch;
  const roleY = Math.round(gridBottomY + 56);
  const locY = roleY + 38;

  const waveDelays = Array.from({ length: WAVES }, (_, i) =>
    `.w${i} { animation-delay: ${(i * 0.09).toFixed(2)}s; }`
  ).join('\n    ');

  const styleCss = `
    .m {
      transform-box: fill-box;
      transform-origin: center;
      animation: mosaicPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    ${waveDelays}
    @keyframes mosaicPop {
      0%, 2%   { opacity: 0; transform: scale(0.35); }
      10%, 84% { opacity: 1; transform: scale(1); }
      92%, 100%{ opacity: 0; transform: scale(0.35); }
    }
    .bg-noise {
      animation: noiseFade 12s ease-in-out infinite;
    }
    @keyframes noiseFade {
      0%, 6%   { opacity: 0.78; }
      16%, 84% { opacity: 0.08; }
      93%, 100%{ opacity: 0.78; }
    }
    .nm {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLit 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes nameLit {
      0%, 6%   { opacity: 0; transform: scale(0.45); }
      14%, 84% { opacity: 1; transform: scale(1); }
      92%, 100%{ opacity: 0; transform: scale(0.45); }
    }
    .sw {
      opacity: 0;
      animation: nameSweep 12s ease-in-out infinite;
    }
    @keyframes nameSweep {
      0%, 10%  { opacity: 0; }
      16%      { opacity: 0.75; }
      24%, 100%{ opacity: 0; }
    }
    .meta-fade {
      animation: metaReveal 12s ease-out infinite;
    }
    @keyframes metaReveal {
      0%, 10%  { opacity: 0; transform: translateY(6px); }
      20%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100%{ opacity: 0; transform: translateY(6px); }
    }
  `;

  const roleLines = wrapText(config.role, 56);
  const roleSvg = roleLines
    .map(
      (line, idx) =>
        `<text x="${gAreaX}" y="${roleY + idx * 28}" font-size="18.5" font-weight="700" fill="${palette.text}">${esc(line)}</text>`
    )
    .join('\n    ');
  const finalLocY = roleY + (roleLines.length - 1) * 28 + 34;

  const fontCss = await buildFontCss(config.location, config.role);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  <rect x="${pX - 8}" y="${pY - 8}" width="${Math.round(portrait.size * step + 14)}" height="${Math.round(portrait.size * step + 14)}" rx="10" fill="${palette.surface}" opacity="0.55"/>
  <g>${mosaicRects.join('')}</g>
  <g>${bgGraphRects.join('')}</g>
  <g>${nameRects.join('')}</g>
  <g class="meta-fade">
    ${roleSvg}
    <rect x="${gAreaX}" y="${finalLocY - 11}" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
    <text x="${gAreaX + 18}" y="${finalLocY}" font-size="15.5" font-weight="400" fill="${palette.secondary}">${esc(config.location)}</text>
  </g>`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 2. ABOUT CARD (1280 x 368) - git log --graph
// ============================================================================
async function renderAboutCard(config, mode, palette) {
  const W = 1280;
  const commits = config.about.slice(0, 6);
  const rowStartY = 98;
  const rowGap = 46;
  const H = rowStartY + (commits.length - 1) * rowGap + 48;

  const lineX = 52;
  const lineTop = rowStartY;
  const lineBottom = rowStartY + (commits.length - 1) * rowGap;
  const lineLen = Math.max(1, lineBottom - lineTop);

  let regChars = 'about git log --graph ';
  let boldChars = 'about (HEAD -> main) ';

  const rowsSvg = commits
    .map((item, idx) => {
      const y = rowStartY + idx * rowGap;
      const hash = shortHash(`${item.message}|${item.date}`);
      const delay = (idx * 0.24).toFixed(2);
      const isHead = idx === 0;
      const headTag = isHead ? '(HEAD -> main) ' : '';

      regChars += hash + item.message + item.date;
      if (isHead) boldChars += headTag;

      const nodeFill = isHead ? palette.accent : palette.card;
      const nodeStroke = isHead ? palette.accent : palette.accent;
      const msgX = isHead ? 276 : 148;

      return `<g class="row" style="animation-delay:${delay}s">
      <rect x="${lineX - 5.5}" y="${y - 5.5}" width="11" height="11" rx="3" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="2.2"/>
      <text x="78" y="${y + 5}" font-size="14" font-weight="400" fill="${palette.secondary}">${esc(hash)}</text>
      ${isHead ? `<text x="148" y="${y + 5}" font-size="14" font-weight="700" fill="${mode === 'dark' ? '#FF5A5E' : '#E1141A'}">${esc('(HEAD -> main)')}</text>` : ''}
      <text x="${msgX}" y="${y + 5}" font-size="15" font-weight="400" fill="${palette.text}">${esc(item.message)}</text>
      <text x="${W - 38}" y="${y + 5}" text-anchor="end" font-size="13.5" font-weight="400" fill="${palette.secondary}">${esc(item.date)}</text>
    </g>`;
    })
    .join('\n    ');

  const styleCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch 12s ease-out infinite;
    }
    @keyframes drawBranch {
      0%, 2%   { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
      18%, 85% { stroke-dashoffset: 0; opacity: 1; }
      93%, 100%{ stroke-dashoffset: ${lineLen}; opacity: 0.2; }
    }
    .row {
      animation: rowIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes rowIn {
      0%, 3%   { opacity: 0; transform: translateX(-10px); }
      11%, 85% { opacity: 1; transform: translateX(0); }
      93%, 100%{ opacity: 0; transform: translateX(-10px); }
    }
  `;

  const fontCss = await buildFontCss(regChars, boldChars);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${sectionHeader('about', 'git log --graph', W, palette)}
  <line class="branch-line" x1="${lineX}" y1="${lineTop}" x2="${lineX}" y2="${lineBottom}" stroke="${palette.accent}" stroke-width="2.4" stroke-linecap="round"/>
  ${rowsSvg}`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 3. STACK CARD (1280 x 386) - 8 square tiles per row, flipping in
// ============================================================================
async function renderStackCard(config, mode, palette) {
  const W = 1280;
  const items = config.stack.slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(items.length / cols);
  const tileW = 136;
  const tileH = 126;
  const gapX = 16;
  const gapY = 16;
  const startX = 40;
  const startY = 74;
  const H = startY + rows * tileH + (rows - 1) * gapY + 34;

  const meta = `ls ~/stack | wc -l  ${items.length}`;
  let regChars = meta + ' ';
  let boldChars = 'stack ';

  const tilesSvg = items
    .map((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const delay = (idx * 0.08).toFixed(2);
      regChars += item.name;

      const iconSvg = renderIcon(item.icon, x + tileW / 2 - 20, y + 24, 40, mode, palette);
      return `<g class="tile" style="animation-delay:${delay}s">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.2"/>
      ${iconSvg}
      <text x="${x + tileW / 2}" y="${y + tileH - 22}" text-anchor="middle" font-size="13.5" font-weight="400" fill="${palette.text}">${esc(item.name)}</text>
    </g>`;
    })
    .join('\n    ');

  const styleCss = `
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes tileFlip {
      0%, 2%   { opacity: 0; transform: scaleX(0.08) scaleY(0.92); }
      11%, 85% { opacity: 1; transform: scaleX(1) scaleY(1); }
      93%, 100%{ opacity: 0; transform: scaleX(0.08) scaleY(0.92); }
    }
  `;

  const fontCss = await buildFontCss(regChars, boldChars);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${sectionHeader('stack', meta, W, palette)}
  ${tilesSvg}`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 4. STATS CARD (630 x 368, half width) - stacked square towers on log scale
// ============================================================================
async function renderStatsCard(ghData, mode, palette) {
  const W = 630;
  const H = 368;
  const stats = ghData.stats;
  const metrics = [
    { label: 'Commits', value: stats.commits },
    { label: 'PRs', value: stats.prs },
    { label: 'Issues', value: stats.issues },
    { label: 'Stars', value: stats.stars },
    { label: 'Repos', value: stats.repos },
  ];

  const maxLog = Math.max(1.5, ...metrics.map((m) => Math.log10((m.value || 0) + 1)));
  const maxRows = 9;
  const sq = 16;
  const gap = 4;
  const colPitch = 110;
  const firstCenterX = 95;
  const baseY = 304;

  let regChars = 'gh api /stats Sample data ';
  let boldChars = 'stats ';

  const towersSvg = metrics
    .map((m, mIdx) => {
      const valStr = formatNumber(m.value || 0);
      regChars += m.label;
      boldChars += valStr;

      // Log-scaled tower height (1..9 rows of 2 squares each, or 0 if strictly 0 -> 1 faint base row)
      const ratio = Math.log10((m.value || 0) + 1) / maxLog;
      const activeRows = m.value > 0 ? Math.max(1, Math.min(maxRows, Math.round(ratio * maxRows))) : 0;

      const cx = firstCenterX + mIdx * colPitch;
      const leftX = cx - sq - gap / 2;
      const rightX = cx + gap / 2;
      const blocks = [];

      // Faint background scaffold slots
      for (let r = 0; r < maxRows; r++) {
        const y = baseY - (r + 1) * (sq + gap);
        blocks.push(
          `<rect x="${leftX}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[0]}" opacity="0.55"/>` +
          `<rect x="${rightX}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[0]}" opacity="0.55"/>`
        );
      }

      // Active stacked squares dropping into place
      for (let r = 0; r < activeRows; r++) {
        const y = baseY - (r + 1) * (sq + gap);
        const shadeIdx = Math.min(4, 1 + Math.floor((r / Math.max(1, maxRows - 1)) * 3.6));
        const fill = palette.squares[shadeIdx];
        const delay = (mIdx * 0.14 + r * 0.08).toFixed(2);
        blocks.push(
          `<rect class="blk" style="animation-delay:${delay}s" x="${leftX}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${fill}"/>` +
          `<rect class="blk" style="animation-delay:${(Number(delay) + 0.03).toFixed(2)}s" x="${rightX}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${fill}"/>`
        );
      }

      const numY = baseY - Math.max(1, activeRows) * (sq + gap) - 12;
      const numDelay = (mIdx * 0.14 + activeRows * 0.08 + 0.12).toFixed(2);

      return `<g>
      ${blocks.join('\n      ')}
      <text class="num" style="animation-delay:${numDelay}s" x="${cx}" y="${numY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}">${esc(valStr)}</text>
      <text x="${cx}" y="${baseY + 26}" text-anchor="middle" font-size="13" font-weight="400" fill="${palette.secondary}">${esc(m.label)}</text>
    </g>`;
    })
    .join('\n    ');

  const styleCss = `
    .blk {
      animation: dropBlock 11s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes dropBlock {
      0%, 2%   { opacity: 0; transform: translateY(-24px); }
      10%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100%{ opacity: 0; transform: translateY(8px); }
    }
    .num {
      animation: numFade 11s ease-out infinite;
    }
    @keyframes numFade {
      0%, 6%   { opacity: 0; transform: translateY(-6px); }
      15%, 84% { opacity: 1; transform: translateY(0); }
      92%, 100%{ opacity: 0; transform: translateY(-6px); }
    }
  `;

  const fontCss = await buildFontCss(regChars, boldChars);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${sectionHeader('stats', 'gh api /stats', W, palette, { isSample: ghData.isSample })}
  <line x1="36" y1="${baseY + 4}" x2="${W - 36}" y2="${baseY + 4}" stroke="${palette.border}" stroke-width="1.2"/>
  ${towersSvg}`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 5. LANGUAGES CARD (630 x 368, half width) - 10x10 grid (1 square = 1%)
// ============================================================================
function allocate100Squares(langs) {
  if (!langs || langs.length === 0) {
    return [{ name: 'Code', color: '#E1141A', squares: 100 }];
  }
  const top = langs.slice(0, 5).map((l) => ({
    name: l.name,
    color: l.color || LANG_COLORS[l.name] || '#E1141A',
    percent: l.percent,
  }));
  const restPct = langs.slice(5).reduce((s, l) => s + l.percent, 0);
  if (restPct >= 0.5) {
    top.push({ name: 'Other', color: LANG_COLORS.Other, percent: restPct });
  }

  const totalPct = top.reduce((s, l) => s + l.percent, 0) || 100;
  const raw = top.map((l) => (l.percent / totalPct) * 100);
  const floors = raw.map((v) => Math.floor(v));
  let rem = 100 - floors.reduce((s, v) => s + v, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < rem; k++) {
    floors[order[k % order.length].i] += 1;
  }

  return top
    .map((l, i) => ({ ...l, squares: floors[i] }))
    .filter((l) => l.squares > 0);
}

async function renderLanguagesCard(ghData, mode, palette) {
  const W = 630;
  const H = 368;
  const allocated = allocate100Squares(ghData.languages);

  // Build 100 cell color array
  const cells = [];
  for (const lang of allocated) {
    for (let i = 0; i < lang.squares; i++) {
      cells.push(lang.color);
    }
  }

  const gridX = 36;
  const gridY = 76;
  const sq = 22;
  const gap = 4;
  const gridRects = [];

  for (let idx = 0; idx < 100; idx++) {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const x = gridX + c * (sq + gap);
    const y = gridY + r * (sq + gap);
    const delay = (idx * 0.018).toFixed(2);
    gridRects.push(
      `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${palette.squares[0]}"/>` +
      `<rect class="lsq" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cells[idx]}"/>`
    );
  }

  let regChars = '100 sq = 100% Sample data 1 square = 1% of code ';
  let boldChars = 'languages ';

  const legendX = 330;
  const legendStartY = 98;
  const legendGap = 36;
  const legendSvg = allocated
    .map((l, idx) => {
      const y = legendStartY + idx * legendGap;
      const pctStr = `${l.squares}%`;
      regChars += l.name + pctStr;
      boldChars += pctStr;
      const delay = (0.3 + idx * 0.16).toFixed(2);
      return `<g class="leg" style="animation-delay:${delay}s">
      <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="3.5" fill="${l.color}"/>
      <text x="${legendX + 24}" y="${y}" font-size="14.5" font-weight="400" fill="${palette.text}">${esc(l.name)}</text>
      <text x="${W - 36}" y="${y}" text-anchor="end" font-size="14.5" font-weight="700" fill="${palette.secondary}">${esc(pctStr)}</text>
    </g>`;
    })
    .join('\n    ');

  const styleCss = `
    .lsq {
      transform-box: fill-box;
      transform-origin: center;
      animation: sqFill 11s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes sqFill {
      0%, 2%   { opacity: 0; transform: scale(0.3); }
      9%, 85%  { opacity: 1; transform: scale(1); }
      92%, 100%{ opacity: 0; transform: scale(0.3); }
    }
    .leg {
      animation: legIn 11s ease-out infinite;
    }
    @keyframes legIn {
      0%, 4%   { opacity: 0; transform: translateX(8px); }
      14%, 85% { opacity: 1; transform: translateX(0); }
      92%, 100%{ opacity: 0; transform: translateX(8px); }
    }
  `;

  const fontCss = await buildFontCss(regChars, boldChars);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${sectionHeader('languages', '100 sq = 100%', W, palette, { isSample: ghData.isSample })}
  <g>${gridRects.join('')}</g>
  <g>${legendSvg}</g>
  <text x="${legendX}" y="330" font-size="12" font-weight="400" fill="${palette.secondary}">1 square = 1% of code</text>`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 6. STREAK CARD (1280 x 334) - Full year graph + longest streak highlight
// ============================================================================
async function renderStreakCard(ghData, mode, palette) {
  const W = 1280;
  const H = 334;
  const cal = ghData.calendar;
  const weeks = cal.weeks.slice(-53);
  const longest = cal.longestStreak || { count: 0, start: null, end: null };
  const current = cal.currentStreak || { count: 0, start: null, end: null };

  const graphX = 36;
  const graphY = 104;
  const sq = 13.5;
  const gap = 3.2;
  const pitch = sq + gap;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let regChars = '52w contribution graph Sample data Less More Total contributions Current streak Longest streak days JanFebMarAprMayJunJulAugSepOctNovDec0123456789–—- ';
  let boldChars = 'streak 0123456789,d ';

  // Month labels above calendar (avoid crowding at left edge)
  const monthLabels = [];
  let prevMonth = -1;
  let lastLabelWeek = -99;
  for (let w = 0; w < weeks.length; w++) {
    const firstDay = weeks[w]?.[0];
    if (!firstDay) continue;
    const m = Number(firstDay.date.slice(5, 7)) - 1;
    if (m !== prevMonth) {
      prevMonth = m;
      if (w - lastLabelWeek >= 3) {
        lastLabelWeek = w;
        const mx = (graphX + w * pitch).toFixed(1);
        monthLabels.push(
          `<text x="${mx}" y="${graphY - 12}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${months[m]}</text>`
        );
      }
    }
  }

  // Build squares + identify longest streak sequence order
  const baseSquares = [];
  const streakSquares = [];
  let streakStep = 0;
  const streakGlow = mode === 'dark' ? '#FF5A5E' : '#E1141A';
  const streakRing = mode === 'dark' ? '#FFF1EF' : '#9A0B10';

  for (let w = 0; w < weeks.length; w++) {
    const week = weeks[w];
    const colDelay = (w * 0.032).toFixed(2);
    for (let d = 0; d < week.length; d++) {
      const day = week[d];
      const x = (graphX + w * pitch).toFixed(1);
      const y = (graphY + d * pitch).toFixed(1);
      const fill = palette.squares[Math.max(0, Math.min(4, day.level || 0))];

      baseSquares.push(
        `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.6" fill="${palette.squares[0]}"/>`
      );
      if (day.level > 0) {
        baseSquares.push(
          `<rect class="cal" style="animation-delay:${colDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.6" fill="${fill}"/>`
        );
      }

      if (longest.start && longest.end && day.date >= longest.start && day.date <= longest.end) {
        const sDelay = (2.1 + streakStep * 0.085).toFixed(2);
        streakStep++;
        streakSquares.push(
          `<rect class="st-day" style="animation-delay:${sDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.6" fill="${streakGlow}" stroke="${streakRing}" stroke-width="1.3"/>`
        );
      }
    }
  }

  // Right stats panel (3 stacked boxes)
  const panelX = 954;
  const panelW = 290;
  const totalStr = formatNumber(cal.totalContributions || 0);
  const curStr = `${current.count || 0}d`;
  const longStr = `${longest.count || 0}d`;
  const curRange = formatDateRange(current.start, current.end);
  const longRange = formatDateRange(longest.start, longest.end);
  const firstIso = weeks[0]?.[0]?.date;
  const lastWeek = weeks[weeks.length - 1];
  const lastIso = lastWeek?.[lastWeek.length - 1]?.date;
  const yearRange = formatDateRange(firstIso, lastIso);

  regChars += curRange + longRange + yearRange;
  boldChars += totalStr + curStr + longStr;

  const statBoxes = [
    { label: 'Total contributions', value: totalStr, sub: yearRange, y: 74, highlight: false },
    { label: 'Current streak', value: curStr, sub: curRange, y: 152, highlight: false },
    { label: 'Longest streak', value: longStr, sub: longRange, y: 230, highlight: true },
  ];

  const rightPanelSvg = statBoxes
    .map((b, idx) => {
      const delay = (0.5 + idx * 0.25).toFixed(2);
      const borderColor = b.highlight ? palette.accent : palette.border;
      const valColor = b.highlight ? (mode === 'dark' ? '#FF5A5E' : '#E1141A') : palette.text;
      return `<g class="sbox" style="animation-delay:${delay}s">
      <rect x="${panelX}" y="${b.y}" width="${panelW}" height="68" rx="10" fill="${palette.surface}" stroke="${borderColor}" stroke-width="${b.highlight ? '1.5' : '1.2'}"/>
      <text x="${panelX + 16}" y="${b.y + 25}" font-size="12" font-weight="400" fill="${palette.secondary}">${esc(b.label)}</text>
      <text x="${panelX + 16}" y="${b.y + 52}" font-size="11.5" font-weight="400" fill="${palette.secondary}">${esc(b.sub)}</text>
      <text x="${panelX + panelW - 16}" y="${b.y + 44}" text-anchor="end" font-size="24" font-weight="700" fill="${valColor}">${esc(b.value)}</text>
    </g>`;
    })
    .join('\n    ');

  // Legend below graph
  const legendY = 264;
  const legendSquares = palette.squares
    .map(
      (col, i) =>
        `<rect x="${graphX + 42 + i * 18}" y="${legendY - 10}" width="12" height="12" rx="2.5" fill="${col}"/>`
    )
    .join('');

  const styleCss = `
    .cal {
      animation: calIn 14s ease-out infinite;
    }
    @keyframes calIn {
      0%, 2%   { opacity: 0; }
      10%, 86% { opacity: 1; }
      94%, 100%{ opacity: 0; }
    }
    .st-day {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakLight 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes streakLight {
      0%, 4%   { opacity: 0; transform: scale(0.5); }
      11%, 86% { opacity: 1; transform: scale(1.06); }
      94%, 100%{ opacity: 0; transform: scale(0.5); }
    }
    .sbox {
      animation: boxIn 14s ease-out infinite;
    }
    @keyframes boxIn {
      0%, 4%   { opacity: 0; transform: translateX(10px); }
      14%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100%{ opacity: 0; transform: translateX(10px); }
    }
  `;

  const fontCss = await buildFontCss(regChars, boldChars);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${sectionHeader('streak', '52w contribution graph', W, palette, { isSample: ghData.isSample })}
  <g>${monthLabels.join('')}</g>
  <g>${baseSquares.join('')}</g>
  <g>${streakSquares.join('')}</g>
  <g>
    <text x="${graphX}" y="${legendY}" font-size="11.5" font-weight="400" fill="${palette.secondary}">Less</text>
    ${legendSquares}
    <text x="${graphX + 42 + 5 * 18 + 6}" y="${legendY}" font-size="11.5" font-weight="400" fill="${palette.secondary}">More</text>
    <rect x="${graphX + 220}" y="${legendY - 10}" width="12" height="12" rx="2.5" fill="${streakGlow}" stroke="${streakRing}" stroke-width="1.2"/>
    <text x="${graphX + 239}" y="${legendY}" font-size="11.5" font-weight="400" fill="${palette.secondary}">Longest streak</text>
  </g>
  ${rightPanelSvg}`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 7. PROJECTS HEADING (1280 x 72) + 4 PROJECT CARDS (630 x 222)
// ============================================================================
async function renderProjectsHeadingCard(config, mode, palette) {
  const W = 1280;
  const H = 72;
  const meta = `${config.projects.length} featured repositories`;
  const fontCss = await buildFontCss(meta, 'projects');

  // Subtle decorative row of 12 squares on the right
  const deco = Array.from({ length: 12 }, (_, i) => {
    const x = W - 36 - (12 - i) * 16;
    const lvl = (i % 4) + 1;
    return `<rect class="dsq" style="animation-delay:${(i * 0.08).toFixed(2)}s" x="${x}" y="30" width="11" height="11" rx="2.5" fill="${palette.squares[lvl]}"/>`;
  }).join('');

  const styleCss = `
    .dsq {
      animation: decoPop 12s ease-out infinite;
    }
    @keyframes decoPop {
      0%, 3%   { opacity: 0.15; }
      12%, 85% { opacity: 1; }
      93%, 100%{ opacity: 0.15; }
    }
  `;

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  <rect x="36" y="31" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
  <text x="56" y="41" font-size="16" font-weight="700" fill="${palette.text}">projects</text>
  <text x="152" y="41" font-size="13.5" font-weight="400" fill="${palette.secondary}">${esc(meta)}</text>
  <g>${deco}</g>`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

async function renderProjectCard(project, index, mode, palette) {
  const W = 630;
  const H = 224;
  const langColor = LANG_COLORS[project.language] || palette.accent;
  const descLines = wrapText(project.description, 58).slice(0, 2);

  let regChars = project.description + project.language + project.tags.join('') + '↗ ';
  let boldChars = project.name + ' ';

  const descSvg = descLines
    .map(
      (line, idx) =>
        `<text x="34" y="${102 + idx * 24}" font-size="14" font-weight="400" fill="${palette.secondary}">${esc(line)}</text>`
    )
    .join('\n    ');

  // Tags aligned on bottom-right
  let tagCursorX = W - 34;
  const tagNodes = [];
  for (const tag of [...project.tags].reverse()) {
    const pillW = Math.max(54, tag.length * 8.2 + 22);
    tagCursorX -= pillW;
    tagNodes.push(
      `<g>
        <rect x="${tagCursorX.toFixed(1)}" y="166" width="${pillW.toFixed(1)}" height="26" rx="7" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${(tagCursorX + pillW / 2).toFixed(1)}" y="183" text-anchor="middle" font-size="11.5" font-weight="400" fill="${palette.secondary}">${esc(tag)}</text>
      </g>`
    );
    tagCursorX -= 8;
  }

  // Animated 14-square accent strip across top-right
  const stripCount = 10;
  const strip = Array.from({ length: stripCount }, (_, i) => {
    const x = 34 + i * 14;
    const delay = (index * 0.25 + i * 0.06).toFixed(2);
    const fill = i < 7 ? palette.squares[1 + (i % 4)] : palette.squares[0];
    return `<rect class="psq" style="animation-delay:${delay}s" x="${x}" y="22" width="10" height="10" rx="2.2" fill="${fill}"/>`;
  }).join('');

  const cardDelay = (index * 0.2).toFixed(2);
  const styleCss = `
    .psq {
      transform-box: fill-box;
      transform-origin: center;
      animation: pSq 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes pSq {
      0%, 2%   { opacity: 0; transform: scale(0.3); }
      10%, 85% { opacity: 1; transform: scale(1); }
      93%, 100%{ opacity: 0; transform: scale(0.3); }
    }
    .pbody {
      animation: pIn 12s ease-out infinite;
      animation-delay: ${cardDelay}s;
    }
    @keyframes pIn {
      0%, 3%   { opacity: 0; transform: translateY(6px); }
      13%, 85% { opacity: 1; transform: translateY(0); }
      93%, 100%{ opacity: 0; transform: translateY(6px); }
    }
  `;

  const fontCss = await buildFontCss(regChars, boldChars);

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  <g>${strip}</g>
  <g class="pbody">
    ${renderIcon('repo', 34, 48, 20, mode, palette)}
    <text x="64" y="64" font-size="18" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
    <text x="${W - 34}" y="64" text-anchor="end" font-size="16" font-weight="400" fill="${palette.accent}">↗</text>
    ${descSvg}
    <rect x="34" y="173" width="12" height="12" rx="3" fill="${langColor}"/>
    <text x="54" y="184" font-size="13.5" font-weight="400" fill="${palette.text}">${esc(project.language)}</text>
    ${tagNodes.join('\n    ')}
  </g>`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 8. LINKS CARDS (4 x 300 x 88)
// ============================================================================
async function renderLinkCard(link, index, mode, palette) {
  const W = 300;
  const H = 88;
  const delay = (index * 0.16).toFixed(2);
  const fontCss = await buildFontCss(link.handle, link.name);

  // 2x2 square motif on right
  const motif = [
    [0, 0, 2],
    [1, 0, 4],
    [0, 1, 1],
    [1, 1, 3],
  ]
    .map(
      ([cx, cy, lvl], i) =>
        `<rect class="ls" style="animation-delay:${(Number(delay) + i * 0.08).toFixed(2)}s" x="${W - 44 + cx * 12}" y="${33 + cy * 12}" width="9" height="9" rx="2" fill="${palette.squares[lvl]}"/>`
    )
    .join('');

  const styleCss = `
    .lwrap {
      animation: lIn 10s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      animation-delay: ${delay}s;
    }
    @keyframes lIn {
      0%, 2%   { opacity: 0; transform: translateY(6px); }
      12%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100%{ opacity: 0; transform: translateY(6px); }
    }
    .ls {
      transform-box: fill-box;
      transform-origin: center;
      animation: lSq 10s ease-out infinite;
    }
    @keyframes lSq {
      0%, 3%   { opacity: 0; transform: scale(0.3); }
      12%, 86% { opacity: 1; transform: scale(1); }
      94%, 100%{ opacity: 0; transform: scale(0.3); }
    }
  `;

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  <g class="lwrap">
    <rect x="18" y="19" width="50" height="50" rx="11" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.2"/>
    ${renderIcon(link.icon, 31, 32, 24, mode, palette)}
    <text x="82" y="42" font-size="15.5" font-weight="700" fill="${palette.text}">${esc(link.name)}</text>
    <text x="82" y="62" font-size="12" font-weight="400" fill="${palette.secondary}">${esc(link.handle)}</text>
  </g>
  <g>${motif}</g>`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// 9. FOOTER CARD (1280 x 112) - git push origin main -> Everything up-to-date
// ============================================================================
async function renderFooterCard(mode, palette) {
  const W = 1280;
  const H = 112;
  const cmdText = '$ git push origin main';
  const doneText = 'Everything up-to-date';
  const fontCss = await buildFontCss(cmdText + ' ' + doneText, cmdText + ' ' + doneText);

  const count = 70;
  const barX = 36;
  const barY = 66;
  const sq = 13.5;
  const gap = 3.8;
  const barSquares = [];

  for (let i = 0; i < count; i++) {
    const x = (barX + i * (sq + gap)).toFixed(1);
    const delay = (0.35 + i * 0.03).toFixed(2);
    const fill = i > count - 10 ? palette.squares[4] : i > count - 25 ? palette.squares[3] : palette.squares[2];
    barSquares.push(
      `<rect x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.squares[0]}"/>` +
      `<rect class="fsq" style="animation-delay:${delay}s" x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="2.5" fill="${fill}"/>`
    );
  }

  const styleCss = `
    .fsq {
      transform-box: fill-box;
      transform-origin: center;
      animation: barFill 10s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes barFill {
      0%, 2%   { opacity: 0; transform: scale(0.35); }
      7%, 86%  { opacity: 1; transform: scale(1); }
      94%, 100%{ opacity: 0; transform: scale(0.35); }
    }
    .done {
      animation: doneReveal 10s ease-out infinite;
    }
    @keyframes doneReveal {
      0%, 24%  { opacity: 0; transform: translateX(8px); }
      30%, 86% { opacity: 1; transform: translateX(0); }
      94%, 100%{ opacity: 0; transform: translateX(8px); }
    }
  `;

  const body = `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  <rect x="36" y="30" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
  <text x="56" y="40" font-size="15" font-weight="700" fill="${palette.text}">${esc(cmdText)}</text>
  <text class="done" x="${W - 36}" y="40" text-anchor="end" font-size="14" font-weight="700" fill="${mode === 'dark' ? '#FF5A5E' : '#E1141A'}">${esc(doneText)}</text>
  <g>${barSquares.join('')}</g>`;

  return wrapSvg({ width: W, height: H, fontCss, styleCss, body });
}

// ============================================================================
// README.md GENERATOR
// ============================================================================
function pictureTag(name, alt, widthAttr) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="./profile/cards/${name}-dark.svg" width="${widthAttr}"></picture>`;
}

function buildReadme(config) {
  const p = config.projects;
  const l = config.links;

  return `<p align="center">
  ${pictureTag('header', `${config.headerName} — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.username} — git log`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', `Tech stack (${config.stack.length} tools)`, '100%')}
</p>

<p align="center">
  ${pictureTag('stats', `${config.username} GitHub stats`, '49%')}&nbsp;${pictureTag('languages', `${config.username} top languages`, '49%')}
</p>

<p align="center">
  ${pictureTag('streak', `${config.username} 52-week contribution graph and streak`, '100%')}
</p>

<p align="center">
  ${pictureTag('projects-header', 'Featured projects', '100%')}
</p>

<p align="center">
  <a href="${esc(p[0].url)}">${pictureTag('project-1', `${p[0].name} — ${p[0].description}`, '49%')}</a>&nbsp;<a href="${esc(p[1].url)}">${pictureTag('project-2', `${p[1].name} — ${p[1].description}`, '49%')}</a>
</p>

<p align="center">
  <a href="${esc(p[2].url)}">${pictureTag('project-3', `${p[2].name} — ${p[2].description}`, '49%')}</a>&nbsp;<a href="${esc(p[3].url)}">${pictureTag('project-4', `${p[3].name} — ${p[3].description}`, '49%')}</a>
</p>

<p align="center">
  <a href="${esc(l[0].url)}">${pictureTag('link-1', `${l[0].name} (${l[0].handle})`, '23%')}</a>&nbsp;<a href="${esc(l[1].url)}">${pictureTag('link-2', `${l[1].name} (${l[1].handle})`, '23%')}</a>&nbsp;<a href="${esc(l[2].url)}">${pictureTag('link-3', `${l[2].name} (${l[2].handle})`, '23%')}</a>&nbsp;<a href="${esc(l[3].url)}">${pictureTag('link-4', `${l[3].name} (${l[3].handle})`, '23%')}</a>
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const ghData = existsSync(DATA_PATH)
    ? JSON.parse(await readFile(DATA_PATH, 'utf8'))
    : createSampleData();

  const portrait = await buildPortraitGrid(config.avatar);
  await mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];

  for (const mode of ['dark', 'light']) {
    const palette = config.theme[mode];

    const cards = [
      ['header', await renderHeaderCard(config, portrait, mode, palette)],
      ['about', await renderAboutCard(config, mode, palette)],
      ['stack', await renderStackCard(config, mode, palette)],
      ['stats', await renderStatsCard(ghData, mode, palette)],
      ['languages', await renderLanguagesCard(ghData, mode, palette)],
      ['streak', await renderStreakCard(ghData, mode, palette)],
      ['projects-header', await renderProjectsHeadingCard(config, mode, palette)],
      ...(await Promise.all(
        config.projects.slice(0, 4).map(async (proj, idx) => [
          `project-${idx + 1}`,
          await renderProjectCard(proj, idx, mode, palette),
        ])
      )),
      ...(await Promise.all(
        config.links.slice(0, 4).map(async (link, idx) => [
          `link-${idx + 1}`,
          await renderLinkCard(link, idx, mode, palette),
        ])
      )),
      ['footer', await renderFooterCard(mode, palette)],
    ];

    for (const [name, svg] of cards) {
      const file = resolve(CARDS_DIR, `${name}-${mode}.svg`);
      await writeFile(file, svg, 'utf8');
      outputs.push({ file: `${name}-${mode}.svg`, bytes: Buffer.byteLength(svg, 'utf8') });
    }
  }

  const readme = buildReadme(config);
  await writeFile(README_PATH, readme, 'utf8');

  const totalKb = (outputs.reduce((s, o) => s + o.bytes, 0) / 1024).toFixed(1);
  console.log(
    `[render] Generated ${outputs.length} SVG cards (${totalKb} KB total, data: ${ghData.isSample ? 'sample' : 'live GitHub'}) and updated README.md`
  );
}

main().catch((err) => {
  console.error('[render] Failed:', err);
  process.exit(1);
});
