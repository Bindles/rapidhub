// Shared skyline floors, limits and plan checks. No editor calls.
// tools/skyline-pass.js and tools/skyline-plan-check.js import this file.
import { readFileSync } from 'node:fs';

const readJson = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));

export const MAX_DRAW_DISTANCE = 9000;
export const MIN_HEIGHT = 1800;
export const MIN_TOP = 2500;
export const MIN_BASE_Z = 900;
export const OUTER = 22000;
export const PIECE_COUNT = 14;
export const HUB_COUNT = 4;
const MAX_PLAN_Z = 2100;
const MIN_SCALE = 1;
const MAX_SCALE = 6;
const MAX_YAW = 180;

// Floor rectangles come from the saved court and hub maps, inset 80 uu to keep
// skyline bases clear of every playable floor and its walls.
const INSET = 80;
const courtMap = readJson('./court-map.json');
const hubFlow = readJson('./hub-flow.json');
export const COURTS = Object.fromEntries(courtMap.courts.map(({ id, center: [x, y] }) => [
  id,
  {
    minX: x - courtMap.floor.width / 2 + INSET,
    maxX: x + courtMap.floor.width / 2 - INSET,
    minY: y - courtMap.floor.depth / 2 + INSET,
    maxY: y + courtMap.floor.depth / 2 - INSET,
  },
]));
const hubHalf = hubFlow.floor.size / 2 - INSET;
const HUB = { minX: -hubHalf, maxX: hubHalf, minY: -hubHalf, maxY: hubHalf };
const FLOORS = [...Object.values(COURTS), HUB];

export const PIECES = readJson('./skyline-plan.json').pieces ?? [];

export function overlaps(a, b, pad = 0) {
  return a.minX < b.maxX + pad && a.maxX > b.minX - pad && a.minY < b.maxY + pad && a.maxY > b.minY - pad;
}

export function insideAnyFloor(a) {
  return FLOORS.some((floor) => overlaps(a, floor));
}

// Returns every problem in the plan; an empty list means the plan is valid.
export function validatePlan(pieces = PIECES) {
  const fail = [];
  const labels = new Set();
  const courtCounts = new Map();
  let hubCount = 0;

  if (pieces.length !== PIECE_COUNT) fail.push(`${pieces.length} pieces, expected ${PIECE_COUNT}`);
  for (const p of pieces) {
    const name = typeof p.label === 'string' ? p.label : '?';
    for (const key of ['label', 'area', 'asset']) {
      if (typeof p[key] !== 'string' || !p[key]) fail.push(`${name}: missing ${key}`);
    }
    if (typeof p.label === 'string') {
      if (labels.has(p.label)) fail.push(`duplicate label ${name}`);
      labels.add(p.label);
    }
    if (p.area === 'hub') {
      hubCount += 1;
      if (typeof p.label === 'string' && !p.label.startsWith('RH_Hub_Skyline_')) {
        fail.push(`${name}: hub labels start RH_Hub_Skyline_`);
      }
    } else if (Object.hasOwn(COURTS, p.area)) {
      courtCounts.set(p.area, (courtCounts.get(p.area) ?? 0) + 1);
      if (typeof p.label === 'string' && !p.label.startsWith(`RH_Skyline_${p.area}_`)) {
        fail.push(`${name}: court labels start RH_Skyline_<court>_`);
      }
    } else {
      fail.push(`${name}: unknown area ${p.area}`);
    }
    if (typeof p.asset === 'string' && (!p.asset.startsWith('/') || !p.asset.includes('/PPID_'))) {
      fail.push(`${name}: asset is not a PPID path`);
    }
    for (const key of ['x', 'y', 'z', 'yaw', 'scale']) {
      if (!Number.isFinite(p[key])) fail.push(`${name}: ${key} is not a number`);
    }
    if (p.z < MIN_BASE_Z || p.z > MAX_PLAN_Z) fail.push(`${name}: z ${p.z} outside ${MIN_BASE_Z}..${MAX_PLAN_Z}`);
    if (p.scale < MIN_SCALE || p.scale > MAX_SCALE) fail.push(`${name}: scale ${p.scale} outside ${MIN_SCALE}..${MAX_SCALE}`);
    if (p.yaw < -MAX_YAW || p.yaw > MAX_YAW) fail.push(`${name}: yaw ${p.yaw} outside -${MAX_YAW}..${MAX_YAW}`);
    if (insideAnyFloor({ minX: p.x, maxX: p.x, minY: p.y, maxY: p.y })) {
      fail.push(`${name}: centre (${p.x}, ${p.y}) is inside a court or hub floor`);
    }
  }
  for (const area of Object.keys(COURTS)) {
    if (courtCounts.get(area) !== 1) fail.push(`court ${area}: ${courtCounts.get(area) ?? 0} pieces, expected 1`);
  }
  if (hubCount !== HUB_COUNT) fail.push(`hub: ${hubCount} pieces, expected ${HUB_COUNT}`);
  return fail;
}
