#!/usr/bin/env bun
// Read-only court audit for the live UEFN project.
// Usage:
//   bun tools/court-audit.js <01..10|all> [--lanes] [--budget] [--high-ground] [--all]
//                            [--svg <path>] [--self-test]
// No actor is added, moved or saved. Lanes and sightlines are 2D approximations.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  boxOf, center, size, inside, pointInBox, distanceToBox, distanceToSegment,
  classifyLane, freeRunsAlongLine,
} from './level-geometry.js';

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const ROOT = join(import.meta.dir, '..');
const COURT_MAP = JSON.parse(readFileSync(join(ROOT, 'tools', 'court-map.json'), 'utf8'));

const args = process.argv.slice(2);
const flags = new Set();
let courtArg = 'all';
let svgPath = null;
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--svg') { svgPath = args[++i] ?? null; continue; }
  if (a.startsWith('--')) { flags.add(a); continue; }
  if (courtArg === 'all') courtArg = a;
}
const doAll = flags.has('--all') || (!flags.has('--lanes') && !flags.has('--budget') && !flags.has('--high-ground'));
const doLanes = doAll || flags.has('--lanes');
const doBudget = doAll || flags.has('--budget');
const doHigh = doAll || flags.has('--high-ground');

const round = (n) => Math.round(n);
const pct = (n) => `${(n * 100).toFixed(1)}%`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

function isShell(label) {
  return /_Floor$/.test(label)
    || /_Spawn_[AB]$/.test(label)
    || /_Sign$/.test(label)
    || /_PointLight$/.test(label)
    || /_Wall[XY][-+]?1$/.test(label)
    || /^RH_T_|^RH_TEST_/.test(label);
}

function propsOf(actors, minHeight = 50) {
  return actors.filter((a) => {
    if (!a?.bounds || isShell(a.label ?? '')) return false;
    try { return size(a.bounds).z > minHeight; } catch { return false; }
  });
}

function scanSightline(a, b, perp, offset, interior, props, floorTop) {
  const from = { x: a.x + perp.x * offset, y: a.y + perp.y * offset, z: floorTop + 160 };
  const to = { x: b.x + perp.x * offset, y: b.y + perp.y * offset, z: floorTop + 160 };
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(length / 100));
  let samples = 0;
  let blocked = 0;
  let runStart = null;
  let longest = 0;
  for (let i = 0; i <= steps; i++) {
    const d = (i / steps) * length;
    const t = length < 1e-9 ? 0 : d / length;
    const p = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: floorTop + 160 };
    const inCourt = inside({ min: p, max: p }, interior, 0);
    if (!inCourt) {
      if (runStart !== null) { longest = Math.max(longest, d - runStart); runStart = null; }
      continue;
    }
    samples++;
    const hit = props.some((prop) => pointInBox(p, prop.bounds, 25));
    if (hit) {
      blocked++;
      if (runStart !== null) { longest = Math.max(longest, d - runStart); runStart = null; }
    } else if (runStart === null) {
      runStart = d;
    }
  }
  if (runStart !== null) longest = Math.max(longest, length - runStart);
  return {
    offset,
    samples,
    blocked,
    blockedPct: samples ? blocked / samples : 0,
    longestFree: round(longest),
  };
}

