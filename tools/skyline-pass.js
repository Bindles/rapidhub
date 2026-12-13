#!/usr/bin/env bun
// Add, check and save the exterior skyline layer from tools/skyline-plan.json.
// Every piece must sit outside all court and hub floors. A failed check removes
// new actors and restores moved ones; nothing is saved.
// Usage:
//   bun tools/skyline-pass.js                 print the plan, no editor needed
//   bun tools/skyline-pass.js --apply         add missing pieces, check, save
//   bun tools/skyline-pass.js --apply --adopt normalize existing labels and add missing pieces
//   bun tools/skyline-pass.js --finish        place the 14 existing labels, check, save
//   bun tools/skyline-pass.js --verify        read-only check of the saved layer
//   bun tools/skyline-pass.js --remove        remove the layer; save the level afterwards
// A PPID can be consumed after one spawn in an editor session. If --apply fails,
// use the same prop from another playset and --finish.
import {
  COURTS,
  HUB_COUNT,
  MAX_DRAW_DISTANCE,
  MIN_BASE_Z,
  MIN_HEIGHT,
  MIN_TOP,
  OUTER,
  PIECES,
  insideAnyFloor,
  overlaps,
  validatePlan,
} from './skyline-rules.js';

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const REMOVE = process.argv.includes('--remove');
const FINISH = process.argv.includes('--finish');
const APPLY = process.argv.includes('--apply');
const VERIFY = process.argv.includes('--verify');
const ADOPT = process.argv.includes('--adopt');

const planFail = validatePlan();
if (planFail.length) {
  for (const line of planFail) console.error('FAIL ' + line);
  console.error(`\n${planFail.length} skyline plan check(s) failed.`);
  process.exit(1);
}

if (!REMOVE && !FINISH && !APPLY && !VERIFY) {
  console.log(`Skyline plan: ${PIECES.length} pieces, ${Object.keys(COURTS).length} courts, ${HUB_COUNT} hub`);
  for (const p of PIECES) {
    console.log(`${p.label.padEnd(26)} ${p.asset.split('/').pop().replace(/\.PPID.*/, '').padEnd(38)} x${p.scale} at (${p.x}, ${p.y}) yaw ${p.yaw}`);
  }
  console.log(`\nChecks: height >= ${MIN_HEIGHT}, top >= ${MIN_TOP}, outside every court/hub floor, no pair overlap.`);
  console.log('Run with --apply to add and save.');
  process.exit(0);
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
  try {
    return JSON.parse(text);
  } catch {
    const data = text.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
    return JSON.parse(data);
  }
}
let id = 1;
const rpc = (method, params) => post({ jsonrpc: '2.0', id: id++, method, params });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tool(toolset, name, args) {
  for (let i = 0; i < 30; i++) {
    const res = await rpc('tools/call', {
      name: 'call_tool',
      arguments: { tool_name: name, toolset_name: toolset, arguments: args },
    });
    if (res?.error) throw new Error(`${name}: ${res.error.message ?? JSON.stringify(res.error)}`);
    const text = res?.result?.content?.[0]?.text ?? '';
    if (text.includes('slow task')) {
      await sleep(6000);
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`${name}: ${text.slice(0, 200) || 'empty response'}`);
    }
    if (payload?.error) throw new Error(`${name}: ${payload.error}`);
    return payload;
  }
  throw new Error(`${name}: editor stayed busy`);
}

