import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

process.env.AUTH_USERNAME = 'testadmin';
process.env.AUTH_PASSWORD = 'test-password-123';
process.env.AUTH_SECRET = 'test-secret-that-is-at-least-32-characters-long';
process.env.MIPAIAI_CONFIG_DIR = mkdtempSync(join(tmpdir(), 'migpt-hardening-'));

const { createApp } = await import('../apps/web/dist/index.js');
const { assertSafeUpstreamUrl, sanitizeSecretText } = await import('../apps/web/dist/sanitize.js');

async function startServer() {
  let statuses = [];
  let restarted = [];
  const app = createApp({
    runtimeController: {
      start: async (config) => {
        statuses = config.speakers
          .filter((speaker) => speaker.enabled)
          .map((speaker) => ({
            id: speaker.id,
            name: speaker.name,
            enabled: true,
            state: 'running',
            model: speaker.model,
            thinkingLevel: speaker.thinkingLevel,
            voiceControl: speaker.voiceControl,
          }));
      },
      restartSpeaker: async (speakerId) => {
        restarted.push(speakerId);
      },
      stop: async () => {
        statuses = statuses.map((status) => ({ ...status, state: 'stopped' }));
      },
      getStatuses: () => statuses,
    },
  });
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}`, restarted };
}

test('sanitizes API keys, bearer tokens, JSON secrets, and credential URLs', () => {
  const sample = [
    'Bearer secret-token-value',
    'https://' + 'demo' + ':' + 'pw' + '@proxy.example.com/v1',
    '{"password":"my-password","apiKey":"example-val"}',
    'token=abc123&pass=' + 'V1:' + 'A'.repeat(24),
  ].join(' | ');
  const cleaned = sanitizeSecretText(sample);
  assert.doesNotMatch(cleaned, /secret-token-value|demo:pw|my-password|abc123|AAAAAAAA/);
  assert.match(cleaned, /Bearer \[REDACTED\]/);
  assert.match(cleaned, /token=\[REDACTED\]/);
  assert.match(cleaned, /\[REDACTED_PASSTOKEN\]/);
});

test('blocks cloud metadata endpoints unconditionally', () => {
  assert.throws(
    () => assertSafeUpstreamUrl('http://169.254.169.254/latest/meta-data'),
    /云元数据/,
  );
  assert.throws(
    () => assertSafeUpstreamUrl('http://metadata.google.internal/computeMetadata/v1'),
    /云元数据/,
  );
  assert.throws(
    () => assertSafeUpstreamUrl('http://100.100.100.200/latest/meta-data'),
    /云元数据/,
  );
  assert.equal(assertSafeUpstreamUrl('https://api.openai.com/v1').hostname, 'api.openai.com');
});

test('exposes /healthz, supports test-ai, single-speaker restart, log clear, and COOP/CORP headers', async (t) => {
  const upstream = createServer((req, res) => {
    if (req.url !== '/v1/models') {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ data: [{ id: 'gpt-4o-mini' }, { id: 'deepseek-chat' }] }));
  });
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  t.after(() => upstream.close());

  const { server, baseUrl, restarted } = await startServer();
  t.after(() => server.close());

  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.equal(health.headers.get('cross-origin-resource-policy'), 'same-origin');
  const healthBody = await health.json();
  assert.equal(healthBody.ok, true);
  assert.ok(typeof healthBody.version === 'string' && healthBody.version.length > 0);

  const login = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ username: 'testadmin', password: 'test-password-123' }),
  });
  const cookie = login.headers.getSetCookie().map((value) => value.split(';', 1)[0]).join('; ');

  const testAi = await fetch(`${baseUrl}/api/test-ai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
    body: JSON.stringify({
      baseURL: `http://127.0.0.1:${upstream.address().port}/v1`,
      apiKey: 'temporary-test-key',
    }),
  });
  assert.equal(testAi.status, 200);
  const testAiBody = await testAi.json();
  assert.equal(testAiBody.ok, true);
  assert.equal(testAiBody.modelCount, 2);
  assert.ok(testAiBody.latencyMs >= 1);

  const blockedMetadata = await fetch(`${baseUrl}/api/test-ai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
    body: JSON.stringify({
      baseURL: 'http://169.254.169.254/v1',
      apiKey: 'temporary-test-key',
    }),
  });
  assert.equal(blockedMetadata.status, 502);

  await fetch(`${baseUrl}/api/config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: baseUrl },
    body: JSON.stringify({
      provider: 'openai',
      openai: { model: 'gpt-4o-mini', baseURL: 'https://api.openai.com/v1', apiKey: 'test-key' },
      prompt: { system: 'test' },
      callAIKeywords: ['请'],
      models: ['gpt-4o-mini'],
      speakers: [
        { id: 'living-room', name: '客厅音箱', enabled: true, userId: '10001', password: 'pw', passToken: '', did: 'LX04', model: 'gpt-4o-mini', thinkingLevel: 'default', voiceControl: true },
      ],
    }),
  });

  const restart = await fetch(`${baseUrl}/api/speakers/living-room/restart`, {
    method: 'POST',
    headers: { Cookie: cookie, Origin: baseUrl },
  });
  assert.equal(restart.status, 202);
  assert.deepEqual(restarted, ['living-room']);

  const clear = await fetch(`${baseUrl}/api/logs`, {
    method: 'DELETE',
    headers: { Cookie: cookie, Origin: baseUrl },
  });
  assert.equal(clear.status, 200);
  const afterClear = await (await fetch(`${baseUrl}/api/logs`, { headers: { Cookie: cookie } })).json();
  assert.equal(afterClear.logs.length, 0);
});
