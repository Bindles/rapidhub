#!/usr/bin/env bun
// Push the working copy of RapidHub.verse into the open UEFN Verse project.
// Usage: bun tools/verse-push.js [localFile] [virtualPath]
// The default virtual path is the live RapidHub package. This writes the file;
// run BuildAll after it.

import { readFileSync } from 'node:fs';

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const local = process.argv[2] || 'verse/RapidHub.verse';
const remote = process.argv[3] || '/fc6ddbd1-28ed-4dd5-a3b1-31ee77ca9d36/RapidHub.verse';
const content = readFileSync(local, 'utf8');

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
    const res = await rpc('tools/call', {
      name: 'call_tool',
      arguments: { tool_name: name, toolset_name: toolset, arguments: args },
    });
    const text = res.result?.content?.[0]?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    try { return JSON.parse(text); } catch { return { text }; }
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'verse-push', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const result = await tool('SolarisEditor.VerseSourceEditorSubsystem', 'WriteFile', {
  path: remote,
  content,
  bCreateIfMissing: false,
});
console.log(JSON.stringify(result));
console.log(`pushed ${local} -> ${remote} (${content.length} chars)`);
