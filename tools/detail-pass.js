#!/usr/bin/env bun
// Second detail pass for the hub and all ten courts.
//
// Usage:
//   bun tools/detail-pass.js --check      static plan check; no editor
//   bun tools/detail-pass.js --self-test  pure checks; no editor
//   bun tools/detail-pass.js --probe      read-only live free-space probe, each piece
//   bun tools/detail-pass.js --probe --pair    probe shared pair offsets
//   bun tools/detail-pass.js --probe --court 01  probe one court only
//   bun tools/detail-pass.js --apply      add or move pieces, check, save
//   bun tools/detail-pass.js --flags      set shadows off and dynamic indirect off
//   bun tools/detail-pass.js --verify     read-only live check of the saved pass
//   bun tools/detail-pass.js --remove     remove the planned pieces; save afterwards
//
// The plan is tools/detail-pass-plan.json. It adds a pair at the wall lanes in
// every court with headroom, one east piece in court 10, no piece in court 05
// (at the 8-detail cap), and four hub pieces.
// Nothing is saved until every live check passes. A failed apply removes new
// actors and restores moved ones.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  boxOf, center, size, inside, distanceToBox, distanceToSegment, overlaps,
} from './level-geometry.js';

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const ROOT = join(import.meta.dir, '..');
const PLAN = JSON.parse(readFileSync(join(ROOT, 'tools/detail-pass-plan.json'), 'utf8'));
const MAP = JSON.parse(readFileSync(join(ROOT, 'tools/court-map.json'), 'utf8'));
const HUB = JSON.parse(readFileSync(join(ROOT, 'tools/hub-flow.json'), 'utf8'));

const CAPS = { detail: 8, actors: 80 };
const INSET = 80;
const PROBE_MARGIN = 150;
const PROBE_PAD_GAP = 200;
const PROBE_PROP_GAP = 100;
const PROBE_LINE_GAP = 250;
const VERIFY_PAD_GAP = 150;
const VERIFY_LINE_GAP = 250;
const MAX_DRAW = 9000;
const PAD_W = 400;
const PAD_D = 300;

const flags = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')));
const round = (n) => Math.round(n * 10) / 10;

function fail(message) {
  throw new Error(message);
}

function courtMap(id) {
  const court = (MAP.courts ?? []).find((c) => c.id === id);
  if (!court) fail(`court-map: no court ${id}`);
  return court;
}

function pieceBox(piece, x = piece.x, y = piece.y, z = piece.z) {
  const [fw, fd] = piece.footprint;
  const swap = Math.abs(Number(piece.yaw) % 180) === 90;
  const w = swap ? fd : fw;
  const d = swap ? fw : fd;
  return {
    min: { x: x - w / 2, y: y - d / 2, z },
    max: { x: x + w / 2, y: y + d / 2, z: z + piece.height },
  };
}

function courtInterior(court) {
  const [cx, cy] = court.center;
  const halfW = MAP.floor.width / 2;
  const halfD = MAP.floor.depth / 2;
  return {
    min: { x: cx - halfW + INSET, y: cy - halfD + INSET, z: 0 },
    max: { x: cx + halfW - INSET, y: cy + halfD - INSET, z: 0 },
  };
}

function hubInterior() {
  const half = HUB.floor.size / 2;
  return {
    min: { x: -half + INSET, y: -half + INSET, z: 0 },
    max: { x: half - INSET, y: half - INSET, z: 0 },
  };
}

function interiorOfFloor(floor) {
  const f = boxOf(floor.bounds ?? floor);
  return {
    min: { x: f.min.x + INSET, y: f.min.y + INSET, z: f.min.z },
    max: { x: f.max.x - INSET, y: f.max.y - INSET, z: f.max.z },
  };
}

function padBox(x, y) {
  return {
    min: { x: x - PAD_W / 2, y: y - PAD_D / 2, z: HUB.floor.topZ },
    max: { x: x + PAD_W / 2, y: y + PAD_D / 2, z: HUB.floor.topZ + 324 },
  };
}

function courtPads(court) {
  return [padBox(court.spawnA[0], court.spawnA[1]), padBox(court.spawnB[0], court.spawnB[1])];
}

function hubPads() {
  return (HUB.pads?.start ?? []).map((p) => padBox(p.x, p.y));
}

function hubObstacles() {
  const list = [];
  for (const c of HUB.cover ?? []) {
    const w = c.kind === 'bench' ? 300 : 120;
    const d = c.kind === 'bench' ? 104 : 120;
    list.push({
      label: `hub cover ${c.label}`,
      box: { min: { x: c.x - w / 2, y: c.y - d / 2, z: HUB.floor.topZ }, max: { x: c.x + w / 2, y: c.y + d / 2, z: HUB.floor.topZ + 120 } },
    });
  }
  list.push({
    label: 'hub board',
    box: { min: { x: -200, y: -200, z: HUB.floor.topZ }, max: { x: 200, y: 200, z: HUB.floor.topZ + 400 } },
  });
  for (const t of HUB.targets ?? []) {
    list.push({
      label: `hub target ${t.name}`,
      box: { min: { x: t.x - 50, y: t.y - 50, z: HUB.floor.topZ }, max: { x: t.x + 50, y: t.y + 50, z: HUB.floor.topZ + 200 } },
    });
  }
  return list;
}

function minPadGap(box, pads) {
  return Math.min(...pads.map((pad) => distanceToBox(box, pad)));
}

