#!/usr/bin/env bun
// Static check for the exterior skyline plan. No editor needed.
// Usage: bun tools/skyline-plan-check.js
import { COURTS, HUB_COUNT, PIECE_COUNT, validatePlan } from './skyline-rules.js';

const fail = validatePlan();
if (fail.length) {
  for (const line of fail) console.error('FAIL ' + line);
  console.error(`\n${fail.length} skyline plan check(s) failed.`);
  process.exit(1);
}
console.log(`PASS skyline-plan: ${PIECE_COUNT} pieces (${Object.keys(COURTS).length} court, ${HUB_COUNT} hub), unique labels, PPID paths and outside-floor centres.`);
