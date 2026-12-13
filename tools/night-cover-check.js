#!/usr/bin/env bun
// Night cover readability check for the ten courts.
//
// Usage:
//   bun tools/night-cover-check.js --tints
//   bun tools/night-cover-check.js --template docs/night-cover-scorecard.csv
//   bun tools/night-cover-check.js --check docs/night-cover-scorecard.csv
//   bun tools/night-cover-check.js --self-test
//
// The tint table is a model of the saved point-light colour. It is not a
// screenshot and it does not prove that cover, floor or signs read at night.
// The scorecard is the visual check: a human scores four reads per court at
// 10:00 PM in a live 1080p view.

import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { NIGHT_RULE, nightRead } from './level-geometry.js';

const HERE = import.meta.dir;
const TINTS_PATH = join(HERE, 'night-tints.json');
const MAP_PATH = join(HERE, 'court-map.json');

const HEADER = [
  'court',
  'silhouette',
  'cover_face',
  'spawn_floor',
  'sign',
  'reviewer',
  'date',
  'notes',
];
const SCORE_KEYS = ['silhouette', 'cover_face', 'spawn_floor', 'sign'];
const COURT_MAP = JSON.parse(readFileSync(MAP_PATH, 'utf8'));
const COURT_NAMES = COURT_MAP.courts.map((court) => [court.id, court.name]);
const ISO_LIKE =
  /^\d{4}-\d{2}-\d{2}(?:[T ][0-9]{2}:[0-9]{2}(?::[0-9]{2})?(?:\.[0-9]+)?(?:Z|[+-][0-9]{2}:?[0-9]{2})?)?$/;

