#!/usr/bin/env bun
// Read-only checker for a saved two-human Endless 1v1 ZB session log.
// Usage:
//   bun tools/duel-log-check.js <logfile>
//   bun tools/duel-log-check.js --self-test
//
// It reads only. It exits 1 on any FAIL or when a required line is missing.
// PASS proves the log lines. PARTIAL means the log cannot prove the full
// acceptance criterion. Neither proves visuals, loadout or game feel.

import { readFileSync } from 'node:fs';

function parseEvents(text) {
  const events = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const at = raw.indexOf('RapidHub:');
    if (at < 0) return;
    const body = raw.slice(at + 'RapidHub:'.length).trim();
    const kind = (body.split(/\s+/)[0] || '').toUpperCase();
    const fields = {};
    const re = /([A-Za-z_][A-Za-z0-9_]*)=([^\s]+)/g;
    let m;
    while ((m = re.exec(body))) fields[m[1]] = m[2];
    events.push({
      index,
      raw,
      body,
      kind,
      fields,
      event: (fields.event || '').toLowerCase(),
    });
  });
  return events;
}

function pairKey(values) {
  return values.filter(Boolean).sort().join('|');
}

function endPlayers(end) {
  if (end.fields.winner === 'draw') {
    return [end.fields.p1, end.fields.p2].filter(Boolean);
  }
  return [end.fields.winner, end.fields.loser].filter(Boolean);
}

function buildModel(events) {
  const uptimeStarts = events.filter((e) => e.kind === 'UPTIME' && e.event === 'start');
  const starts = events.filter((e) => e.kind === 'DUEL' && e.event === 'start');
  const ends = events.filter((e) => e.kind === 'DUEL' && e.event === 'end');
  const aborts = events.filter((e) => e.kind === 'DUEL' && e.event === 'abort');
  const lives = events.filter((e) => e.kind === 'DUEL' && e.event === 'live');
  const enqueues = events.filter((e) => e.kind === 'QUEUE' && e.event === 'enqueue');
  const leaves = events.filter((e) => e.kind === 'UPTIME' && e.event === 'leave');

  const duels = starts.map((start) => ({
    start,
    end: null,
    abort: null,
    live: null,
    leaves: [],
  }));

  for (const end of ends) {
    let found = null;
    if (end.fields.id) {
      found = duels.find((d) => !d.end && d.start.fields.id === end.fields.id) || null;
    }
    if (!found) {
      const pair = pairKey(endPlayers(end));
      found = duels.find((d) => {
        if (d.end) return false;
        if (end.fields.arena && d.start.fields.arena !== end.fields.arena) return false;
        return pair.length === 2 && pairKey([d.start.fields.p1, d.start.fields.p2]) === pair;
      }) || null;
    }
    if (found) found.end = end;
  }

  for (const live of lives) {
    let found = null;
    if (live.fields.id) {
      found = duels.find((d) =>
        d.start.fields.id === live.fields.id
        && d.start.index < live.index
        && (!d.end || live.index < d.end.index),
      ) || null;
    }
    if (!found) {
      found = duels.find((d) =>
        d.start.index < live.index
        && (!d.end || live.index < d.end.index)
        && d.start.fields.arena === live.fields.arena,
      ) || null;
    }
    if (found) found.live = live;
  }

  for (const abort of aborts) {
    let found = null;
    if (abort.fields.id) {
      found = duels.find((d) => !d.end && !d.abort && d.start.fields.id === abort.fields.id) || null;
    }
    if (!found) {
      found = duels.find(
        (d) => !d.end && !d.abort && d.start.fields.arena === abort.fields.arena,
      ) || null;
    }
    if (found) found.abort = abort;
  }

  for (const leave of leaves) {
    const player = leave.fields.player;
    const duel = duels.find((d) => {
      if (d.start.index > leave.index) return false;
      if (d.end && leave.index > d.end.index) return false;
      if (d.abort && leave.index > d.abort.index) return false;
      return player === d.start.fields.p1 || player === d.start.fields.p2;
    });
    if (duel) duel.leaves.push(leave);
  }

  return { events, uptimeStarts, starts, ends, aborts, lives, enqueues, leaves, duels };
}

