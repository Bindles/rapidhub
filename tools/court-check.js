#!/usr/bin/env bun
// Court prop check for the live UEFN project.
// Usage: bun tools/court-check.js <court number> <label regex>
// Example: bun tools/court-check.js 06 'Bench_|Sign_|Vine_'
// Reads only. Exits 1 on any failed check.

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const court = (process.argv[2] || '').padStart(2, '0');
const labelPattern = process.argv[3] || '';
if (!/^\d{2}$/.test(court) || !labelPattern) {
  console.error("usage: bun tools/court-check.js <court number> <label regex>");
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
async function rpc(method, params) { return post({ jsonrpc: '2.0', id: id++, method, params }); }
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

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'court-check', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const prefix = `RH_Court_${court}_`;
const list = async (name) => (await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name } })).returnValue ?? [];
const actors = await list(prefix);
if (!actors.length) { console.error(`no actors found for ${prefix}`); process.exit(1); }

const box = (a) => ({ min: [a.bounds.min.x, a.bounds.min.y, a.bounds.min.z], max: [a.bounds.max.x, a.bounds.max.y, a.bounds.max.z] });
const spawnA = actors.find((a) => a.label === `${prefix}Spawn_A`);
const spawnB = actors.find((a) => a.label === `${prefix}Spawn_B`);
const floor = actors.find((a) => a.label === `${prefix}Floor`);
if (!spawnA || !spawnB || !floor) { console.error(`missing spawn or floor actor in ${prefix}`); process.exit(1); }

// Floor meshes overhang the inner wall face by 80 uu on each side.
const inset = 80;
const f = box(floor);
const interior = { min: [f.min[0] + inset, f.min[1] + inset, f.min[2]], max: [f.max[0] - inset, f.max[1] - inset, f.max[2]] };
const padA = box(spawnA), padB = box(spawnB);
const centre = (b) => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2];
const aC = centre(padA), bC = centre(padB);

const padGap = (b, pad) => Math.round(Math.hypot(
  Math.max(pad.min[0] - b.max[0], b.min[0] - pad.max[0], 0),
  Math.max(pad.min[1] - b.max[1], b.min[1] - pad.max[1], 0)));

const padDistance = (b, pad) => Math.round(Math.hypot(
  (b.min[0] + b.max[0] - pad.min[0] - pad.max[0]) / 2,
  (b.min[1] + b.max[1] - pad.min[1] - pad.max[1]) / 2));

const lineGap = (b) => {
  const cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
  const dx = bC[0] - aC[0], dy = bC[1] - aC[1];
  const t = Math.max(0, Math.min(1, ((cx - aC[0]) * dx + (cy - aC[1]) * dy) / (dx * dx + dy * dy)));
  return Math.round(Math.hypot(cx - (aC[0] + t * dx), cy - (aC[1] + t * dy)));
};

const overlaps = (x, y) => x.min[0] < y.max[0] - 1 && x.max[0] > y.min[0] + 1
  && x.min[1] < y.max[1] - 1 && x.max[1] > y.min[1] + 1
  && x.min[2] < y.max[2] - 1 && x.max[2] > y.min[2] + 1;
const isGroundPlane = (x) => x.max[2] - x.min[2] <= 10;

const re = new RegExp(labelPattern);
const added = actors.filter((a) => re.test(a.label));
const rest = actors.filter((a) => !re.test(a.label));
if (!added.length) { console.error(`no actors match /${labelPattern}/ in ${prefix}`); process.exit(1); }

const strays = [...(await list('RH_T_')), ...(await list('RH_TEST_'))];
const fails = [];
const groundSkips = [];
const r = (n) => Math.round(n);
console.log(`court ${court}: ${added.length} added, ${actors.length} total`);
console.log('actor | x,y,z | size | padA | padB | line');

for (const a of added) {
  const b = box(a);
  const size = [r(b.max[0] - b.min[0]), r(b.max[1] - b.min[1]), r(b.max[2] - b.min[2])];
  const gA = padGap(b, padA), gB = padGap(b, padB), lg = lineGap(b), tall = size[2] > 150;
  console.log(`${a.label} | ${r(b.min[0])},${r(b.min[1])},${r(b.min[2])} | ${size.join('x')} | ${gA} | ${gB} | ${lg}`);
  if (/Signature/i.test(a.label)) {
    const dA = padDistance(b, padA), dB = padDistance(b, padB);
    console.log(`  signature pad-centre distance: A ${dA} / B ${dB}`);
    if (Math.abs(dA - dB) > 100) fails.push(`${a.label}: signature is biased (A ${dA} / B ${dB}); mirror it or move it to the spawn bisector`);
  }
  const inside = b.min[0] >= interior.min[0] && b.max[0] <= interior.max[0]
    && b.min[1] >= interior.min[1] && b.max[1] <= interior.max[1];
  if (!inside) fails.push(`${a.label}: outside interior`);
  if (Math.min(gA, gB) < 150) fails.push(`${a.label}: pad gap ${Math.min(gA, gB)} < 150`);
  if (tall && lg < 250) fails.push(`${a.label}: line gap ${lg} < 250`);
  for (const o of [...rest, ...added]) {
    const ob = box(o);
    if (o !== a && overlaps(b, ob)) {
      if (isGroundPlane(b) || isGroundPlane(ob)) groundSkips.push(`${a.label} ~ ${o.label}`);
      else fails.push(`${a.label}: overlaps ${o.label}`);
    }
  }
}
if (strays.length) fails.push(`${strays.length} leftover staging actor(s): ${strays.map((a) => a.label).join(', ')}`);

if (fails.length) {
  console.error(`\nFAIL (${fails.length})`);
  for (const line of fails) console.error(' - ' + line);
  process.exit(1);
}
if (groundSkips.length) {
  console.log(`\nground-plane overlaps reported, not counted as cover: ${groundSkips.length}`);
  for (const line of groundSkips) console.log('  ~ ' + line);
}
console.log(`\nPASS: ${added.length} of ${added.length} inside, pad >= 150, line >= 250, 0 cover overlaps, ${groundSkips.length} ground-plane overlap(s), 0 strays`);
