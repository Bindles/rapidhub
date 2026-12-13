#!/usr/bin/env bun
// Read-only court 01 base-clutter report.
// Usage: bun tools/court01-cleanup.js [--file .review/court-01-bounds.txt] [--json] [--self-test]
// It never moves, hides or saves an actor.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const DEFAULT_FILE = join(ROOT, '.review', 'court-01-bounds.txt');

const CANDIDATES = new Map([
  ['RH_Court_01_O2_Tree_1m', {
    action: 'Human visual review first. Move east, away from the east wall, only if the canopy fills a spawn view. Delete only if a render proves it duplicates O2_Tree_1.',
    risk: 'High. Canopy bounds are not the trunk or collision. A move can open a bare wall or change the shade over half the court.',
    kind: 'giant canopy',
  }],
  ['RH_Court_01_O2_Tree_1', {
    action: 'Human visual review first. Move west 1200-1600 uu only if the canopy blocks the west lane read. Keep it as the outside landmark if it frames the court.',
    risk: 'High. It may be the west tree line. A move can leave a visible gap at the wall.',
    kind: 'giant canopy',
  }],
  ['RH_Court_01_O2_Grass_2', {
    action: 'Remove the low grass tuft if the spawn-A render shows it crowding the near-left view.',
    risk: 'Low. A 207 uu decoration; no cover or collision role. It may thin the near-field green.',
    kind: 'near-spawn grass',
  }],
  ['RH_Court_01_O2_Grass_2m', {
    action: 'Remove the low grass tuft if the spawn-B render shows it crowding the near-right view.',
    risk: 'Low. Same as O2_Grass_2. It is the B-side pair.',
    kind: 'near-spawn grass',
  }],
]);

const round = (n) => Math.round(n);
const parse = (text) => {
  const actors = new Map();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^(\S+) \| (-?\d+),(-?\d+) \| (\d+)x(\d+)x(\d+)$/);
    if (!m) continue;
    const [, label, x, y, w, d, h] = m;
    const min = { x: Number(x), y: Number(y), z: 1000 };
    actors.set(label, {
      label,
      min,
      max: { x: min.x + Number(w), y: min.y + Number(d), z: min.z + Number(h) },
      size: { x: Number(w), y: Number(d), z: Number(h) },
    });
  }
  return actors;
};

const distancePointToBox = (p, b) => Math.hypot(
  Math.max(b.min.x - p.x, p.x - b.max.x, 0),
  Math.max(b.min.y - p.y, p.y - b.max.y, 0),
);

export function analyze(text) {
  const actors = parse(text);
  const floor = actors.get('RH_Court_01_Floor');
  const spawnA = actors.get('RH_Court_01_Spawn_A');
  const spawnB = actors.get('RH_Court_01_Spawn_B');
  if (!floor || !spawnA || !spawnB) throw new Error('court 01 bounds need Floor, Spawn_A and Spawn_B');
  const interior = {
    min: { x: floor.min.x + 80, y: floor.min.y + 80 },
    max: { x: floor.max.x - 80, y: floor.max.y - 80 },
  };
  const a = { x: (spawnA.min.x + spawnA.max.x) / 2, y: (spawnA.min.y + spawnA.max.y) / 2 };
  const b = { x: (spawnB.min.x + spawnB.max.x) / 2, y: (spawnB.min.y + spawnB.max.y) / 2 };

  const rows = [];
  for (const [label, meta] of CANDIDATES) {
    const actor = actors.get(label);
    if (!actor) {
      rows.push({ label, found: false, ...meta });
      continue;
    }
    const pastEast = Math.max(0, actor.max.x - interior.max.x);
    const pastWest = Math.max(0, interior.min.x - actor.min.x);
    const pastNorth = Math.max(0, actor.max.y - interior.max.y);
    const pastSouth = Math.max(0, interior.min.y - actor.min.y);
    rows.push({
      label,
      found: true,
      kind: meta.kind,
      action: meta.action,
      risk: meta.risk,
      min: actor.min,
      max: actor.max,
      size: actor.size,
      intrusion: round(Math.max(pastEast, pastWest, pastNorth, pastSouth)),
      pastEast: round(pastEast),
      pastWest: round(pastWest),
      pastNorth: round(pastNorth),
      pastSouth: round(pastSouth),
      fromA: round(distancePointToBox(a, actor)),
      fromB: round(distancePointToBox(b, actor)),
    });
  }
  return { floor, interior, spawnA: a, spawnB: b, rows };
}

