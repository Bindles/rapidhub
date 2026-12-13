#!/usr/bin/env bun
// Read-only free-space probe for the live UEFN project.
// Usage:
//   bun tools/free-space-probe.js [--plan tools/cover-subset-plan.json] [--court 03]
//                                 [--json] [--self-test]
// Finds a free floor cell for each planned low prop. It never adds or saves an actor.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  boxOf, center, size, inside, distanceToBox, distanceToSegment,
} from './level-geometry.js';

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const ROOT = join(import.meta.dir, '..');

const args = process.argv.slice(2);
const flags = new Set();
let planPath = join(ROOT, 'tools', 'cover-subset-plan.json');
let courtFilter = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--plan') { planPath = args[++i] ?? planPath; continue; }
  if (a === '--court') { courtFilter = String(args[++i] ?? '').padStart(2, '0'); continue; }
  if (a.startsWith('--')) { flags.add(a); continue; }
}
const jsonOut = flags.has('--json');
const round = (n) => Math.round(n * 10) / 10;

function isShell(label) {
  return /_Floor$/.test(label)
    || /_Spawn_[AB]$/.test(label)
    || /_Sign$/.test(label)
    || /_PointLight$/.test(label)
    || /_Wall[XY][-+]?1$/.test(label)
    || /^RH_T_|^RH_TEST_/.test(label);
}

function propsOf(actors) {
  return actors.filter((a) => {
    if (!a?.bounds || isShell(a.label ?? '')) return false;
    try { return size(a.bounds).z > 50; } catch { return false; }
  });
}

export function probeCourt({ court, actors, floor, spawnA, spawnB, planned }) {
  const floorBox = boxOf(floor.bounds);
  const interior = {
    min: { x: floorBox.min.x + 80, y: floorBox.min.y + 80, z: floorBox.min.z },
    max: { x: floorBox.max.x - 80, y: floorBox.max.y - 80, z: floorBox.max.z },
  };
  const a = center(spawnA.bounds);
  const b = center(spawnB.bounds);
  const floorTop = floorBox.max.z;
  const existing = propsOf(actors);
  const chosen = [];
  const results = [];

  for (const prop of planned) {
    const [fw, fd] = prop.footprint ?? [120, 120];
    const height = prop.height ?? 120;
    const search = Math.max(100, Number(prop.search ?? 800));
    const anchor = { x: Number(prop.anchor[0]), y: Number(prop.anchor[1]) };
    const cells = [];

    for (let dy = -search; dy <= search; dy += 100) {
      for (let dx = -search; dx <= search; dx += 100) {
        const cx = anchor.x + dx;
        const cy = anchor.y + dy;
        const candidate = {
          min: { x: cx - fw / 2, y: cy - fd / 2, z: floorTop },
          max: { x: cx + fw / 2, y: cy + fd / 2, z: floorTop + height },
        };
        if (!inside(candidate, interior, 150)) continue;
        if (distanceToBox(candidate, spawnA.bounds) < 200) continue;
        if (distanceToBox(candidate, spawnB.bounds) < 200) continue;
        if (distanceToSegment({ x: cx, y: cy }, a, b) < 250) continue;

        let nearest = Infinity;
        let clear = true;
        for (const other of existing) {
          const d = distanceToBox(candidate, other.bounds);
          if (d < 100) { clear = false; break; }
          if (d < nearest) nearest = d;
        }
        if (!clear) continue;
        for (const other of chosen) {
          if (distanceToBox(candidate, other.box) < 100) { clear = false; break; }
          const d = distanceToBox(candidate, other.box);
          if (d < nearest) nearest = d;
        }
        if (!clear) continue;

        const offset = Math.hypot(dx, dy);
        cells.push({
          x: cx,
          y: cy,
          z: floorTop,
          dx,
          dy,
          score: offset + 0.25 * (Number.isFinite(nearest) ? nearest : 9999),
          nearestProp: Number.isFinite(nearest) ? round(nearest) : null,
        });
      }
    }

    cells.sort((p, q) => p.score - q.score || Math.hypot(p.dx, p.dy) - Math.hypot(q.dx, q.dy) || p.y - q.y || p.x - q.x);
    const best = cells[0] ?? null;
    if (best) {
      chosen.push({
        label: prop.label,
        box: {
          min: { x: best.x - fw / 2, y: best.y - fd / 2, z: floorTop },
          max: { x: best.x + fw / 2, y: best.y + fd / 2, z: floorTop + height },
        },
      });
    }
    results.push({
      label: prop.label,
      asset: prop.asset,
      anchor,
      search,
      best,
      top: cells.slice(0, 3),
      free: Boolean(best),
    });
  }

  return { court, interior, results };
}