function loadTints() {
  const data = JSON.parse(readFileSync(TINTS_PATH, 'utf8'));
  if (!Array.isArray(data.courts) || data.courts.length !== 10) {
    throw new Error('tools/night-tints.json must list exactly 10 courts');
  }
  return data;
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

function printTints() {
  const data = loadTints();
  console.log('court  name              R     G     B     Y      chroma  result');
  let reviews = 0;
  for (const court of data.courts) {
    const rgb = court.tint.map(Number);
    const { y, chroma: c, pass: ok } = nightRead(rgb);
    if (!ok) reviews += 1;
    const name = COURT_NAMES.find(([id]) => id === court.id)?.[1] ?? court.name;
    console.log(
      `${court.id.padEnd(6)} ${String(name).padEnd(17)} `
      + `${rgb[0].toFixed(2)}  ${rgb[1].toFixed(2)}  ${rgb[2].toFixed(2)}  `
      + `${y.toFixed(2)}   ${c.toFixed(2)}    ${ok ? 'PASS' : 'REVIEW'}`,
    );
  }
  console.log(
    `\n${data.courts.length} tints: ${data.courts.length - reviews} PASS, ${reviews} REVIEW`
    + ` (rule: luminance >= ${NIGHT_RULE.minLuminance.toFixed(2)}, chroma <= ${NIGHT_RULE.maxChroma.toFixed(2)}).`,
  );
  console.log(
    'Model only: a linearized sRGB tint is not a screenshot. PASS means the tint is not near-black or over-saturated; it does not prove cover, floor or sign readability.',
  );
}

function scorecardText(scoreFor, reviewer = 'Buffy', date = '2026-12-12') {
  const lines = [HEADER.join(',')];
  for (const [id, name] of COURT_NAMES) {
    const scores = scoreFor(id, name);
    lines.push(
      [id, ...scores, reviewer, date, `${id} ${name}`].map(csvEscape).join(','),
    );
  }
  return `${lines.join('\n')}\n`;
}

function evaluateScorecard(path) {
  const report = {
    path,
    status: 'FAIL',
    results: [],
    issues: [],
    pending: [],
    scoreCount: 0,
  };
  let rows;
  try {
    rows = parseCsv(readFileSync(path, 'utf8'));
  } catch (error) {
    report.issues.push(`cannot read ${path}: ${error.message}`);
    return report;
  }
  if (!rows.length) {
    report.issues.push('empty scorecard');
    return report;
  }

  const header = rows[0].map((cell) => cell.trim().toLowerCase().replace(/^\uFEFF/, ''));
  const missing = HEADER.filter((name) => !header.includes(name));
  if (missing.length) {
    report.issues.push(`header missing: ${missing.join(', ')}`);
    return report;
  }
  const col = Object.fromEntries(HEADER.map((name) => [name, header.indexOf(name)]));
  const cell = (row, name) => (row[col[name]] ?? '').trim();

  const seen = new Map();
  for (let r = 1; r < rows.length; r += 1) {
    const row = rows[r];
    const rawCourt = cell(row, 'court');
    const courtId = /^\d{1,2}$/.test(rawCourt)
      ? String(Number(rawCourt)).padStart(2, '0')
      : rawCourt;
    const known = COURT_NAMES.find(([id]) => id === courtId);
    const line = r + 1;
    if (!known) {
      report.issues.push(`row ${line}: unknown court "${rawCourt}"`);
      continue;
    }
    if (seen.has(courtId)) {
      const prior = seen.get(courtId);
      const message = `duplicate court ${courtId} at row ${line}`;
      prior.issues.push(message);
      report.issues.push(`row ${line}: duplicate court ${courtId}`);
      continue;
    }

    const scores = SCORE_KEYS.map((key) => {
      const raw = cell(row, key);
      if (!raw) return null;
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 1 || value > 5) {
        report.issues.push(`row ${line} ${courtId}: ${key}="${raw}" is not an integer 1-5`);
        return null;
      }
      return value;
    });
    const filled = scores.filter((value) => value !== null);
    const result = {
      id: courtId,
      name: known[1],
      scores,
      avg: filled.length ? filled.reduce((a, b) => a + b, 0) / filled.length : null,
      complete: filled.length === 4,
      issues: [],
      pending: filled.length < 4,
    };

    const reviewer = cell(row, 'reviewer');
    const date = cell(row, 'date');
    if (filled.length > 0) {
      if (!reviewer) result.issues.push('reviewer is empty');
      if (!ISO_LIKE.test(date) || Number.isNaN(Date.parse(date))) {
        result.issues.push(`date "${date}" is not ISO-like`);
      }
    }
    for (const key of SCORE_KEYS) {
      const index = SCORE_KEYS.indexOf(key);
      const value = scores[index];
      if (value !== null && value < 3) {
        result.issues.push(`${key}=${value} is below 3`);
      }
    }
    if (result.complete && result.avg < 3.5) {
      result.issues.push(`average ${result.avg.toFixed(2)} is below 3.5`);
    }
    if (result.pending && !result.issues.length) {
      report.pending.push(`${courtId} ${known[1]}: ${4 - filled.length} score(s) blank`);
    }
    if (result.issues.length) {
      report.issues.push(...result.issues.map((issue) => `${courtId} ${known[1]}: ${issue}`));
    }
    report.scoreCount += filled.length;
    seen.set(courtId, result);
  }

  for (const [id, name] of COURT_NAMES) {
    const result = seen.get(id);
    if (!result) {
      report.issues.push(`missing court ${id} ${name}`);
      continue;
    }
    report.results.push(result);
  }

  report.status = report.issues.length ? 'FAIL' : report.pending.length ? 'PENDING' : 'PASS';
  return report;
}

