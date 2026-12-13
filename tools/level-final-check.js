#!/usr/bin/env bun
// Consistency check for the six final level decisions and their key counts.
// The final record and its site copy must agree, and the board pages must keep
// the same totals. Usage: bun tools/level-final-check.js

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const fails = [];

function check(condition, message) {
  if (!condition) fails.push(message);
}

function normalize(value) {
  return value.replace(/\*\*/g, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function docRow(markdown, label) {
  const match = markdown.match(
    new RegExp(`^\\| ${escapeRegExp(label)} \\| (.+?) \\|`, 'm'),
  );
  return match ? normalize(match[1]) : undefined;
}

function siteRow(html, label) {
  const match = html.match(
    new RegExp(`<th scope="row">${escapeRegExp(label)}</th><td>(.+?)</td>`),
  );
  return match ? normalize(match[1]) : undefined;
}

function matches(value, expected, allowSuffix = false) {
  return (
    value === expected ||
    (allowSuffix &&
      (value.startsWith(`${expected},`) || value.startsWith(`${expected} (`)))
  );
}

function docCells(markdown, label) {
  const match = markdown.match(
    new RegExp(`^\\| ${escapeRegExp(label)} \\| (.+?) \\| (.+?) \\|`, 'm'),
  );
  return match ? [normalize(match[1]), normalize(match[2])] : undefined;
}

function siteCells(html, label) {
  const match = html.match(
    new RegExp(`<th scope="row">${escapeRegExp(label)}</th><td>(.+?)</td><td>(.+?)</td>`),
  );
  return match ? [normalize(match[1]), normalize(match[2])] : undefined;
}

function numbersIn(text) {
  return [...text.matchAll(/\d+/g)].map((match) => Number(match[0]));
}

const finalDoc = read('docs/level-final.md');
const finalSite = read('site/level-final.html');

// 1. The six decisions: same titles and order in the record and on the site.
const docDecisions = [...finalDoc.matchAll(/^### (\d+\. .+)$/gm)].map((match) =>
  match[1].trim(),
);
const siteDecisions = [...finalSite.matchAll(/<h3[^>]*>(\d\. [^<]+)<\/h3>/g)].map(
  (match) => match[1].trim(),
);

check(docDecisions.length === 6, `docs/level-final.md: ${docDecisions.length} decision headings, expected 6`);
check(siteDecisions.length === 6, `site/level-final.html: ${siteDecisions.length} decision headings, expected 6`);
check(
  JSON.stringify(docDecisions) === JSON.stringify(siteDecisions),
  `decisions differ between docs/level-final.md and site/level-final.html:\n  docs: ${docDecisions.join(' | ')}\n  site: ${siteDecisions.join(' | ')}`,
);
check(
  docDecisions.every((title, index) => title.startsWith(`${index + 1}. `)),
  'docs/level-final.md: decision headings are not numbered 1..6',
);
check(
  finalDoc.includes('## 2. Six final decisions'),
  'docs/level-final.md: missing "## 2. Six final decisions"',
);
check(
  finalSite.includes('<h2 id="decisions">Six final decisions</h2>'),
  'site/level-final.html: missing the "Six final decisions" heading',
);

// 2. The devlog has six list items under the same decision heading.
const blog = read('site/blog/level-design-final.html');
const blogSection = blog.slice(
  blog.indexOf('<h2 id="decisions">'),
  blog.indexOf('<h2 id="freeze">'),
);
const blogItems = [...blogSection.matchAll(/<li><strong>/g)].length;
check(
  blog.indexOf('<h2 id="decisions">') !== -1,
  'site/blog/level-design-final.html: no decision section',
);
check(blogItems === 6, `site/blog/level-design-final.html: ${blogItems} decisions listed, expected 6`);

// 3. Final-record table: doc and site agree, and both match the canonical counts.
const FINAL_ROWS = [
  ['Required level cards', '20/20 static'],
  ['Courts', '10'],
  ['Court floor', '6700 × 5500 uu'],
  ['Base court props', '270'],
  ['Court detail props', '70'],
  ['Court actors', '547'],
  ['Hub', '6000 × 6000 uu', true],
  ['Lobby spawns', '32'],
  ['Hub cover', '6 extra pieces'],
  ['Hub detail props', '14 extra pieces'],
  ['Skyline layer', '14 extra pieces'],
  ['Entrance signs', '10 of 10'],
  ['Court lights', '10'],
  ['Release gates', '0 of 9'],
];

for (const [label, expected, allowSuffix] of FINAL_ROWS) {
  const docValue = docRow(finalDoc, label);
  const siteValue = siteRow(finalSite, label);
  check(docValue !== undefined, `docs/level-final.md: no "${label}" row`);
  check(siteValue !== undefined, `site/level-final.html: no "${label}" row`);
  if (docValue !== undefined) {
    check(matches(docValue, expected, allowSuffix), `docs/level-final.md ${label}: "${docValue}", expected "${expected}"`);
  }
  if (siteValue !== undefined) {
    check(matches(siteValue, expected, allowSuffix), `site/level-final.html ${label}: "${siteValue}", expected "${expected}"`);
  }
  if (docValue !== undefined && siteValue !== undefined) {
    check(docValue === siteValue || docValue.startsWith(siteValue), `docs/level-final.md ${label} and the site disagree: "${docValue}" vs "${siteValue}"`);
  }
}

const MEMORY = '34.3 MiB of 300 MiB';
const docMemory = docRow(finalDoc, 'Publish memory');
const siteMemory = siteRow(finalSite, 'Publish memory');
check(docMemory?.startsWith(MEMORY) === true, `docs/level-final.md Publish memory: "${docMemory ?? 'missing'}", expected "${MEMORY}..."`);
check(siteMemory?.startsWith(MEMORY) === true, `site/level-final.html Publish memory: "${siteMemory ?? 'missing'}", expected "${MEMORY}..."`);

// The evidence cells must add up to the totals in the same rows.
const EVIDENCE_SUMS = [
  ['Base court props', (values) => values.length === 2 && values[0] + values[1] === 270, '223 + 47 must equal 270'],
  ['Court detail props', (values) => values.length === 2 && values[0] === 70 && values[1] === 70, 'must read 70/70'],
  ['Court actors', (values) => values.length === 10 && values.reduce((sum, value) => sum + value, 0) === 547, 'the ten actor counts must sum to 547'],
  ['Lobby spawns', (values) => values.length >= 2 && values[0] + values[1] === 32, '8 start pads + 24 overflow pads must equal 32'],
];

for (const [label, valid, message] of EVIDENCE_SUMS) {
  for (const [file, cells] of [
    ['docs/level-final.md', docCells(finalDoc, label)],
    ['site/level-final.html', siteCells(finalSite, label)],
  ]) {
    const evidence = cells?.[1];
    check(evidence !== undefined, `${file}: no "${label}" evidence cell`);
    if (evidence !== undefined) {
      check(valid(numbersIn(evidence)), `${file} ${label}: ${message} (found "${evidence}")`);
    }
  }
}

// The board and the cover pass have their own sums.
const board = normalize(read('docs/level-kanban.md')).match(
  /board has (\d+) cards: (\d+) Done, (\d+) Release gates and (\d+) Descoped/,
);
check(board !== null, 'docs/level-kanban.md: board count sentence not found');
if (board !== null) {
  const [, cards, done, gates, descoped] = board.map(Number);
  check(done + gates + descoped === cards, `board: ${done} + ${gates} + ${descoped} must equal ${cards}`);
}

const cover = normalize(read('docs/cover-variety-pass.md')).match(
  /(\d+) of (\d+) actors are saved; 0 of (\d+) court actors are saved/,
);
check(cover !== null, 'docs/cover-variety-pass.md: cover split sentence not found');
if (cover !== null) {
  const [, hubPieces, total, courtPieces] = cover.map(Number);
  check(hubPieces + courtPieces === total, `cover pass: ${hubPieces} + ${courtPieces} must equal ${total}`);
}

// 4. Key counts and decision facts in the prose of each page.
const PHRASES = {
  'docs/level-final.md': [
    'Six final decisions',
    'The 50-piece court cover pass is descoped',
    '4 pass / 6 review',
    '0 of 10',
    '0 of 6',
    '6 hub cover, 21 detail and 14 skyline',
    '60 culled props / 8 detail props / 80 actors per court',
    'five-beat hub path',
  ],
  'site/level-final.html': [
    'Six final decisions',
    'The 50-piece court cover pass is descoped',
    '4 pass and 6 review',
    '0 of 10 rows',
    '0 of 6 subset props',
    '6 hub cover, 21 detail and 14 skyline',
    '60 culled props, 8 detail props and 80 actors per court',
    '5.9 m',
  ],
  'docs/level-kanban.md': [
    '30 cards',
    '20 Done',
    '9 Release gates',
    '1 Descoped',
    '56-piece cover pass is split',
    '6 hub pieces are applied and checked',
    '50 court pieces are Descoped',
    'six final decisions',
  ],
  'site/level-board.html': [
    '20/20',
    '9 gates open',
    'nine release gates',
    '1 descoped',
    '50 court cover pieces are descoped',
    'Six extra hub cover pieces',
    'six final decisions',
  ],
  'docs/level-spec.md': [
    'six final decisions cover court 01 clutter',
    '3 × 2 subset',
    'the night palette',
    'high ground',
    'the hub path and lanes',
    'the cover caps',
    '60 / 8 / 80 caps',
  ],
  'docs/level-next-layer.md': [
    'six final decisions',
    '60 prop / 8 detail / 80 actor caps',
    'six hub cover pieces',
    '50-piece court cover pass stays descoped',
  ],
  'docs/tasklist.md': ['six decisions'],
  'docs/cover-variety-pass.md': [
    '6 of 56 actors are saved; 0 of 50 court actors are saved',
    '56 planned actors',
  ],
  'site/blog/index.html': [
    '270 base props',
    '20/20 static',
    'Six decisions close the design',
    'nine release gates stay open',
  ],
  'site/blog/level-design-final.html': [
    'Six decisions that close the design',
    'Six design questions were still open',
    '4 pass and 6 review',
    '0 of 10 live scores',
    '60 culled props, 8 detail props and 80 actors per court',
  ],
};

for (const [file, phrases] of Object.entries(PHRASES)) {
  const body = normalize(read(file));
  for (const phrase of phrases) {
    check(body.includes(normalize(phrase)), `${file}: missing "${phrase}"`);
  }
}

// 5. The canonical level pages must not show the pre-pass totals.
const STALE_PAGES = [
  'docs/level-final.md',
  'docs/level-spec.md',
  'docs/level-kanban.md',
  'docs/level-optimization.md',
  'docs/tasklist.md',
  'docs/court-dressing.md',
  'site/level-final.html',
  'site/level-board.html',
];
const STALE_COUNTS = [
  [/53 court detail/i, '53 court detail'],
  [/530 court/i, '530 court'],
  [/77 actors/i, '77 actors'],
  [/9\/9 courts/i, '9/9 courts'],
  [/53\/53/, '53/53'],
];
for (const file of STALE_PAGES) {
  const body = normalize(read(file));
  for (const [pattern, label] of STALE_COUNTS) {
    check(!pattern.test(body), `${file}: stale pre-pass count "${label}"`);
  }
}

// 6. No page claims a different decision count.
const SCANNED = [
  'docs/level-final.md',
  'docs/level-spec.md',
  'docs/level-kanban.md',
  'docs/level-next-layer.md',
  'docs/tasklist.md',
  'site/level-final.html',
  'site/level-board.html',
  'site/blog/index.html',
  'site/blog/level-design-final.html',
];
for (const file of SCANNED) {
  const body = normalize(read(file));
  check(
    !/\b(five|seven|5|7) final decisions\b/i.test(body),
    `${file}: wrong decision count near "final decisions"`,
  );
}

if (fails.length > 0) {
  console.error(`FAIL level-final-check (${fails.length})`);
  for (const line of fails) console.error(` - ${line}`);
  process.exit(1);
}

const pageCount = new Set([...Object.keys(PHRASES), ...SCANNED]).size;
console.log(
  `PASS level-final-check: 6 decisions, ${FINAL_ROWS.length + 1} final counts, key totals and ${pageCount} docs/site pages agree`,
);
