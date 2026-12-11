#!/usr/bin/env bun
// Read-only inventory of RH_Court_* actors in the live UEFN project.
// Usage: bun tools/court-inventory.js [filter]
// Prints per-court actor counts and every entrance-sign actor with bounds.
const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const query = process.argv[2] || 'RH_Court_';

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
    const text = res.result?.content?.[0]?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    try { return JSON.parse(text); } catch { throw new Error(`${name}: ${text.slice(0, 300)}`); }
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'court-inventory', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const found = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: query } });
const actors = found.returnValue ?? [];
const byCourt = new Map();
for (const actor of actors) {
  const match = String(actor.label ?? '').match(/^RH_Court_(\d{2})_/);
  if (!match) continue;
  const court = match[1];
  if (!byCourt.has(court)) byCourt.set(court, []);
  byCourt.get(court).push(actor);
}

const round = (n) => Math.round(Number(n) || 0);
const center = (b) => [round((b.min.x + b.max.x) / 2), round((b.min.y + b.max.y) / 2), round((b.min.z + b.max.z) / 2)];

console.log(`actors matching ${query}: ${actors.length}`);
let total = 0;
for (const court of [...byCourt.keys()].sort()) {
  const list = byCourt.get(court);
  total += list.length;
  console.log(`\nCourt ${court}: ${list.length} actors`);
  for (const actor of list.filter((a) => /Sign/i.test(String(a.label ?? '')))) {
    const b = actor.bounds;
    const c = center(b);
    console.log(`  SIGN ${actor.label} | bounds ${round(b.min.x)},${round(b.min.y)},${round(b.min.z)} .. ${round(b.max.x)},${round(b.max.y)},${round(b.max.z)} | center ${c.join(',')} | ${actor.actorPath}`);
  }
}
console.log(`\ncourt actors: ${total}`);
