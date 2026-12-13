#!/usr/bin/env bun
// Cover & variety pass for RapidHub.
//
// Usage:
//   bun tools/cover-pass.js --plan       print the 56-piece plan; no editor access
//   bun tools/cover-pass.js --inventory  count unique spawnable paths; no writes
//   bun tools/cover-pass.js --apply      add, check and save only on a full pass
//   bun tools/cover-pass.js --verify     re-check an applied pass; no writes
//   bun tools/cover-pass.js --fix-draw   repair and verify draw distance on saved actors
//
// The script refuses to run outside the RapidHub level. It adds the actors
// unsaved, runs the same court checks as tools/court-check.js, checks the hub,
// and removes everything if a check fails. Nothing is saved until all checks
// pass. See docs/cover-variety-pass.md.

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const MAX_DISTANCE = 9000;
const APPLY = process.argv.includes('--apply');
const VERIFY = process.argv.includes('--verify');
const INVENTORY = process.argv.includes('--inventory');
const FIXDRAW = process.argv.includes('--fix-draw');
const PLAN = process.argv.includes('--plan') || (!APPLY && !VERIFY && !INVENTORY && !FIXDRAW);
const ONLY = process.argv.includes('--court')
  ? process.argv[process.argv.indexOf('--court') + 1]
  : null;
const CURATED = await Bun.file(new URL('./cover-pass-assets.json', import.meta.url)).json();
const HUB_CURATED = await Bun.file(new URL('./hub-cover-assets.json', import.meta.url)).json();

const COURTS = [
  {
    id: '01', name: 'Rapid Classic', center: [-12750, 13500],
    cover: { family: 'Crate04', slug: 'SplitStack', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'LargePine', slug: 'ClassicPine', offset: [-1578, 2118], yaw: 0, scale: 1 },
    accent: { family: 'Crate04', slug: 'Crate', offset: [2300, 500], yaw: 0, scale: 0.8 },
  },
  {
    id: '02', name: 'Tilted Block', center: [-4250, 13500],
    cover: { family: 'Dumpster', slug: 'Dumpster', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'Antenna', slug: 'StreetMast', offset: [-1578, 2118], yaw: 0, scale: 1 },
    accent: { family: 'Crate04', slug: 'Crate', offset: [2300, 500], yaw: 0, scale: 0.8 },
  },
  {
    id: '03', name: 'Container Yard', center: [4250, 13500],
    cover: { family: 'Crate04', slug: 'CrateWeave', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'Antenna', slug: 'YardMast', offset: [-1578, 2118], yaw: 0, scale: 1.2 },
    accent: { family: 'OilDrum', slug: 'OilDrum', offset: [2300, 500], yaw: 0, scale: 1 },
  },
  {
    id: '04', name: 'Frozen Pond', center: [12750, 13500],
    cover: { family: 'SnowPile', slug: 'SnowBank', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'LargePine', slug: 'FrozenPine', offset: [-1390, 2205], yaw: 0, scale: 1 },
    accent: { family: 'SnowPile', slug: 'SnowPile', offset: [2300, 500], yaw: 0, scale: 0.8 },
  },
  {
    id: '05', name: 'Desert Ruins', center: [-12750, -6500],
    cover: { family: 'ArchSupport', slug: 'FallenSupport', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'ArchHalf', slug: 'SunArch', offset: [-1578, 2118], yaw: 0, scale: 1 },
    accent: { family: 'Desert', slug: 'Tumbleweed', offset: [2300, 500], yaw: 0, scale: 1 },
  },
  {
    id: '06', name: 'Jungle Temple', center: [-12750, 0],
    cover: { family: 'Column', slug: 'TempleColumn', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'Column', slug: 'TallColumn', offset: [-1578, 2118], yaw: 0, scale: 1.4 },
    accent: { family: 'Jungle', slug: 'JunglePlant', offset: [2300, 500], yaw: 0, scale: 1 },
  },
  {
    id: '07', name: 'Bunker', center: [-12750, 6500],
    cover: { family: 'CellWall', slug: 'CellWall', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'BunkerDoor', slug: 'BlastDoor', offset: [-1578, 2118], yaw: 0, scale: 1 },
    accent: { family: 'Crate04', slug: 'Crate', offset: [2300, 500], yaw: 0, scale: 0.8 },
  },
  {
    id: '08', name: 'Foundry', center: [12750, -6500],
    cover: { family: 'Shelf', slug: 'Shelf', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'Shelf', slug: 'TallShelf', offset: [-1578, 2118], yaw: 0, scale: 2 },
    accent: { family: 'OilDrum', slug: 'Barrel', offset: [2300, 500], yaw: 0, scale: 0.9 },
  },
  {
    id: '09', name: 'Rooftops', center: [12750, 0],
    cover: { family: 'HVAC', slug: 'ACUnit', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'Antenna', slug: 'RoofMast', offset: [-1578, 2118], yaw: 0, scale: 1 },
    accent: { family: 'HVAC', slug: 'ACUnit', offset: [2300, 500], yaw: 0, scale: 0.8 },
  },
  {
    id: '10', name: 'The Pit', center: [12750, 6500],
    cover: { family: 'ArchSupport', slug: 'StoneSupport', offset: [1900, -700], yaw: 0, scale: 1 },
    signature: { family: 'ArchHalf', slug: 'PitArch', offset: [-1578, 2118], yaw: 0, scale: 1 },
    accent: { family: 'OilDrum', slug: 'Barrel', offset: [2300, 500], yaw: 0, scale: 1 },
  },
];