function printResult(result) {
  console.log(`\ncourt ${result.court}`);
  for (const prop of result.results) {
    if (!prop.best) {
      console.log(`  ${prop.label}: NO FREE CELL near (${prop.anchor.x}, ${prop.anchor.y}) within ${prop.search}`);
      continue;
    }
    console.log(`  ${prop.label}: best (${prop.best.x}, ${prop.best.y}) z ${prop.best.z} | score ${round(prop.best.score)} | nearest prop ${prop.best.nearestProp ?? 'none'}`);
    for (const alt of prop.top.slice(1)) {
      console.log(`    alt (${alt.x}, ${alt.y}) score ${round(alt.score)}`);
    }
  }
}

async function selfTest() {
  const { strict: assert } = await import('node:assert');
  const actor = (label, min, max) => ({ label, bounds: { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } } });
  const actors = [
    actor('RH_Court_01_Floor', [-16100, 10750, 950], [-9400, 16250, 1000]),
    actor('RH_Court_01_Spawn_A', [-15502, 11454, 1000], [-15122, 11728, 1324]),
    actor('RH_Court_01_Spawn_B', [-10378, 15272, 1000], [-9998, 15546, 1324]),
    actor('RH_Court_01_Center', [-13133, 13167, 1000], [-12367, 13833, 1320]),
    actor('RH_Court_01_Blocker', [-12000, 13500, 1000], [-10000, 15500, 1320]),
  ];
  const floor = actors[0];
  const spawnA = actors[1];
  const spawnB = actors[2];
  const base = { court: '01', actors, floor, spawnA, spawnB };

  const open = probeCourt({
    ...base,
    planned: [{
      label: 'TEST_OPEN', asset: 'test', footprint: [120, 120], height: 120,
      anchor: [-14800, 15000], search: 500,
    }],
  });
  assert.ok(open.results[0].free, 'open anchor should find a free cell');

  const blocked = probeCourt({
    ...base,
    planned: [{
      label: 'TEST_BLOCKED', asset: 'test', footprint: [120, 120], height: 120,
      anchor: [-11000, 14500], search: 200,
    }],
  });
  assert.equal(blocked.results[0].free, false, 'blocked anchor should find no free cell');
  console.log('PASS free-space-probe self-test: open anchor found, blocked anchor rejected');
}

async function main() {
  if (flags.has('--self-test')) {
    await selfTest();
    return;
  }

  const plan = JSON.parse(readFileSync(planPath, 'utf8'));
  const courts = plan.courts.filter((c) => !courtFilter || c.court === courtFilter);
  if (!courts.length) {
    console.error(`no plan for court ${courtFilter ?? '(all)'} in ${planPath}`);
    process.exit(2);
  }

  let session = null;
  async function post(body) {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
    if (session) headers['Mcp-Session-Id'] = session;
    const res = await fetch(BASE, { method: 'POST', headers, body: JSON.stringify(body) });
    const sid = res.headers.get('mcp-session-id');
    if (sid) session = sid;
    const text = await res.text();
    if (!text.trim()) return null;
    try { return JSON.parse(text); } catch {
      const data = text.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
      return JSON.parse(data);
    }
  }
  let id = 1;
  const rpc = (method, params) => post({ jsonrpc: '2.0', id: id++, method, params });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function tool(toolset, name, toolArgs) {
    for (let i = 0; i < 20; i++) {
      const res = await rpc('tools/call', { name: 'call_tool', arguments: { tool_name: name, toolset_name: toolset, arguments: toolArgs } });
      const text = res?.result?.content?.[0]?.text ?? '';
      if (text.includes('slow task')) { await sleep(6000); continue; }
      try { return JSON.parse(text); } catch { throw new Error(`${name}: ${text.slice(0, 240)}`); }
    }
    throw new Error(`${name}: editor stayed busy`);
  }

  await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'free-space-probe', version: '1' } });
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

  const current = await tool('EditorToolset.LevelToolset', 'GetCurrentLevel', {});
  const levelPath = String(current?.returnValue ?? '');
  if (!/RapidHub/i.test(levelPath)) {
    console.error(`current level is ${levelPath || '(unknown)'}; open the RapidHub level first`);
    process.exit(1);
  }

  const output = [];
  let failed = false;
  for (const court of courts) {
    const prefix = `RH_Court_${court.court}_`;
    const found = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: prefix } });
    const actors = found.returnValue ?? [];
    const floor = actors.find((x) => x.label === `${prefix}Floor`);
    const spawnA = actors.find((x) => x.label === `${prefix}Spawn_A`);
    const spawnB = actors.find((x) => x.label === `${prefix}Spawn_B`);
    if (!floor || !spawnA || !spawnB) {
      console.error(`court ${court.court}: missing floor or spawn actor`);
      failed = true;
      continue;
    }
    const result = probeCourt({
      court: court.court, actors, floor, spawnA, spawnB, planned: court.props,
    });
    output.push(result);
    if (!jsonOut) printResult(result);
    if (result.results.some((x) => !x.free)) failed = true;
  }

  if (jsonOut) console.log(JSON.stringify(output, null, 2));
  if (failed) {
    console.error('\nFAIL: at least one planned prop has no free cell. Do not save any actor.');
    process.exit(1);
  }
  if (!jsonOut) console.log('\nPASS: every planned prop has a free cell. Nothing was saved.');
}

await main();