function scoreOf(end) {
  const raw = end.fields.score || '';
  const parts = raw.split('-').map(Number);
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  return { a: parts[0], b: parts[1] };
}

function evaluate(text) {
  const model = buildModel(parseEvents(text));
  const results = [];

  const add = (id, status, detail) => {
    results.push({ id, status, detail });
  };
  const pass = (id, detail) => add(id, 'PASS', detail);
  const fail = (id, detail) => add(id, 'FAIL', detail);
  const skip = (id, detail) => add(id, 'SKIP', detail);
  const partial = (id, detail) => add(id, 'PARTIAL', detail);

  const players = [...new Set(model.uptimeStarts.map((e) => e.fields.player).filter(Boolean))];

  // SP-03: two distinct human players reached the session.
  if (players.length >= 2) {
    pass('SP-03', `${players.length} humans: ${players.join(', ')}`);
  } else {
    fail('SP-03', `${players.length} UPTIME event=start player(s): ${players.join(', ') || 'none'}`);
  }

  // SP-04: every start names two distinct seen players and a course, and every
  // start has a live countdown near 1 s. A live line implies both characters
  // bound; the log has no direct bind event.
  if (!model.starts.length) {
    fail('SP-04', 'no DUEL event=start line');
  } else {
    const bad = model.starts.filter((s) => {
      const f = s.fields;
      return !f.id || !f.p1 || !f.p2 || f.p1 === f.p2 || !f.arena
        || !players.includes(f.p1) || !players.includes(f.p2);
    });
    if (bad.length) {
      fail('SP-04', `${bad.length}/${model.starts.length} invalid: ${bad.map((s) => s.fields.id || '?').join(', ')}`);
    } else {
      const liveProblems = [];
      let liveCount = 0;
      for (const d of model.duels) {
        if (!d.live) continue;
        const cd = Number(d.live.fields.countdown_s);
        const id = d.start.fields.id || '?';
        if (!Number.isFinite(cd)) liveProblems.push(`${id}: live line has no countdown_s`);
        else if (cd < 0.9 || cd > 1.1) liveProblems.push(`${id}: countdown ${cd}s, expected about 1s`);
        else liveCount += 1;
      }
      const first = model.starts[0].fields;
      if (liveProblems.length) {
        fail('SP-04', liveProblems.join('; '));
      } else if (liveCount === model.starts.length) {
        pass('SP-04', `${model.starts.length}/${model.starts.length} valid; first id=${first.id} ${first.p1} v ${first.p2} arena ${first.arena}; 1s countdown observed, bind implied`);
      } else {
        partial('SP-04', `${model.starts.length}/${model.starts.length} valid; ${liveCount}/${model.starts.length} live countdown line(s); bind/countdown not fully proven`);
      }
    }
  }

  // SP-05: first-to-5, or a cap result. A detected leave is a forfeit and
  // belongs to SP-10, not to the normal end rule.
  const normal = model.duels.filter((d) => d.end && !d.leaves.length);
  const aborted = model.duels.filter((d) => !d.end && d.abort);
  const incomplete = model.duels.filter((d) => !d.end && !d.abort);
  if (incomplete.length) {
    fail('SP-05', `${incomplete.length} duel(s) have no end: ${incomplete.map((d) => d.start.fields.id || '?').join(', ')}`);
  } else if (aborted.length) {
    fail('SP-05', `${aborted.length} duel(s) aborted: ${aborted.map((d) => d.start.fields.id || '?').join(', ')}; an aborted entry is not a completed duel`);
  } else if (!normal.length) {
    skip('SP-05', 'no completed normal duel');
  } else {
    const problems = [];
    for (const d of normal) {
      const end = d.end.fields;
      const start = d.start.fields;
      const score = scoreOf(d.end);
      const duration = Number(end.duration_s);
      const id = end.id || '?';
      if (!score) {
        problems.push(`${id}: score "${end.score || ''}" unreadable`);
        continue;
      }
      if (score.a < 0 || score.b < 0 || score.a > 5 || score.b > 5) {
        problems.push(`${id}: score ${score.a}-${score.b} outside 0-5`);
        continue;
      }
      if (!Number.isFinite(duration) || duration < 0 || duration > 185) {
        problems.push(`${id}: duration ${end.duration_s || 'missing'}s outside 0-185s`);
        continue;
      }
      const startPair = pairKey([start.p1, start.p2]);
      if (end.winner === 'draw') {
        if (pairKey([end.p1, end.p2]) !== startPair) {
          problems.push(`${id}: draw players do not match the start`);
        } else if (score.a !== score.b) {
          problems.push(`${id}: draw with ${score.a}-${score.b}`);
        } else if (score.a >= 5) {
          problems.push(`${id}: draw at ${score.a}-${score.b}; first-to-5 must end the duel`);
        } else if (duration < 179.5) {
          problems.push(`${id}: draw at ${duration}s, not the 180s cap`);
        }
        continue;
      }
      if (![start.p1, start.p2].includes(end.winner)) {
        problems.push(`${id}: winner=${end.winner || 'missing'} is not a start player`);
        continue;
      }
      if (![start.p1, start.p2].includes(end.loser) || end.winner === end.loser) {
        problems.push(`${id}: loser=${end.loser || 'missing'} is not the other start player`);
        continue;
      }
      if (pairKey([end.winner, end.loser]) !== startPair) {
        problems.push(`${id}: end players do not match the start`);
        continue;
      }
      const won = end.winner === start.p1 ? score.a : score.b;
      const lost = end.winner === start.p1 ? score.b : score.a;
      if (won === 5) {
        if (lost >= 5) problems.push(`${id}: ${score.a}-${score.b} has both players at 5`);
        else if (duration > 180.5) problems.push(`${id}: first-to-5 at ${duration}s, past the cap`);
      } else if (duration >= 179.5 && duration <= 180.5) {
        if (won <= lost) problems.push(`${id}: cap win ${score.a}-${score.b}, winner did not lead`);
      } else {
        problems.push(`${id}: win at ${won} after ${duration}s, not first-to-5 or cap`);
      }
    }
    if (problems.length) fail('SP-05', problems.join('; '));
    else pass('SP-05', `${normal.length} completed duel(s): first-to-5 or cap, score and duration checked`);
  }

  // SP-06: both players re-enter the queue within 2 s of the end. A forfeit
  // is not a re-pair and is skipped here; SP-10 covers it. Without at= values
  // the order is readable but the 2 s rule is not, so the check is a SKIP.
  if (!normal.length) {
    skip('SP-06', 'no normal completed duel to re-pair');
  } else {
    const problems = [];
    const untimed = [];
    let maxDelta = null;
    let timedPairs = 0;
    const expectedPairs = normal.length * 2;
    for (const d of normal) {
      const end = d.end;
      const endAt = Number(end.fields.at);
      for (const player of [d.start.fields.p1, d.start.fields.p2]) {
        const enq = model.enqueues.find(
          (e) => e.fields.player === player && e.index > end.index,
        );
        if (!enq) {
          problems.push(`${end.fields.id || '?'} ${player}: no enqueue after end`);
          continue;
        }
        const enqAt = Number(enq.fields.at);
        if (!Number.isFinite(endAt) || !Number.isFinite(enqAt)) {
          untimed.push(`${end.fields.id || '?'} ${player}`);
          continue;
        }
        const delta = enqAt - endAt;
        timedPairs += 1;
        if (delta < -0.001 || delta > 2.0) {
          problems.push(`${end.fields.id || '?'} ${player}: ${delta.toFixed(1)}s after end`);
        } else {
          maxDelta = maxDelta === null ? delta : Math.max(maxDelta, delta);
        }
      }
    }
    if (problems.length) {
      fail('SP-06', problems.join('; '));
    } else if (timedPairs < expectedPairs) {
      skip(
        'SP-06',
        `${normal.length} duel(s): order ok; timing not provable (${timedPairs}/${expectedPairs} at= pairs${untimed.length ? `; missing on ${untimed.slice(0, 3).join(', ')}` : ''})`,
      );
    } else {
      pass('SP-06', `${normal.length} duel(s): both players within 2.0 s; max ${maxDelta.toFixed(1)} s`);
    }
  }

  // SP-07: two or more duels must not all use the same course.
  if (model.starts.length < 2) {
    skip('SP-07', `only ${model.starts.length} duel start(s)`);
  } else {
    const arenas = model.starts.map((s) => s.fields.arena).filter((a) => a !== undefined);
    const distinct = [...new Set(arenas)];
    if (distinct.length > 1) {
      pass('SP-07', `${arenas.length} starts, ${distinct.length} courses: ${distinct.join(', ')}`);
    } else {
      fail('SP-07', `all ${arenas.length} starts used arena ${distinct[0] ?? '?'}`);
    }
  }

  // SP-10: a leave during a duel gives the other player the win. Course reuse
  // is reported only when the log shows a later start on the same arena.
  const forfeits = model.duels.filter((d) => d.leaves.length > 0);
  if (!forfeits.length) {
    skip('SP-10', 'no UPTIME event=leave during a duel');
  } else {
    const problems = [];
    const unproven = [];
    let provenReuse = 0;
    for (const d of forfeits) {
      const id = d.end?.fields.id || d.start.fields.id || '?';
      const leavers = [...new Set(d.leaves.map((l) => l.fields.player))];
      const startPair = [d.start.fields.p1, d.start.fields.p2];
      if (leavers.length > 1) {
        unproven.push(`${id}: both players left, no award to check`);
        continue;
      }
      const leaver = leavers[0];
      if (!startPair.includes(leaver)) {
        unproven.push(`${id}: leave for ${leaver || 'unknown'} outside the start pair`);
        continue;
      }
      const other = leaver === startPair[0] ? startPair[1] : startPair[0];
      if (!d.end) {
        problems.push(`${id}: ${leaver} left, no end line`);
        continue;
      }
      if (d.end.fields.winner !== other) {
        problems.push(`${id}: ${leaver} left, winner=${d.end.fields.winner || 'missing'}, expected ${other}`);
        continue;
      }
      const reused = model.starts.some(
        (s) => s.index > d.end.index && s.fields.arena === d.start.fields.arena,
      );
      if (reused) provenReuse += 1;
      else unproven.push(`${id}: ${leaver} left, ${other} won; free not provable`);
    }
    if (problems.length) fail('SP-10', problems.join('; '));
    else if (unproven.length) partial('SP-10', unproven.join('; '));
    else pass('SP-10', `${provenReuse} forfeit(s): winner proven and arena reused`);
  }

  const fails = results.filter((r) => r.status === 'FAIL').length;
  const stats = {
    events: model.events.length,
    players: players.length,
    starts: model.starts.length,
    ends: model.ends.length,
    forfeits: forfeits.length,
  };
  return { results, fails, stats };
}