const HUB = [
  { label: 'RH_Hub_Cover_Warmup_NE', family: 'Crate04', at: [1600, 700], yaw: 0, scale: 1 },
  { label: 'RH_Hub_Cover_Warmup_NW', family: 'Crate04', at: [-1600, 700], yaw: 180, scale: 1 },
  { label: 'RH_Hub_Cover_Warmup_SE', family: 'Crate04', at: [1600, -700], yaw: 0, scale: 1 },
  { label: 'RH_Hub_Cover_Warmup_SW', family: 'Crate04', at: [-1600, -700], yaw: 180, scale: 1 },
  { label: 'RH_Hub_Cover_Bench_N', family: 'Bench', at: [0, 1600], yaw: 90, scale: 1 },
  { label: 'RH_Hub_Cover_Bench_S', family: 'Bench', at: [0, -1600], yaw: 270, scale: 1 },
];

// Asset pools. The plan names a family; the script picks a different real
// variant for each piece. The old exact-asset plan was short in ten families,
// so this keeps the same footprints while using paths the editor can spawn.
// See docs/cover-variety-pass.md for the inventory evidence.
const FAMILIES = {
  Crate04: { query: 'Athena_Prop_Storage_Crate04', include: /Crate04/ },
  LargePine: { query: 'Athena_LargePine', include: /LargePine/ },
  SnowPile: { query: 'Apollo_Winter_SnowPile', include: /SnowPile_(01|02|Pillar|Wall)/ },
  Desert: { query: 'Plant_Desert', include: /(Tumbleweed|Desert_Bush|Desert_Shrub)/ },
  Column: { query: 'Coliseum_Column', include: /Column/ },
  Jungle: { query: 'Athena_Prop_Plant_Jungle', include: /Jungle_[ABDE]/ },
  CellWall: { query: 'SM_Fort_Bunker_Walls_Cell', include: /(CellWall|CellDoorWay)/ },
  BunkerDoor: { query: 'SM_Fort_Bunker_Walls_CellDoorWay', include: /CellDoorWay/ },
  HVAC: { query: 'HVAC_Unit', include: /Asteria_Industrial_HVAC_Unit/ },
  OilDrum: { query: 'Athena_Prop_Storage_Barrel', include: /Barrel/ },
  Bench: { query: 'BP_Outdoor_Bench', include: /Outdoor_Bench/ },
  Dumpster: { query: 'Athena_Prop_Utility_Dumpster_01', include: /Dumpster/ },
  TrashCan: { query: 'TrashCan', include: /trashcan/i },
  Antenna: { query: 'NeoTilted_Antenna_01_Bottom', include: /Antenna_01_Bottom/ },
  Shelf: { query: 'WarehouseShelves_01', include: /WarehouseShelves_01/ },
  ArchSupport: { query: 'Coliseum_Arch_01_Half_Support', include: /Arch_01_Half_Support/ },
  ArchHalf: { query: 'Coliseum_Arch_01_Half', include: /Arch_01_Half(?!_Support)/ },
};

