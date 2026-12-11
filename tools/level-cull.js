#!/usr/bin/env bun
// Static draw-distance pass for the shipping courts.
// Gives court theme props and base natural props a 9000 uu max draw distance.
// The largest court diagonal is 8668 uu, so props stay visible inside their own
// court. The hub and distant courts cull them; adjacent courts such as 08 and 09
// are only 6500 uu apart, so their props can still draw at this distance.
//
// Usage:
//   bun tools/level-cull.js            # list the actors, change nothing
//   bun tools/level-cull.js --verify   # read back every selected prop
//   bun tools/level-cull.js --apply    # set lDMaxDrawDistance and save each actor
//
// Read/write helper for the live UEFN project. Exits 1 on a failed write.

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const APPLY = process.argv.includes('--apply');
const VERIFY = process.argv.includes('--verify');
const MAX_DISTANCE = 9000;
const CONCURRENCY = 8;
const NATURAL_LABEL = /Grass|Pine|Tree|Rock|Tumbleweed|DeadTree|Plant|Vine|Ivy|Fern|Bush|Shrub|Flower/i;
const THEME_LABEL = /^RH_Court_(?:01_Landmark|02_(?:Block|Dumpster|Trash|Bench|AC|Antenna|Sign_|Window)|03_(?:Container|Barrel|Crate)|04_(?:Pond|Snow|Pine)|05_(?:Ruin|Skeleton|DeadTree|Sand|Tumbleweed)|06_Jungle_|07_Bunker_|08_Foundry|09_Roof_|10_Pit)/;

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
    try { return JSON.parse(text); } catch { throw new Error(`${name}: ${text.slice(0, 300)}`); }
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'level-cull', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const found = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: 'RH_Court_' } });
const theme = (found.returnValue ?? []).filter((a) => THEME_LABEL.test(a.label));
const natural = (found.returnValue ?? []).filter((a) => NATURAL_LABEL.test(a.label)
  && (a.class?.refPath ?? a.nativeClass?.refPath ?? '').includes('FortStaticMeshActor'));
const themePaths = new Set(theme.map((a) => a.actorPath));
const byPath = new Map();
for (const a of [...theme, ...natural]) byPath.set(a.actorPath, { ...a, theme: themePaths.has(a.actorPath) });
const actors = [...byPath.values()];
console.log(`${theme.length} theme prop(s), ${natural.length} natural prop(s), ${actors.length} unique selected`);
if (!APPLY && !VERIFY) {
  for (const a of actors) console.log(`${a.label} | ${a.actorPath}`);
  console.log('\nDry run. Re-run with --verify to read, or --apply to set and save.');
  process.exit(0);
}

if (VERIFY) {
  const bad = [];
  for (const [i, a] of actors.entries()) {
    try {
      const components = await tool('EditorToolset.ActorToolset', 'GetComponents', { actor: { refPath: a.actorPath } });
      const comp = (components.returnValue ?? []).find((c) => /\.StaticMeshComponent0$/.test(c.refPath));
      if (!comp) { bad.push(`${a.label}: no StaticMeshComponent0`); continue; }
      const read = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
        instance: { refPath: comp.refPath },
        properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'],
      });
      const values = JSON.parse(read.returnValue ?? '{}');
      if (Number(values.lDMaxDrawDistance) !== MAX_DISTANCE) bad.push(`${a.label}: lD ${values.lDMaxDrawDistance}`);
      if (Number(values.cachedMaxDrawDistance) !== MAX_DISTANCE) bad.push(`${a.label}: cached ${values.cachedMaxDrawDistance}`);
      if (a.theme) {
        const actorRead = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
          instance: { refPath: a.actorPath },
          properties: ['bPropagateDrawDistanceOnAdditionalComponent'],
        });
        const propagate = JSON.parse(actorRead.returnValue ?? '{}').bPropagateDrawDistanceOnAdditionalComponent;
        if (propagate !== false) bad.push(`${a.label}: propagate ${propagate}`);
      }
    } catch (error) {
      bad.push(`${a.label}: ${error.message}`);
    }
    if ((i + 1) % 10 === 0 || i + 1 === actors.length) console.log(`verified ${i + 1}/${actors.length}`);
  }
  if (bad.length) {
    for (const line of bad) console.error(' - ' + line);
    process.exit(1);
  }
  console.log(`PASS: ${actors.length} of ${actors.length} props read back at ${MAX_DISTANCE}.`);
  process.exit(0);
}

const fails = [];
let set = 0;
let saved = 0;
let done = 0;
let sample = null;

async function processActor(a) {
  const comp = { refPath: `${a.actorPath}.StaticMeshComponent0` };

  // Blueprint building actors propagate an additional-component draw distance
  // that overrides lDMaxDrawDistance. Clear it first, or the component write is
  // accepted but has no effect.
  if (a.theme) {
    const propagate = await tool('EditorToolset.ObjectToolset', 'SetProperties', {
      instance: { refPath: a.actorPath },
      values: JSON.stringify({ bPropagateDrawDistanceOnAdditionalComponent: false }),
    });
    if (!propagate.returnValue) {
      fails.push(`${a.label}: could not clear bPropagateDrawDistanceOnAdditionalComponent`);
      return;
    }
  }

  let setResult;
  try {
    setResult = await tool('EditorToolset.ObjectToolset', 'SetProperties', {
      instance: { refPath: comp.refPath },
      values: JSON.stringify({ lDMaxDrawDistance: MAX_DISTANCE }),
    });
  } catch (error) {
    fails.push(`${a.label}: SetProperties: ${error.message}`);
    return;
  }
  if (!setResult.returnValue) {
    fails.push(`${a.label}: SetProperties returned false`);
    return;
  }
  set++;
  if (!sample) sample = { label: a.label, comp: comp.refPath };

  try {
    const saveResult = await tool('EditorToolset.LevelToolset', 'SaveActor', { actor: { refPath: a.actorPath } });
    if (saveResult?.error) fails.push(`${a.label}: SaveActor: ${saveResult.error}`);
    else saved++;
  } catch (error) {
    fails.push(`${a.label}: SaveActor: ${error.message}`);
  }
}

let next = 0;
async function worker() {
  while (next < actors.length) {
    const a = actors[next++];
    await processActor(a);
    done++;
    if (done % 10 === 0 || done === actors.length) {
      console.log(`${done}/${actors.length}: set ${set}, saved ${saved}, failed ${fails.length}`);
    }
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, actors.length) }, worker));

if (sample) {
  const read = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
    instance: { refPath: sample.comp },
    properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'],
  });
  console.log(`sample ${sample.label}: ${read.returnValue}`);
}

console.log(`\nset ${set}, saved ${saved}, failed ${fails.length}`);
if (fails.length) {
  for (const line of fails) console.error(' - ' + line);
  process.exit(1);
}
console.log(`PASS: ${set} props at ${MAX_DISTANCE} uu max draw distance and saved.`);
