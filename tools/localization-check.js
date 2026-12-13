#!/usr/bin/env bun
// Static check for the Polish HUD table.
// Usage: bun tools/localization-check.js
//        bun tools/localization-check.js --self-test
// Read-only. Fails when a <localizes> string has no ready row, when a ready
// row has no string, when placeholders differ, or when docs/localization.md
// and the CSV disagree.

import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const read = (path) => readFileSync(join(ROOT, path), "utf8");
const tokens = (text) => [...String(text).matchAll(/\{[^}]+\}/g)].map((m) => m[0]);
const sorted = (list) => [...list].sort().join("|");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") {
      field += c;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((value) => value !== "")) rows.push(row);
  }
  return rows;
}

function evaluate({ verseSource, csvText, docText }) {
  const failures = [];
  const check = (condition, message) => {
    if (!condition) failures.push(message);
  };

  const verseStrings = [...verseSource.matchAll(
    /([A-Za-z0-9_]+)<localizes>(?:\([^)]*\))?\s*:\s*message\s*=\s*"((?:[^"\\]|\\.)*)"/g,
  )].map((match) => ({ name: match[1], english: match[2] }));
  check(verseStrings.length > 0, "no <localizes> strings found in verse/RapidHub.verse");
  check(
    new Set(verseStrings.map((entry) => entry.name)).size === verseStrings.length,
    "duplicate <localizes> constant name",
  );
  check(
    new Set(verseStrings.map((entry) => entry.english)).size === verseStrings.length,
    "duplicate <localizes> English text",
  );

  const rows = parseCsv(csvText);
  const header = ["surface", "english", "polish", "placeholders", "status"];
  check(rows.length > 0, "docs/localization-pl.csv is empty");
  check(JSON.stringify(rows[0]) === JSON.stringify(header), "CSV header changed");
  const data = rows.slice(1);
  check(data.length === 43, `expected 43 data rows, found ${data.length}`);

  const surfaces = new Set();
  const ready = [];
  const keep = [];
  for (const row of data) {
    if (!Array.isArray(row) || row.length !== 5) {
      failures.push("a CSV row does not have 5 fields");
      continue;
    }
    const [surface, english, polish, placeholders, status] = row;
    check(Boolean(surface), "a CSV row has no surface key");
    check(!surfaces.has(surface), `duplicate CSV surface key: ${surface}`);
    surfaces.add(surface);
    check(["ready", "keep"].includes(status), `${surface}: unknown status ${status}`);
    check(sorted(tokens(english)) === sorted(tokens(polish)), `${surface}: English and Polish placeholders differ`);
    check(sorted(tokens(english)) === sorted(tokens(placeholders)), `${surface}: placeholders column differs from the text`);
    if (status === "ready") {
      check(polish.trim() !== "", `${surface}: empty Polish text`);
      ready.push({ surface, english, polish });
    } else if (status === "keep") {
      check(polish === english, `${surface}: a keep row must not translate`);
      keep.push({ surface, english, polish });
    }
  }
  check(ready.length === 38, `expected 38 ready rows, found ${ready.length}`);
  check(keep.length === 5, `expected 5 keep rows, found ${keep.length}`);

  const byEnglish = new Map(ready.map((entry) => [entry.english, entry]));
  for (const verse of verseStrings) {
    const row = byEnglish.get(verse.english);
    check(Boolean(row), `Verse ${verse.name} has no ready CSV row`);
    if (!row) continue;
    check(
      sorted(tokens(verse.english)) === sorted(tokens(row.polish)),
      `Verse ${verse.name}: Polish placeholders differ`,
    );
    byEnglish.delete(verse.english);
  }
  for (const entry of byEnglish.values()) {
    failures.push(`CSV surface ${entry.surface} has no <localizes> string`);
  }

  for (const entry of ready) {
    check(docText.includes(entry.english), `docs/localization.md is missing the English text for ${entry.surface}`);
    check(docText.includes(entry.polish), `docs/localization.md is missing the Polish text for ${entry.surface}`);
  }
  check(/43 data\s+rows/i.test(docText), "docs/localization.md does not say 43 data rows");
  check(/38 localizable strings/i.test(docText), "docs/localization.md does not say 38 localizable strings");

  return { failures, verseStrings, ready, keep };
}