function lineGap(box, court) {
  const c = center(box);
  return distanceToSegment(c, { x: court.spawnA[0], y: court.spawnA[1] }, { x: court.spawnB[0], y: court.spawnB[1] });
}

function validatePiece(piece, prefix, fails) {
  if (!piece.label?.startsWith(prefix)) fails.push(`${piece.label}: label must start with ${prefix}`);
  if (!piece.asset?.startsWith('/')) fails.push(`${piece.label}: asset must be an absolute path`);
  if (!Array.isArray(piece.alternates) || !piece.alternates.length) fails.push(`${piece.label}: alternates missing`);
  for (const alt of piece.alternates ?? []) {
    if (!alt.startsWith('/')) fails.push(`${piece.label}: alternate is not an absolute path: ${alt}`);
  }
  if (![piece.x, piece.y, piece.z, piece.yaw, piece.scale].every(Number.isFinite)) fails.push(`${piece.label}: x/y/z/yaw/scale must be numbers`);
  if (!(piece.scale > 0)) fails.push(`${piece.label}: scale must be > 0`);
  if (!Array.isArray(piece.footprint) || piece.footprint.length !== 2 || !piece.footprint.every((n) => Number.isFinite(n) && n > 0)) {
    fails.push(`${piece.label}: footprint must be [width, depth]`);
  }
  if (!(piece.height > 0)) fails.push(`${piece.label}: height must be > 0`);
  if (!(piece.search >= 100)) fails.push(`${piece.label}: search must be >= 100`);
}

function validateCourt(court, fails) {
  const map = courtMap(court.court);
  const pieces = court.pieces ?? [];
  const targetDetail = court.currentDetail + pieces.length;
  const targetActors = court.currentActors + pieces.length;
  // The map is the live record. It may show the baseline (before apply) or the
  // applied totals; any other value is drift.
  if (map.detail !== court.currentDetail && map.detail !== targetDetail) {
    fails.push(`court ${court.court}: court-map detail ${map.detail} is neither the baseline ${court.currentDetail} nor the applied ${targetDetail}`);
  }
  if (map.actors !== court.currentActors && map.actors !== targetActors) {
    fails.push(`court ${court.court}: court-map actors ${map.actors} is neither the baseline ${court.currentActors} nor the applied ${targetActors}`);
  }
  if (targetDetail > CAPS.detail) fails.push(`court ${court.court}: target detail ${targetDetail} > ${CAPS.detail}`);
  if (targetActors > CAPS.actors) fails.push(`court ${court.court}: target actors ${targetActors} > ${CAPS.actors}`);
  if (court.court === '05' && pieces.length !== 0) fails.push('court 05: must hold at the 8-detail cap with no new actor');
  if (court.court === '05' && court.currentDetail !== CAPS.detail) fails.push('court 05: current detail is not 8');

  const interior = courtInterior(map);
  const pads = courtPads(map);
  const boxes = [];
  for (const piece of pieces) {
    validatePiece(piece, `RH_Court_${court.court}_Detail_`, fails);
    const box = pieceBox(piece);
    boxes.push({ label: piece.label, box });
    if (!inside(box, interior, 0)) fails.push(`${piece.label}: outside the court interior`);
    const gap = minPadGap(box, pads);
    if (gap < VERIFY_PAD_GAP) fails.push(`${piece.label}: pad gap ${round(gap)} < ${VERIFY_PAD_GAP}`);
    if (piece.height > 150) {
      const lg = lineGap(box, map);
      if (lg < VERIFY_LINE_GAP) fails.push(`${piece.label}: line gap ${round(lg)} < ${VERIFY_LINE_GAP}`);
    }
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (overlaps(boxes[i].box, boxes[j].box)) fails.push(`${boxes[i].label} overlaps ${boxes[j].label}`);
    }
  }
}

function validateHub(fails) {
  const pieces = PLAN.hub?.pieces ?? [];
  if (PLAN.hub?.currentDetail !== 10) fails.push(`hub: currentDetail ${PLAN.hub?.currentDetail} != 10`);
  const target = PLAN.hub.currentDetail + pieces.length;
  if (target !== 14) fails.push(`hub: target detail ${target} != 14`);
  const interior = hubInterior();
  const pads = hubPads();
  const obstacles = hubObstacles();
  const boxes = [];
  for (const piece of pieces) {
    validatePiece(piece, 'RH_Hub_Detail_', fails);
    const box = pieceBox(piece);
    boxes.push({ label: piece.label, box });
    if (!inside(box, interior, 0)) fails.push(`${piece.label}: outside the hub interior`);
    const gap = minPadGap(box, pads);
    if (gap < VERIFY_PAD_GAP) fails.push(`${piece.label}: pad gap ${round(gap)} < ${VERIFY_PAD_GAP}`);
    for (const o of obstacles) {
      if (overlaps(box, o.box)) fails.push(`${piece.label}: overlaps ${o.label}`);
    }
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (overlaps(boxes[i].box, boxes[j].box)) fails.push(`${boxes[i].label} overlaps ${boxes[j].label}`);
    }
  }
}