function printCheck(path, report) {
  console.log(`night-cover-check: ${path}`);
  for (const [id, name] of COURT_NAMES) {
    const result = report.results.find((item) => item.id === id);
    if (!result) {
      console.log(`${id} ${name.padEnd(16)} MISSING`);
      continue;
    }
    const scores = result.scores.map((value) => (value === null ? '-' : value)).join('/');
    const status = result.issues.length ? 'FAIL' : result.complete ? 'PASS' : 'PENDING';
    const average = result.avg === null ? 'n/a' : result.avg.toFixed(2);
    console.log(`${id} ${name.padEnd(16)} ${scores.padEnd(9)} avg ${average.padStart(4)}  ${status}`);
  }
  for (const issue of report.issues) console.log(`FAIL: ${issue}`);
  for (const pending of report.pending) console.log(`PENDING: ${pending}`);
  console.log(
    `Summary: ${report.status} - ${report.results.length}/10 courts, ${report.scoreCount}/40 scores.`,
  );
  if (report.status === 'PENDING') {
    console.log('A blank score is pending, not a pass. Exit 1.');
  }
  if (report.status === 'FAIL') console.log('Exit 1.');
}

function writeTemplate(path) {
  const target = resolve(process.cwd(), path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, scorecardText(() => ['', '', '', ''], '', ''));
  console.log(`wrote ${COURT_NAMES.length} pending court rows to ${target}`);
  console.log('Blank scores are pending. Fill all four scores per court, plus reviewer and ISO date.');
}

function must(condition, message) {
  if (!condition) throw new Error(message);
}

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'night-cover-'));
  try {
    const good = join(dir, 'good.csv');
    writeFileSync(good, scorecardText(() => [4, 4, 4, 4]));
    const goodReport = evaluateScorecard(good);
    must(goodReport.status === 'PASS', `all-4 scorecard should PASS, got ${goodReport.status}`);
    console.log('PASS all-4 scorecard -> PASS');

    const low = join(dir, 'low.csv');
    writeFileSync(low, scorecardText((id) => (id === '04' ? [2, 4, 4, 4] : [4, 4, 4, 4])));
    const lowReport = evaluateScorecard(low);
    must(lowReport.status === 'FAIL', `2 score should FAIL, got ${lowReport.status}`);
    console.log('PASS score 2 -> FAIL');

    const blank = join(dir, 'blank.csv');
    writeFileSync(blank, scorecardText((id) => (id === '07' ? [4, null, 4, 4] : [4, 4, 4, 4])));
    const blankReport = evaluateScorecard(blank);
    must(blankReport.status === 'PENDING', `blank score should PENDING, got ${blankReport.status}`);
    console.log('PASS blank score -> PENDING (exit 1)');

    const empty = join(dir, 'empty.csv');
    writeFileSync(empty, scorecardText(() => ['', '', '', ''], '', ''));
    const emptyReport = evaluateScorecard(empty);
    must(emptyReport.status === 'PENDING', `template should PENDING, got ${emptyReport.status}`);
    console.log('PASS blank template -> PENDING (exit 1)');

    console.log('self-test result: PASS');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main() {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === '--help' || args[0] === '-h') {
    console.error(
      'usage: bun tools/night-cover-check.js --tints | --template <csv> | --check <csv> | --self-test',
    );
    return 2;
  }
  if (args[0] === '--tints') {
    try {
      printTints();
      return 0;
    } catch (error) {
      console.error(`cannot read tints: ${error.message}`);
      return 2;
    }
  }
  if (args[0] === '--template') {
    if (!args[1]) {
      console.error('--template needs a path');
      return 2;
    }
    writeTemplate(args[1]);
    return 0;
  }
  if (args[0] === '--check') {
    if (!args[1]) {
      console.error('--check needs a CSV path');
      return 2;
    }
    const report = evaluateScorecard(resolve(process.cwd(), args[1]));
    printCheck(args[1], report);
    return report.status === 'PASS' ? 0 : 1;
  }
  if (args[0] === '--self-test') {
    try {
      selfTest();
      return 0;
    } catch (error) {
      console.error(`self-test result: FAIL - ${error.message}`);
      return 1;
    }
  }
  console.error(`unknown argument: ${args[0]}`);
  return 2;
}

if (import.meta.main) process.exit(main());
