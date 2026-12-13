#!/usr/bin/env bun
// Generate the court-atlas block on the level board from the saved level data.
// Usage:
//   bun tools/level-atlas.js --write
//   bun tools/level-atlas.js --check
//
// The block is code-backed: the check fails if the court map, the tint data or
// the page block drifts. It is a schematic and a model, not a live test.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { nightRead } from './level-geometry.js';

const ROOT = join(import.meta.dir, '..');
const PAGE_PATH = join(ROOT, 'site/level-board.html');
const MAP_PATH = join(ROOT, 'tools/court-map.json');
const TINT_PATH = join(ROOT, 'tools/night-tints.json');
const START = '<!-- level-atlas:start -->';
const END = '<!-- level-atlas:end -->';
const CAPS = { actors: 80, detail: 8 };
const THEMES = {
  '01': 'Classic arena',
  '02': 'Tilted streets',
  '03': 'Container yard',
  '04': 'Frozen pond',
  '05': 'Desert ruins',
  '06': 'Jungle temple',
  '07': 'Bunker',
  '08': 'Foundry',
  '09': 'Rooftops',
  '10': 'The Pit',
};

const mode = process.argv.includes('--write')
  ? 'write'
  : process.argv.includes('--check')
    ? 'check'
    : null;
if (!mode) {
  console.error('usage: bun tools/level-atlas.js --write | --check');
  process.exit(2);
}

function fail(message) {
  console.error(`FAIL level-atlas: ${message}`);
  process.exit(1);
}

const map = JSON.parse(readFileSync(MAP_PATH, 'utf8'));
const tintData = JSON.parse(readFileSync(TINT_PATH, 'utf8'));
const courts = map.courts ?? [];
const tints = new Map((tintData.courts ?? []).map((court) => [court.id, court]));

if (courts.length !== 10) fail(`court map lists ${courts.length} courts, expected 10`);
if (tints.size !== 10) fail(`tint map lists ${tints.size} courts, expected 10`);

const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const nightOf = (tint) => nightRead(tint.tint);

let actorTotal = 0;
let detailTotal = 0;
let propTotal = 0;
let nightPass = 0;
let tightCount = 0;
let highCount = 0;

for (const court of courts) {
  const tint = tints.get(court.id);
  if (!tint) fail(`court ${court.id}: no tint`);
  if (tint.name !== court.name) {
    fail(`court ${court.id}: name "${court.name}" does not match tint "${tint.name}"`);
  }
  for (const key of ['name', 'feature', 'featureNote', 'sightline', 'highGround', 'fallRisk']) {
    if (!court[key] || typeof court[key] !== 'string') fail(`court ${court.id}: missing ${key}`);
  }
  for (const lane of ['west', 'centre', 'east']) {
    if (!court.lanes?.[lane]) fail(`court ${court.id}: missing ${lane} lane`);
  }
  if (!Array.isArray(court.spawnA) || !Array.isArray(court.spawnB)) {
    fail(`court ${court.id}: spawn A or B is missing`);
  }
  if (Number(court.actors) > CAPS.actors) {
    fail(`court ${court.id}: ${court.actors} actors, cap ${CAPS.actors}`);
  }
  if (Number(court.detail) > CAPS.detail) {
    fail(`court ${court.id}: ${court.detail} detail props, cap ${CAPS.detail}`);
  }
  actorTotal += Number(court.actors ?? 0);
  detailTotal += Number(court.detail ?? 0);
  propTotal += Number(court.props ?? 0);
  if (nightOf(tint).pass) nightPass += 1;
  if (Number(court.actors) >= 75 || Number(court.detail) >= CAPS.detail) tightCount += 1;
  if (/^Moderate/.test(court.fallRisk)) highCount += 1;
}

if (actorTotal !== 547) fail(`actor total ${actorTotal}, expected 547`);
if (detailTotal !== 70) fail(`detail total ${detailTotal}, expected 70`);
if (propTotal !== 270) fail(`theme prop total ${propTotal}, expected 270`);
if (nightPass !== 4) fail(`night pass count ${nightPass}, expected 4`);
if (tightCount !== 6) fail(`tight budget count ${tightCount}, expected 6`);
if (highCount !== 4) fail(`high ground count ${highCount}, expected 4`);

function minimap(court) {
  return `<svg class="atlas-map" viewBox="0 0 220 150" role="img" aria-label="${esc(court.name)}: schematic with spawn A at the lower left, spawn B at the upper right and the centre cover.">
                <rect class="atlas-map-floor" x="8" y="8" width="204" height="134" rx="8"></rect>
                <rect class="atlas-map-cover" x="98" y="61" width="24" height="24" rx="3"></rect>
                <line class="atlas-map-line" x1="48" y1="120" x2="172" y2="30"></line>
                <circle class="atlas-map-spawn" cx="48" cy="120" r="5"></circle>
                <circle class="atlas-map-spawn" cx="172" cy="30" r="5"></circle>
                <text class="atlas-map-tag" x="38" y="137">A</text>
                <text class="atlas-map-tag" x="181" y="33">B</text>
                <text class="atlas-map-feature" x="110" y="141" text-anchor="middle">${esc(court.feature)}</text>
              </svg>`;
}

