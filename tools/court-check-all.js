#!/usr/bin/env bun
// Run the live bounds checks: the theme sets for courts 02-10, then every
// detail prop in courts 01-10. The UEFN editor must be open with MCP at
// 127.0.0.1:8000.
const courts = [
  ['01', 'RH_Court_01_(Landmark|Cover|Signature|Accent)'],
  ['02', 'RH_Court_02_(Block|Dumpster|Trash|Bench|AC|Antenna|Sign_|Window|Cover|Signature|Accent)'],
  ['03', 'RH_Court_03_(Container|Barrel|Crate|Cover|Signature|Accent)'],
  ['04', 'RH_Court_04_(Pond|Snow|Pine|Cover|Signature|Accent)'],
  ['05', 'RH_Court_05_(Ruin|Skeleton|DeadTree|Sand|Tumbleweed|Cover|Signature|Accent)'],
  ['06', 'RH_Court_06_(Jungle_|Cover|Signature|Accent)'],
  ['07', 'RH_Court_07_(Bunker_|Cover|Signature|Accent)'],
  ['08', 'RH_Court_08_(Foundry|Cover|Signature|Accent)'],
  ['09', 'RH_Court_09_(Roof_|Cover|Signature|Accent)'],
  ['10', 'RH_Court_10_(Pit|Cover|Signature|Accent)'],
];

let failed = 0;
async function run(args) {
  const proc = Bun.spawn(['bun', ...args], {
    cwd: process.cwd(),
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [out, err, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (out) process.stdout.write(out);
  if (err) process.stderr.write(err);
  return code;
}

for (const [court, pattern] of courts) {
  console.log(`\n=== court ${court} ===`);
  const code = await run(['tools/court-check.js', court, pattern]);
  if (code !== 0) {
    failed += 1;
    console.error(`court ${court}: FAIL (exit ${code})`);
  }
}

console.log('\n=== detail props, courts 01-10 ===');
const detailCode = await run(['tools/detail-bounds.js']);
if (detailCode !== 0) {
  failed += 1;
  console.error(`detail props: FAIL (exit ${detailCode})`);
}

if (failed) {
  console.error(`\n${failed} live bound check(s) failed.`);
  process.exit(1);
}
console.log('\nPASS: all 10 theme/cover sets (01-10) and all detail props in courts 01-10 passed the live bounds check.');