export function auditActors({ court, actors, floor, spawnA, spawnB, saved = null }) {
  const floorBox = boxOf(floor.bounds);
  const aBox = boxOf(spawnA.bounds);
  const bBox = boxOf(spawnB.bounds);
  const interior = {
    min: { x: floorBox.min.x + 80, y: floorBox.min.y + 80, z: floorBox.min.z },
    max: { x: floorBox.max.x - 80, y: floorBox.max.y - 80, z: floorBox.max.z },
  };
  const a = center(aBox);
  const b = center(bBox);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const perp = { x: -dy / len, y: dx / len };
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const floorTop = floorBox.max.z;
  const props = propsOf(actors, 50);

  // Lane scan across the court at the midpoint of the spawn axis.
  const scanHalf = 7000;
  const laneRuns = freeRunsAlongLine(
    { x: mid.x - perp.x * scanHalf, y: mid.y - perp.y * scanHalf, z: floorTop + 100 },
    { x: mid.x + perp.x * scanHalf, y: mid.y + perp.y * scanHalf, z: floorTop + 100 },
    50,
    (p) => {
      if (!inside({ min: p, max: p }, interior, 0)) return true;
      return props.some((prop) => pointInBox(p, prop.bounds, 50));
    },
  ).map((run) => {
    const startOffset = -scanHalf + run.start;
    const endOffset = -scanHalf + run.end;
    const laneMid = (startOffset + endOffset) / 2;
    return {
      label: classifyLane(laneMid, 300),
      offsetStart: round(startOffset),
      offsetEnd: round(endOffset),
      length: round(run.length),
    };
  }).filter((run) => run.length >= 200);

  // Five sightlines parallel to the spawn axis.
  const tall = propsOf(actors, 150);
  const sightlines = [-1000, -500, 0, 500, 1000].map((offset) =>
    scanSightline(a, b, perp, offset, interior, tall, floorTop));
  const direct = sightlines.find((line) => line.offset === 0);
  if (!direct || direct.blocked === 0) {
    throw new Error(`court ${court}: direct spawn line is open (no blocker at eye height)`);
  }

  // Budget read. Saved counts are the documented cull set, not a live count.
  const detail = actors.filter((x) => String(x.label ?? '').includes(`_Detail_`)).length;
  const coverArea = props.reduce((sum, prop) => {
    const s = size(prop.bounds);
    return sum + s.x * s.y;
  }, 0);
  const interiorArea = (interior.max.x - interior.min.x) * (interior.max.y - interior.min.y);
  const caps = { props: 60, detail: 8, actors: 80 };
  const savedRecord = saved ? {
    props: saved.props,
    detail: saved.detail,
    actors: saved.actors,
    capPass: saved.props <= caps.props && saved.detail <= caps.detail && saved.actors <= caps.actors,
    actorDrift: actors.length - saved.actors,
    detailDrift: detail - saved.detail,
  } : null;

  // High ground: a standable top at least 300 uu above the floor and 200 x 200 uu.
  const highGround = [];
  const others = props;
  for (const prop of props) {
    const baseCover = /Cent(er|re)/i.test(prop.label ?? '');
    const box = boxOf(prop.bounds);
    const s = size(box);
    const top = box.max.z - floorTop;
    if (top < 300 || s.x < 200 || s.y < 200) continue;
    const nearestWall = Math.min(
      box.min.x - interior.min.x,
      interior.max.x - box.max.x,
      box.min.y - interior.min.y,
      interior.max.y - box.max.y,
    );
    const hasRail = others.some((other) => {
      if (other === prop) return false;
      const ob = boxOf(other.bounds);
      const horizontal = Math.hypot(
        Math.max(box.min.x - ob.max.x, ob.min.x - box.max.x, 0),
        Math.max(box.min.y - ob.max.y, ob.min.y - box.max.y, 0),
      );
      return horizontal <= 100 && ob.max.z >= box.max.z - 50 && ob.min.z <= box.max.z + 50;
    });
    highGround.push({
      label: prop.label,
      top: round(top),
      area: round(s.x) + 'x' + round(s.y),
      nearestWall: round(nearestWall),
      rail: hasRail ? 'nearby prop' : 'none',
      extreme: top >= 600,
      baseCover,
    });
  }
  highGround.sort((x, y) => y.top - x.top);

  return {
    court,
    name: COURT_MAP.courts.find((c) => c.id === court)?.name ?? '',
    actors: actors.length,
    props: props.length,
    interior,
    frame: { a, b, mid, perp },
    lanes: laneRuns,
    sightlines,
    budget: {
      actors: actors.length,
      detail,
      coverArea: round(coverArea),
      share: interiorArea > 0 ? coverArea / interiorArea : 0,
      caps,
      saved: savedRecord,
      drift: Boolean(savedRecord && (savedRecord.actorDrift !== 0 || savedRecord.detailDrift !== 0)),
    },
    highGround,
    directBlocked: direct.blocked > 0,
  };
}

function printAudit(result) {
  const a = result;
  console.log(`\ncourt ${a.court} ${a.name} — ${a.actors} actors, ${a.props} cover props`);
  if (doLanes) {
    console.log('lanes at 50% of the spawn axis (2D approximate)');
    if (!a.lanes.length) console.log('  none found');
    for (const lane of a.lanes) {
      console.log(`  ${lane.label.padEnd(6)} offset ${String(lane.offsetStart).padStart(5)}..${String(lane.offsetEnd).padStart(5)}  length ${lane.length}`);
    }
    console.log('sightlines parallel to the spawn axis, eye height');
    for (const line of a.sightlines) {
      console.log(`  offset ${String(line.offset).padStart(5)}  blocked ${String(line.blocked).padStart(3)}/${String(line.samples).padEnd(3)} ${pct(line.blockedPct).padStart(6)}  longest free ${line.longestFree}`);
    }
    console.log(`  direct spawn line: ${a.directBlocked ? 'BLOCKED' : 'OPEN'}`);
  }
  if (doBudget) {
    const b = a.budget;
    console.log('budget');
    console.log(`  actors ${b.actors}${b.saved ? ` (saved ${b.saved.actors}, drift ${b.saved.actorDrift})` : ''}`);
    console.log(`  detail ${b.detail}${b.saved ? ` (saved ${b.saved.detail}, drift ${b.saved.detailDrift})` : ''}`);
    console.log(`  drift: ${b.drift ? 'FAIL (actor or detail count moved)' : '0'}`);
    console.log(`  cover footprint ${b.coverArea} uu2, ${pct(b.share)} of the interior (sum, not union)`);
    if (b.saved) {
      console.log(`  caps: props <= ${b.caps.props}, detail <= ${b.caps.detail}, actors <= ${b.caps.actors}: ${b.saved.capPass ? 'PASS' : 'FAIL'}`);
    }
  }
  if (doHigh) {
    console.log('high ground (top >= 300 uu, top area >= 200 x 200 uu)');
    if (!a.highGround.length) console.log('  none');
    for (const h of a.highGround) {
      console.log(`  ${h.label}  top ${h.top}  ${h.area}  wall ${h.nearestWall}  rail ${h.rail}${h.extreme ? '  ABOVE 600' : ''}${h.baseCover ? '  BASE COVER' : ''}`);
    }
  }
}