function familyPaths(family, assets) {
  const spec = FAMILIES[family];
  if (!spec) throw new Error(`unknown asset family: ${family}`);
  return [...new Set(assets.map(assetPathOf).filter(Boolean))]
    .filter((p) => p.startsWith('/') && !p.endsWith('_C') && spec.include.test(p))
    .sort();
}

function courtPieces(court) {
  const [cx, cy] = court.center;
  const cover = court.cover;
  const sig = court.signature;
  const accent = court.accent;
  const [ox, oy] = cover.offset;
  const [ax, ay] = accent.offset;
  const base = `RH_Court_${court.id}`;
  return [
    { label: `${base}_Cover_${cover.slug}_A`, family: cover.family, kind: 'Cover', court: court.id,
      x: cx + ox, y: cy + oy, yaw: cover.yaw, scale: cover.scale },
    { label: `${base}_Cover_${cover.slug}_B`, family: cover.family, kind: 'Cover', court: court.id,
      x: cx - ox, y: cy - oy, yaw: cover.yaw + 180, scale: cover.scale },
    { label: `${base}_Signature_${sig.slug}`, family: sig.family, kind: 'Signature', court: court.id,
      x: cx + sig.offset[0], y: cy + sig.offset[1], yaw: sig.yaw, scale: sig.scale },
    { label: `${base}_Accent_${accent.slug}_A`, family: accent.family, kind: 'Accent', court: court.id,
      x: cx + ax, y: cy + ay, yaw: accent.yaw, scale: accent.scale },
    { label: `${base}_Accent_${accent.slug}_B`, family: accent.family, kind: 'Accent', court: court.id,
      x: cx - ax, y: cy - ay, yaw: accent.yaw + 180, scale: accent.scale },
  ];
}

const courtPlan = COURTS.map(courtPieces);
const ALL = [
  ...courtPlan.flat(),
  ...HUB.map((p) => ({ ...p, x: p.at[0], y: p.at[1], kind: 'Hub', court: 'hub' })),
];
const selected = ONLY ? ALL.filter((p) => p.court === ONLY) : ALL;

function printPlan() {
  console.log('Cover & variety pass — plan only; no editor calls.');
  console.log('Offsets are relative to the court centre. Nothing is applied or saved.\n');
  for (const [index, court] of COURTS.entries()) {
    console.log(`${court.id}  ${court.name}  (${court.center[0]}, ${court.center[1]})`);
    for (const p of courtPlan[index]) {
      console.log(`  ${p.kind.padEnd(9)} ${p.label.padEnd(42)} ${p.family} @ ${Math.round(p.x)},${Math.round(p.y)} yaw ${p.yaw} scale ${p.scale}`);
    }
  }
  console.log('\nHub');
  for (const p of HUB) console.log(`  ${p.label.padEnd(30)} ${p.family} @ ${p.at[0]},${p.at[1]} yaw ${p.yaw}`);
  console.log(`\n${ALL.length} pieces total: ${ALL.filter((p) => p.kind === 'Cover').length} cover, ${ALL.filter((p) => p.kind === 'Signature').length} signature, ${ALL.filter((p) => p.kind === 'Accent').length} accent, ${HUB.length} hub.`);
  console.log('Apply: bun tools/cover-pass.js --apply   (requires RapidHub in UEFN and MCP on 127.0.0.1:8000)');
}

if (PLAN) {
  printPlan();
  process.exit(0);
}

if (!selected.length) {
  console.error(`no pieces match --court ${ONLY}`);
  process.exit(2);
}

// --- MCP transport ---------------------------------------------------------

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
let rpcId = 1;
const rpc = (method, params) => post({ jsonrpc: '2.0', id: rpcId++, method, params });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tool(toolset, name, args) {
  for (let i = 0; i < 20; i++) {
    const res = await rpc('tools/call', {
      name: 'call_tool',
      arguments: { tool_name: name, toolset_name: toolset, arguments: args },
    });
    const text = res?.result?.content?.[0]?.text ?? '';
    if (text.includes('slow task')) { await sleep(6000); continue; }
    if (res?.error) throw new Error(`${name}: ${res.error.message ?? JSON.stringify(res.error)}`);
    try { return JSON.parse(text); } catch { throw new Error(`${name}: ${text.slice(0, 400)}`); }
  }
  throw new Error(`${name}: editor stayed busy`);
}

