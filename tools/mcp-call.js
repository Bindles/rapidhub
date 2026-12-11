#!/usr/bin/env bun
// Call one live UEFN MCP tool with JSON arguments.
// Usage: bun tools/mcp-call.js <Toolset> <ToolName> '<json>'
// Example: bun tools/mcp-call.js EditorToolset.LevelToolset FindActors '{"filter":{"name":"RH_Court_06"}}'
// Read-only by itself; the tool it calls can write.

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const [toolset, name, json] = process.argv.slice(2);
if (!toolset || !name) {
  console.error("usage: bun tools/mcp-call.js <Toolset> <ToolName> '<json>'");
  process.exit(2);
}
let args = {};
if (json) {
  try { args = JSON.parse(json); } catch (error) {
    console.error(`bad JSON: ${error.message}`);
    process.exit(2);
  }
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

async function tool(toolsetName, toolName, toolArgs) {
  for (let i = 0; i < 20; i++) {
    const res = await rpc('tools/call', {
      name: 'call_tool',
      arguments: { tool_name: toolName, toolset_name: toolsetName, arguments: toolArgs },
    });
    const text = res.result?.content?.[0]?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    try { return JSON.parse(text); } catch { return { text }; }
  }
  throw new Error(`${toolName}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'mcp-call', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
const result = await tool(toolset, name, args);
console.log(JSON.stringify(result, null, 2));
