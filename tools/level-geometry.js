#!/usr/bin/env bun
// Pure geometry helpers for the level-design tools. No I/O, no MCP, no side effects.

const EPS = 1e-9;

function vec(value, label) {
  if (Array.isArray(value)) {
    if (value.length < 2) throw new Error(`${label}: array needs at least x,y`);
    return { x: Number(value[0]), y: Number(value[1]), z: Number(value[2] ?? 0) };
  }
  if (value && typeof value === 'object') {
    return { x: Number(value.x), y: Number(value.y), z: Number(value.z ?? 0) };
  }
  throw new Error(`${label}: expected an array or {x,y,z}`);
}

export function boxOf(value) {
  if (!value) throw new Error('boxOf: missing value');
  const raw = value.bounds ?? value;
  if (!raw.min || !raw.max) throw new Error('boxOf: expected bounds.min and bounds.max');
  const a = vec(raw.min, 'boxOf.min');
  const b = vec(raw.max, 'boxOf.max');
  return {
    min: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), z: Math.min(a.z, b.z) },
    max: { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y), z: Math.max(a.z, b.z) },
  };
}

export function center(box) {
  const b = boxOf(box);
  return {
    x: (b.min.x + b.max.x) / 2,
    y: (b.min.y + b.max.y) / 2,
    z: (b.min.z + b.max.z) / 2,
  };
}

export function size(box) {
  const b = boxOf(box);
  return { x: b.max.x - b.min.x, y: b.max.y - b.min.y, z: b.max.z - b.min.z };
}

export function overlaps(a, b, pad = 0) {
  const x = boxOf(a);
  const y = boxOf(b);
  return x.min.x < y.max.x + pad - EPS
    && x.max.x > y.min.x - pad + EPS
    && x.min.y < y.max.y + pad - EPS
    && x.max.y > y.min.y - pad + EPS
    && x.min.z < y.max.z + pad - EPS
    && x.max.z > y.min.z - pad + EPS;
}

export function distanceToBox(box, other) {
  const a = boxOf(box);
  if (other && typeof other === 'object' && (other.min || other.bounds)) {
    const b = boxOf(other);
    const dx = Math.max(a.min.x - b.max.x, b.min.x - a.max.x, 0);
    const dy = Math.max(a.min.y - b.max.y, b.min.y - a.max.y, 0);
    const dz = Math.max(a.min.z - b.max.z, b.min.z - a.max.z, 0);
    return Math.hypot(dx, dy, dz);
  }
  const p = vec(other, 'distanceToBox.point');
  const dx = Math.max(a.min.x - p.x, p.x - a.max.x, 0);
  const dy = Math.max(a.min.y - p.y, p.y - a.max.y, 0);
  const dz = Math.max(a.min.z - p.z, p.z - a.max.z, 0);
  return Math.hypot(dx, dy, dz);
}

export function inside(box, area, margin = 0) {
  const b = boxOf(box);
  const a = boxOf(area);
  return b.min.x >= a.min.x + margin
    && b.max.x <= a.max.x - margin
    && b.min.y >= a.min.y + margin
    && b.max.y <= a.max.y - margin;
}

export function pointInBox(point, box, pad = 0) {
  const p = vec(point, 'pointInBox.point');
  const b = boxOf(box);
  return p.x >= b.min.x - pad && p.x <= b.max.x + pad
    && p.y >= b.min.y - pad && p.y <= b.max.y + pad
    && p.z >= b.min.z - pad && p.z <= b.max.z + pad;
}

export function relativeLuminance(rgb) {
  const c = Array.isArray(rgb) ? rgb : [rgb.r, rgb.g, rgb.b];
  if (c.length < 3) throw new Error('relativeLuminance: expected three values');
  const lin = (v) => {
    const n = Math.min(1, Math.max(0, Number(v)));
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
}

export function chroma(rgb) {
  const c = Array.isArray(rgb) ? rgb.map(Number) : [Number(rgb.r), Number(rgb.g), Number(rgb.b)];
  if (c.length < 3) throw new Error('chroma: expected three values');
  return Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3));
}

// One rule for the saved-tint model. It is not a live night read.
export const NIGHT_RULE = { minLuminance: 0.70, maxChroma: 0.45 };

export function nightRead(rgb) {
  const y = relativeLuminance(rgb);
  const c = chroma(rgb);
  return {
    y,
    chroma: c,
    pass: y >= NIGHT_RULE.minLuminance && c <= NIGHT_RULE.maxChroma,
  };
}

// 2D slab test. Z is ignored: this answers "does the line cross the footprint".
function segmentHitsBox2D(a, b, box, pad) {
  const minX = box.min.x - pad;
  const maxX = box.max.x + pad;
  const minY = box.min.y - pad;
  const maxY = box.max.y + pad;
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const clip = (p, q) => {
    if (Math.abs(p) < EPS) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };

  return clip(-dx, a.x - minX)
    && clip(dx, maxX - a.x)
    && clip(-dy, a.y - minY)
    && clip(dy, maxY - a.y)
    && t0 <= t1;
}

export function segmentBlockedByBoxes(a, b, boxes, pad = 0) {
  const p = vec(a, 'segment.a');
  const q = vec(b, 'segment.b');
  const blockers = [];
  boxes.forEach((raw, index) => {
    const box = boxOf(raw);
    if (segmentHitsBox2D(p, q, box, pad)) blockers.push(index);
  });
  return { blocked: blockers.length > 0, blockers };
}

export function distanceToSegment(point, a, b) {
  const p = vec(point, 'distanceToSegment.point');
  const s = vec(a, 'distanceToSegment.a');
  const e = vec(b, 'distanceToSegment.b');
  const dx = e.x - s.x;
  const dy = e.y - s.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < EPS) return Math.hypot(p.x - s.x, p.y - s.y);
  const t = Math.max(0, Math.min(1, ((p.x - s.x) * dx + (p.y - s.y) * dy) / len2));
  return Math.hypot(p.x - (s.x + t * dx), p.y - (s.y + t * dy));
}

// Walk a line and group consecutive free samples. blockedAt(point, distance) returns true for blocked.
export function freeRunsAlongLine(from, to, step, blockedAt) {
  const a = vec(from, 'freeRuns.from');
  const b = vec(to, 'freeRuns.to');
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (!(step > 0)) throw new Error('freeRunsAlongLine: step must be > 0');
  const count = Math.max(1, Math.ceil(length / step));
  const runs = [];
  let start = null;
  for (let i = 0; i <= count; i++) {
    const d = Math.min(length, i * step);
    const t = length < EPS ? 0 : d / length;
    const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z };
    const blocked = Boolean(blockedAt(p, d));
    if (!blocked && start === null) start = d;
    if ((blocked || i === count) && start !== null) {
      const end = d;
      if (end - start >= EPS) runs.push({ start, end, length: end - start });
      start = null;
    }
  }
  return runs;
}

export function classifyLane(offset, band = 300) {
  if (offset < -band) return 'west';
  if (offset > band) return 'east';
  return 'centre';
}
