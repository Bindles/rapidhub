#!/usr/bin/env bun
// Read-only bounds check for every detail prop in all 10 courts.
// It uses the same floor, spawn-pad and spawn-line rules as court-check.js,
// but reads the label set once and covers court 01 as well as courts 02-10.
// Overlap and stray checks stay in court-check.js.
// Usage: bun tools/detail-bounds.js
// The UEFN editor must be open with MCP at 127.0.0.1:8000. Exits 1 on failure.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const DETAIL = /^RH_Court_(\d{2})_Detail_/;
// Counts come from the detail-pass plan: the baseline plus its pieces. The plan
// is the saved record, so a later pass only changes tools/detail-pass-plan.json.
const PLAN = JSON.parse(readFileSync(join(import.meta.dir, '..', 'tools', 'detail-pass-plan.json'), 'utf8'));
const EXPECTED = Object.fromEntries(
  PLAN.courts.map((court) => [court.court, court.currentDetail + (court.pieces ?? []).length]),
);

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

async function tool(toolset, name, args) {
  for (let i = 0; i < 20; i++) {
    const res = await rpc('tools/call', { name: 'call_tool', arguments: { tool_name: name, toolset_name: toolset, arguments: args } });
    const text = res.result?.content?.[0]?.text ?? '';
    if (text.includes('slow task')) { await sleep(6000); continue; }
    try { return JSON.parse(text); } catch { throw new Error(`${name}: ${text.slice(0, 200)}`); }
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'detail-bounds', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const all = (await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: 'RH_Court_' } })).returnValue ?? [];
const byLabel = new Map(all.map((a) => [a.label, a]));

// Return null when the bounds are missing or not finite, so a bad actor
// becomes a FAIL line instead of a silent comparison or a crash.
const box = (a) => {
  const b = a?.bounds;
  const values = [b?.min?.x, b?.min?.y, b?.min?.z, b?.max?.x, b?.max?.y, b?.max?.z].map(Number);
  if (!values.every(Number.isFinite)) return null;
  return { min: values.slice(0, 3), max: values.slice(3) };
};
const centre = (b) => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2];
const padGap = (b, pad) => Math.hypot(
  Math.max(pad.min[0] - b.max[0], b.min[0] - pad.max[0], 0),
  Math.max(pad.min[1] - b.max[1], b.min[1] - pad.max[1], 0),
);
const lineGap = (b, aC, bC) => {
  const [cx, cy] = centre(b);
  const dx = bC[0] - aC[0], dy = bC[1] - aC[1];
  const t = Math.max(0, Math.min(1, ((cx - aC[0]) * dx + (cy - aC[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(cx - (aC[0] + t * dx), cy - (aC[1] + t * dy));
};
const r = (n) => Math.round(n);

const fails = [];
let total = 0;
let courtsWithDetail = 0;

for (let n = 1; n <= 10; n++) {
  const court = String(n).padStart(2, '0');
  const prefix = `RH_Court_${court}_`;
  const floor = byLabel.get(`${prefix}Floor`);
  const spawnA = byLabel.get(`${prefix}Spawn_A`);
  const spawnB = byLabel.get(`${prefix}Spawn_B`);
  const details = all.filter((a) => DETAIL.test(a.label) && a.label.startsWith(prefix));
  if (!floor || !spawnA || !spawnB) {
    fails.push(`court ${court}: missing floor or spawn pad actor`);
    continue;
  }
  if (details.length !== EXPECTED[court]) {
    fails.push(`court ${court}: expected ${EXPECTED[court]} detail props, found ${details.length}`);
  }
  if (!details.length) continue;

  // The floor mesh overhangs the inner wall face by 80 uu on each side.
  const f = box(floor);
  const padA = box(spawnA), padB = box(spawnB);
  if (!f || !padA || !padB) {
    fails.push(`court ${court}: missing or non-finite floor or pad bounds`);
    continue;
  }
  courtsWithDetail++;
  const interior = {
    min: [f.min[0] + 80, f.min[1] + 80],
    max: [f.max[0] - 80, f.max[1] - 80],
  };
  const aC = centre(padA), bC = centre(padB);

  console.log(`\ncourt ${court}: ${details.length} detail prop(s)`);
  for (const a of details.sort((x, y) => x.label.localeCompare(y.label))) {
    total++;
    const b = box(a);
    if (!b) {
      fails.push(`${a.label}: missing or non-finite bounds`);
      continue;
    }
    const size = [b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]];
    const [cx, cy] = centre(b);
    const gA = padGap(b, padA), gB = padGap(b, padB);
    const lg = lineGap(b, aC, bC);
    console.log(`${a.label} | ${r(cx)},${r(cy)},${r(b.min[2])} | ${size.map(r).join('x')} | padA ${r(gA)} | padB ${r(gB)} | line ${r(lg)}${size[2] > 150 ? ' tall' : ''}`);

    if (!(size[0] > 0 && size[1] > 0 && size[2] > 0)) fails.push(`${a.label}: empty bounds`);
    const inside = b.min[0] >= interior.min[0] && b.max[0] <= interior.max[0]
      && b.min[1] >= interior.min[1] && b.max[1] <= interior.max[1];
    if (!inside) fails.push(`${a.label}: outside court interior`);
    if (Math.min(gA, gB) < 150) fails.push(`${a.label}: pad gap ${r(Math.min(gA, gB))} < 150`);
    if (!Number.isFinite(lg)) fails.push(`${a.label}: cannot measure spawn-line gap`);
    else if (size[2] > 150 && lg < 250) fails.push(`${a.label}: line gap ${r(lg)} < 250`);
  }
}

console.log(`\n${total} detail props in ${courtsWithDetail} of 10 courts`);

if (fails.length) {
  console.error(`\nFAIL (${fails.length}):`);
  for (const line of fails) console.error(' - ' + line);
  process.exit(1);
}
console.log(`PASS: ${total} detail props in all 10 courts match their expected count, are inside the walls, are at least 150 uu from both pads, and every tall one is at least 250 uu off the spawn line.`);