function svgFor(result) {
  const i = result.interior;
  const w = 900;
  const h = 760;
  const pad = 54;
  const sx = (w - pad * 2) / (i.max.x - i.min.x);
  const sy = (h - pad * 2) / (i.max.y - i.min.y);
  const s = Math.min(sx, sy);
  const ox = pad + ((w - pad * 2) - (i.max.x - i.min.x) * s) / 2;
  const oy = pad + ((h - pad * 2) - (i.max.y - i.min.y) * s) / 2;
  const X = (x) => ox + (x - i.min.x) * s;
  const Y = (y) => h - oy - (y - i.min.y) * s;
  const rect = (box, fill, stroke, opacity = 1) => {
    const b = boxOf(box);
    return `<rect x="${X(b.min.x).toFixed(1)}" y="${Y(b.max.y).toFixed(1)}" width="${((b.max.x - b.min.x) * s).toFixed(1)}" height="${((b.max.y - b.min.y) * s).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="1" opacity="${opacity}"/>`;
  };
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Court ${result.court} ${esc(result.name)} top-down audit">`);
  parts.push('<rect width="100%" height="100%" fill="#0a1019"/>');
  parts.push(`<text x="${pad}" y="28" fill="#f4b942" font-family="system-ui,sans-serif" font-size="16" font-weight="700">Court ${result.court} — ${esc(result.name)}</text>`);
  parts.push(`<text x="${pad}" y="44" fill="#8fa3b8" font-family="system-ui,sans-serif" font-size="10">Top-down audit. Lane bars are a 2D midpoint scan, not a measured trace.</text>`);
  parts.push(rect(i, '#111c29', '#2a3a4d'));
  for (const prop of propsOf(result.actorsList ?? [], 50)) {
    const top = boxOf(prop.bounds).max.z - boxOf(result.interior).max.z;
    parts.push(rect(prop.bounds, top >= 300 ? '#f4b942' : '#3c5068', '#0a1019', top >= 300 ? 0.75 : 0.95));
  }
  const { mid, perp } = result.frame;
  for (const lane of result.lanes) {
    const x1 = mid.x + perp.x * lane.offsetStart;
    const y1 = mid.y + perp.y * lane.offsetStart;
    const x2 = mid.x + perp.x * lane.offsetEnd;
    const y2 = mid.y + perp.y * lane.offsetEnd;
    parts.push(`<line x1="${X(x1).toFixed(1)}" y1="${Y(y1).toFixed(1)}" x2="${X(x2).toFixed(1)}" y2="${Y(y2).toFixed(1)}" stroke="#31d0aa" stroke-width="6" stroke-linecap="round" opacity="0.75"/>`);
  }
  const drawSpawn = (p, label) => {
    parts.push(`<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="6" fill="#f4b942" stroke="#0a1019" stroke-width="2"/>`);
    parts.push(`<text x="${(X(p.x) + 10).toFixed(1)}" y="${(Y(p.y) - 7).toFixed(1)}" fill="#f4b942" font-family="system-ui,sans-serif" font-size="12" font-weight="700">${label}</text>`);
  };
  drawSpawn(result.frame.a, 'A');
  drawSpawn(result.frame.b, 'B');
  parts.push(`<circle cx="${X(mid.x).toFixed(1)}" cy="${Y(mid.y).toFixed(1)}" r="4" fill="none" stroke="#f4b942" stroke-width="1"/>`);
  parts.push(`<text x="${pad}" y="${h - 18}" fill="#8fa3b8" font-family="system-ui,sans-serif" font-size="10">green = free lane run · gold = high ground · floor top Z ${Math.round(result.interior.max.z)}</text>`);
  parts.push('</svg>');
  return parts.join('\n');
}