function validatePlan() {
  const fails = [];
  if ((PLAN.courts ?? []).length !== 10) fails.push(`plan: expected 10 courts, found ${(PLAN.courts ?? []).length}`);
  const ids = (PLAN.courts ?? []).map((c) => c.court);
  if (JSON.stringify(ids) !== JSON.stringify(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'])) {
    fails.push('plan: court ids must be 01..10 in order');
  }
  const labels = new Set();
  for (const court of PLAN.courts ?? []) {
    for (const piece of court.pieces ?? []) {
      if (labels.has(piece.label)) fails.push(`duplicate label: ${piece.label}`);
      labels.add(piece.label);
    }
    validateCourt(court, fails);
  }
  for (const piece of PLAN.hub?.pieces ?? []) {
    if (labels.has(piece.label)) fails.push(`duplicate label: ${piece.label}`);
    labels.add(piece.label);
  }
  validateHub(fails);
  const courtPieces = (PLAN.courts ?? []).reduce((n, c) => n + (c.pieces?.length ?? 0), 0);
  const hubPieces = PLAN.hub?.pieces?.length ?? 0;
  if (courtPieces !== 17) fails.push(`plan: ${courtPieces} court pieces, expected 17`);
  if (hubPieces !== 4) fails.push(`plan: ${hubPieces} hub pieces, expected 4`);
  return { fails, courtPieces, hubPieces };
}

function planMetrics() {
  let minPad = Infinity;
  let minLine = Infinity;
  for (const court of PLAN.courts) {
    const map = courtMap(court.court);
    const pads = courtPads(map);
    for (const piece of court.pieces) {
      const box = pieceBox(piece);
      minPad = Math.min(minPad, minPadGap(box, pads));
      if (piece.height > 150) minLine = Math.min(minLine, lineGap(box, map));
    }
  }
  const pads = hubPads();
  for (const piece of PLAN.hub.pieces) {
    minPad = Math.min(minPad, minPadGap(pieceBox(piece), pads));
  }
  return { minPad, minLine };
}

function printPlan() {
  const { fails, courtPieces, hubPieces } = validatePlan();
  if (fails.length) {
    for (const line of fails) console.error('FAIL ' + line);
    console.error(`\n${fails.length} detail-pass plan check(s) failed.`);
    process.exit(1);
  }
  const { minPad, minLine } = planMetrics();
  console.log(`PASS detail-pass plan: ${courtPieces + hubPieces} pieces (${courtPieces} court, ${hubPieces} hub), 10 courts, caps respected.`);
  console.log(`Minimum pad gap ${round(minPad)} uu; minimum tall line gap ${round(minLine)} uu.`);
  console.log('Court 05 holds at 8/8 detail; court 10 adds one; the other eight courts add a pair.');
  console.log('Run --probe to find live free cells, then --apply to add and save.');
}

async function selfTest() {
  const { strict: assert } = await import('node:assert');
  const { fails } = validatePlan();
  assert.deepEqual(fails, [], `plan should pass: ${fails.join('; ')}`);

  const bad = JSON.parse(JSON.stringify(PLAN));
  bad.courts[0].pieces[0].x = bad.courts[0].pieces[0].x + 7000;
  const badFails = [];
  validateCourt(bad.courts[0], badFails);
  assert.ok(badFails.some((line) => /outside the court interior/.test(line)), 'a moved piece should fail the interior check');

  const box = pieceBox({ footprint: [300, 104], yaw: 90, x: 0, y: 0, z: 1000, height: 117 });
  assert.equal(Math.round(box.max.x - box.min.x), 104, 'yaw 90 swaps the footprint width');
  assert.equal(Math.round(box.max.y - box.min.y), 300, 'yaw 90 swaps the footprint depth');

  const a = pieceBox({ footprint: [120, 120], yaw: 0, x: 0, y: 0, z: 1000, height: 120 });
  const b = pieceBox({ footprint: [120, 120], yaw: 0, x: 100, y: 0, z: 1000, height: 120 });
  assert.ok(overlaps(a, b), 'two crates 100 uu apart should overlap');
  console.log('PASS detail-pass self-test: plan, interior, yaw footprint and overlap checks');
}

// --- MCP transport ---------------------------------------------------------

let session = null;
async function post(body) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  if (session) headers['Mcp-Session-Id'] = session;
  const res = await fetch(BASE, { method: 'POST', headers, body: JSON.stringify(body) });
  const sid = res.headers.get('mcp-session-id');
  if (sid) session = sid;
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text);
  } catch {
    const data = text.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
    return JSON.parse(data);
  }
}
let id = 1;
const rpc = (method, params) => post({ jsonrpc: '2.0', id: id++, method, params });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tool(toolset, name, args) {
  for (let i = 0; i < 30; i++) {
    const res = await rpc('tools/call', {
      name: 'call_tool',
      arguments: { tool_name: name, toolset_name: toolset, arguments: args },
    });
    if (res?.error) throw new Error(`${name}: ${res.error.message ?? JSON.stringify(res.error)}`);
    const text = res?.result?.content?.[0]?.text ?? '';
    if (text.includes('slow task')) {
      await sleep(6000);
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`${name}: ${text.slice(0, 240) || 'empty response'}`);
    }
    if (payload?.error) throw new Error(`${name}: ${payload.error}`);
    return payload;
  }
  throw new Error(`${name}: editor stayed busy`);
}

async function connect() {
  await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'detail-pass', version: '1' } });
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
  const level = await tool('EditorToolset.LevelToolset', 'GetCurrentLevel', {});
  const path = String(level?.returnValue?.refPath ?? level?.returnValue ?? '');
  if (!/RapidHub/i.test(path)) throw new Error(`current level is ${path || 'unknown'}, not RapidHub`);
  return path;
}

