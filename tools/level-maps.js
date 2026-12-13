#!/usr/bin/env bun
// Generate the court fight atlas and the hub first-minute map from JSON.
// Usage: bun tools/level-maps.js
//        bun tools/level-maps.js --check
// No dependencies. Reads tools/court-map.json and tools/hub-flow.json.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const readJson = (name) => JSON.parse(readFileSync(`${root}/${name}`, 'utf8'));
const courtMap = readJson('tools/court-map.json');
const hub = readJson('tools/hub-flow.json');

const C = {
  bg: '#0a1019',
  panel: '#131e2c',
  court: '#101a26',
  line: '#2a3a4d',
  text: '#e8eef5',
  muted: '#8fa3b8',
  gold: '#f4b942',
  teal: '#31d0aa',
};

const esc = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&apos;');
const n = (value) => Number(value.toFixed(1));

function text(x, y, size, fill, value, { anchor = 'start', weight = 400, opacity = 1, mono = false } = {}) {
  const family = mono
    ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    : 'system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif';
  return `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${opacity === 1 ? '' : ` opacity="${opacity}"`}>${esc(value)}</text>`;
}

// ---------------------------------------------------------------- court atlas
const MAP = { width: 1600, height: 1250 };
const bounds = { minX: -16100, maxX: 16100, minY: -9250, maxY: 16250 };
const plot = { left: 70, right: 40, top: 130, bottom: 90 };
const scale = Math.min(
  (MAP.width - plot.left - plot.right) / (bounds.maxX - bounds.minX),
  (MAP.height - plot.top - plot.bottom) / (bounds.maxY - bounds.minY),
);
const plotW = (bounds.maxX - bounds.minX) * scale;
const plotH = (bounds.maxY - bounds.minY) * scale;
const offsetX = plot.left + (MAP.width - plot.left - plot.right - plotW) / 2;
const offsetY = plot.top;
const mx = (x) => offsetX + (x - bounds.minX) * scale;
const my = (y) => offsetY + (bounds.maxY - y) * scale;
const courtW = courtMap.floor.width * scale;
const courtH = courtMap.floor.depth * scale;
const totalProps = courtMap.courts.reduce((sum, court) => sum + court.props, 0);
const summary = `${courtMap.courts.length} courts / ${courtMap.courts.length} features / ${totalProps} base props / 0 live traces`;