function rect(a) {
  return {
    minX: Number(a.bounds.min.x),
    maxX: Number(a.bounds.max.x),
    minY: Number(a.bounds.min.y),
    maxY: Number(a.bounds.max.y),
    minZ: Number(a.bounds.min.z),
    maxZ: Number(a.bounds.max.z),
  };
}
function describe(a) {
  return `(${Math.round(a.minX)},${Math.round(a.minY)},${Math.round(a.minZ)}) -> (${Math.round(a.maxX)},${Math.round(a.maxY)},${Math.round(a.maxZ)})`;
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'skyline-pass', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

const level = await tool('EditorToolset.LevelToolset', 'GetCurrentLevel', {});
const levelPath = level?.returnValue?.refPath ?? level?.returnValue ?? '';
if (!/RapidHub/i.test(levelPath)) throw new Error(`current level is ${levelPath || 'unknown'}, not RapidHub`);

async function find(label) {
  const res = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: label } });
  return (res.returnValue ?? []).filter((a) => a.label === label);
}
async function remove(actorPath) {
  await tool('EditorToolset.LevelToolset', 'RemoveFromScene', { actor: { refPath: actorPath } });
}
async function meshComponents(actorPath) {
  const comps = await tool('EditorToolset.ActorToolset', 'GetComponents', { actor: { refPath: actorPath } });
  return (comps.returnValue ?? []).filter((c) => /StaticMeshComponent/i.test(c.refPath ?? ''));
}
async function oldTransform(actorPath) {
  const res = await tool('EditorToolset.ActorToolset', 'GetActorTransform', { actor: { refPath: actorPath } });
  return res?.returnValue ?? null;
}
async function setActor(actorPath, translation, rotation, scale) {
  await tool('EditorToolset.ActorToolset', 'SetActorTransform', {
    actor: { refPath: actorPath },
    translation,
    rotation,
    scale,
    bWorldSpace: true,
  });
}
async function setPlanTransform(actorPath, p) {
  await setActor(
    actorPath,
    { x: p.x, y: p.y, z: p.z },
    { pitch: 0, yaw: p.yaw, roll: 0 },
    { x: p.scale, y: p.scale, z: p.scale },
  );
}
async function rollback(placed) {
  let removed = 0;
  let restored = 0;
  for (const rec of placed) {
    try {
      if (rec.isNew) {
        await remove(rec.path);
        removed += 1;
      } else if (rec.old) {
        await setActor(rec.path, rec.old.translation, rec.old.rotation, rec.old.scale3D);
        restored += 1;
      }
    } catch {}
  }
  return { removed, restored };
}
async function reject(placed, fail) {
  for (const line of fail) console.error('FAIL ' + line);
  const { removed, restored } = await rollback(placed);
  console.error(`\n${fail.length} skyline check(s) failed. ${removed} new actor(s) removed, ${restored} transform(s) restored; nothing saved.`);
  process.exit(1);
}

async function checkLayer(found, { checkDraw = false } = {}) {
  const fail = [];
  for (const { p, a, r } of found) {
    const height = Math.round(r.maxZ - r.minZ);
    if (height < MIN_HEIGHT) fail.push(`${p.label}: height ${height} < ${MIN_HEIGHT}`);
    if (r.maxZ < MIN_TOP) fail.push(`${p.label}: top ${Math.round(r.maxZ)} < ${MIN_TOP}`);
    if (Math.abs(r.minX) > OUTER || Math.abs(r.maxX) > OUTER || Math.abs(r.minY) > OUTER || Math.abs(r.maxY) > OUTER) {
      fail.push(`${p.label}: bounds outside +/-${OUTER}`);
    }
    if (insideAnyFloor(r)) fail.push(`${p.label}: overlaps a court or hub floor`);
    if (r.minZ < MIN_BASE_Z) fail.push(`${p.label}: base z ${Math.round(r.minZ)} < ${MIN_BASE_Z}`);
    if (!checkDraw) continue;
    try {
      const meshes = await meshComponents(a.actorPath);
      if (!meshes.length) fail.push(`${p.label}: no static mesh component`);
      for (const comp of meshes) {
        const read = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
          instance: { refPath: comp.refPath },
          properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'],
        });
        const values = JSON.parse(read.returnValue ?? '{}');
        if (Number(values.lDMaxDrawDistance) !== MAX_DRAW_DISTANCE) fail.push(`${p.label}: draw ${values.lDMaxDrawDistance}`);
        if (Number(values.cachedMaxDrawDistance) !== MAX_DRAW_DISTANCE) fail.push(`${p.label}: cached ${values.cachedMaxDrawDistance}`);
      }
    } catch (error) {
      fail.push(`${p.label}: components ${error.message}`);
    }
  }
  for (let i = 0; i < found.length; i++) {
    for (let j = i + 1; j < found.length; j++) {
      if (overlaps(found[i].r, found[j].r)) fail.push(`${found[i].p.label} overlaps ${found[j].p.label}`);
    }
  }
  const tests = await find('RH_Test_');
  if (tests.length) fail.push(`${tests.length} RH_Test_ actor(s) left in the level`);
  return fail;
}