async function listActors(filter) {
  const res = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: filter } });
  return res.returnValue ?? [];
}

async function find(label) {
  return (await listActors(label)).filter((a) => a.label === label);
}

async function meshComponents(actorPath) {
  const comps = await tool('EditorToolset.ActorToolset', 'GetComponents', { actor: { refPath: actorPath } });
  return (comps.returnValue ?? []).filter((c) => /StaticMeshComponent/i.test(c.refPath ?? ''));
}

async function oldTransform(actorPath) {
  const res = await tool('EditorToolset.ActorToolset', 'GetActorTransform', { actor: { refPath: actorPath } });
  return res?.returnValue ?? null;
}

async function setActor(actorPath, translation, rotation, scale) {
  await tool('EditorToolset.ActorToolset', 'SetActorTransform', {
    actor: { refPath: actorPath },
    translation,
    rotation,
    scale,
    bWorldSpace: true,
  });
}

async function setPlanTransform(actorPath, piece) {
  await setActor(
    actorPath,
    { x: piece.x, y: piece.y, z: piece.z },
    { pitch: 0, yaw: piece.yaw, roll: 0 },
    { x: piece.scale, y: piece.scale, z: piece.scale },
  );
}

async function remove(actorPath) {
  await tool('EditorToolset.LevelToolset', 'RemoveFromScene', { actor: { refPath: actorPath } });
}

// --- Live probe ------------------------------------------------------------

function groupPieces(pieces) {
  const groups = new Map();
  for (const piece of pieces) {
    const key = piece.label.replace(/_[EWNS]$/, '');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(piece);
  }
  return [...groups.values()];
}

function probeGroup({ group, actors, interior, pads, line, chosen = [] }) {
  const anchorX = group.reduce((n, p) => n + p.x, 0) / group.length;
  const anchorY = group.reduce((n, p) => n + p.y, 0) / group.length;
  const search = Math.max(...group.map((p) => p.search));
  const existing = actors.filter((a) => {
    if (!a?.bounds) return false;
    try { return !isWalkSurface(a.label, a.bounds); } catch { return false; }
  });
  let best = null;

  for (let dy = -search; dy <= search; dy += 100) {
    for (let dx = -search; dx <= search; dx += 100) {
      const candidates = [];
      let clear = true;
      let nearest = Infinity;
      for (const piece of group) {
        const x = piece.x + dx;
        const y = piece.y + dy;
        const box = pieceBox(piece, x, y);
        if (!inside(box, interior, PROBE_MARGIN)) { clear = false; break; }
        if (minPadGap(box, pads) < PROBE_PAD_GAP) { clear = false; break; }
        if (line && piece.height > 150 && lineGap(box, line) < PROBE_LINE_GAP) { clear = false; break; }
        for (const other of existing) {
          const d = distanceToBox(box, other.bounds);
          if (d < PROBE_PROP_GAP) { clear = false; break; }
          if (d < nearest) nearest = d;
        }
        if (!clear) break;
        for (const other of chosen) {
          const d = distanceToBox(box, other.box);
          if (d < PROBE_PROP_GAP) { clear = false; break; }
          if (d < nearest) nearest = d;
        }
        if (!clear) break;
        candidates.push({ piece, x, y, box });
      }
      if (!clear || !candidates.length) continue;
      for (let i = 0; i < candidates.length; i++) {
        for (let j = i + 1; j < candidates.length; j++) {
          if (distanceToBox(candidates[i].box, candidates[j].box) < PROBE_PROP_GAP) { clear = false; break; }
        }
        if (!clear) break;
      }
      if (!clear) continue;
      const offset = Math.hypot(dx, dy);
      const score = offset + 0.25 * (Number.isFinite(nearest) ? nearest : 9999);
      if (!best || score < best.score) {
        best = { dx, dy, score, nearest: Number.isFinite(nearest) ? nearest : null, candidates };
      }
    }
  }

  if (best) chosen.push(...best.candidates.map((c) => ({ box: c.box })));
  const blockers = [];
  if (!best) {
    for (const piece of group) {
      const box = pieceBox(piece);
      if (!inside(box, interior, PROBE_MARGIN)) blockers.push({ label: piece.label, reason: 'outside the probe margin', d: 0 });
      const gap = minPadGap(box, pads);
      if (gap < PROBE_PAD_GAP) blockers.push({ label: piece.label, reason: `pad gap ${round(gap)}`, d: gap });
      if (line && piece.height > 150) {
        const lg = lineGap(box, line);
        if (lg < PROBE_LINE_GAP) blockers.push({ label: piece.label, reason: `line gap ${round(lg)}`, d: lg });
      }
      for (const other of existing) {
        const d = distanceToBox(box, other.bounds);
        if (d < PROBE_PROP_GAP) blockers.push({ label: piece.label, reason: `near ${other.label}`, d });
      }
    }
    blockers.sort((a, b) => a.d - b.d);
  }
  return {
    key: group[0].label.replace(/_[EWNS]$/, ''),
    anchor: { x: anchorX, y: anchorY },
    search,
    best,
    blockers,
    pieces: group.map((piece) => {
      const hit = best?.candidates.find((c) => c.piece.label === piece.label);
      return {
        label: piece.label,
        x: hit?.x ?? null,
        y: hit?.y ?? null,
        z: piece.z,
        free: Boolean(hit),
      };
    }),
  };
}

