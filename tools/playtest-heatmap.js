#!/usr/bin/env bun
// Manual route record to heatmap for the ten courts and the hub.
//
// Usage:
//   bun tools/playtest-heatmap.js --template docs/playtest-template.csv
//   bun tools/playtest-heatmap.js --in route.csv --out .review/route
//   bun tools/playtest-heatmap.js --self-test
//
// This reads a hand-made CSV. It does not read live telemetry and it does not
// prove a duel. A route record is a small set of waypoints taken from a screen
// recording; the SVG shows those samples, not a continuous player trail.

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

const HERE = import.meta.dir;
const MAP = JSON.parse(readFileSync(join(HERE, 'court-map.json'), 'utf8'));
const COURTS = new Map(MAP.courts.map((court) => [court.id, court]));
const FLOOR = MAP.floor;
const HUB_HALF = 3000;
const LANE_EDGE = 500;

let HUB = null;
try {
  HUB = JSON.parse(readFileSync(join(HERE, 'hub-flow.json'), 'utf8'));
} catch {
  HUB = null;
}

const HEADER = ['time_s', 'player', 'court', 'x', 'y', 'z', 'event', 'note'];
const REQUIRED = HEADER.filter((name) => name !== 'note');
const EVENTS = new Set([
  'spawn',
  'move',
  'shot',
  'hit',
  'elim',
  'death',
  'board',
  'duel_start',
  'duel_end',
]);
const COLORS = ['#f4b942', '#31d0aa', '#ff7a7a', '#7aa7ff', '#c78bff', '#8fe36b'];

function parseCsvLine(line) {
  const cells = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      cells.push(field);
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  cells.push(field);
  return cells;
}

function normalizeCourt(raw) {
  const text = String(raw ?? '').trim().toLowerCase();
  if (text === 'hub') return 'hub';
  if (/^\d{1,2}$/.test(text)) {
    const id = String(Number(text)).padStart(2, '0');
    if (COURTS.has(id)) return id;
  }
  return null;
}

function courtByName(court) {
  return court === 'hub' ? null : COURTS.get(court);
}

function laneOf(court, x, y) {
  if (court === 'hub') {
    if (x < -LANE_EDGE) return 'west';
    if (x > LANE_EDGE) return 'east';
    return 'centre';
  }
  const data = COURTS.get(court);
  const [ax, ay] = data.spawnA;
  const [bx, by] = data.spawnB;
  const dx = bx - ax;
  const dy = by - ay;
  const length = Math.hypot(dx, dy);
  // Left of the A -> B line is the west flank. Positive offset = west.
  const offset = ((x - ax) * -dy + (y - ay) * dx) / length;
  if (offset > LANE_EDGE) return 'west';
  if (offset < -LANE_EDGE) return 'east';
  return 'centre';
}

function parsePlaytest(text) {
  const errors = [];
  const rows = [];
  let header = null;
  const lastTime = new Map();
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const cells = parseCsvLine(line);
    if (!header) {
      header = cells.map((cell) => cell.trim().toLowerCase().replace(/^\uFEFF/, ''));
      const missing = REQUIRED.filter((name) => !header.includes(name));
      if (missing.length) {
        errors.push({ line: i + 1, message: `header missing ${missing.join(', ')}` });
        break;
      }
      continue;
    }

    const at = (name) => (cells[header.indexOf(name)] ?? '').trim();
    const lineNo = i + 1;
    const time = Number(at('time_s'));
    const player = at('player');
    const rawCourt = at('court');
    const court = normalizeCourt(rawCourt);
    const event = at('event').toLowerCase();
    const x = Number(at('x'));
    const y = Number(at('y'));
    const z = Number(at('z'));
    const rowErrors = [];

    if (!Number.isFinite(time)) rowErrors.push(`time_s "${at('time_s')}" is not finite`);
    if (!player) rowErrors.push('player is empty');
    if (!court) rowErrors.push(`court "${rawCourt}" is not 01-10 or hub`);
    if (!EVENTS.has(event)) rowErrors.push(`event "${at('event')}" is not allowed`);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
      rowErrors.push('x, y and z must be finite');
    }

    if (court && Number.isFinite(x) && Number.isFinite(y)) {
      if (court === 'hub') {
        if (Math.abs(x) > HUB_HALF || Math.abs(y) > HUB_HALF) {
          rowErrors.push(`hub point ${x},${y} is outside +/-${HUB_HALF}`);
        }
      } else {
        const data = COURTS.get(court);
        if (
          Math.abs(x - data.center[0]) > FLOOR.width / 2
          || Math.abs(y - data.center[1]) > FLOOR.depth / 2
        ) {
          rowErrors.push(
            `court ${court} point ${x},${y} is outside ${FLOOR.width}x${FLOOR.depth} around ${data.center.join(',')}`,
          );
        }
      }
    }

    if (player && Number.isFinite(time)) {
      const previous = lastTime.get(player);
      if (previous !== undefined && time < previous - 1e-9) {
        rowErrors.push(`time_s ${time} is before the previous ${previous} for ${player}`);
      } else {
        lastTime.set(player, time);
      }
    }

    if (rowErrors.length) {
      for (const message of rowErrors) errors.push({ line: lineNo, message });
      continue;
    }

    rows.push({
      line: lineNo,
      time,
      player,
      court,
      x,
      y,
      z,
      event,
      note: at('note'),
      lane: laneOf(court, x, y),
    });
  }

  if (!header) errors.push({ line: 1, message: 'no header row' });
  return { header, rows, errors };
}

