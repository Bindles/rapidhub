import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const analyzer = fileURLToPath(new URL("./measure-uptime.mjs", import.meta.url));

function run(lines, ...flags) {
  const folder = mkdtempSync(join(tmpdir(), "rapidhub-uptime-"));
  const log = join(folder, "round.log");
  writeFileSync(log, lines.join("\n"));
  try {
    return spawnSync(process.execPath, [analyzer, log, ...flags], { encoding: "utf8" });
  } finally {
    unlinkSync(log);
    rmdirSync(folder);
  }
}

function fullLobby({ overlappingCourt = false, reserve = 3 } = {}) {
  const lines = ["RapidHub: starting"];
  for (let player = 1; player <= 32; player += 1) {
    lines.push(`RapidHub: UPTIME player=P${player} event=start joined_at=0`);
  }
  lines.push(`RapidHub: DUEL event=start id=1 arena=0 source=auto ready_before=5 ready_after=${reserve}`);
  for (let court = 0; court < 10; court += 1) {
    const arena = overlappingCourt && court === 9 ? 8 : court;
    lines.push(`RapidHub: DUEL event=live id=${court + 1} arena=${arena}`);
  }
  lines.push("RapidHub: DUEL event=end id=1 arena=0");
  for (let player = 1; player <= 32; player += 1) {
    lines.push(`RapidHub: UPTIME player=P${player} event=sample active_s=51 total_s=60`);
  }
  return lines;
}

test("accepts valid latest full-lobby evidence at exactly 85%", () => {
  const result = run([
    "RapidHub: starting",
    "RapidHub: UPTIME player=P33 event=start joined_at=0",
    "RapidHub: UPTIME player=P33 event=leave active_s=0 total_s=60",
    ...fullLobby(),
  ], "--full-lobby");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /85\.0% across 32 player windows/);
  assert.match(result.stdout, /Full-lobby evidence: met/);
});

test("rejects a reserve breach even when uptime meets the target", () => {
  const result = run(fullLobby({ reserve: 2 }), "--full-lobby");
  assert.equal(result.status, 1);
  assert.match(result.stdout, /1 violations/);
});

test("does not count two overlapping duels as two courts", () => {
  const result = run(fullLobby({ overlappingCourt: true }), "--full-lobby");
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Peak at 32 players: 9/);
  assert.match(result.stdout, /Court conflicts: 1/);
});

test("reports solo uptime while rejecting solo release evidence", () => {
  const lines = [
    "RapidHub: starting",
    "RapidHub: UPTIME player=P1 event=start joined_at=0",
    "RapidHub: UPTIME player=P1 event=sample active_s=60 total_s=60",
  ];
  assert.equal(run(lines).status, 0);
  assert.equal(run(lines, "--full-lobby").status, 1);
});