async function listActors(filter) {
  const res = await tool('EditorToolset.LevelToolset', 'FindActors', { filter: { name: filter } });
  return res.returnValue ?? [];
}

const box = (a) => ({ min: [a.bounds.min.x, a.bounds.min.y, a.bounds.min.z], max: [a.bounds.max.x, a.bounds.max.y, a.bounds.max.z] });
const rnd = (n) => Math.round(n);
const overlaps = (a, b) => a.min[0] < b.max[0] - 1 && a.max[0] > b.min[0] + 1
  && a.min[1] < b.max[1] - 1 && a.max[1] > b.min[1] + 1
  && a.min[2] < b.max[2] - 1 && a.max[2] > b.min[2] + 1;
const padGap = (b, pad) => Math.round(Math.hypot(
  Math.max(pad.min[0] - b.max[0], b.min[0] - pad.max[0], 0),
  Math.max(pad.min[1] - b.max[1], b.min[1] - pad.max[1], 0),
));

function assetPathOf(a) {
  if (typeof a === 'string') return a;
  return a?.assetPath ?? a?.objectPath ?? a?.refPath ?? a?.path ?? a?.packagePath ?? null;
}

async function prefetchAssets(pieces) {
  const manifest = pieces.every((p) => p.court === 'hub') ? HUB_CURATED : CURATED;
  const demand = new Map();
  const curated = [];
  for (const p of pieces) {
    if (manifest[p.label]) curated.push(manifest[p.label]);
    else demand.set(p.family, (demand.get(p.family) ?? 0) + 1);
  }
  if (curated.length) {
    const unique = new Set(curated);
    if (unique.size !== curated.length) {
      throw new Error('curated manifest repeats an asset path; no actors were added.');
    }
    console.log(`manifest: ${curated.length} piece(s), ${unique.size} unique path(s)`);
  }
  const pools = new Map();
  for (const [family, need] of demand) {
    const spec = FAMILIES[family];
    if (!spec) throw new Error(`unknown asset family: ${family}`);
    const res = await tool('EditorToolset.AssetToolset', 'FindAssets', {
      filter: { name: spec.query, maxResults: 200 },
    });
    const paths = familyPaths(family, res.returnValue ?? []);
    pools.set(family, { paths, used: 0, need });
    if (paths.length < need) {
      throw new Error(`${family}: found ${paths.length} asset variant(s), need ${need}. No actors were added.`);
    }
    console.log(`asset ${family} (${spec.query}): ${paths.length} variant(s), need ${need}`);
  }
  return pools;
}

async function inventoryAssets(pieces) {
  let short = 0;
  const manifest = pieces.every((p) => p.court === 'hub') ? HUB_CURATED : CURATED;
  console.log('Read-only asset inventory for the planned pass:');
  const curated = pieces.filter((p) => manifest[p.label]);
  if (curated.length) {
    const unique = new Set(curated.map((p) => manifest[p.label]));
    const state = unique.size === curated.length ? 'OK' : 'SHORT';
    console.log(`${state} manifest: ${curated.length} piece(s), ${unique.size} unique path(s), need ${curated.length}`);
    if (state === 'SHORT') short += 1;
  }
  const demand = new Map();
  for (const p of pieces.filter((p) => !manifest[p.label])) {
    demand.set(p.family, (demand.get(p.family) ?? 0) + 1);
  }
  for (const [family, need] of demand) {
    const spec = FAMILIES[family];
    if (!spec) throw new Error(`unknown asset family: ${family}`);
    const res = await tool('EditorToolset.AssetToolset', 'FindAssets', {
      filter: { name: spec.query, maxResults: 200 },
    });
    const paths = familyPaths(family, res.returnValue ?? []);
    const state = paths.length >= need ? 'OK' : 'SHORT';
    console.log(`${state} ${family} (${spec.query}): ${paths.length} unique path(s), need ${need}`);
    if (paths.length < need) short += 1;
  }
  if (short) {
    console.error(`\n${short} asset family/families are short. The pass cannot be applied as written; no actors were added.`);
  } else {
    console.log('\nAll planned pieces have a unique path.');
  }
  return short;
}

async function meshComponents(a) {
  const comps = await tool('EditorToolset.ActorToolset', 'GetComponents', { actor: { refPath: a.actorPath } });
  return (comps.returnValue ?? []).filter((c) => /StaticMeshComponent/i.test(c.refPath ?? ''));
}

