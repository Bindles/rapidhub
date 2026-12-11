#!/usr/bin/env bun
// Capture the running play-in-client game viewport, including UMG/HUD.
// Usage: bun tools/capture-game.js [output.png] [clientId] [maxResolution]
const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const out = process.argv[2] || 'hud-check.png';
const requestedClient = process.argv[3] || '';
const maxResolution = Number(process.argv[4] || 1280);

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
    const text = res.result?.content?.find?.((c) => c.type === 'text')?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    return res;
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'capture-game', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

let clientId = requestedClient;
if (!clientId) {
  const list = await tool('ValkyrieFortniteToolset.SessionToolset', 'ListClients', {
    toolName: 'SceneCaptureToolset.SceneCaptureToolset.CaptureGameViewport',
  });
  const parsed = JSON.parse(list.result.content.find((c) => c.type === 'text').text);
  clientId = parsed.returnValue?.[0]?.clientId ?? '';
}
if (!clientId) throw new Error('No connected game client');

const res = await tool('SceneCaptureToolset.SceneCaptureToolset', 'CaptureGameViewport', {
  client_id: clientId,
  maxResolution,
});
const content = res.result?.content ?? [];
const textBlock = content.find((c) => c.type === 'text');
if (textBlock) console.log(textBlock.text.slice(0, 3000));
const imageBlock = content.find((c) => c.type === 'image');
if (!imageBlock?.data) {
  console.error('Capture returned no image data');
  process.exit(1);
}
const bytes = Buffer.from(imageBlock.data, 'base64');
await Bun.write(out, bytes);
console.log(`wrote ${out} (${bytes.length} bytes, ${imageBlock.mimeType})`);