function printProbe(result) {
  console.log(`\n${result.key}`);
  if (!result.best) {
    console.log(`  NO FREE CELL near (${round(result.anchor.x)}, ${round(result.anchor.y)}) within ${result.search}`);
    for (const b of result.blockers.slice(0, 8)) {
      console.log(`  blocked ${b.label}: ${b.reason}${b.d ? ` (${round(b.d)})` : ''}`);
    }
    return;
  }
  console.log(`  best offset (${result.best.dx}, ${result.best.dy}) | score ${round(result.best.score)} | nearest actor ${result.best.nearest === null ? 'none' : round(result.best.nearest)}`);
  for (const p of result.pieces) {
    console.log(`  ${p.label}: (${p.x}, ${p.y}) z ${p.z}`);
  }
}

async function probePlan() {
  await connect();
  const all = await listActors('RH_');
  const single = !flags.has('--pair');
  const only = flags.has('--court')
    ? String(process.argv[process.argv.indexOf('--court') + 1] ?? '').padStart(2, '0')
    : null;
  if (only && !PLAN.courts.some((c) => c.court === only)) {
    console.error(`no court ${only} in the plan`);
    process.exit(2);
  }
  const plannedLabels = only
    ? (PLAN.courts.find((c) => c.court === only)?.pieces ?? []).map((p) => p.label)
    : [...PLAN.courts.flatMap((c) => c.pieces), ...PLAN.hub.pieces].map((p) => p.label);
  const collisions = plannedLabels.filter((label) => all.filter((a) => a.label === label).length > 0);
  if (collisions.length) {
    for (const label of collisions) console.error(`FAIL existing label: ${label}`);
    console.error(`${collisions.length} planned label(s) already exist; the plan is not apply-ready. Run --verify for an applied pass.`);
    process.exit(1);
  }
  const results = [];
  let failed = false;

  for (const court of PLAN.courts) {
    if (only && court.court !== only) continue;
    if (!court.pieces.length) continue;
    const map = courtMap(court.court);
    const prefix = `RH_Court_${court.court}_`;
    const floor = all.find((a) => a.label === `${prefix}Floor`);
    const spawnA = all.find((a) => a.label === `${prefix}Spawn_A`);
    const spawnB = all.find((a) => a.label === `${prefix}Spawn_B`);
    if (!floor || !spawnA || !spawnB) {
      console.error(`court ${court.court}: missing floor or spawn actor`);
      failed = true;
      continue;
    }
    const interior = interiorOfFloor(floor);
    const pads = [boxOf(spawnA.bounds), boxOf(spawnB.bounds)];
    const a = center(spawnA.bounds);
    const b = center(spawnB.bounds);
    const line = { spawnA: [a.x, a.y], spawnB: [b.x, b.y] };
    const chosen = [];
    const groups = single ? court.pieces.map((piece) => [piece]) : groupPieces(court.pieces);
    for (const group of groups) {
      const result = probeGroup({ group, actors: all, interior, pads, line, chosen });
      results.push(result);
      printProbe(result);
      if (!result.best) failed = true;
    }
  }

  if (only) {
    if (failed) process.exit(1);
    console.log('\nPASS: the selected court has a free cell for every planned piece. Nothing was saved.');
    return;
  }

  const hubFloor = all.find((a) => a.label === 'RH_Warmup_Floor') ?? all.find((a) => a.label === 'RH_Hub_Floor');
  const hubPadActors = all.filter((a) => /^RH_Warmup_Start_/.test(a.label) || /^RH_Warmup_Overflow_/.test(a.label));
  if (!hubFloor || !hubPadActors.length) {
    console.error('hub: missing floor or pads');
    failed = true;
  } else {
    const interior = interiorOfFloor(hubFloor);
    const pads = hubPadActors.map((a) => boxOf(a.bounds));
    const chosen = [];
    const groups = single ? PLAN.hub.pieces.map((piece) => [piece]) : groupPieces(PLAN.hub.pieces);
    for (const group of groups) {
      const result = probeGroup({ group, actors: all, interior, pads, line: null, chosen });
      results.push(result);
      printProbe(result);
      if (!result.best) failed = true;
    }
  }

  if (failed) {
    console.error('\nFAIL: at least one planned piece has no free cell. Do not save any actor.');
    process.exit(1);
  }
  console.log('\nPASS: every planned piece has a free cell. Nothing was saved.');
  console.log('If an offset is not zero, update the plan x/y; then run --check and --apply.');
}

// --- Live verify -----------------------------------------------------------

function rect(a) {
  return boxOf(a.bounds);
}

// A court or warmup floor is a walk surface, not cover. So is a very thin
// floor-level plane such as the 5 uu pond. A low prop, such as a 40 uu snow
// pile, is still cover: never hide it from the probe or the overlap check.
function isWalkSurface(label, box) {
  return /(^|_)Floor$/.test(String(label ?? '')) || size(box).z <= 10;
}