async function readDrawDistance(a, meshes) {
  const bad = [];
  for (const comp of meshes) {
    const read = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
      instance: { refPath: comp.refPath },
      properties: ['lDMaxDrawDistance', 'cachedMaxDrawDistance'],
    });
    const values = JSON.parse(read.returnValue ?? '{}');
    if (Number(values.lDMaxDrawDistance) !== MAX_DISTANCE) bad.push(`${a.label}: lD ${values.lDMaxDrawDistance}`);
    if (Number(values.cachedMaxDrawDistance) !== MAX_DISTANCE) bad.push(`${a.label}: cached ${values.cachedMaxDrawDistance}`);
  }
  try {
    const actorRead = await tool('EditorToolset.ObjectToolset', 'GetProperties', {
      instance: { refPath: a.actorPath },
      properties: ['bPropagateDrawDistanceOnAdditionalComponent'],
    });
    const values = JSON.parse(actorRead.returnValue ?? '{}');
    if (values.bPropagateDrawDistanceOnAdditionalComponent === true) bad.push(`${a.label}: propagation true`);
  } catch {}
  return bad;
}

async function applyDrawDistance(a) {
  const meshes = await meshComponents(a);
  if (!meshes.length) throw new Error('no static mesh component');
  const propagate = await tool('EditorToolset.ObjectToolset', 'SetProperties', {
    instance: { refPath: a.actorPath },
    values: JSON.stringify({ bPropagateDrawDistanceOnAdditionalComponent: false }),
  });
  if (propagate?.returnValue === false) throw new Error('propagation flag rejected');
  for (const comp of meshes) {
    const set = await tool('EditorToolset.ObjectToolset', 'SetProperties', {
      instance: { refPath: comp.refPath },
      values: JSON.stringify({ lDMaxDrawDistance: MAX_DISTANCE }),
    });
    if (set?.returnValue === false) throw new Error(`lDMaxDrawDistance rejected on ${comp.refPath}`);
  }
  const save = await tool('EditorToolset.LevelToolset', 'SaveActor', { actor: { refPath: a.actorPath } });
  if (save?.error) throw new Error(`SaveActor: ${save.error}`);
  return meshes;
}

async function verifyDrawDistance(actors) {
  let bad = 0;
  let checked = 0;
  for (const a of actors) {
    try {
      const meshes = await meshComponents(a);
      if (!meshes.length) {
        bad += 1;
        console.error(`${a.label}: no static mesh component`);
        continue;
      }
      const failures = await readDrawDistance(a, meshes);
      if (failures.length) {
        bad += failures.length;
        for (const line of failures) console.error(` - ${line}`);
      } else {
        checked += meshes.length;
      }
    } catch (error) {
      bad += 1;
      console.error(`${a.label}: ${error.message}`);
    }
  }
  console.log(`draw distance: ${checked} component(s) checked, ${bad} failure(s)`);
  return bad;
}

function nextAsset(pools, family) {
  const pool = pools.get(family);
  if (!pool || pool.used >= pool.paths.length) throw new Error(`asset pool exhausted: ${family}`);
  return pool.paths[pool.used++];
}

async function removeAll(added) {
  let removed = 0;
  for (const a of added.slice().reverse()) {
    try {
      await tool('EditorToolset.LevelToolset', 'RemoveFromScene', { actor: { refPath: a.refPath } });
      removed += 1;
    } catch (error) {
      console.error(`rollback: could not remove ${a.label}: ${error.message}`);
    }
  }
  console.error(`rollback: ${removed} of ${added.length} unsaved actor(s) removed.`);
}

function runCourtCheck(court, pattern) {
  const proc = Bun.spawnSync(['bun', 'tools/court-check.js', court, pattern], {
    cwd: process.cwd(), stdout: 'pipe', stderr: 'pipe',
  });
  return { code: proc.exitCode, out: proc.stdout.toString(), err: proc.stderr.toString() };
}

