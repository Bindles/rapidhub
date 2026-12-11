#!/usr/bin/env bun
// Read the live UEFN project's performance evidence and print one report.
// Usage: bun tools/perf-report.js
// Reads the publish memory result, the Spatial Profiler sessions and the
// project size. Exits 1 when the editor cannot be reached.

const BASE = process.env.UEFN_MCP || 'http://127.0.0.1:8000/mcp';
const MIB = 1024 * 1024;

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
let id = 1;
const rpc = (method, params) => post({ jsonrpc: '2.0', id: id++, method, params });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function tool(toolset, name, args) {
  for (let i = 0; i < 20; i++) {
    const res = await rpc('tools/call', { name: 'call_tool', arguments: { tool_name: name, toolset_name: toolset, arguments: args } });
    const text = res.result?.content?.find?.((c) => c.type === 'text')?.text ?? JSON.stringify(res);
    if (text.includes('slow task')) { await sleep(6000); continue; }
    return JSON.parse(text);
  }
  throw new Error(`${name}: editor stayed busy`);
}

await rpc('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'perf-report', version: '1' } });
await post({ jsonrpc: '2.0', method: 'notifications/initialized' });

// 1. Publish memory.
const results = await tool('ValkyrieFortniteToolset.MemoryCalculationToolset', 'ListResults', {});
const latest = (results.returnValue ?? [])[0];
console.log('## Publish memory');
if (!latest) {
  console.log('No completed memory calculation. Run Memory Calculation in UEFN.');
} else {
  const mib = latest.peakBytes / MIB;
  const limit = latest.thresholdBytes / MIB;
  console.log(`Result ${latest.resultId}, ${latest.resultTime}: ${mib.toFixed(1)} MiB of ${limit.toFixed(0)} MiB (${(100 * latest.peakBytes / latest.thresholdBytes).toFixed(1)}%), ${latest.bWithinBudget ? 'within budget' : 'OVER BUDGET'}`);
  for (const w of latest.worlds ?? []) {
    console.log(`  ${w.name}: peak ${(w.peakBytes / MIB).toFixed(1)} MiB, always loaded ${(w.alwaysLoadedBytes / MIB).toFixed(1)} MiB, ${w.numSamples} sample(s)`);
  }
}

// 2. Frame time and GPU time from every Spatial Profiler source with data.
console.log('\n## Runtime samples (Spatial Profiler)');
const sources = await tool('SpatialProfilerToolset.ProfilerToolset', 'ListSources', {});
const wanted = new Set(['Frame Time', 'GPU Time', 'Memory Usage']);
let printed = 0;
for (const src of sources.returnValue ?? []) {
  const metrics = await tool('SpatialProfilerToolset.ProfilerToolset', 'ListMetrics', { source: src.handle });
  const rows = [];
  for (const m of metrics.returnValue ?? []) {
    if (!wanted.has(m.label) || !m.bHasData) continue;
    const stats = await tool('SpatialProfilerToolset.ProfilerToolset', 'GetMetricStats', { source: src.handle, metric: m.metric });
    const s = stats.returnValue?.stats;
    if (!s) continue;
    rows.push({ m, s });
  }
  if (!rows.length) continue;
  printed++;
  const h = src.handle ?? {};
  const id = `${h.sessionIndex}.${h.sourceIndex}.${h.serialNumber}`;
  const bounds = src.bHasSampledBounds
    ? ` bounds ${[src.sampledBoundsMin, src.sampledBoundsMax]
      .map((p) => `${Math.round(p.x)},${Math.round(p.y)},${Math.round(p.z)}`).join(' .. ')},
      ${src.numLocationSamples} sample(s), ${src.locationCellSize} uu cell`
    : '';
  console.log(`${src.label} ${id} (${src.state}, ${src.bIsAlive ? 'alive' : 'dead'})${bounds}:`);
  for (const { m, s } of rows) {
    if (m.label === 'Memory Usage') {
      console.log(`  Memory median ${(s.medianValue / 1024 / 1024 / 1024).toFixed(2)} GiB of ${(m.thresholdValue / 1024 / 1024 / 1024).toFixed(2)} GiB, ${s.numValues} samples`);
    } else {
      const ms = (n) => (n / 1000).toFixed(2);
      console.log(`  ${m.label} median ${ms(s.medianValue)} ms, mean ${ms(s.meanValue)} ms, max ${ms(s.maxValue)} ms, ${s.numValuesOutsideThreshold} of ${s.numValues} over ${ms(m.thresholdValue)} ms`);
    }
  }
}
if (!printed) console.log('No source has frame data. Run a play-in session with the Spatial Profiler.');

// 3. Project size.
const size = await tool('ValkyrieEditor.ValkyrieProjectSize', 'FetchProjectSizeStats', {});
const limits = await tool('ValkyrieEditor.ValkyrieProjectSize', 'FetchProjectLimits', {});
console.log('\n## Project size');
for (const mod of size.returnValue?.moduleSizes ?? []) {
  const cooked = mod.cookedSize ?? {};
  console.log(`  ${mod.moduleName}: upload ${(mod.uploadSizeBytes / MIB).toFixed(2)} MiB, download ${(mod.downloadSizeBytes / MIB).toFixed(2)} MiB, cooked upload ${(cooked.uploadSizeBytes / MIB).toFixed(2)} MiB`);
}
if (limits.returnValue) {
  const l = limits.returnValue;
  console.log(`  limits: memory ${(l.publishingMemorySize / MIB).toFixed(0)} MiB, download ${(l.publishingDownloadSize / MIB).toFixed(0)} MiB, upload ${(l.projectUploadSize / 1024 / MIB).toFixed(1)} GiB`);
}