function checkCourtLive(court, all, fails) {
  const map = courtMap(court.court);
  const prefix = `RH_Court_${court.court}_`;
  const floor = all.find((a) => a.label === `${prefix}Floor`);
  const spawnA = all.find((a) => a.label === `${prefix}Spawn_A`);
  const spawnB = all.find((a) => a.label === `${prefix}Spawn_B`);
  if (!floor || !spawnA || !spawnB) {
    fails.push(`court ${court.court}: missing floor or spawn actor`);
    return;
  }
  const interior = interiorOfFloor(floor);
  const pads = [rect(spawnA), rect(spawnB)];
  const a = center(spawnA.bounds);
  const b = center(spawnB.bounds);
  const line = { spawnA: [a.x, a.y], spawnB: [b.x, b.y] };
  const found = [];
  for (const piece of court.pieces) {
    const list = all.filter((a) => a.label === piece.label);
    if (list.length !== 1) {
      fails.push(`${piece.label}: ${list.length} actor(s) found`);
      continue;
    }
    const box = rect(list[0]);
    found.push({ piece, actor: list[0], box });
    if (!inside(box, interior, 0)) fails.push(`${piece.label}: outside the court interior`);
    const gap = minPadGap(box, pads);
    if (gap < VERIFY_PAD_GAP) fails.push(`${piece.label}: pad gap ${round(gap)} < ${VERIFY_PAD_GAP}`);
    if (size(box).z > 150) {
      const lg = lineGap(box, line);
      if (lg < VERIFY_LINE_GAP) fails.push(`${piece.label}: line gap ${round(lg)} < ${VERIFY_LINE_GAP}`);
    }
    for (const other of all) {
      if (other.label === piece.label) continue;
      const ob = rect(other);
      if (overlaps(box, ob) && !isWalkSurface(other.label, ob)) {
        fails.push(`${piece.label}: overlaps ${other.label}`);
      }
    }
  }
  for (let i = 0; i < found.length; i++) {
    for (let j = i + 1; j < found.length; j++) {
      if (overlaps(found[i].box, found[j].box)) fails.push(`${found[i].piece.label} overlaps ${found[j].piece.label}`);
    }
  }
  const detailCount = all.filter((a) => a.label.startsWith(`${prefix}Detail_`)).length;
  const actorCount = all.filter((a) => a.label.startsWith(prefix)).length;
  const targetDetail = court.currentDetail + court.pieces.length;
  const targetActors = court.currentActors + court.pieces.length;
  if (detailCount !== targetDetail) fails.push(`court ${court.court}: detail count ${detailCount} != ${targetDetail}`);
  if (actorCount !== targetActors) fails.push(`court ${court.court}: actor count ${actorCount} != ${targetActors}`);
  if (detailCount > CAPS.detail) fails.push(`court ${court.court}: detail count ${detailCount} > ${CAPS.detail}`);
  if (actorCount > CAPS.actors) fails.push(`court ${court.court}: actor count ${actorCount} > ${CAPS.actors}`);
  for (const { piece, box } of found) {
    console.log(`ok ${piece.label}  (${Math.round(box.min.x)}, ${Math.round(box.min.y)}, ${Math.round(box.min.z)})  pad ${round(minPadGap(box, pads))}  line ${round(lineGap(box, line))}`);
  }
}

function checkHubLive(all, fails) {
  const floor = all.find((a) => a.label === 'RH_Warmup_Floor') ?? all.find((a) => a.label === 'RH_Hub_Floor');
  const pads = all.filter((a) => /^RH_Warmup_Start_/.test(a.label) || /^RH_Warmup_Overflow_/.test(a.label));
  if (!floor || !pads.length) {
    fails.push('hub: missing floor or pads');
    return;
  }
  const interior = interiorOfFloor(floor);
  const padBoxes = pads.map(rect);
  const found = [];
  for (const piece of PLAN.hub.pieces) {
    const list = all.filter((a) => a.label === piece.label);
    if (list.length !== 1) {
      fails.push(`${piece.label}: ${list.length} actor(s) found`);
      continue;
    }
    const box = rect(list[0]);
    found.push({ piece, box });
    if (!inside(box, interior, 0)) fails.push(`${piece.label}: outside the hub interior`);
    const gap = minPadGap(box, padBoxes);
    if (gap < VERIFY_PAD_GAP) fails.push(`${piece.label}: pad gap ${round(gap)} < ${VERIFY_PAD_GAP}`);
    for (const other of all) {
      if (other.label === piece.label) continue;
      const ob = rect(other);
      if (overlaps(box, ob) && !isWalkSurface(other.label, ob)) {
        fails.push(`${piece.label}: overlaps ${other.label}`);
      }
    }
  }
  for (let i = 0; i < found.length; i++) {
    for (let j = i + 1; j < found.length; j++) {
      if (overlaps(found[i].box, found[j].box)) fails.push(`${found[i].piece.label} overlaps ${found[j].piece.label}`);
    }
  }
  const detailCount = all.filter((a) => a.label.startsWith('RH_Hub_Detail_')).length;
  const target = PLAN.hub.currentDetail + PLAN.hub.pieces.length;
  if (detailCount !== target) fails.push(`hub: detail count ${detailCount} != ${target}`);
  for (const { piece, box } of found) {
    console.log(`ok ${piece.label}  (${Math.round(box.min.x)}, ${Math.round(box.min.y)}, ${Math.round(box.min.z)})  pad ${round(minPadGap(box, padBoxes))}`);
  }
}