function printReport(label, report) {
  console.log(`duel-log-check: ${label}`);
  console.log(`RapidHub lines: ${report.stats.events} | players: ${report.stats.players} | duels: ${report.stats.starts} start(s), ${report.stats.ends} end(s), ${report.stats.forfeits} forfeit(s)`);
  for (const r of report.results) {
    console.log(`  ${r.status.padEnd(7)} ${r.id}  ${r.detail}`);
  }
  const n = (status) => report.results.filter((r) => r.status === status).length;
  console.log(`Summary: ${n('PASS')} PASS, ${n('FAIL')} FAIL, ${n('SKIP')} SKIP, ${n('PARTIAL')} PARTIAL`);
}

// Synthetic complete log. It is not a real session.
const GOOD_FIXTURE = [
  '[2026.12.09-12.00.00:000][  0]LogVerse: RapidHub: starting',
  '[2026.12.09-12.00.01:000][  0]LogVerse: RapidHub: UPTIME player=P1 event=start joined_at=1.0',
  '[2026.12.09-12.00.02:000][  0]LogVerse: RapidHub: UPTIME player=P2 event=start joined_at=2.0',
  '[2026.12.09-12.00.03:000][  0]LogVerse: RapidHub: UPTIME player=P3 event=start joined_at=3.0',
  '[2026.12.09-12.00.10:000][  0]LogVerse: RapidHub: DUEL event=start id=1 arena=0 p1=P1 p2=P2 at=10.0',
  '[2026.12.09-12.00.11:000][  0]LogVerse: RapidHub: DUEL event=live id=1 arena=0 at=11.0 countdown_s=1.000000',
  '[2026.12.09-12.01.00:000][  0]LogVerse: RapidHub: DUEL event=end id=1 arena=0 winner=P1 loser=P2 score=5-2 duration_s=50.0 at=60.0',
  '[2026.12.09-12.01.01:000][  0]LogVerse: RapidHub: QUEUE event=enqueue player=P1 depth=0 at=60.8',
  '[2026.12.09-12.01.01:000][  0]LogVerse: RapidHub: QUEUE event=enqueue player=P2 depth=1 at=61.0',
  '[2026.12.09-12.01.05:000][  0]LogVerse: RapidHub: DUEL event=start id=2 arena=4 p1=P1 p2=P2 at=65.0',
  '[2026.12.09-12.01.06:000][  0]LogVerse: RapidHub: DUEL event=live id=2 arena=4 at=66.0 countdown_s=1.000000',
  '[2026.12.09-12.04.05:000][  0]LogVerse: RapidHub: DUEL event=end id=2 arena=4 winner=draw p1=P1 p2=P2 score=3-3 duration_s=180.0 at=245.0',
  '[2026.12.09-12.04.06:000][  0]LogVerse: RapidHub: QUEUE event=enqueue player=P1 depth=0 at=245.8',
  '[2026.12.09-12.04.06:000][  0]LogVerse: RapidHub: QUEUE event=enqueue player=P2 depth=1 at=246.0',
  '[2026.12.09-12.04.10:000][  0]LogVerse: RapidHub: DUEL event=start id=3 arena=2 p1=P1 p2=P2 at=250.0',
  '[2026.12.09-12.04.11:000][  0]LogVerse: RapidHub: DUEL event=live id=3 arena=2 at=251.0 countdown_s=1.000000',
  '[2026.12.09-12.04.20:000][  0]LogVerse: RapidHub: UPTIME player=P2 event=leave active_s=200.0 total_s=260.0 pct=76.9',
  '[2026.12.09-12.04.30:000][  0]LogVerse: RapidHub: DUEL event=end id=3 arena=2 winner=P1 loser=P2 score=3-1 duration_s=20.0 at=270.0',
  '[2026.12.09-12.04.31:000][  0]LogVerse: RapidHub: QUEUE event=enqueue player=P1 depth=0 at=270.8',
].join('\n');

