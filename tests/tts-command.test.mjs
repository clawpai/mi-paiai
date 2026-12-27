import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadConfig, publicConfig, saveConfig } from '../apps/web/dist/config.js';
import { SpeakerManager } from '../apps/web/dist/speaker-manager.js';
import { TTS_COMMAND_PRESETS, matchTtsCommandPreset } from '../apps/web/dist/tts-presets.js';

process.env.MIPAIAI_WORKER_TEST_MODE = '1';

function temporaryConfigPath() {
  const directory = mkdtempSync(join(tmpdir(), 'migpt-tts-cmd-'));
  return join(directory, 'default.yaml');
}

function baseConfig(overrides = {}) {
  return {
    provider: 'openai',
    openai: {
      model: 'gpt-4o-mini',
      baseURL: 'https://api.openai.com/v1',
      apiKey: 'api-key',
    },
    prompt: { system: 'test prompt' },
    callAIKeywords: ['请'],
    models: ['gpt-4o-mini'],
    speakers: [
      {
        id: 'living-room',
        name: '客厅音箱 (L05C)',
        enabled: true,
        userId: '10001',
        password: 'p1',
        passToken: '',
        did: 'L05C',
        model: 'gpt-4o-mini',
        thinkingLevel: 'default',
        voiceControl: true,
        ttsCommand: [5, 3],
      },
      {
        id: 'study-room',
        name: '书房音箱 (LX06)',
        enabled: true,
        userId: '20002',
        password: 'p2',
        passToken: '',
        did: 'LX06',
        model: 'gpt-4o-mini',
        thinkingLevel: 'default',
        voiceControl: true,
      },
    ],
    ttsCommand: [5, 1],
    ...overrides,
  };
}

test('ships verified XiaoAi model presets including L05C [5, 3], LX06 [5, 1], and OH2P [7, 3]', () => {
  assert.equal(matchTtsCommandPreset([5, 3]), '5-3');
  assert.equal(matchTtsCommandPreset([5, 1]), '5-1');
  assert.equal(matchTtsCommandPreset([7, 3]), '7-3');
  assert.equal(matchTtsCommandPreset([3, 1]), '3-1');
  assert.equal(matchTtsCommandPreset([9, 4]), 'custom');
  assert.equal(matchTtsCommandPreset(undefined), '');
  const l05c = TTS_COMMAND_PRESETS.find((preset) => preset.models.includes('L05C'));
  assert.deepEqual(l05c?.command, [5, 3]);
});

test('persists global and per-speaker ttsCommand without overwriting custom YAML values', () => {
  const path = temporaryConfigPath();
  saveConfig(path, baseConfig({ ttsCommand: [7, 3] }));
  const loaded = loadConfig(path);
  assert.deepEqual(loaded.ttsCommand, [7, 3]);
  assert.deepEqual(loaded.speakers[0].ttsCommand, [5, 3]);
  assert.equal(loaded.speakers[1].ttsCommand, undefined);

  const pub = publicConfig(loaded);
  assert.deepEqual(pub.config.ttsCommand, [7, 3]);
  assert.deepEqual(pub.config.speakers[0].ttsCommand, [5, 3]);
  assert.equal(pub.config.speakers[1].ttsCommand, undefined);

  assert.throws(
    () => saveConfig(path, baseConfig({
      speakers: [{ ...baseConfig().speakers[0], ttsCommand: [5] }],
    })),
    /ttsCommand must contain exactly two numbers/,
  );
  assert.throws(
    () => saveConfig(path, baseConfig({
      speakers: [{ ...baseConfig().speakers[0], ttsCommand: [-1, 3] }],
    })),
    /ttsCommand values must be integers/,
  );
});

test('SpeakerManager passes per-speaker ttsCommand override and falls back to global ttsCommand', async (t) => {
  const events = [];
  const manager = new SpeakerManager({
    ttsSecretPath: '/test-tts-path',
    onEvent: (event) => events.push(event),
  });
  t.after(async () => { await manager.stop(); });
  await manager.start(baseConfig());
  const deadline = Date.now() + 5000;
  const ready = () =>
    events.filter((e) => e.type === 'log' && e.content?.startsWith('TEST_TTS_CMD=')).length === 2;
  while (Date.now() < deadline && !ready()) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  const bySpeaker = Object.fromEntries(
    events
      .filter((e) => e.type === 'log' && e.content?.startsWith('TEST_TTS_CMD='))
      .map((e) => [e.speakerId, e.content.replace('TEST_TTS_CMD=', '')]),
  );
  assert.equal(bySpeaker['living-room'], '5,3');
  assert.equal(bySpeaker['study-room'], '5,1');
});