async function saveLayer(found) {
  let saved = 0;
  for (const { p, a } of found) {
    try {
      const meshes = await meshComponents(a.actorPath);
      await tool('EditorToolset.ObjectToolset', 'SetProperties', {
        instance: { refPath: a.actorPath },
        values: JSON.stringify({ bPropagateDrawDistanceOnAdditionalComponent: false }),
      });
      for (const comp of meshes) {
        await tool('EditorToolset.ObjectToolset', 'SetProperties', {
          instance: { refPath: comp.refPath },
          values: JSON.stringify({ lDMaxDrawDistance: MAX_DRAW_DISTANCE }),
        });
      }
      const save = await tool('EditorToolset.LevelToolset', 'SaveActor', { actor: { refPath: a.actorPath } });
      if (save?.error) throw new Error(save.error);
      saved += 1;
      console.log(`saved ${p.label} (${meshes.length} mesh component(s), draw ${MAX_DRAW_DISTANCE})`);
    } catch (error) {
      console.error(`FAIL save ${p.label}: ${error.message}`);
    }
  }
  return saved;
}

if (REMOVE) {
  let removed = 0;
  for (const p of PIECES) {
    for (const a of await find(p.label)) {
      await remove(a.actorPath);
      removed += 1;
      console.log(`removed ${p.label}`);
    }
  }
  console.log(`${removed} skyline actor(s) removed; nothing saved.`);
  process.exit(0);
}

if (FINISH || APPLY) {
  const addMissing = APPLY && !FINISH;
  const placed = [];
  const found = [];
  const fail = [];
  try {
    const existing = new Map();
    for (const p of PIECES) existing.set(p.label, await find(p.label));
    if (addMissing && !ADOPT) {
      const count = [...existing.values()].reduce((n, list) => n + list.length, 0);
      if (count) throw new Error(`${count} skyline label(s) already exist; use --verify, --adopt or --remove first`);
    }
    for (const p of PIECES) {
      const list = existing.get(p.label);
      if (list.length > 1) throw new Error(`${p.label}: ${list.length} actors have this label`);
      if (list.length === 1) {
        const old = await oldTransform(list[0].actorPath);
        placed.push({ p, path: list[0].actorPath, old, isNew: false });
        await setPlanTransform(list[0].actorPath, p);
        console.log(`placed ${p.label}`);
        continue;
      }
      if (!addMissing) throw new Error(`${p.label}: 0 actor(s) found`);
      const res = await tool('EditorToolset.LevelToolset', 'AddToSceneFromAsset', {
        assetPath: p.asset,
        name: p.label,
        xform: {
          translation: { x: p.x, y: p.y, z: p.z },
          rotation: { pitch: 0, yaw: p.yaw, roll: 0 },
          scale3D: { x: p.scale, y: p.scale, z: p.scale },
        },
        bSnapToGround: false,
      });
      const refPath = res?.returnValue?.refPath ?? res?.returnValue;
      if (!refPath || typeof refPath !== 'string') throw new Error(`${p.label}: no actor ref from AddToSceneFromAsset`);
      placed.push({ p, path: refPath, isNew: true });
      await tool('EditorToolset.ActorToolset', 'SetLabel', { actor: { refPath }, label: p.label });
      console.log(`added ${p.label}`);
    }
    for (const rec of placed) {
      const list = await find(rec.p.label);
      if (list.length !== 1) {
        fail.push(`${rec.p.label}: ${list.length} actor(s) found after placement`);
        continue;
      }
      found.push({ ...rec, a: list[0], r: rect(list[0]) });
    }
    if (found.length) fail.push(...await checkLayer(found));
  } catch (error) {
    fail.push(error.message);
  }
  if (fail.length) await reject(placed, fail);

  for (const { p, r } of found) {
    console.log(`ok ${p.label}  height ${Math.round(r.maxZ - r.minZ)}  top ${Math.round(r.maxZ)}  ${describe(r)}`);
  }
  const saved = await saveLayer(found);
  console.log(`\n${saved}/${found.length} skyline actor(s) saved.`);
  if (saved !== found.length) process.exit(1);
  console.log(`PASS: ${found.length} skyline pieces, all outside playable floors. Run --verify next.`);
  process.exit(0);
}

// --verify
const found = [];
const fail = [];
for (const p of PIECES) {
  const list = await find(p.label);
  if (list.length !== 1) {
    fail.push(`${p.label}: ${list.length} actor(s) found`);
    continue;
  }
  found.push({ p, a: list[0], r: rect(list[0]) });
}
if (found.length) fail.push(...await checkLayer(found, { checkDraw: true }));
if (fail.length) {
  for (const line of fail) console.error('FAIL ' + line);
  console.error(`\n${fail.length} skyline check(s) failed.`);
  process.exit(1);
}
for (const { p, r } of found) console.log(`ok ${p.label}  ${describe(r)}`);
console.log(`PASS: ${found.length} skyline pieces outside every floor, draw ${MAX_DRAW_DISTANCE}, no test actors.`);
