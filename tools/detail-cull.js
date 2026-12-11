#!/usr/bin/env bun
// Set and verify 9000 uu draw distance on all detail props using direct component paths.
// Usage: bun tools/detail-cull.js
const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const MAX = 9000;
const LABEL = /^RH_(?:Court_\d{2}|Hub)_Detail_/;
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
    return JSON.parse(text);
  }
  throw new Error(`${name}: editor stayed busy`);
}
await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'cull-verify', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
const court = (await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: 'RH_Court_' } })).returnValue ?? [];
const hub = (await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: 'RH_Hub_' } })).returnValue ?? [];
const actors = [...court, ...hub].filter((a) => LABEL.test(a.label));
console.log(`${actors.length} detail props`);

const fails = [];
let set = 0;
let saved = 0;
let done = 0;
async function processActor(a) {
  const comp = { refPath: `${a.actorPath}.StaticMeshComponent0` };
  try {
    let read;
    try {
      read = await tool('EditorToolset.ObjectToolset', 'GetProperties', { instance: comp, properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'] });
    } catch {
      read = null;
    }
    const values = read ? JSON.parse(read.returnValue ?? '{}') : {};
    if (Number(values.lDMaxDrawDistance) !== MAX || Number(values.cachedMaxDrawDistance) !== MAX) {
      try {
        await tool('EditorToolset.ObjectToolset', 'SetProperties', {
          instance: { refPath: a.actorPath },
          values: JSON.stringify({ bPropagateDrawDistanceOnAdditionalComponent: false }),
        });
      } catch {}
      const setResult = await tool('EditorToolset.ObjectToolset', 'SetProperties', {
        instance: comp,
        values: JSON.stringify({ lDMaxDrawDistance: MAX }),
      });
      if (!setResult.returnValue) { fails.push(`${a.label}: set false`); return; }
      set++;
      const saveResult = await tool('EditorToolset.LevelToolset', 'SaveActor', { actor: { refPath: a.actorPath } });
      if (saveResult?.error) fails.push(`${a.label}: save ${saveResult.error}`);
      else saved++;
    }
    done++;
  } catch (error) {
    fails.push(`${a.label}: ${error.message}`);
  }
}
let next = 0;
async function worker() {
  while (next < actors.length) {
    const a = actors[next++];
    await processActor(a);
    if (done % 10 === 0) console.log(`${done}/${actors.length}`);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`set ${set}, saved ${saved}, failed ${fails.length}`);

const bad = [];
for (const a of actors) {
  try {
    const read = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
      instance: { refPath: `${a.actorPath}.StaticMeshComponent0` },
      properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'],
    });
    const values = JSON.parse(read.returnValue ?? '{}');
    if (Number(values.lDMaxDrawDistance) !== MAX) bad.push(`${a.label}: lD ${values.lDMaxDrawDistance}`);
    if (Number(values.cachedMaxDrawDistance) !== MAX) bad.push(`${a.label}: cached ${values.cachedMaxDrawDistance}`);
  } catch (error) {
    bad.push(`${a.label}: ${error.message}`);
  }
}
if (fails.length || bad.length) {
  for (const line of [...fails, ...bad]) console.error(' - ' + line);
  process.exit(1);
}
console.log(`PASS: ${actors.length} detail props at ${MAX}, ${saved} saved.`);