async function verifyPlan({ checkDraw = false } = {}) {
  await connect();
  const all = await listActors('RH_');
  const fails = [];
  for (const court of PLAN.courts) checkCourtLive(court, all, fails);
  checkHubLive(all, fails);
  const strays = [...await listActors('RH_T_'), ...await listActors('RH_TEST_')];
  if (strays.length) fails.push(`${strays.length} leftover staging actor(s): ${strays.map((a) => a.label).join(', ')}`);
  if (checkDraw) {
    for (const piece of [...PLAN.courts.flatMap((c) => c.pieces), ...PLAN.hub.pieces]) {
      const list = all.filter((a) => a.label === piece.label);
      if (list.length !== 1) continue;
      try {
        const meshes = await meshComponents(list[0].actorPath);
        if (!meshes.length) fails.push(`${piece.label}: no static mesh component`);
        for (const comp of meshes) {
          const read = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
            instance: { refPath: comp.refPath },
            properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'],
          });
          const values = JSON.parse(read.returnValue ?? '{}');
          if (Number(values.lDMaxDrawDistance) !== MAX_DRAW) fails.push(`${piece.label}: draw ${values.lDMaxDrawDistance}`);
          if (Number(values.cachedMaxDrawDistance) !== MAX_DRAW) fails.push(`${piece.label}: cached ${values.cachedMaxDrawDistance}`);
        }
      } catch (error) {
        fails.push(`${piece.label}: components ${error.message}`);
      }
    }
  }
  if (fails.length) {
    for (const line of fails) console.error('FAIL ' + line);
    console.error(`\n${fails.length} detail-pass check(s) failed.`);
    process.exit(1);
  }
  console.log(`PASS: ${PLAN.courts.reduce((n, c) => n + c.pieces.length, 0) + PLAN.hub.pieces.length} detail pieces inside, pad >= ${VERIFY_PAD_GAP}, tall line >= ${VERIFY_LINE_GAP}, no cover overlaps, caps respected${checkDraw ? `, draw ${MAX_DRAW}` : ''}.`);
}

// --- Apply / remove --------------------------------------------------------

async function rollback(placed) {
  let removed = 0;
  let restored = 0;
  for (const rec of placed) {
    try {
      if (rec.isNew) {
        await remove(rec.path);
        removed += 1;
      } else if (rec.old) {
        await setActor(rec.path, rec.old.translation, rec.old.rotation, rec.old.scale3D);
        restored += 1;
      }
    } catch {}
  }
  return { removed, restored };
}

async function reject(placed, fails) {
  for (const line of fails) console.error('FAIL ' + line);
  const { removed, restored } = await rollback(placed);
  console.error(`\n${fails.length} detail-pass check(s) failed. ${removed} new actor(s) removed, ${restored} transform(s) restored; nothing saved.`);
  process.exit(1);
}

async function addPiece(piece) {
  const paths = [piece.asset, ...(piece.alternates ?? [])];
  let last = null;
  for (const assetPath of paths) {
    try {
      const res = await tool('EditorToolset.LevelToolset', 'AddToSceneFromAsset', {
        assetPath,
        name: piece.label,
        xform: {
          translation: { x: piece.x, y: piece.y, z: piece.z },
          rotation: { pitch: 0, yaw: piece.yaw, roll: 0 },
          scale3D: { x: piece.scale, y: piece.scale, z: piece.scale },
        },
        bSnapToGround: false,
      });
      const refPath = res?.returnValue?.refPath ?? res?.returnValue;
      if (!refPath || typeof refPath !== 'string') throw new Error('no actor ref');
      await tool('EditorToolset.ActorToolset', 'SetLabel', { actor: { refPath }, label: piece.label });
      await setPlanTransform(refPath, piece);
      return refPath;
    } catch (error) {
      last = error;
    }
  }
  throw new Error(`${piece.label}: every asset failed (${last?.message ?? 'unknown'})`);
}

async function applyPlan() {
  await connect();
  const placed = [];
  const fails = [];
  try {
    const all = await listActors('RH_');
    for (const piece of [...PLAN.courts.flatMap((c) => c.pieces), ...PLAN.hub.pieces]) {
      const list = all.filter((a) => a.label === piece.label);
      if (list.length > 1) throw new Error(`${piece.label}: ${list.length} actors have this label`);
      if (list.length === 1) {
        const old = await oldTransform(list[0].actorPath);
        placed.push({ piece, path: list[0].actorPath, old, isNew: false });
        await setPlanTransform(list[0].actorPath, piece);
        console.log(`placed ${piece.label}`);
        continue;
      }
      const refPath = await addPiece(piece);
      placed.push({ piece, path: refPath, isNew: true });
      console.log(`added ${piece.label}`);
    }
  } catch (error) {
    fails.push(error.message);
  }
  if (fails.length) await reject(placed, fails);

  const all = await listActors('RH_');
  const checkFails = [];
  for (const court of PLAN.courts) checkCourtLive(court, all, checkFails);
  checkHubLive(all, checkFails);
  const strays = [...await listActors('RH_T_'), ...await listActors('RH_TEST_')];
  if (strays.length) checkFails.push(`${strays.length} leftover staging actor(s)`);
  if (checkFails.length) await reject(placed, checkFails);

  let saved = 0;
  for (const rec of placed) {
    try {
      const meshes = await meshComponents(rec.path);
      if (!meshes.length) throw new Error('no static mesh component');
      await tool('EditorToolset.ObjectToolset', 'SetProperties', {
        instance: { refPath: rec.path },
        values: JSON.stringify({ bPropagateDrawDistanceOnAdditionalComponent: false }),
      });
      for (const comp of meshes) {
        await tool('EditorToolset.ObjectToolset', 'SetProperties', {
          instance: { refPath: comp.refPath },
          values: JSON.stringify({ lDMaxDrawDistance: MAX_DRAW }),
        });
      }
      const save = await tool('EditorToolset.LevelToolset', 'SaveActor', { actor: { refPath: rec.path } });
      if (save?.error) throw new Error(save.error);
      saved += 1;
      console.log(`saved ${rec.piece.label} (${meshes.length} mesh component(s), draw ${MAX_DRAW})`);
    } catch (error) {
      console.error(`FAIL save ${rec.piece.label}: ${error.message}`);
    }
  }
  console.log(`\n${saved}/${placed.length} detail actor(s) saved.`);
  if (saved !== placed.length) process.exit(1);
  console.log('PASS: detail pass applied. Run --flags, then --verify.');
}