async function selfTest() {
  const { strict: assert } = await import('node:assert');
  const actor = (label, min, max) => ({ label, bounds: { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } } });
  const actors = [
    actor('RH_Court_01_Floor', [-16100, 10750, 950], [-9400, 16250, 1000]),
    actor('RH_Court_01_Spawn_A', [-15502, 11454, 1000], [-15122, 11728, 1324]),
    actor('RH_Court_01_Spawn_B', [-10378, 15272, 1000], [-9998, 15546, 1324]),
    actor('RH_Court_01_Center', [-13133, 13167, 1000], [-12367, 13833, 1320]),
    actor('RH_Court_01_High', [-11000, 14000, 1000], [-10700, 14300, 1600]),
    actor('RH_Court_01_Low', [-14500, 12500, 1000], [-14380, 12620, 1120]),
  ];
  const floor = actors[0];
  const spawnA = actors[1];
  const spawnB = actors[2];
  const audit = auditActors({ court: '01', actors, floor, spawnA, spawnB, saved: null });
  assert.ok(audit.lanes.length >= 2, `expected at least 2 lanes, got ${audit.lanes.length}`);
  assert.ok(audit.sightlines.find((l) => l.offset === 0).blocked > 0, 'direct spawn line must be blocked');
  assert.equal(audit.highGround.length, 2, `expected two high-ground props, got ${audit.highGround.length}`);
  assert.equal(audit.budget.actors, 6);
  assert.equal(audit.budget.detail, 0);
  assert.equal(audit.budget.drift, false);
  assert.ok(audit.budget.coverArea > 0);
  const drifted = auditActors({
    court: '01', actors, floor, spawnA, spawnB,
    saved: { props: 4, detail: 1, actors: 5 },
  });
  assert.equal(drifted.budget.saved.capPass, true, 'saved caps should still pass');
  assert.equal(drifted.budget.drift, true, 'a moved actor or detail count must fail');
  console.log(`PASS court-audit self-test: ${audit.lanes.length} lanes, ${audit.highGround.length} high ground, direct line blocked, drift rejected`);
}

async function main() {
  if (flags.has('--self-test')) {
    await selfTest();
    return;
  }

  const courtIds = courtArg === 'all' ? COURT_MAP.courts.map((c) => c.id) : [String(courtArg).padStart(2, '0')];
  if (courtIds.some((id) => !COURT_MAP.courts.some((c) => c.id === id))) {
    console.error(`unknown court: ${courtArg}. Use 01..10 or all.`);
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

  await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'court-audit', version: '1' } });
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

  const current = await tool('EditorToolset.LevelToolset', 'GetCurrentLevel', {});
  const levelPath = String(current?.returnValue ?? '');
  if (!/RapidHub/i.test(levelPath)) {
    console.error(`current level is ${levelPath || '(unknown)'}; open the RapidHub level first`);
    process.exit(1);
  }

  let failed = false;
  const results = [];
  for (const court of courtIds) {
    const prefix = `RH_Court_${court}_`;
    const found = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: prefix } });
    const actors = found.returnValue ?? [];
    if (!actors.length) { console.error(`court ${court}: no actors for ${prefix}`); failed = true; continue; }
    const floor = actors.find((x) => x.label === `${prefix}Floor`);
    const spawnA = actors.find((x) => x.label === `${prefix}Spawn_A`);
    const spawnB = actors.find((x) => x.label === `${prefix}Spawn_B`);
    if (!floor || !spawnA || !spawnB) {
      console.error(`court ${court}: missing floor or spawn actor`);
      failed = true;
      continue;
    }
    const saved = COURT_MAP.courts.find((c) => c.id === court);
    let result;
    try {
      result = auditActors({ court, actors, floor, spawnA, spawnB, saved });
    } catch (error) {
      console.error(`court ${court}: ${error.message}`);
      failed = true;
      continue;
    }
    result.actorsList = actors;
    results.push(result);
    printAudit(result);
    if (!result.budget.saved?.capPass) failed = true;
    if (result.budget.drift) failed = true;
    if (svgPath) {
      const path = courtIds.length === 1 ? svgPath : svgPath.replace(/\.svg$/i, `-${court}.svg`);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, svgFor(result), 'utf8');
      console.log(`  svg: ${path}`);
    }
  }

  if (failed) {
    console.error('\nFAIL: at least one court did not pass the audit.');
    process.exit(1);
  }
  console.log(`\nPASS: ${results.length} court(s) audited; every direct spawn line is blocked, every saved budget cap passes and no actor or detail count drifted.`);
}

await main();