function print(result) {
  console.log('court 01 base-clutter report — READ ONLY, no actor is changed');
  console.log(`floor interior x ${round(result.interior.min.x)}..${round(result.interior.max.x)}  y ${round(result.interior.min.y)}..${round(result.interior.max.y)}`);
  console.log('actor | size | outside edge | reaches inside | from A | from B | action');
  for (const row of result.rows) {
    if (!row.found) {
      console.log(`${row.label} | NOT FOUND`);
      continue;
    }
    const past = [
      row.pastWest ? `W ${row.pastWest}` : '',
      row.pastEast ? `E ${row.pastEast}` : '',
      row.pastSouth ? `S ${row.pastSouth}` : '',
      row.pastNorth ? `N ${row.pastNorth}` : '',
    ].filter(Boolean).join(' ') || '0';
    const inside = [
      row.pastWest ? `W ${Math.round(row.max.x - result.interior.min.x)}` : '',
      row.pastEast ? `E ${Math.round(result.interior.max.x - row.min.x)}` : '',
      row.pastSouth ? `S ${Math.round(row.max.y - result.interior.min.y)}` : '',
      row.pastNorth ? `N ${Math.round(result.interior.max.y - row.min.y)}` : '',
    ].filter(Boolean).join(' ') || '0';
    console.log(`${row.label} | ${row.size.x}x${row.size.y}x${row.size.z} | ${past} | ${inside} | ${row.fromA} | ${row.fromB} | ${row.action}`);
  }
  console.log('\nCandidates: ' + result.rows.filter((r) => r.found).length + ' of ' + result.rows.length + ' found. Plan only; no apply path exists.');
}

async function selfTest() {
  const { strict: assert } = await import('node:assert');
  const fixture = [
    'RH_Court_01_Floor | -16100,10750 | 6700x5500x50',
    'RH_Court_01_Spawn_A | -15502,11454 | 380x274x324',
    'RH_Court_01_Spawn_B | -10378,15272 | 380x274x324',
    'RH_Court_01_O2_Tree_1m | -12345,11076 | 4136x3065x4456',
    'RH_Court_01_O2_Tree_1 | -17199,12876 | 4136x3065x4456',
    'RH_Court_01_O2_Grass_2 | -15805,11948 | 614x471x207',
    'RH_Court_01_O2_Grass_2m | -10385,14548 | 614x471x207',
  ].join('\n');
  const result = analyze(fixture);
  assert.equal(result.rows.filter((r) => r.found).length, 4, 'four candidates expected');
  const missing = analyze(fixture.split('\n').filter((line) => !line.includes('O2_Grass_2m')).join('\n'));
  assert.equal(missing.rows.find((r) => r.label === 'RH_Court_01_O2_Grass_2m').found, false, 'missing candidate must be reported');
  const inner = result.rows.find((r) => r.label === 'RH_Court_01_O2_Tree_1m');
  assert.ok(inner.pastEast > 1000, 'inner tree should cross the east interior edge');
  const grassA = result.rows.find((r) => r.label === 'RH_Court_01_O2_Grass_2');
  assert.ok(grassA.fromA < 800, 'spawn-A grass should be near the pad');
  const grassB = result.rows.find((r) => r.label === 'RH_Court_01_O2_Grass_2m');
  assert.ok(grassB.fromB < 800, 'spawn-B grass should be near the pad');
  console.log('PASS court01-cleanup self-test: 4 candidates, 2 wall intrusions, 2 near-spawn tufts');
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    await selfTest();
  } else {
    const fileIndex = args.indexOf('--file');
    const file = fileIndex >= 0 ? args[fileIndex + 1] : DEFAULT_FILE;
    const result = analyze(readFileSync(file, 'utf8'));
    if (args.includes('--json')) console.log(JSON.stringify(result, null, 2));
    else print(result);
    const missing = result.rows.filter((row) => !row.found);
    if (missing.length) {
      console.error(`FAIL: ${missing.length} candidate(s) not found; the court changed. Re-read the bounds before any cleanup.`);
      process.exit(1);
    }
  }
}