function courtSvg(court) {
  const [cx, cy] = court.center;
  const x = mx(cx - courtMap.floor.width / 2);
  const y = my(cy + courtMap.floor.depth / 2);
  const w = courtW;
  const h = courtH;
  const [ax, ay] = court.spawnA;
  const [bx, by] = court.spawnB;
  const parts = [];

  parts.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="7" fill="${C.court}" stroke="${C.line}" stroke-width="1.4"/>`);

  // Three lane bands. These are a diagram: west, centre and east at fixed
  // fractions of the court, not a measurement of the saved props.
  for (const [left, tint] of [[0.14, 0.030], [0.41, 0.055], [0.68, 0.030]]) {
    parts.push(`<rect x="${n(x + w * left)}" y="${n(y + 8)}" width="${n(w * 0.18)}" height="${n(h - 16)}" fill="${C.teal}" opacity="${tint}"/>`);
  }
  parts.push(`<rect x="${n(x + w * 0.14)}" y="${n(y + 8)}" width="${n(w * 0.18)}" height="${n(h - 16)}" fill="none" stroke="${C.teal}" stroke-width="0.6" opacity="0.16"/>`);
  parts.push(`<rect x="${n(x + w * 0.68)}" y="${n(y + 8)}" width="${n(w * 0.18)}" height="${n(h - 16)}" fill="none" stroke="${C.teal}" stroke-width="0.6" opacity="0.16"/>`);

  // Spawn line.
  parts.push(`<line x1="${n(mx(ax))}" y1="${n(my(ay))}" x2="${n(mx(bx))}" y2="${n(my(by))}" stroke="${C.gold}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.42"/>`);

  // Centre cross.
  parts.push(`<path d="M ${n(mx(cx) - 7)} ${n(my(cy))} H ${n(mx(cx) + 7)} M ${n(mx(cx))} ${n(my(cy) - 7)} V ${n(my(cy) + 7)}" stroke="${C.muted}" stroke-width="1.2" opacity="0.8"/>`);

  // Spawn dots.
  parts.push(`<circle cx="${n(mx(ax))}" cy="${n(my(ay))}" r="4.6" fill="${C.teal}" stroke="${C.bg}" stroke-width="1.4"/>`);
  parts.push(`<circle cx="${n(mx(bx))}" cy="${n(my(by))}" r="4.6" fill="${C.teal}" stroke="${C.bg}" stroke-width="1.4"/>`);
  parts.push(text(mx(ax) + 7, my(ay) + 4, 13, C.teal, 'A'));
  parts.push(text(mx(bx) + 7, my(by) + 4, 13, C.teal, 'B'));

  // Number badge and labels.
  parts.push(`<circle cx="${n(x + 25)}" cy="${n(y + 24)}" r="16.5" fill="${C.panel}" stroke="${C.gold}" stroke-width="1.2"/>`);
  parts.push(text(x + 25, y + 31, 26, C.gold, court.id, { anchor: 'middle', weight: 700, mono: true }));
  parts.push(text(x + 48, y + 29, 21, C.text, court.name, { weight: 650 }));
  parts.push(text(x + 14, y + 52, 18, C.gold, court.feature, { opacity: 0.95 }));

  return parts.join('\n');
}

function atlasSvg() {
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${MAP.width}" height="${MAP.height}" viewBox="0 0 ${MAP.width} ${MAP.height}" role="img" aria-labelledby="title desc">`);
  parts.push(`<title id="title">Court fight map</title>`);
  parts.push(`<desc id="desc">Ten courts with spawn points, centre crosses, lane bands and one fight feature each. Saved coordinates; lane bands are design intent.</desc>`);
  parts.push(`<rect width="${MAP.width}" height="${MAP.height}" fill="${C.bg}"/>`);
  parts.push(text(offsetX, 48, 34, C.text, 'Court fight map', { weight: 700 }));
  parts.push(text(offsetX, 78, 16, C.muted, 'Ten courts, ten features. Saved coordinates; lane bands are design intent, not a measured trace.'));
  parts.push(text(offsetX, 106, 15, C.gold, summary, { mono: true }));

  // Hub sits in the middle of the U. Courts never overlap it because the map
  // uses one world scale.
  const hx = mx(hub.board.x - hub.floor.size / 2);
  const hy = my(hub.board.y + hub.floor.size / 2);
  const hw = hub.floor.size * scale;
  parts.push(`<rect x="${n(hx)}" y="${n(hy)}" width="${n(hw)}" height="${n(hw)}" rx="8" fill="${C.panel}" stroke="${C.gold}" stroke-width="1.4" opacity="0.96"/>`);
  parts.push(`<rect x="${n(hx + hw * 0.18)}" y="${n(hy + hw * 0.18)}" width="${n(hw * 0.64)}" height="${n(hw * 0.64)}" rx="4" fill="none" stroke="${C.line}" stroke-width="1"/>`);
  parts.push(text(hx + hw / 2, hy + hw / 2 - 16, 17, C.gold, 'HUB', { anchor: 'middle', weight: 700 }));
  parts.push(text(hx + hw / 2, hy + hw / 2 + 4, 12.5, C.text, '6000 x 6000', { anchor: 'middle', mono: true }));
  parts.push(text(hx + hw / 2, hy + hw / 2 + 22, 11.5, C.muted, '32 pads / 4 targets', { anchor: 'middle' }));

  for (const court of courtMap.courts) parts.push(courtSvg(court));

  // Legend.
  const ly = 1192;
  parts.push(`<circle cx="82" cy="${ly}" r="4.6" fill="${C.teal}"/>`);
  parts.push(text(94, ly + 5, 15, C.muted, 'spawn A/B'));
  parts.push(`<path d="M 208 ${ly - 6} H 220 M 214 ${ly - 12} V ${ly}" stroke="${C.muted}" stroke-width="1.2"/>`);
  parts.push(text(230, ly + 5, 15, C.muted, 'centre'));
  parts.push(`<rect x="326" y="${ly - 9}" width="26" height="18" fill="${C.teal}" fill-opacity="0.12" stroke="${C.teal}" stroke-width="0.6" stroke-opacity="0.3"/>`);
  parts.push(text(362, ly + 5, 15, C.muted, 'lane band (diagram)'));
  parts.push(`<rect x="548" y="${ly - 9}" width="26" height="18" rx="2" fill="${C.court}" stroke="${C.line}"/>`);
  parts.push(text(584, ly + 5, 15, C.muted, 'court edge 6700 x 5500'));
  parts.push(`<rect x="802" y="${ly - 9}" width="26" height="18" rx="2" fill="${C.panel}" stroke="${C.gold}"/>`);
  parts.push(text(838, ly + 5, 15, C.muted, 'hub 6000 x 6000'));

  // North arrow.
  parts.push(`<path d="M 1512 168 V 132 M 1504 142 L 1512 130 L 1520 142" stroke="${C.muted}" stroke-width="1.4" fill="none"/>`);
  parts.push(text(1512, 122, 15, C.muted, 'N', { anchor: 'middle', weight: 700 }));

  // Scale bar: 2000 uu = 20 m.
  const bar = 2000 * scale;
  parts.push(`<path d="M 1372 1216 H ${n(1372 + bar)} M 1372 1210 V 1222 M ${n(1372 + bar)} 1210 V 1222" stroke="${C.muted}" stroke-width="1.4"/>`);
  parts.push(text(1372, 1205, 13, C.muted, '0'));
  parts.push(text(1372 + bar, 1205, 13, C.muted, '20 m', { anchor: 'middle' }));

  // Honest note.
  parts.push(text(offsetX, 1222, 13, C.muted, 'No live trace. Run tools/court-audit.js in RapidHub for measured lanes.', { opacity: 0.9 }));

  parts.push('</svg>');
  return parts.join('\n') + '\n';
}

