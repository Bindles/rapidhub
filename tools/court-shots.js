#!/usr/bin/env bun
// Render court views from spawn A or B without starting a play session.
// Usage: bun tools/court-shots.js [court] [width] [height] [spawn]
import { mkdirSync } from 'node:fs';
const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const WORLD = '/fc6ddbd1-28ed-4dd5-a3b1-31ee77ca9d36/RapidHub.RapidHub';
const only = process.argv[2] || 'all';
const width = Number(process.argv[3] || 960);
const height = Number(process.argv[4] || 540);
const spawn = process.argv[5] === 'b' ? 'b' : 'a';

const courts = [
  ['01', -15312, 11591, -10188, 15409], ['02', -6812, 11591, -1688, 15409],
  ['03', 1688, 11591, 6812, 15409], ['04', 10188, 11591, 15312, 15409],
  ['05', -15312, -8409, -10188, -4591], ['06', -15312, -1909, -10188, 1909],
  ['07', -15312, 4591, -10188, 8409], ['08', 10188, -8409, 15312, -4591],
  ['09', 10188, -1909, 15312, 1909], ['10', 10188, 4591, 15312, 8409],
];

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

async function call(toolset, name, args) {
  for (let i = 0; i < 20; i++) {
    const res = await rpc('tools/call', { name: 'call_tool', arguments: { tool_name: name, toolset_name: toolset, arguments: args } });
    const text = res.result?.content?.find?.((c) => c.type === 'text')?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    return res;
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'court-shots', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
mkdirSync('.review', { recursive: true });

for (const [court, ax, ay, bx, by] of courts) {
  if (only !== 'all' && only !== court) continue;
  const x = spawn === 'b' ? bx : ax;
  const y = spawn === 'b' ? by : ay;
  const yaw = spawn === 'b' ? 216.7 : 36.7;
  const res = await call('SceneCaptureToolset.SceneCaptureToolset', 'Capture', {
    world: { refPath: WORLD },
    camera: {
      location: { x, y, z: 1200 },
      rotation: { pitch: -5, yaw, roll: 0 },
      projectionMode: 'Perspective',
      fOV: 90,
    },
    mode: 'FinalImage',
    options: { width, height, screenPercentage: 1, visualizationSubMode: '' },
  });
  const content = res.result?.content ?? [];
  const text = content.find((c) => c.type === 'text')?.text ?? '';
  const image = content.find((c) => c.type === 'image');
  if (!image?.data) {
    console.error(`court ${court}: no image`);
    console.error(text.slice(0, 800));
    process.exitCode = 1;
    continue;
  }
  const file = `.review/court-${court}-${spawn}.png`;
  const bytes = Buffer.from(image.data, 'base64');
  await Bun.write(file, bytes);
  console.log(`court ${court} spawn ${spawn}: ${file} (${bytes.length} bytes)`);
  console.log(text.slice(0, 500));
}

if (only === 'hub' || only === 'all') {
  const res = await call('SceneCaptureToolset.SceneCaptureToolset', 'Capture', {
    world: { refPath: WORLD },
    camera: {
      location: { x: 0, y: -2400, z: 1200 },
      rotation: { pitch: -5, yaw: 90, roll: 0 },
      projectionMode: 'Perspective',
      fOV: 90,
    },
    mode: 'FinalImage',
    options: { width, height, screenPercentage: 1, visualizationSubMode: '' },
  });
  const image = (res.result?.content ?? []).find((c) => c.type === 'image');
  if (!image?.data) {
    console.error('hub: no image');
    process.exitCode = 1;
  } else {
    const bytes = Buffer.from(image.data, 'base64');
    await Bun.write('.review/hub.png', bytes);
    console.log(`hub: .review/hub.png (${bytes.length} bytes)`);
  }
}

if (only === 'hub-south' || only === 'all') {
  const res = await call('SceneCaptureToolset.SceneCaptureToolset', 'Capture', {
    world: { refPath: WORLD },
    camera: {
      location: { x: 0, y: 2400, z: 1200 },
      rotation: { pitch: -5, yaw: 270, roll: 0 },
      projectionMode: 'Perspective',
      fOV: 90,
    },
    mode: 'FinalImage',
    options: { width, height, screenPercentage: 1, visualizationSubMode: '' },
  });
  const image = (res.result?.content ?? []).find((c) => c.type === 'image');
  if (!image?.data) {
    console.error('hub south: no image');
    process.exitCode = 1;
  } else {
    const bytes = Buffer.from(image.data, 'base64');
    await Bun.write('.review/hub-south.png', bytes);
    console.log(`hub south: .review/hub-south.png (${bytes.length} bytes)`);
  }
}

if (only === 'hub-top' || only === 'all') {
  const res = await call('SceneCaptureToolset.SceneCaptureToolset', 'Capture', {
    world: { refPath: WORLD },
    camera: {
      location: { x: 0, y: 0, z: 4200 },
      rotation: { pitch: -89, yaw: 0, roll: 0 },
      projectionMode: 'Perspective',
      fOV: 90,
    },
    mode: 'FinalImage',
    options: { width, height, screenPercentage: 1, visualizationSubMode: '' },
  });
  const image = (res.result?.content ?? []).find((c) => c.type === 'image');
  if (!image?.data) {
    console.error('hub top: no image');
    process.exitCode = 1;
  } else {
    const bytes = Buffer.from(image.data, 'base64');
    await Bun.write('.review/hub-top.png', bytes);
    console.log(`hub top: .review/hub-top.png (${bytes.length} bytes)`);
  }
}
