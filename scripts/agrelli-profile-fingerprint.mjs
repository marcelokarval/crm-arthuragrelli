#!/usr/bin/env node
/** Auditoria offline: JSON pequeno ou JSONL incremental. Sem banco, env ou API. */
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { createHmac, randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { normalizeEvent } from './agrelli-import-fingerprint-local.mjs';
import { buildFingerprintContext } from '../lib/agrelli/fingerprint/event-model.mjs';

export async function profileFingerprint(events) {
  const secret = randomBytes(32);
  const hmac = (kind, value) => createHmac('sha256', secret).update(JSON.stringify([kind, value])).digest('hex');
  const report = { contract: 'fingerprint.profile.v1', mode: 'offline_read_only',
    records: 0, accepted: 0, rejected: 0, malformed_json: 0,
    formats: { legacy: 0, v4: 0 }, fields: {}, signals: {},
    limitations: ['counts_input_records_not_unique_events', 'no_database_or_runtime_proof', 'no_raw_values_in_report'] };
  for await (const record of events) {
    report.records++;
    if (record.malformed === true) { report.malformed_json++; report.rejected++; continue; }
    const raw = record.value;
    const n = normalizeEvent(raw, hmac, 'offline-profile');
    if (!n) { report.rejected++; continue; }
    report.accepted++;
    const context = buildFingerprintContext(raw, n);
    report.formats[context.api_format]++;
    for (const [name, present] of Object.entries({ confidence_version: n.confidence_version != null,
      first_seen: n.first_seen_at != null, replayed: n.replayed != null, sdk_version: n.sdk_version != null,
      page_path: n.page_path != null, asn_type: n.network.asn_type != null,
      page_conflict: n.page_attribution_quality === 'conflict' })) {
      report.fields[name] = (report.fields[name] ?? 0) + Number(present);
    }
    for (const signal of context.signals) {
      report.signals[signal.code] ??= { available: 0, not_returned: 0, provider_error: 0, invalid: 0 };
      report.signals[signal.code][signal.state]++;
    }
  }
  return report;
}

async function* fileEvents(path, jsonl) {
  if (jsonl) {
    const input = createReadStream(path, { encoding: 'utf8' });
    const lines = createInterface({ input, crlfDelay: Infinity });
    try {
      for await (const line of lines) {
        if (!line.trim()) continue;
        try { yield { value: JSON.parse(line) }; }
        catch { yield { malformed: true }; }
      }
    } finally { lines.close(); input.destroy(); }
  } else {
    const body = JSON.parse(await readFile(path, 'utf8'));
    const events = Array.isArray(body) ? body : Array.isArray(body?.events) ? body.events : [body];
    for (const value of events) yield { value };
  }
}

export async function main(args = process.argv.slice(2)) {
  const path = args.find(arg => arg.startsWith('--input='))?.slice(8);
  if (!path || args.some(arg => !arg.startsWith('--input=') && arg !== '--jsonl')) {
    throw new Error('usage: --input=arquivo.json [--jsonl]');
  }
  const report = await profileFingerprint(fileEvents(path, args.includes('--jsonl')));
  process.stdout.write(JSON.stringify(report, null, 4) + '\n');
  if (report.rejected) process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { process.stderr.write('fingerprint_profile_failed\n'); process.exitCode = 1; });
}