const DUEL_1_END = 'DUEL event=end id=1 arena=0 winner=P1 loser=P2 score=5-2 duration_s=50.0 at=60.0';
const DUEL_2_END = 'DUEL event=end id=2 arena=4 winner=draw p1=P1 p2=P2 score=3-3 duration_s=180.0 at=245.0';

function withoutLine(text, needle) {
  return text.split('\n').filter((line) => !line.includes(needle)).join('\n');
}

function statusOf(report, id) {
  return report.results.find((r) => r.id === id)?.status || 'MISSING';
}

function selfTest() {
  const cases = [];
  const expectations = {
    'SP-03': 'PASS',
    'SP-04': 'PASS',
    'SP-05': 'PASS',
    'SP-06': 'PASS',
    'SP-07': 'PASS',
    'SP-10': 'PARTIAL',
  };
  const addCase = (label, text, expected) => {
    const report = evaluate(text);
    const mismatches = Object.entries(expected).filter(
      ([id, want]) => statusOf(report, id) !== want,
    );
    cases.push({ label, ok: mismatches.length === 0, report, mismatches });
  };

  addCase('good log', GOOD_FIXTURE, expectations);
  addCase(
    'missing P2 re-queue',
    withoutLine(GOOD_FIXTURE, 'QUEUE event=enqueue player=P2 depth=1 at=61.0'),
    { ...expectations, 'SP-06': 'FAIL' },
  );
  addCase(
    'no at= timestamps',
    GOOD_FIXTURE.replace(/ at=[\d.]+/g, ''),
    { ...expectations, 'SP-06': 'SKIP' },
  );
  addCase(
    'no live countdown line',
    withoutLine(GOOD_FIXTURE, 'DUEL event=live'),
    { ...expectations, 'SP-04': 'PARTIAL' },
  );
  addCase(
    '0-0 cap winner',
    GOOD_FIXTURE.replace(DUEL_1_END, 'DUEL event=end id=1 arena=0 winner=P1 loser=P2 score=0-0 duration_s=180.0 at=60.0'),
    { ...expectations, 'SP-05': 'FAIL' },
  );
  addCase(
    '5-5 winner',
    GOOD_FIXTURE.replace(DUEL_1_END, 'DUEL event=end id=1 arena=0 winner=P1 loser=P2 score=5-5 duration_s=100.0 at=60.0'),
    { ...expectations, 'SP-05': 'FAIL' },
  );
  addCase(
    '4-3 before the cap',
    GOOD_FIXTURE.replace(DUEL_1_END, 'DUEL event=end id=1 arena=0 winner=P1 loser=P2 score=4-3 duration_s=100.0 at=60.0'),
    { ...expectations, 'SP-05': 'FAIL' },
  );
  addCase(
    '4-3 cap win',
    GOOD_FIXTURE.replace(DUEL_2_END, 'DUEL event=end id=2 arena=4 winner=P1 loser=P2 score=4-3 duration_s=180.0 at=245.0'),
    expectations,
  );
  addCase(
    '5-5 draw',
    GOOD_FIXTURE.replace(DUEL_2_END, 'DUEL event=end id=2 arena=4 winner=draw p1=P1 p2=P2 score=5-5 duration_s=180.0 at=245.0'),
    { ...expectations, 'SP-05': 'FAIL' },
  );

  console.log('duel-log-check self-test');
  printReport('good fixture', cases[0].report);
  console.log('--- cases ---');
  for (const c of cases) {
    console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.label}`);
    for (const [id, want] of c.mismatches) {
      console.log(`  ${id}: expected ${want}, got ${statusOf(c.report, id)}`);
    }
  }
  const ok = cases.every((c) => c.ok);
  console.log(`self-test result: ${ok ? 'PASS' : 'FAIL'}`);
  process.exit(ok ? 0 : 1);
}

const arg = process.argv[2];
if (!arg || arg === '--help' || arg === '-h') {
  console.error('usage: bun tools/duel-log-check.js <logfile> | --self-test');
  process.exit(2);
}
if (arg === '--self-test') selfTest();

let text;
try {
  text = readFileSync(arg, 'utf8');
} catch (error) {
  console.error(`cannot read ${arg}: ${error.message}`);
  process.exit(2);
}

const report = evaluate(text);
printReport(arg, report);
if (!report.stats.events) {
  console.error('FAIL: no RapidHub: lines found. Save the full session log, not a screenshot.');
  process.exit(1);
}
process.exit(report.fails ? 1 : 0);
