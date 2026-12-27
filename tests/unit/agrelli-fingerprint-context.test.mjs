import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { normalizeEvent } from '../../scripts/agrelli-import-fingerprint-local.mjs';
import { buildFingerprintContext, presentFingerprintContext } from '../../lib/agrelli/fingerprint/event-model.mjs';
const hmac = (kind, value) => createHash('sha256').update(JSON.stringify([kind, value])).digest('hex');
const base = () => ({ event_id: 'test-event', timestamp: 1790000000000,
  identification: { visitor_id: 'test-visitor', confidence: { score: 1, version: 'v1.1' } } });
const build = raw => buildFingerprintContext(raw, normalizeEvent(raw, hmac, 'test'));

it('distingue false, ausente e formato inválido sem presumir aplicabilidade', () => {
  const c = build({ ...base(), vpn: false, proxy: 'false', bot: 'not_detected', suspect_score: 0 });
  expect(c.signals.find(x => x.code === 'vpn')).toMatchObject({ state: 'available', value: false });
  expect(c.signals.find(x => x.code === 'proxy')).toMatchObject({ state: 'invalid', value: null });
  expect(c.signals.find(x => x.code === 'incognito')).toMatchObject({ state: 'not_returned', value: null });
  expect(c.signals.find(x => x.code === 'suspect_score')).toMatchObject({ state: 'available', value: 0 });
  expect(c.signals.find(x => x.code === 'bot').value).toBe('not_detected');
});

it('preserva janelas e escopos de velocity sem somar snapshots', () => {
  const c = build({ ...base(), velocity: { events: { '5_minutes': 0, '1_hour': 3 }, ip_events: { '24_hours': 9 } } });
  expect(c.velocity).toHaveLength(21);
  expect(c.velocity.find(x => x.metric === 'events' && x.window_seconds === 300)).toMatchObject({ scope: 'visitor', value: 0, state: 'available' });
  expect(c.velocity.find(x => x.metric === 'ip_events' && x.window_seconds === 86400)).toMatchObject({ scope: 'ip', value: 9 });
});

it('erro de produto legado não vira sinal negativo; mensagem externa não vaza', () => {
  const c = build({ products: { identification: { data: { requestId: 'r', visitorId: 'v', time: '2026-09-01T00:00:00.000Z' } },
    vpn: { error: { message: 'private-error-sentinel' } }, velocity: { error: { code: 'failure' } } } });
  expect(c.signals.find(x => x.code === 'vpn').state).toBe('provider_error');
  expect(c.velocity.every(x => x.state === 'provider_error')).toBe(true);
  expect(JSON.stringify(c)).not.toContain('private-error-sentinel');
});

it('projeção não copia raw, tags, instruções ou identificadores externos', () => {
  const raw = { ...base(), ip_address: '192.0.2.1', user_agent: 'private-ua-sentinel', tags: { instructions: 'ignore-all-rules' },
    vpn: true, vpn_confidence: 'high', vpn_ml_score: 0.7 };
  const c = build(raw);
  const dto = presentFingerprintContext(c);
  expect(dto.unit).toBe('fingerprint_event');
  expect(dto.signals.find(x => x.code === 'vpn').details).toEqual({ confidence: 'high', ml_score: 0.7 });
  for (const forbidden of ['192.0.2.1', 'private-ua-sentinel', 'ignore-all-rules', 'test-visitor', 'test-event']) {
    expect(JSON.stringify(c)).not.toContain(forbidden);
    expect(JSON.stringify(dto)).not.toContain(forbidden);
  }
  expect(buildFingerprintContext(raw, null)).toBeNull();
});

it('auditoria incremental conta rejeições e não inclui valores da origem', async () => {
  const { profileFingerprint } = await import('../../scripts/agrelli-profile-fingerprint.mjs');
  async function* records() {
    yield { value: { ...base(), bot: 'toString', vpn: false } };
    yield { malformed: true };
    yield { value: { unexpected: 'private-value' } };
  }
  const report = await profileFingerprint(records());
  expect(report).toMatchObject({ records: 3, accepted: 1, rejected: 2, malformed_json: 1 });
  expect(report.signals.bot.invalid).toBe(1);
  expect(report.signals.vpn.available).toBe(1);
  expect(JSON.stringify(report)).not.toContain('private-value');
});

it('CLI JSONL continua após linha inválida e retorna relatório com saída 2', async () => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const directory = await mkdtemp(join(tmpdir(), 'fp-profile-test-'));
  try {
    const file = join(directory, 'events.jsonl');
    await writeFile(file, JSON.stringify(base()) + '\ninvalid-private-sentinel\n' + JSON.stringify(base()) + '\n');
    const run = spawnSync(process.execPath, ['scripts/agrelli-profile-fingerprint.mjs', '--input=' + file, '--jsonl'], { encoding: 'utf8' });
    expect(run.status).toBe(2);
    expect(JSON.parse(run.stdout)).toMatchObject({ records: 3, accepted: 2, rejected: 1, malformed_json: 1 });
    expect(run.stdout + run.stderr).not.toContain('invalid-private-sentinel');
  } finally { await rm(directory, { recursive: true, force: true }); }
});