async function checkHub() {
  const all = await listActors('RH_');
  const newHub = all.filter((a) => /^RH_Hub_Cover_/.test(a.label));
  if (!newHub.length) return { code: 1, out: '', err: 'hub: no RH_Hub_Cover_ actors found' };
  const floor = all.find((a) => a.label === 'RH_Warmup_Floor') ?? all.find((a) => a.label === 'RH_Hub_Floor');
  if (!floor) return { code: 1, out: '', err: 'hub: RH_Warmup_Floor not found' };
  const pads = all.filter((a) => /^RH_Warmup_Start_/.test(a.label) || /^RH_Warmup_Overflow_/.test(a.label));
  if (!pads.length) return { code: 1, out: '', err: 'hub: no warmup start/overflow pads found' };

  const f = box(floor);
  const inset = 80;
  const interior = {
    min: [f.min[0] + inset, f.min[1] + inset],
    max: [f.max[0] - inset, f.max[1] - inset],
  };
  const padBoxes = pads.map(box);
  const rest = all.filter((a) => !newHub.includes(a));
  const fails = [];
  const lines = [];
  for (const a of newHub) {
    const b = box(a);
    const gaps = padBoxes.map((pad) => padGap(b, pad));
    const minPad = Math.min(...gaps);
    const inside = b.min[0] >= interior.min[0] && b.max[0] <= interior.max[0]
      && b.min[1] >= interior.min[1] && b.max[1] <= interior.max[1];
    lines.push(`${a.label} | ${rnd(b.min[0])},${rnd(b.min[1])},${rnd(b.min[2])} | min pad ${minPad}`);
    if (!inside) fails.push(`${a.label}: outside hub floor interior`);
    if (minPad < 150) fails.push(`${a.label}: pad gap ${minPad} < 150`);
    for (const o of [...rest, ...newHub]) {
      if (o !== a && overlaps(b, box(o))) fails.push(`${a.label}: overlaps ${o.label}`);
    }
  }
  if (fails.length) return { code: 1, out: lines.join('\n'), err: `hub FAIL\n - ${fails.join('\n - ')}` };
  return { code: 0, out: `${lines.join('\n')}\nPASS: ${newHub.length} hub cover piece(s) inside, pad >= 150, 0 overlaps.`, err: '' };
}

function printCheck(prefix, result) {
  if (result.out) process.stdout.write(result.out.endsWith('\n') ? result.out : `${result.out}\n`);
  if (result.err) process.stderr.write(result.err.endsWith('\n') ? result.err : `${result.err}\n`);
  if (result.code !== 0) console.error(`${prefix}: FAIL (exit ${result.code})`);
}