function toCsv(rows) {
  const escape = (value) => {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return `${rows.map((row) => row.map(escape).join(",")).join("\n")}\n`;
}

function must(condition, message) {
  if (!condition) throw new Error(message);
}

function report(result, { quiet = false } = {}) {
  if (!result.failures.length) {
    console.log(
      `PASS localization-check: ${result.verseStrings.length} Verse strings, ${result.ready.length} ready rows, ${result.keep.length} keep rows, placeholders and docs match`,
    );
    return 0;
  }
  if (!quiet) {
    console.error(`FAIL localization-check (${result.failures.length})`);
    for (const message of result.failures) console.error(` - ${message}`);
  }
  return 1;
}

function selfTest() {
  const verseSource = read("verse/RapidHub.verse");
  const csvText = read("docs/localization-pl.csv");
  const docText = read("docs/localization.md");

  const base = evaluate({ verseSource, csvText, docText });
  must(
    base.failures.length === 0,
    `the real copy must pass before the mutation, got: ${base.failures.join("; ")}`,
  );
  console.log(`PASS baseline copy passes (${base.verseStrings.length} Verse strings, ${base.ready.length} ready rows)`);

  const rows = parseCsv(csvText);
  const statusCol = rows[0]?.indexOf("status") ?? -1;
  must(statusCol >= 0, "fixture CSV has no status column");

  // 1. A <localizes> string with no ready row in the CSV.
  const readyRow = rows.findIndex((row, index) => index > 0 && row[statusCol] === "ready");
  must(readyRow > 0, "fixture CSV has no ready row");
  const dropped = rows.filter((_, index) => index !== readyRow);
  const missing = evaluate({ verseSource, csvText: toCsv(dropped), docText });
  must(
    missing.failures.some((message) => /^Verse \S+ has no ready CSV row$/.test(message)),
    `a dropped ready row must fail as a missing Verse row, got: ${missing.failures.join("; ") || "no failures"}`,
  );
  must(report(missing, { quiet: true }) === 1, "a missing Verse row must return exit code 1");
  console.log("PASS missing Verse row -> FAIL");

  // 2. A Polish placeholder that does not match the English text.
  const polishCol = rows[0]?.indexOf("polish") ?? -1;
  must(polishCol >= 0, "fixture CSV has no polish column");
  let tokenRow = -1;
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i][statusCol] === "ready" && tokens(rows[i][polishCol]).length) {
      tokenRow = i;
      break;
    }
  }
  must(tokenRow > 0, "fixture CSV has no ready row with a placeholder");
  const changed = rows.map((row) => [...row]);
  const [firstToken] = tokens(changed[tokenRow][polishCol]);
  changed[tokenRow][polishCol] = changed[tokenRow][polishCol].replace(firstToken, "{mismatch}");
  const mismatch = evaluate({ verseSource, csvText: toCsv(changed), docText });
  must(
    mismatch.failures.some(
      (message) => message.startsWith(`${changed[tokenRow][0]}:`) && message.includes("placeholders differ"),
    ),
    `a changed Polish placeholder must fail, got: ${mismatch.failures.join("; ") || "no failures"}`,
  );
  must(report(mismatch, { quiet: true }) === 1, "a placeholder mismatch must return exit code 1");
  console.log(`PASS placeholder mismatch in ${changed[tokenRow][0]} -> FAIL`);

  console.log("self-test result: PASS");
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--self-test") {
    if (args.length > 1) {
      console.error("usage: bun tools/localization-check.js [--self-test]");
      return 2;
    }
    try {
      selfTest();
      return 0;
    } catch (error) {
      console.error(`self-test result: FAIL - ${error.message}`);
      return 1;
    }
  }
  if (args.length) {
    console.error("usage: bun tools/localization-check.js [--self-test]");
    return 2;
  }
  const result = evaluate({
    verseSource: read("verse/RapidHub.verse"),
    csvText: read("docs/localization-pl.csv"),
    docText: read("docs/localization.md"),
  });
  return report(result);
}

if (import.meta.main) process.exit(main());
