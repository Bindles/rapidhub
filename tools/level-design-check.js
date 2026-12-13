#!/usr/bin/env bun
// Static checks for the level-design data and self-tests for the pure geometry tools.
// Usage: bun tools/level-design-check.js

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dir, '..');
const read = (name) => JSON.parse(readFileSync(join(ROOT, 'tools', name), 'utf8'));
const fails = [];

function check(condition, message) {
  if (!condition) fails.push(message);
}

function runTool(file, args) {
  const result = spawnSync(process.execPath, [join('tools', file), ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 60_000,
  });
  if (result.status !== 0) {
    fails.push(`${file} ${args.join(' ')} failed (exit ${result.status})`);
    if (result.stdout) console.error(result.stdout.trim());
    if (result.stderr) console.error(result.stderr.trim());
    return false;
  }
  return true;
}

function runSelfTest(file) {
  return runTool(file, ['--self-test']);
}

// Court map: 10 courts, ordered ids, unique names and features, spawns inside the floor.
const map = read('court-map.json');
const courts = map.courts ?? [];
check(courts.length === 10, `court-map: expected 10 courts, found ${courts.length}`);
check(JSON.stringify(courts.map((c) => c.id)) === JSON.stringify(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']), 'court-map: ids must be 01..10 in order');
check(new Set(courts.map((c) => c.name)).size === 10, 'court-map: court names must be unique');
check(new Set(courts.map((c) => c.feature)).size === 10, 'court-map: fight features must be unique');
let propTotal = 0;
let detailTotal = 0;
let actorTotal = 0;
for (const court of courts) {
  const [cx, cy] = court.center ?? [];
  check(Number.isFinite(cx) && Number.isFinite(cy), `court-map ${court.id}: missing centre`);
  check(court.props >= 0 && court.detail >= 0 && court.actors >= 0, `court-map ${court.id}: negative count`);
  propTotal += court.props ?? 0;
  detailTotal += court.detail ?? 0;
  actorTotal += court.actors ?? 0;
  for (const key of ['spawnA', 'spawnB']) {
    const [x, y] = court[key] ?? [];
    check(Number.isFinite(x) && Number.isFinite(y), `court-map ${court.id}: ${key} missing`);
    check(Number.isFinite(cx) && Number.isFinite(cy)
      && Math.abs(x - cx) <= 3350 && Math.abs(y - cy) <= 2750,
    `court-map ${court.id}: ${key} is outside the 6700 x 5500 floor`);
  }
  const d = Math.hypot(court.spawnA[0] - court.spawnB[0], court.spawnA[1] - court.spawnB[1]);
  check(d > 1000, `court-map ${court.id}: spawns are too close`);
}
check(propTotal === 270, `court-map: props total ${propTotal}, expected 270`);
check(detailTotal === 53, `court-map: detail total ${detailTotal}, expected 53`);
check(actorTotal === 530, `court-map: actor total ${actorTotal}, expected 530`);

// Hub flow: saved landmarks and an 8-pad ring.
const hub = read('hub-flow.json');
check(hub.floor?.size === 6000, `hub-flow: floor ${hub.floor?.size}, expected 6000`);
check(hub.board?.x === 0 && hub.board?.y === 0, 'hub-flow: board must be at 0,0');
check((hub.pads?.start ?? []).length === 8, `hub-flow: ${(hub.pads?.start ?? []).length} start pads, expected 8`);
check((hub.cover ?? []).length === 6, `hub-flow: ${(hub.cover ?? []).length} cover pieces, expected 6`);
check((hub.targets ?? []).length === 4, `hub-flow: ${(hub.targets ?? []).length} targets, expected 4`);
check((hub.targets ?? []).map((t) => t.name).join(',') === 'East,West,North,South', 'hub-flow: target names must be East, West, North, South');
for (const pad of hub.pads?.start ?? []) {
  check(Math.hypot(pad.x, pad.y) <= 3000, `hub-flow: pad ${pad.id} is outside the 6000 floor`);
}

// Night tints: one per court, valid sRGB values.
const night = read('night-tints.json');
check((night.courts ?? []).length === 10, `night-tints: ${(night.courts ?? []).length} courts, expected 10`);
check(JSON.stringify((night.courts ?? []).map((c) => c.id)) === JSON.stringify(courts.map((c) => c.id)), 'night-tints: court ids do not match court-map');
for (const court of night.courts ?? []) {
  check(Array.isArray(court.tint) && court.tint.length === 3 && court.tint.every((v) => v >= 0 && v <= 1), `night-tints ${court.id}: tint must be three values 0..1`);
}

// Cover subset plan: three courts, two low props each.
const plan = read('cover-subset-plan.json');
check((plan.courts ?? []).length === 3, `cover-subset-plan: ${(plan.courts ?? []).length} courts, expected 3`);
for (const court of plan.courts ?? []) {
  check(courts.some((c) => c.id === court.court), `cover-subset-plan: unknown court ${court.court}`);
  check((court.props ?? []).length === 2, `cover-subset-plan ${court.court}: ${(court.props ?? []).length} props, expected 2`);
  for (const prop of court.props ?? []) {
    check(Array.isArray(prop.anchor) && prop.anchor.length === 2, `cover-subset-plan ${court.court}: ${prop.label} anchor missing`);
    check((prop.height ?? 999) <= 150, `cover-subset-plan ${court.court}: ${prop.label} is not a low prop`);
  }
}

runSelfTest('court-audit.js');
runSelfTest('free-space-probe.js');
runSelfTest('detail-pass.js');
runSelfTest('court01-cleanup.js');
runSelfTest('night-cover-check.js');
runSelfTest('playtest-heatmap.js');
runTool('level-maps.js', ['--check']);
runTool('level-atlas.js', ['--check']);
runTool('detail-pass.js', ['--check']);

if (fails.length) {
  console.error(`FAIL level-design-check (${fails.length})`);
  for (const line of fails) console.error(` - ${line}`);
  process.exit(1);
}
console.log('PASS level-design-check: 4 shared JSON files, court audit, free-space probe, detail pass, court 01 cleanup, night scorecard, heatmap, maps and court atlas');
