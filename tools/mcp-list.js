#!/usr/bin/env bun
// Read-only MCP helper for the live UEFN project.
// Usage:
//   bun tools/mcp-list.js actors RH_Court_06
//   bun tools/mcp-list.js assets Bunker
// Exits 1 when the editor cannot be reached.

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const mode = process.argv[2];
const query = process.argv[3];
if (!['actors', 'assets', 'tools', 'toolsets', 'describe'].includes(mode) || (!['tools', 'toolsets'].includes(mode) && !query)) {
  console.error('usage: bun tools/mcp-list.js actors <label> | assets <name> | tools | toolsets | describe <toolset>');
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

async function tool(toolset, name, args) {
  for (let i = 0; i < 20; i++) {
    const res = await rpc('tools/call', { name: 'call_tool', arguments: { tool_name: name, toolset_name: toolset, arguments: args } });
    const text = res.result?.content?.[0]?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    try { return JSON.parse(text); } catch { throw new Error(`${name}: ${text.slice(0, 300)}`); }
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'mcp-list', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

if (mode === 'tools') {
  const listed = await rpc('tools/list', {});
  const tools = listed?.result?.tools ?? [];
  console.log(`${tools.length} MCP tool(s)`);
  for (const t of tools) {
    console.log(`${t.name} | ${(t.description ?? '').split('\n')[0].slice(0, 160)}`);
  }
  process.exit(0);
}

if (mode === 'describe') {
  const res = await rpc('tools/call', {
    name: 'describe_toolsets',
    arguments: { toolset_names: [query], include_schemas: true },
  });
  const text = res?.result?.content?.[0]?.text ?? JSON.stringify(res);
  console.log(text);
  process.exit(0);
}

if (mode === 'toolsets') {
  const res = await rpc('tools/call', { name: 'list_toolsets', arguments: {} });
  const text = res?.result?.content?.[0]?.text ?? JSON.stringify(res);
  try {
    const parsed = JSON.parse(text);
    const sets = parsed.toolsets ?? parsed.returnValue ?? parsed;
    console.log(JSON.stringify(sets, null, 2));
  } catch {
    console.log(text);
  }
  process.exit(0);
}

if (mode === 'actors') {
  const found = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: query } });
  const actors = found.returnValue ?? [];
  console.log(`${actors.length} actor(s) match "${query}"`);
  const r = (n) => Math.round(n);
  for (const a of actors) {
    const b = a.bounds;
    const size = b ? `${r(b.max.x - b.min.x)}x${r(b.max.y - b.min.y)}x${r(b.max.z - b.min.z)}` : 'no bounds';
    const min = b ? `${r(b.min.x)},${r(b.min.y)},${r(b.min.z)}` : '-';
    console.log(`${a.label} | ${a.actorClass ?? a.class ?? '?'} | ${min} | ${size} | ${a.actorPath}`);
  }
} else {
  const found = await tool('EditorToolset.AssetToolset', 'FindAssets', { filter: { name: query, maxResults: 40 } });
  const assets = found.returnValue ?? [];
  console.log(`${assets.length} asset(s) match "${query}"`);
  for (const a of assets) console.log(typeof a === 'string' ? a : JSON.stringify(a));
}