function card(court) {
  const tint = tints.get(court.id);
  const night = nightOf(tint);
  const tight = Number(court.actors) >= 75 || Number(court.detail) >= CAPS.detail;
  const high = /^Moderate/.test(court.fallRisk);
  const lanes = Object.values(court.lanes).map(esc).join(' · ');
  const badges = [
    `<span class="atlas-badge atlas-badge--${night.pass ? 'pass' : 'review'}">${night.pass ? 'Tint pass' : 'Tint review'}</span>`,
    tight ? '<span class="atlas-badge atlas-badge--tight">Tight budget</span>' : null,
    high ? '<span class="atlas-badge atlas-badge--high">High ground</span>' : null,
  ].filter(Boolean).join('\n                ');

  return `          <article class="atlas-card" data-night="${night.pass ? 'pass' : 'review'}" data-tight="${tight ? 'yes' : 'no'}" data-high="${high ? 'yes' : 'no'}">
            <div class="atlas-card-top">
              <div class="atlas-title">
                <span class="atlas-id">${esc(court.id)}</span>
                <div>
                  <h3>${esc(court.name)}</h3>
                  <p class="atlas-theme">${esc(THEMES[court.id] ?? 'Court')}</p>
                </div>
              </div>
              <div class="atlas-badges">
                ${badges}
              </div>
            </div>
            <div class="atlas-card-main">
              ${minimap(court)}
              <dl class="atlas-stats">
                <div><dt>Actors</dt><dd>${court.actors} <span>/ ${CAPS.actors}</span></dd></div>
                <div><dt>Detail</dt><dd>${court.detail} <span>/ ${CAPS.detail}</span></dd></div>
                <div><dt>Theme props</dt><dd>${court.props}</dd></div>
                <div><dt>Night tint</dt><dd class="atlas-night atlas-night--${night.pass ? 'pass' : 'review'}">Y ${night.y.toFixed(2)} · ${night.pass ? 'tint pass' : 'tint review'}</dd></div>
              </dl>
            </div>
            <p class="atlas-feature"><strong>${esc(court.feature)}.</strong> ${esc(court.featureNote)}</p>
            <details class="atlas-details">
              <summary>Design notes</summary>
              <div class="atlas-notes">
                <p><strong>Lanes.</strong> ${lanes}</p>
                <p><strong>Sightline.</strong> ${esc(court.sightline)}</p>
                <p><strong>High ground.</strong> ${esc(court.highGround)}</p>
                <p><strong>Fall risk.</strong> ${esc(court.fallRisk)}</p>
              </div>
            </details>
          </article>`;
}

const html = `        <div class="atlas-tools" role="group" aria-label="Filter the court atlas">
          <input class="atlas-radio" type="radio" name="atlas-filter" id="atlas-all" checked>
          <input class="atlas-radio" type="radio" name="atlas-filter" id="atlas-night">
          <input class="atlas-radio" type="radio" name="atlas-filter" id="atlas-tight">
          <input class="atlas-radio" type="radio" name="atlas-filter" id="atlas-high">
          <div class="atlas-filters">
            <label for="atlas-all">All <b>10</b></label>
            <label for="atlas-night">Tint review <b>${10 - nightPass}</b></label>
            <label for="atlas-tight">Tight budget <b>${tightCount}</b></label>
            <label for="atlas-high">High ground <b>${highCount}</b></label>
          </div>
          <div class="atlas-grid">
${courts.map(card).join('\n')}
          </div>
        </div>
        <p class="court-caption">The mini maps are schematics: floor, spawn line, centre cover and the fight feature, not measured plans. Counts are saved level totals. Theme props are the court theme set, not the 60-prop draw cap. <strong>Tight budget</strong> means 75 or more actors or 8 of 8 detail props. <strong>Tint review</strong> means the saved tint is below the model rule; it is not a dark-court finding. <strong>High ground</strong> marks a walkable top with moderate fall risk: court 03 is the 5.9 m container stack; 07, 08 and 10 are about 3 m. The live scorecard is blank.</p>`;

const page = readFileSync(PAGE_PATH, 'utf8');
const start = page.indexOf(START);
const end = page.indexOf(END);
if (start === -1 || end === -1 || end < start) {
  fail(`site/level-board.html must contain ${START} before ${END}`);
}

const expected = `${START}\n${html}\n${END}`;
// A Windows checkout can turn the block into CRLF. The content is what matters.
const current = page.slice(start, end + END.length).replace(/\r\n/g, '\n');

if (mode === 'check') {
  if (current !== expected) {
    fail('site/level-board.html atlas block is stale; run bun tools/level-atlas.js --write');
  }
  console.log(
    `PASS level-atlas: 10 courts, ${actorTotal} actors, ${detailTotal} detail, ${nightPass} tint pass, ${tightCount} tight, ${highCount} high ground`,
  );
} else {
  if (current === expected) {
    console.log('level-atlas: already current');
  } else {
    // Keep the page's own line endings so the block does not mix them.
    const eol = page.includes('\r\n') ? '\r\n' : '\n';
    const block = expected.replace(/\n/g, eol);
    const next = page.slice(0, start) + block + page.slice(end + END.length);
    writeFileSync(PAGE_PATH, next);
    console.log(
      `WROTE site/level-board.html atlas: 10 courts, ${actorTotal} actors, ${detailTotal} detail, ${nightPass} tint pass`,
    );
  }
}
