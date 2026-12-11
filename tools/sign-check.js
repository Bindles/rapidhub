#!/usr/bin/env bun
// Read-only inventory of the ten court entrance signs in the live UEFN project.
// Usage: bun tools/sign-check.js
const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';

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

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'sign-check', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const found = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: 'RH_Court_' } });
const signs = (found.returnValue ?? [])
  .filter((a) => String(a.actorPath ?? '').includes('Device_Billboard_V2'))
  .sort((a, b) => String(a.label).localeCompare(String(b.label)));

const round = (n) => Math.round(Number(n) || 0);
const center = (b) => [round((b.min.x + b.max.x) / 2), round((b.min.y + b.max.y) / 2), round((b.min.z + b.max.z) / 2)];
function plainText(value) {
  const m = String(value ?? '').match(/"([^"]*)"\)\s*$/);
  return m ? m[1] : String(value ?? '');
}

console.log(`course signs: ${signs.length}`);
for (const sign of signs) {
  const options = await tool('CreativeDeviceTools.CreativeDeviceSubsystem', 'ListClassicDeviceOptions', {
    devicePath: { refPath: sign.actorPath },
  });
  const list = options.returnValue ?? [];
  const value = (name) => list.find((o) => o.name === name)?.currentValue ?? '';
  const c = center(sign.bounds);
  console.log(`${sign.label} | center ${c.join(',')} | text "${plainText(value('Text'))}" | size ${value('TextSize')} | view ${value('ViewDistance')} | border ${value('ShowBorder')} | mode ${value('DisplayMode')} | color ${value('TextColor')}`);
}