// ---------------------------------------------------------------- hub map
const HUB = { width: 900, height: 900 };
const hubFloor = { x: 110, y: 145, size: 680 };
const hubScale = hubFloor.size / hub.floor.size;
const hx = (x) => hubFloor.x + hubFloor.size / 2 + x * hubScale;
const hy = (y) => hubFloor.y + hubFloor.size / 2 - y * hubScale;

function hubSvg() {
  const p = [];
  p.push(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 ${HUB.width} ${HUB.height}" role="img" aria-labelledby="title desc">`);
  p.push(`<title id="title">Hub first minute</title>`);
  p.push(`<desc id="desc">Top-down warmup hub with eight start pads, one board, four crates, two benches, four target directions and five first-minute beats.</desc>`);
  p.push(`<rect width="${HUB.width}" height="${HUB.height}" fill="${C.bg}"/>`);
  p.push(text(50, 48, 32, C.text, 'Hub first minute', { weight: 700 }));
  p.push(text(50, 74, 14, C.muted, '6000 x 6000 as-built floor. Pad ring is approximate; target positions are directions, not exact coordinates.'));
  p.push(text(50, 96, 12.5, C.gold, '8 start pads / 24 overflow pads / 1 board / 6 cover / 4 targets', { mono: true }));

  p.push(`<rect x="${hubFloor.x}" y="${hubFloor.y}" width="${hubFloor.size}" height="${hubFloor.size}" rx="8" fill="${C.court}" stroke="${C.line}" stroke-width="1.6"/>`);
  p.push(`<rect x="${hubFloor.x + 10}" y="${hubFloor.y + 10}" width="${hubFloor.size - 20}" height="${hubFloor.size - 20}" rx="4" fill="none" stroke="${C.line}" stroke-width="0.8" opacity="0.55"/>`);

  // Board.
  const board = 42;
  p.push(`<rect x="${n(hx(0) - board / 2)}" y="${n(hy(0) - board / 2)}" width="${board}" height="${board}" rx="3" fill="${C.panel}" stroke="${C.gold}" stroke-width="2"/>`);
  p.push(text(hx(0), hy(0) + 4, 10, C.gold, 'BOARD', { anchor: 'middle', weight: 700 }));
  p.push(text(hx(0), hy(0) + 34, 11, C.muted, 'Challenge / rematch', { anchor: 'middle' }));

  // Pads.
  for (const pad of hub.pads.start) {
    p.push(`<circle cx="${n(hx(pad.x))}" cy="${n(hy(pad.y))}" r="9" fill="${C.teal}" opacity="0.22" stroke="${C.teal}" stroke-width="1.2"/>`);
    p.push(text(hx(pad.x), hy(pad.y) + 3.6, 9.5, C.teal, pad.id, { anchor: 'middle', mono: true, weight: 700 }));
  }

  // Cover.
  for (const piece of hub.cover) {
    if (piece.kind === 'bench') {
      p.push(`<rect x="${n(hx(piece.x) - 35)}" y="${n(hy(piece.y) - 9)}" width="70" height="18" rx="3" fill="${C.gold}" opacity="0.22" stroke="${C.gold}" stroke-width="1"/>`);
    } else {
      p.push(`<rect x="${n(hx(piece.x) - 13)}" y="${n(hy(piece.y) - 13)}" width="26" height="26" rx="2" fill="${C.gold}" opacity="0.18" stroke="${C.gold}" stroke-width="1"/>`);
    }
  }

  // Beat route and markers.
  const beatPoints = [
    [0, 2750],
    [0, 1600],
    [1600, 700],
    [500, 0],
    [1600, -700],
  ];
  p.push(`<polyline points="${beatPoints.map(([x, y]) => `${n(hx(x))},${n(hy(y))}`).join(' ')}" fill="none" stroke="${C.teal}" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.55"/>`);
  const beatLabels = ['spawn', 'cover', 'exchange', 'board', 'duel'];
  beatPoints.forEach(([x, y], index) => {
    const px = hx(x);
    const py = hy(y);
    p.push(`<circle cx="${n(px)}" cy="${n(py)}" r="11" fill="${C.gold}" stroke="${C.bg}" stroke-width="1.4"/>`);
    p.push(text(px, py + 4, 12, C.bg, String(index + 1), { anchor: 'middle', mono: true, weight: 700 }));
    p.push(text(px + 15, py + 4, 10, C.muted, beatLabels[index], { opacity: 0.85 }));
  });

  // Target directions outside the floor.
  const targets = [
    { name: 'North', x: 450, y: 122, anchor: 'middle', arrow: 'M 442 132 L 450 142 L 458 132' },
    { name: 'South', x: 450, y: 850, anchor: 'middle', arrow: 'M 442 838 L 450 828 L 458 838' },
    { name: 'West', x: 86, y: 487, anchor: 'end', arrow: 'M 90 479 L 100 487 L 90 495' },
    { name: 'East', x: 822, y: 487, anchor: 'start', arrow: 'M 810 479 L 800 487 L 810 495' },
  ];
  for (const target of targets) {
    p.push(`<path d="${target.arrow}" fill="none" stroke="${C.muted}" stroke-width="1.6"/>`);
    p.push(text(target.x, target.y, 11, C.muted, `TARGET ${target.name[0]}`, { anchor: target.anchor }));
  }

  // Scale bar.
  const hubBar = 2000 * hubScale;
  p.push(`<path d="M 126 ${hubFloor.y + hubFloor.size - 34} H ${n(126 + hubBar)} M 126 ${hubFloor.y + hubFloor.size - 40} V ${hubFloor.y + hubFloor.size - 28} M ${n(126 + hubBar)} ${hubFloor.y + hubFloor.size - 40} V ${hubFloor.y + hubFloor.size - 28}" stroke="${C.muted}" stroke-width="1.3"/>`);
  p.push(text(126, hubFloor.y + hubFloor.size - 46, 11, C.muted, '0'));
  p.push(text(126 + hubBar, hubFloor.y + hubFloor.size - 46, 11, C.muted, '20 m', { anchor: 'middle' }));

  // Legend.
  const ly = 862;
  p.push(`<circle cx="58" cy="${ly}" r="6" fill="${C.teal}" opacity="0.25" stroke="${C.teal}"/>`);
  p.push(text(70, ly + 4, 12, C.muted, 'pad'));
  p.push(`<rect x="152" y="${ly - 7}" width="14" height="14" fill="${C.panel}" stroke="${C.gold}"/>`);
  p.push(text(172, ly + 4, 12, C.muted, 'board'));
  p.push(`<rect x="270" y="${ly - 7}" width="14" height="14" fill="${C.gold}" opacity="0.2" stroke="${C.gold}"/>`);
  p.push(text(290, ly + 4, 12, C.muted, 'cover'));
  p.push(`<path d="M 392 ${ly - 7} L 399 ${ly} L 392 ${ly + 7}" fill="none" stroke="${C.muted}"/>`);
  p.push(text(406, ly + 4, 12, C.muted, 'target direction'));
  p.push(`<circle cx="562" cy="${ly}" r="8" fill="${C.gold}"/>`);
  p.push(text(576, ly + 4, 12, C.muted, 'beat 1-5'));

  p.push(text(58, 888, 11, C.muted, 'Design flow, not a measured walk. Pad ring approximate; target positions are directions.', { opacity: 0.9 }));
  p.push('</svg>');
  return p.join('\n') + '\n';
}

const atlas = atlasSvg();
const hubMap = hubSvg();

function write(path, content) {
  mkdirSync(dirname(`${root}/${path}`), { recursive: true });
  writeFileSync(`${root}/${path}`, content);
}

function validateData() {
  const fail = (message) => { throw new Error(message); };
  if (courtMap.courts.length !== 10) fail(`expected 10 courts, found ${courtMap.courts.length}`);
  if (totalProps !== 270) fail(`expected 270 base props, found ${totalProps}`);
  if (courtMap.floor.width !== 6700 || courtMap.floor.depth !== 5500) fail('court floor must be 6700 x 5500');
  if (hub.pads.start.length !== 8) fail(`expected 8 start pads, found ${hub.pads.start.length}`);
  if (hub.cover.length !== 6) fail(`expected 6 hub cover pieces, found ${hub.cover.length}`);
  if (hub.targets.length !== 4) fail(`expected 4 target directions, found ${hub.targets.length}`);
  if (hub.beats.length !== 5) fail(`expected 5 beats, found ${hub.beats.length}`);

  const ids = new Set();
  const centers = new Set();
  for (const court of courtMap.courts) {
    if (!/^\d{2}$/.test(court.id)) fail(`bad court id ${court.id}`);
    if (ids.has(court.id)) fail(`duplicate court id ${court.id}`);
    ids.add(court.id);
    const key = court.center.join(',');
    if (centers.has(key)) fail(`duplicate court centre ${key}`);
    centers.add(key);
    for (const [label, point] of [['spawn A', court.spawnA], ['spawn B', court.spawnB]]) {
      if (!Array.isArray(point) || point.length !== 2) fail(`court ${court.id} ${label} is not a point`);
      if (Math.abs(point[0] - court.center[0]) > courtMap.floor.width / 2) fail(`court ${court.id} ${label} is outside the floor in X`);
      if (Math.abs(point[1] - court.center[1]) > courtMap.floor.depth / 2) fail(`court ${court.id} ${label} is outside the floor in Y`);
    }
    if (!court.feature || !court.name) fail(`court ${court.id} is missing a name or feature`);
  }
  for (const pad of hub.pads.start) {
    if (Math.abs(pad.x) > hub.floor.size / 2 || Math.abs(pad.y) > hub.floor.size / 2) fail(`hub pad ${pad.id} is outside the floor`);
  }
  if (Math.abs(hub.board.x) > hub.floor.size / 2 || Math.abs(hub.board.y) > hub.floor.size / 2) fail('hub board is outside the floor');
}

function validateSvg(svg, width, height, label) {
  const fail = (message) => { throw new Error(`${label}: ${message}`); };
  if (!svg.startsWith('<svg ') || !svg.trimEnd().endsWith('</svg>')) fail('missing svg wrapper');
  if (!svg.includes(`viewBox="0 0 ${width} ${height}"`)) fail('wrong viewBox');
  if (svg.includes('<script')) fail('script tag found');
  const withoutXmlns = svg.replace('xmlns="http://www.w3.org/2000/svg"', '');
  if (/https?:\/\//.test(withoutXmlns)) fail('external reference found');
  if (/url\(/.test(svg)) fail('url() reference found');
  if (/&(?!amp;|lt;|gt;|quot;|apos;)/.test(svg)) fail('unescaped ampersand found');
  const texts = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"/g)];
  if (!texts.length) fail('no text found');
  for (const [, x, y] of texts) {
    if (Number(x) < 10 || Number(x) > width - 10) fail(`text x ${x} is outside the viewBox`);
    if (Number(y) < 10 || Number(y) > height - 8) fail(`text y ${y} is outside the viewBox`);
  }
}

function compareCopies(pairs) {
  for (const [docsPath, sitePath] of pairs) {
    if (!existsSync(`${root}/${docsPath}`)) throw new Error(`missing ${docsPath}`);
    if (!existsSync(`${root}/${sitePath}`)) throw new Error(`missing ${sitePath}`);
    if (readFileSync(`${root}/${docsPath}`, 'utf8') !== readFileSync(`${root}/${sitePath}`, 'utf8')) {
      throw new Error(`${sitePath} does not match ${docsPath}`);
    }
  }
}

function check() {
  validateData();
  validateSvg(atlas, MAP.width, MAP.height, 'court atlas');
  validateSvg(hubMap, HUB.width, HUB.height, 'hub map');
  compareCopies([
    ['docs/court-fight-map.svg', 'site/assets/court-fight-map.svg'],
    ['docs/hub-first-minute.svg', 'site/assets/hub-first-minute.svg'],
  ]);
  const sizes = [
    ['docs/court-fight-map.svg', 'docs/court-fight-map.svg'],
    ['site/assets/court-fight-map.svg', 'site/assets/court-fight-map.svg'],
    ['docs/hub-first-minute.svg', 'docs/hub-first-minute.svg'],
    ['site/assets/hub-first-minute.svg', 'site/assets/hub-first-minute.svg'],
  ].map(([label, path]) => `${label} ${statSync(`${root}/${path}`).size} B`);
  console.log('PASS level maps');
  console.log(`  10 courts, ${totalProps} base props, 8 start pads, 6 hub cover, 4 targets, 5 beats`);
  for (const line of sizes) console.log(`  ${line}`);
}

if (process.argv.includes('--check')) {
  try {
    check();
  } catch (error) {
    console.error(`FAIL level maps: ${error.message}`);
    process.exit(1);
  }
} else {
  validateData();
  write('docs/court-fight-map.svg', atlas);
  write('site/assets/court-fight-map.svg', atlas);
  write('docs/hub-first-minute.svg', hubMap);
  write('site/assets/hub-first-minute.svg', hubMap);
  console.log(`wrote docs/court-fight-map.svg (${atlas.length} B)`);
  console.log(`wrote site/assets/court-fight-map.svg (${atlas.length} B)`);
  console.log(`wrote docs/hub-first-minute.svg (${hubMap.length} B)`);
  console.log(`wrote site/assets/hub-first-minute.svg (${hubMap.length} B)`);
}