async function main() {
  await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'cover-pass', version: '1' } });
  await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

  const levelRes = await tool('EditorToolset.LevelToolset', 'GetCurrentLevel', {});
  const level = JSON.stringify(levelRes);
  console.log(`current level: ${level}`);
  if (!/RapidHub/i.test(level)) {
    throw new Error('current level is not RapidHub; refusing to add or remove actors. Open RapidHub.umap and retry.');
  }

  if (INVENTORY) {
    const short = await inventoryAssets(selected);
    if (short) process.exit(1);
    return;
  }

  const existing = [...await listActors('RH_Court_'), ...await listActors('RH_Hub_')];
  const existingLabels = new Set(existing.map((a) => a.label));
  const planned = selected.map((p) => p.label);
  const present = planned.filter((label) => existingLabels.has(label));
  if (FIXDRAW) {
    if (present.length !== planned.length) {
      throw new Error(`fix-draw: ${present.length}/${planned.length} planned actor(s) found. Run --apply first.`);
    }
    const actorByLabel = new Map(existing.map((a) => [a.label, a]));
    let failed = 0;
    for (const p of selected) {
      const a = actorByLabel.get(p.label);
      try {
        const meshes = await applyDrawDistance(a);
        const bad = await readDrawDistance(a, meshes);
        if (bad.length) throw new Error(bad.join('; '));
        console.log(`fixed ${a.label}: ${meshes.length} component(s) at ${MAX_DISTANCE}`);
      } catch (error) {
        failed += 1;
        console.error(`FAIL ${a.label}: ${error.message}`);
      }
    }
    if (failed) process.exit(1);
    console.log(`PASS: ${selected.length} actor(s) at ${MAX_DISTANCE} draw distance.`);
    return;
  }
  if (VERIFY) {
    if (present.length !== planned.length) {
      throw new Error(`verify: ${present.length}/${planned.length} planned actor(s) found. Run --plan, then --apply in the RapidHub level.`);
    }
  } else if (present.length) {
    throw new Error(`apply: ${present.length} planned actor(s) already exist. Remove a partial pass first; nothing was added.`);
  }

  if (APPLY) {
    // Prefetch every asset before the first write. A short pool is a clean stop.
    const manifest = selected.every((p) => p.court === 'hub') ? HUB_CURATED : CURATED;
    const pools = await prefetchAssets(selected);
    const added = [];
    const saved = [];
    let checkFailed = false;

    try {
      for (const p of selected) {
        const assetPath = manifest[p.label] ?? nextAsset(pools, p.family);
        const res = await tool('EditorToolset.LevelToolset', 'AddToSceneFromAsset', {
          assetPath,
          name: p.label,
          xform: {
            translation: { x: p.x, y: p.y, z: 1000 },
            rotation: { pitch: 0, yaw: p.yaw, roll: 0 },
            scale3D: { x: p.scale, y: p.scale, z: p.scale },
          },
          bSnapToGround: true,
        });
        const refPath = res?.returnValue?.refPath ?? res?.returnValue;
        if (!refPath || typeof refPath !== 'string') throw new Error(`${p.label}: AddToSceneFromAsset returned no actor ref`);
        const record = { ...p, refPath };
        added.push(record);
        await tool('EditorToolset.ActorToolset', 'SetLabel', { actor: { refPath }, label: p.label });
        console.log(`added ${p.label} <- ${assetPath}`);
      }

      console.log('\nLive court checks on the unsaved actors:');
      const courtIds = [...new Set(selected.filter((p) => p.court !== 'hub').map((p) => p.court))];
      for (const id of courtIds) {
        const result = runCourtCheck(id, `RH_Court_${id}_(Cover|Signature|Accent)`);
        printCheck(`court ${id}`, result);
        if (result.code !== 0) checkFailed = true;
      }
      if (selected.some((p) => p.court === 'hub')) {
        const hub = await checkHub();
        printCheck('hub', hub);
        if (hub.code !== 0) checkFailed = true;
      }
      if (checkFailed) throw new Error('one or more live checks failed; the pass was not saved');

      console.log('\nAll checks passed. Setting draw distance and saving:');
      for (const a of added) {
        const meshes = await applyDrawDistance(a);
        saved.push(a);
        console.log(`saved ${a.label}`);
        const bad = await readDrawDistance(a, meshes);
        if (bad.length) throw new Error(`${a.label}: saved but draw distance failed: ${bad.join('; ')}`);
      }

      console.log(`\nPASS: ${added.length} piece(s) added, checked and saved.`);
      console.log('Next: bun run court-check-all && bun tools/cover-pass.js --verify && bun run check');
      console.log('Then read publish memory again and capture both spawns. This pass has no frame-time result.');
    } catch (error) {
      console.error(`\nFAIL: ${error.message}`);
      const unsaved = added.filter((a) => !saved.includes(a));
      await removeAll(unsaved);
      if (saved.length) {
        console.error(`WARNING: ${saved.length} actor(s) were already saved before the failure: ${saved.map((a) => a.label).join(', ')}`);
        console.error('The script cannot undo a saved actor. Inspect those labels before you retry.');
      }
      process.exit(1);
    }
    return;
  }

  // Verify mode: no writes.
  console.log(`verify: all ${planned.length} planned actors are present.`);
  const actorByLabel = new Map(existing.map((a) => [a.label, a]));
  const drawBad = await verifyDrawDistance(selected.map((p) => actorByLabel.get(p.label)).filter(Boolean));
  if (drawBad) process.exit(1);
  const courtIds = [...new Set(selected.filter((p) => p.court !== 'hub').map((p) => p.court))];
  let failed = 0;
  for (const id of courtIds) {
    const result = runCourtCheck(id, `RH_Court_${id}_(Cover|Signature|Accent)`);
    printCheck(`court ${id}`, result);
    if (result.code !== 0) failed += 1;
  }
  if (selected.some((p) => p.court === 'hub')) {
    const hub = await checkHub();
    printCheck('hub', hub);
    if (hub.code !== 0) failed += 1;
  }
  if (failed) process.exit(1);
  console.log('\nPASS: every applied piece passed the live checks. No writes.');
}

try {
  await main();
} catch (error) {
  console.error(`\nFAIL: ${error.message}`);
  process.exit(1);
}