function percent(part, total) {
  return total ? Number(((100 * part) / total).toFixed(1)) : 0;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function engagementPairs(rows) {
  const distances = [];
  const courts = [...new Set(rows.map((row) => row.court))];
  for (const court of courts) {
    const courtRows = rows.filter((row) => row.court === court);
    const players = [...new Set(courtRows.map((row) => row.player))];
    for (let i = 0; i < players.length; i += 1) {
      for (let j = i + 1; j < players.length; j += 1) {
        const left = courtRows.filter((row) => row.player === players[i]);
        const right = courtRows.filter((row) => row.player === players[j]);
        const seen = new Set();
        for (const a of left) {
          let best = null;
          for (const b of right) {
            const delta = Math.abs(a.time - b.time);
            if (delta <= 1 && (!best || delta < best.delta)) best = { row: b, delta };
          }
          if (!best) continue;
          const key = [players[i], a.time, players[j], best.row.time].join('|');
          if (seen.has(key)) continue;
          seen.add(key);
          distances.push(Math.hypot(a.x - best.row.x, a.y - best.row.y));
        }
      }
    }
  }
  return distances;
}

function summarize(rows) {
  const players = [...new Set(rows.map((row) => row.player))];
  const times = rows.map((row) => row.time);
  const durationS = times.length ? Math.max(...times) - Math.min(...times) : 0;

  const perCourtSamples = {};
  for (const row of rows) {
    perCourtSamples[row.court] = (perCourtSamples[row.court] ?? 0) + 1;
  }
  const orderedSamples = Object.fromEntries(
    [...Object.entries(perCourtSamples)].sort(([a], [b]) => a.localeCompare(b)),
  );

  const laneCounts = { west: 0, centre: 0, east: 0 };
  const deathCounts = { west: 0, centre: 0, east: 0 };
  for (const row of rows) {
    laneCounts[row.lane] += 1;
    if (row.event === 'death') deathCounts[row.lane] += 1;
  }
  const deaths = deathCounts.west + deathCounts.centre + deathCounts.east;
  const laneShare = {
    west: percent(laneCounts.west, rows.length),
    centre: percent(laneCounts.centre, rows.length),
    east: percent(laneCounts.east, rows.length),
  };
  const deathShareByLane = deaths
    ? {
      west: percent(deathCounts.west, deaths),
      centre: percent(deathCounts.centre, deaths),
      east: percent(deathCounts.east, deaths),
    }
    : null;

  const firstContactS = {};
  for (const court of Object.keys(orderedSamples)) {
    if (court === 'hub') continue;
    const courtRows = rows.filter((row) => row.court === court);
    const starts = courtRows.filter((row) => row.event === 'duel_start').map((row) => row.time);
    const baseline = starts.length
      ? Math.min(...starts)
      : Math.min(...courtRows.map((row) => row.time));
    const contact = courtRows
      .filter((row) => row.event === 'hit' || row.event === 'elim')
      .map((row) => row.time);
    firstContactS[court] = contact.length
      ? Number(Math.max(0, Math.min(...contact) - baseline).toFixed(1))
      : null;
  }

  const pairs = engagementPairs(rows);
  const medianEngagementUU = pairs.length >= 3 ? Math.round(median(pairs)) : null;

  return {
    rows: rows.length,
    players,
    durationS: Number(durationS.toFixed(1)),
    perCourtSamples: orderedSamples,
    laneEdgeUU: LANE_EDGE,
    laneShare,
    deathShareByLane,
    firstContactS,
    medianEngagementUU,
    engagementPairs: pairs.length,
  };
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function playerColor(index) {
  return COLORS[index % COLORS.length];
}

function trailMarkup(rows, sx, sy) {
  const players = [...new Set(rows.map((row) => row.player))];
  const parts = [];
  players.forEach((player, index) => {
    const points = rows
      .filter((row) => row.player === player)
      .sort((a, b) => a.time - b.time);
    const color = playerColor(index);
    if (points.length > 1) {
      const list = points.map((row) => `${sx(row.x).toFixed(1)},${sy(row.y).toFixed(1)}`).join(' ');
      parts.push(
        `<polyline points="${list}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linejoin="round" opacity="0.9"><title>${escapeXml(player)}</title></polyline>`,
      );
    }
    for (const row of points) {
      parts.push(
        `<circle cx="${sx(row.x).toFixed(1)}" cy="${sy(row.y).toFixed(1)}" r="3" fill="${color}" opacity="0.8"/>`,
      );
    }
  });
  return parts.join('\n');
}

function deathMarkup(rows, sx, sy) {
  return rows
    .filter((row) => row.event === 'death')
    .map((row) => {
      const x = sx(row.x).toFixed(1);
      const y = sy(row.y).toFixed(1);
      return `<path d="M ${x - 5} ${y - 5} L ${x + 5} ${y + 5} M ${x + 5} ${y - 5} L ${x - 5} ${y + 5}" stroke="#ff6b6b" stroke-width="2.6"><title>${escapeXml(row.player)} death at ${row.time}s</title></path>`;
    })
    .join('\n');
}

function legendMarkup(rows, x, y) {
  const players = [...new Set(rows.map((row) => row.player))];
  return players
    .map((player, index) => {
      const px = x + index * 92;
      return `<g><rect x="${px}" y="${y - 8}" width="9" height="9" rx="2" fill="${playerColor(index)}"/><text x="${px + 14}" y="${y}" fill="#8fa3b8" font-size="11">${escapeXml(player)}</text></g>`;
    })
    .join('\n');
}

function courtSvg(courtId, rows) {
  const court = COURTS.get(courtId);
  const W = 840;
  const H = 720;
  const mapTop = 76;
  const mapBottom = H - 54;
  const scale = Math.min((W - 120) / FLOOR.width, (mapBottom - mapTop) / FLOOR.depth);
  const mapW = FLOOR.width * scale;
  const mapH = FLOOR.depth * scale;
  const mapX = (W - mapW) / 2;
  const mapY = mapTop + (mapBottom - mapTop - mapH) / 2;
  const cx = mapX + mapW / 2;
  const cy = mapY + mapH / 2;
  const sx = (x) => cx + (x - court.center[0]) * scale;
  const sy = (y) => cy - (y - court.center[1]) * scale;
  const clipId = `floor-${courtId}`;

  const grid = [];
  for (let x = court.center[0] - FLOOR.width / 2; x <= court.center[0] + FLOOR.width / 2; x += 500) {
    grid.push(`<line x1="${sx(x).toFixed(1)}" y1="${mapY.toFixed(1)}" x2="${sx(x).toFixed(1)}" y2="${(mapY + mapH).toFixed(1)}"/>`);
  }
  for (let y = court.center[1] - FLOOR.depth / 2; y <= court.center[1] + FLOOR.depth / 2; y += 500) {
    grid.push(`<line x1="${mapX.toFixed(1)}" y1="${sy(y).toFixed(1)}" x2="${(mapX + mapW).toFixed(1)}" y2="${sy(y).toFixed(1)}"/>`);
  }

  const spawnA = court.spawnA;
  const spawnB = court.spawnB;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Route heatmap for court ${courtId} ${escapeXml(court.name)}">
  <rect width="${W}" height="${H}" fill="#0a1019"/>
  <text x="${W / 2}" y="32" text-anchor="middle" fill="#e6edf5" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="600">Court ${courtId} — ${escapeXml(court.name)}</text>
  <text x="${W / 2}" y="52" text-anchor="middle" fill="#8fa3b8" font-family="Segoe UI, Arial, sans-serif" font-size="11">${rows.length} samples · manual route record, not continuous telemetry</text>
  <defs><clipPath id="${clipId}"><rect x="${mapX.toFixed(1)}" y="${mapY.toFixed(1)}" width="${mapW.toFixed(1)}" height="${mapH.toFixed(1)}"/></clipPath></defs>
  <rect x="${mapX.toFixed(1)}" y="${mapY.toFixed(1)}" width="${mapW.toFixed(1)}" height="${mapH.toFixed(1)}" rx="4" fill="#111d2b" stroke="#2a3a4d" stroke-width="1.5"/>
  <g clip-path="url(#${clipId})" stroke="#1c2b3c" stroke-width="0.6">${grid.join('')}</g>
  <g>
    <circle cx="${sx(spawnA[0]).toFixed(1)}" cy="${sy(spawnA[1]).toFixed(1)}" r="7" fill="#f4b942" stroke="#0a1019" stroke-width="2"/>
    <text x="${sx(spawnA[0]).toFixed(1)}" y="${(sy(spawnA[1]) + 20).toFixed(1)}" text-anchor="middle" fill="#f4b942" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600">A</text>
    <circle cx="${sx(spawnB[0]).toFixed(1)}" cy="${sy(spawnB[1]).toFixed(1)}" r="7" fill="#31d0aa" stroke="#0a1019" stroke-width="2"/>
    <text x="${sx(spawnB[0]).toFixed(1)}" y="${(sy(spawnB[1]) + 20).toFixed(1)}" text-anchor="middle" fill="#31d0aa" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600">B</text>
  </g>
  ${trailMarkup(rows, sx, sy)}
  ${deathMarkup(rows, sx, sy)}
  ${legendMarkup(rows, mapX, H - 22)}
  <text x="${W - 24}" y="${H - 22}" text-anchor="end" fill="#5f7488" font-family="Segoe UI, Arial, sans-serif" font-size="10">X = death · grid 500 uu</text>
</svg>
`;
}

function hubSvg(rows) {
  const W = 780;
  const H = 780;
  const mapTop = 76;
  const mapBottom = H - 64;
  const scale = Math.min((W - 120) / 6000, (mapBottom - mapTop) / 6000);
  const mapW = 6000 * scale;
  const mapH = 6000 * scale;
  const mapX = (W - mapW) / 2;
  const mapY = mapTop + (mapBottom - mapTop - mapH) / 2;
  const cx = mapX + mapW / 2;
  const cy = mapY + mapH / 2;
  const sx = (x) => cx + x * scale;
  const sy = (y) => cy - y * scale;

  const grid = [];
  for (let x = -3000; x <= 3000; x += 500) {
    grid.push(`<line x1="${sx(x).toFixed(1)}" y1="${mapY.toFixed(1)}" x2="${sx(x).toFixed(1)}" y2="${(mapY + mapH).toFixed(1)}"/>`);
  }
  for (let y = -3000; y <= 3000; y += 500) {
    grid.push(`<line x1="${mapX.toFixed(1)}" y1="${sy(y).toFixed(1)}" x2="${(mapX + mapW).toFixed(1)}" y2="${sy(y).toFixed(1)}"/>`);
  }

  const pads = (HUB?.pads?.start ?? [])
    .map((pad) => `<circle cx="${sx(pad.x).toFixed(1)}" cy="${sy(pad.y).toFixed(1)}" r="4" fill="#f4b942" opacity="0.6"/>`)
    .join('\n');
  const cover = (HUB?.cover ?? [])
    .map((piece) => `<rect x="${(sx(piece.x) - 5).toFixed(1)}" y="${(sy(piece.y) - 5).toFixed(1)}" width="10" height="10" rx="2" fill="#4a5570" stroke="#8fa3b8" stroke-width="0.8"/>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Route heatmap for the hub warmup">
  <rect width="${W}" height="${H}" fill="#0a1019"/>
  <text x="${W / 2}" y="32" text-anchor="middle" fill="#e6edf5" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="600">Hub warmup</text>
  <text x="${W / 2}" y="52" text-anchor="middle" fill="#8fa3b8" font-family="Segoe UI, Arial, sans-serif" font-size="11">${rows.length} samples · manual route record, not continuous telemetry</text>
  <defs><clipPath id="hub"><rect x="${mapX.toFixed(1)}" y="${mapY.toFixed(1)}" width="${mapW.toFixed(1)}" height="${mapH.toFixed(1)}"/></clipPath></defs>
  <rect x="${mapX.toFixed(1)}" y="${mapY.toFixed(1)}" width="${mapW.toFixed(1)}" height="${mapH.toFixed(1)}" rx="4" fill="#111d2b" stroke="#2a3a4d" stroke-width="1.5"/>
  <g clip-path="url(#hub)" stroke="#1c2b3c" stroke-width="0.6">${grid.join('')}</g>
  ${pads}
  ${cover}
  <rect x="${(sx(0) - 7).toFixed(1)}" y="${(sy(0) - 7).toFixed(1)}" width="14" height="14" fill="#f4b942" stroke="#0a1019" stroke-width="1.5"><title>DUEL BOARD</title></rect>
  ${trailMarkup(rows, sx, sy)}
  ${deathMarkup(rows, sx, sy)}
  ${legendMarkup(rows, mapX, H - 38)}
  <text x="${W - 24}" y="${H - 38}" text-anchor="end" fill="#5f7488" font-family="Segoe UI, Arial, sans-serif" font-size="10">X = death · grid 500 uu</text>
  <text x="${W / 2}" y="${H - 18}" text-anchor="middle" fill="#5f7488" font-family="Segoe UI, Arial, sans-serif" font-size="10">Board at 0,0 · 8 start pads on an approximate ring · 24 overflow pads not plotted</text>
</svg>
`;
}

function writeOutputs(inPath, outPrefix, rows, summary, courtRows) {
  const target = resolve(process.cwd(), outPrefix);
  mkdirSync(dirname(target), { recursive: true });
  const files = [];
  for (const court of Object.keys(summary.perCourtSamples).sort()) {
    if (court === 'hub') continue;
    const file = `${target}-court-${court}.svg`;
    writeFileSync(file, courtSvg(court, courtRows.filter((row) => row.court === court)));
    files.push(file);
  }
  if (summary.perCourtSamples.hub) {
    const file = `${target}-hub.svg`;
    writeFileSync(file, hubSvg(courtRows.filter((row) => row.court === 'hub')));
    files.push(file);
  }
  const summaryPath = `${target}-summary.json`;
  writeFileSync(
    summaryPath,
    `${JSON.stringify(
      {
        tool: 'playtest-heatmap',
        status: 'manual route record, not continuous telemetry and not a duel claim',
        input: inPath,
        ...summary,
        generatedAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
  );
  files.push(summaryPath);
  return files;
}

function printSummary(inPath, summary, files) {
  console.log(`playtest-heatmap: ${inPath}`);
  console.log(
    `rows: ${summary.rows} | players: ${summary.players.join(', ') || 'none'} | duration: ${summary.durationS}s`,
  );
  console.log(
    `court samples: ${Object.entries(summary.perCourtSamples).map(([court, count]) => `${court}=${count}`).join(', ')}`,
  );
  console.log(
    `lane share: west ${summary.laneShare.west}% | centre ${summary.laneShare.centre}% | east ${summary.laneShare.east}%`,
  );
  console.log(
    summary.deathShareByLane
      ? `deaths by lane: west ${summary.deathShareByLane.west}% | centre ${summary.deathShareByLane.centre}% | east ${summary.deathShareByLane.east}%`
      : 'deaths by lane: none',
  );
  console.log(
    `first hit/elim: ${Object.entries(summary.firstContactS).map(([court, seconds]) => `${court}=${seconds === null ? 'none' : `${seconds}s`}`).join(', ')}`,
  );
  console.log(
    summary.medianEngagementUU === null
      ? `median engagement: null (${summary.engagementPairs} pair(s), need at least 3)`
      : `median engagement: ${summary.medianEngagementUU} uu (${summary.engagementPairs} pairs)`,
  );
  console.log(`wrote: ${files.join(', ')}`);
  console.log('This is a sample record. It is not a continuous trail and it does not prove a duel.');
}

function run(inPath, outPrefix, quiet = false) {
  let text;
  try {
    text = readFileSync(resolve(process.cwd(), inPath), 'utf8');
  } catch (error) {
    console.error(`cannot read ${inPath}: ${error.message}`);
    return 2;
  }
  const parsed = parsePlaytest(text);
  if (parsed.errors.length) {
    if (!quiet) {
      for (const error of parsed.errors.slice(0, 20)) {
        console.error(`FAIL row ${error.line}: ${error.message}`);
      }
      if (parsed.errors.length > 20) {
        console.error(`FAIL: ${parsed.errors.length - 20} more error(s) not shown`);
      }
    }
    return 1;
  }
  if (!parsed.rows.length) {
    if (!quiet) console.error('FAIL: no data rows after the header');
    return 1;
  }
  const summary = summarize(parsed.rows);
  const files = writeOutputs(inPath, outPrefix, parsed.rows, summary, parsed.rows);
  if (!quiet) printSummary(inPath, summary, files);
  return 0;
}

function writeTemplate(path) {
  const target = resolve(process.cwd(), path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(
    target,
    `${HEADER.join(',')}\n# schema example, not data: 12.0,P1,01,-15312,11591,1100,move,spawn to cover\n`,
  );
  console.log(`wrote ${target}`);
  console.log('Sample six waypoints per player per duel, then at least one hit and one death if they happen.');
}

function must(condition, message) {
  if (!condition) throw new Error(message);
}

// Synthetic self-test data. It is written to the system temp folder, never to docs.
const FIXTURE = `time_s,player,court,x,y,z,event,note
1,P1,01,-15312,11591,1100,spawn,
1,P2,01,-10188,15409,1100,spawn,
4,P1,01,-15000,13000,1100,move,west flank
4,P2,01,-10500,14000,1100,move,east flank
6,P1,01,-14800,13200,1100,hit,first contact
6,P2,01,-10700,14200,1100,hit,
9,P1,01,-14700,13300,1100,death,
9,P2,01,-10800,14300,1100,elim,
10,P1,02,-6812,11591,1100,spawn,
10,P2,02,-1688,15409,1100,spawn,
12,P1,02,-6350,13000,1100,move,west flank
12,P2,02,-2150,14000,1100,move,east flank
14,P1,02,-6200,13200,1100,hit,first contact
14,P2,02,-2300,14200,1100,hit,
16,P1,02,-6100,13400,1100,duel_end,
16,P2,02,-2400,14400,1100,duel_end,
`;

function selfTest() {
  const dir = mkdtempSync(join(tmpdir(), 'playtest-heatmap-'));
  try {
    const fixture = join(dir, 'route.csv');
    writeFileSync(fixture, FIXTURE);
    const code = run(fixture, join(dir, 'heat'), true);
    must(code === 0, `good fixture should exit 0, got ${code}`);

    const summaryPath = join(dir, 'heat-summary.json');
    must(existsSync(summaryPath), 'summary JSON was not written');
    const summary = JSON.parse(readFileSync(summaryPath, 'utf8'));
    must(summary.rows === 16, `expected 16 rows, got ${summary.rows}`);
    must(summary.players.length === 2, `expected 2 players, got ${summary.players.length}`);
    must(summary.perCourtSamples['01'] === 8, `court 01 samples ${summary.perCourtSamples['01']}`);
    must(summary.perCourtSamples['02'] === 8, `court 02 samples ${summary.perCourtSamples['02']}`);
    must(existsSync(join(dir, 'heat-court-01.svg')), 'court 01 SVG missing');
    must(existsSync(join(dir, 'heat-court-02.svg')), 'court 02 SVG missing');
    must(summary.firstContactS['01'] === 5, `court 01 first contact ${summary.firstContactS['01']}`);
    must(summary.firstContactS['02'] === 4, `court 02 first contact ${summary.firstContactS['02']}`);
    must(Number.isFinite(summary.medianEngagementUU), 'median engagement is not finite');
    must(
      ['west', 'centre', 'east'].every((lane) => Number.isFinite(summary.laneShare[lane])),
      'lane share is not finite',
    );
    must(summary.laneShare.west > 0 && summary.laneShare.east > 0, 'both flanks should have samples');
    console.log(
      `PASS good fixture: 2 players, 2 court SVGs, first contact 5s/4s, median ${summary.medianEngagementUU} uu`,
    );

    const bad = join(dir, 'bad.csv');
    writeFileSync(bad, FIXTURE.replace('10,P1,02,', '10,P1,99,'));
    const badParse = parsePlaytest(readFileSync(bad, 'utf8'));
    must(badParse.errors.length > 0, 'bad court should be rejected');
    must(
      badParse.errors.some((error) => error.message.includes('not 01-10 or hub')),
      'bad court error should name the court rule',
    );
    const badCode = run(bad, join(dir, 'bad'), true);
    must(badCode === 1, `bad court should exit 1, got ${badCode}`);
    console.log(`PASS bad court rejected at row ${badParse.errors[0].line}`);

    const badHeaderPath = join(dir, 'bad-header.csv');
    writeFileSync(badHeaderPath, FIXTURE.replace(HEADER.join(','), 'time,player,court,x,y,z,event,note'));
    const badHeaderParse = parsePlaytest(readFileSync(badHeaderPath, 'utf8'));
    must(badHeaderParse.errors.some((error) => error.message.includes('header missing')), 'bad header should be rejected');
    must(run(badHeaderPath, join(dir, 'bad-header'), true) === 1, 'bad header should exit 1');
    console.log('PASS bad header rejected');

    const outsidePath = join(dir, 'outside.csv');
    writeFileSync(outsidePath, FIXTURE.replace('4,P1,01,-15000,13000', '4,P1,01,-20000,13000'));
    const outsideParse = parsePlaytest(readFileSync(outsidePath, 'utf8'));
    must(outsideParse.errors.some((error) => error.message.includes('outside')), 'out-of-bounds point should be rejected');
    must(run(outsidePath, join(dir, 'outside'), true) === 1, 'out-of-bounds point should exit 1');
    console.log('PASS out-of-bounds point rejected');

    const backwardsPath = join(dir, 'backwards.csv');
    writeFileSync(backwardsPath, FIXTURE.replace('6,P1,01,-14800,13200', '2,P1,01,-14800,13200'));
    const backwardsParse = parsePlaytest(readFileSync(backwardsPath, 'utf8'));
    must(backwardsParse.errors.some((error) => error.message.includes('before the previous')), 'decreasing time should be rejected');
    must(run(backwardsPath, join(dir, 'backwards'), true) === 1, 'decreasing time should exit 1');
    console.log('PASS decreasing time rejected');

    const template = join(dir, 'template.csv');
    writeTemplate(template);
    const first = readFileSync(template, 'utf8').split(/\r?\n/);
    must(first[0] === HEADER.join(','), 'template header mismatch');
    must(
      first[1].startsWith('#') && first[1].includes('schema example, not data'),
      'template comment line mismatch',
    );
    console.log('PASS template header and marked example');

    console.log('self-test result: PASS');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function main() {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === '--help' || args[0] === '-h') {
    console.error(
      'usage: bun tools/playtest-heatmap.js --template <csv> | --in <csv> --out <prefix> | --self-test',
    );
    return 2;
  }
  if (args[0] === '--self-test') {
    try {
      selfTest();
      return 0;
    } catch (error) {
      console.error(`self-test result: FAIL - ${error.message}`);
      return 1;
    }
  }
  if (args[0] === '--template') {
    if (!args[1]) {
      console.error('--template needs a path');
      return 2;
    }
    writeTemplate(args[1]);
    return 0;
  }
  const input = args.indexOf('--in') >= 0 ? args[args.indexOf('--in') + 1] : null;
  const output = args.indexOf('--out') >= 0 ? args[args.indexOf('--out') + 1] : null;
  if (!input || !output) {
    console.error('usage: --in <csv> --out <prefix>');
    return 2;
  }
  return run(input, output);
}

if (import.meta.main) process.exit(main());