async function removePlan() {
  await connect();
  let removed = 0;
  for (const piece of [...PLAN.courts.flatMap((c) => c.pieces), ...PLAN.hub.pieces]) {
    for (const a of await find(piece.label)) {
      await remove(a.actorPath);
      removed += 1;
      console.log(`removed ${piece.label}`);
    }
  }
  console.log(`${removed} detail actor(s) removed; nothing saved.`);
}

async function setFlags() {
  await connect();
  const labels = [...PLAN.courts.flatMap((c) => c.pieces), ...PLAN.hub.pieces].map((p) => p.label);
  const all = await listActors('RH_');
  const missing = labels.filter((label) => all.filter((a) => a.label === label).length !== 1);
  if (missing.length) {
    for (const label of missing) console.error(`FAIL ${label}: expected exactly one actor`);
    console.error(`\n${missing.length} planned actor(s) missing; run --apply first.`);
    process.exit(1);
  }

  const python = String.raw`
import unreal

labels = set(__LABELS__)
actors = []
for a in unreal.get_editor_subsystem(unreal.EditorActorSubsystem).get_all_level_actors():
    if a.get_actor_label() in labels:
        actors.append(a)

changed = []
unexpected = []
for a in actors:
    comps = a.get_components_by_class(unreal.StaticMeshComponent)
    comp = None
    for c in comps:
        if c.get_name() == 'StaticMeshComponent0':
            comp = c
            break
    if comp is None and comps:
        comp = comps[0]
    if comp is None:
        unexpected.append(a.get_actor_label() + ': no static mesh component')
        continue
    comp.set_cast_shadow(False)
    comp.set_affect_dynamic_indirect_lighting(False)
    changed.append(a)

packages = []
seen = set()
for a in changed:
    pkg = a.get_package()
    if pkg.get_name() not in seen:
        seen.add(pkg.get_name())
        packages.append(pkg)
saved = unreal.EditorLoadingAndSavingUtils.save_packages(packages, False)

shadow_on = []
indirect_on = []
for a in actors:
    comps = a.get_components_by_class(unreal.StaticMeshComponent)
    comp = None
    for c in comps:
        if c.get_name() == 'StaticMeshComponent0':
            comp = c
            break
    if comp is None and comps:
        comp = comps[0]
    if comp is None:
        continue
    if comp.get_editor_property('cast_shadow'):
        shadow_on.append(a.get_actor_label())
    if comp.get_editor_property('affect_dynamic_indirect_lighting'):
        indirect_on.append(a.get_actor_label())

{'actors': len(actors), 'changed': len(changed), 'saved': saved,
 'shadow_on': shadow_on, 'indirect_on': indirect_on, 'unexpected': unexpected}
`.replace('__LABELS__', JSON.stringify(labels));

  await tool('editor_toolset.toolsets.python_scripting.PythonScriptingTools', 'read_me', {});
  const res = await tool('editor_toolset.toolsets.python_scripting.PythonScriptingTools', 'execute_python', {
    script: { content: python, language: 'Python' },
  });
  const data = JSON.parse(res.returnValue ?? '{}');
  console.log(`actors ${data.actors}, changed ${data.changed}, saved ${data.saved}`);
  const fails = [];
  if (data.actors !== labels.length) fails.push(`found ${data.actors}/${labels.length} planned actors`);
  if ((data.shadow_on ?? []).length) fails.push(`shadows still on: ${data.shadow_on.join(', ')}`);
  if ((data.indirect_on ?? []).length) fails.push(`dynamic indirect still on: ${data.indirect_on.join(', ')}`);
  if ((data.unexpected ?? []).length) fails.push(...data.unexpected);
  if (fails.length) {
    for (const line of fails) console.error('FAIL ' + line);
    process.exit(1);
  }
  console.log(`PASS: ${labels.length} detail actors have shadows off and dynamic indirect off.`);
}

// --- Main ------------------------------------------------------------------

if (flags.has('--self-test')) {
  await selfTest();
} else if (flags.has('--check') || flags.size === 0) {
  printPlan();
} else if (flags.has('--probe')) {
  await probePlan();
} else if (flags.has('--apply')) {
  await applyPlan();
} else if (flags.has('--flags')) {
  await setFlags();
} else if (flags.has('--verify')) {
  await verifyPlan({ checkDraw: true });
} else if (flags.has('--remove')) {
  await removePlan();
} else {
  console.error('usage: bun tools/detail-pass.js [--check|--self-test|--probe|--apply|--flags|--verify|--remove]');
  process.exit(2);
}
