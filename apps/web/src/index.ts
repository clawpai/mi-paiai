import express from 'express';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHmac, timingSafeEqual } from 'node:crypto';
import https from 'node:https';
import { nanoid } from 'nanoid';
import cookieSession from 'cookie-session';
import {
  loadConfig,
  publicConfig,
  saveConfig,
  saveSpeakerSelection,
  type SpeakerConfig,
  type WebConfig,
} from './config.js';
import { SpeakerManager, type SpeakerRuntimeEvent, type SpeakerRuntimeStatus } from './speaker-manager.js';
import { assertSafeUpstreamUrl, readBoundedText, sanitizeSecretText } from './sanitize.js';
import { HTML, LOGIN_HTML, APP_VERSION } from './ui.js';

console.log('Starting mi-paiai...');

const DEFAULT_PORT = 36592;
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const ROOT_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../..');
const CONFIG_DIR = process.env.MIPAIAI_CONFIG_DIR
  ? resolve(process.env.MIPAIAI_CONFIG_DIR)
  : join(ROOT_DIR, 'config');
const CONFIG_PATH = join(CONFIG_DIR, 'default.yaml');

function readEnvironmentSecret(name: string): string {
  const fileValue = process.env[`${name}_FILE`];
  if (fileValue) return readFileSync(fileValue, 'utf8').trim();
  return process.env[name]?.trim() ?? '';
}

function requireEnvironmentSecret(name: string, minimumLength: number): string {
  const value = readEnvironmentSecret(name);
  if (value.length < minimumLength) {
    throw new Error(`${name} must be set and at least ${minimumLength} characters long`);
  }
  return value;
}

const AUTH_USERNAME = requireEnvironmentSecret('AUTH_USERNAME', 3);
const AUTH_PASSWORD = requireEnvironmentSecret('AUTH_PASSWORD', 12);
const AUTH_SECRET = requireEnvironmentSecret('AUTH_SECRET', 32);

function secureEqual(left: string, right: string): boolean {
  const leftDigest = createHmac('sha256', AUTH_SECRET).update(left).digest();
  const rightDigest = createHmac('sha256', AUTH_SECRET).update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

const ttsSecret = nanoid(32);
const ttsSecretPath = '/' + ttsSecret;
const ttsPath = ttsSecretPath + '/tts/tts.mp3';
const ttsSpeakersPath = ttsSecretPath + '/tts/speakers';

const TTS_SPEAKERS = [
  { name: '湾区大叔', gender: '男', speaker: 'zh_male_wanqudashu_moon_bigtts' },
  { name: '呆萌川妹', gender: '女', speaker: 'zh_female_daimengchuanmei_moon_bigtts' },
  { name: '广州德哥', gender: '男', speaker: 'zh_male_guozhoudege_moon_bigtts' },
  { name: '北京小爷', gender: '男', speaker: 'zh_male_beijingxiaoye_moon_bigtts' },
  { name: '少年梓辛', gender: '男', speaker: 'zh_male_shaonianzixin_moon_bigtts' },
  { name: '魅力女友', gender: '女', speaker: 'zh_female_meilinvyou_moon_bigtts' },
  { name: '深夜播客', gender: '男', speaker: 'zh_male_shenyeboke_moon_bigtts' },
  { name: '柔美女友', gender: '女', speaker: 'zh_female_sajiaonvyou_moon_bigtts' },
  { name: '撒娇学妹', gender: '女', speaker: 'zh_female_yuanqinvyou_moon_bigtts' },
  { name: '浩宇小哥', gender: '男', speaker: 'zh_male_haoyuxiaoge_moon_bigtts' },
] as const;

const logs: { id: number; time: string; type: string; content: string; speaker?: string }[] = [];
const MAX_LOGS = 200;
const recentLogSignatures = new Map<string, number>();
let nextLogId = 1;

function logSignature(content: string, speaker?: string): string {
  const normalized = content
    .replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/gu, '')
    .replace(/^音箱[^：:]{0,30}[：:]\s*/u, '')
    .replace(/\s+/gu, ' ')
    .trim()
    .toLowerCase();
  return `${speaker || ''}|${normalized}`;
}

function addLog(type: string, content: string, speaker?: string): void {
  const clean = sanitizeSecretText(content);
  if (!clean.trim()) return;
  const now = Date.now();
  const signature = logSignature(clean, speaker);
  const previous = recentLogSignatures.get(signature);
  // 上游可能在极短时间内从多个钩子重复打印同一句话，避免日志刷屏。
  if (previous !== undefined && now - previous < 2500) return;
  recentLogSignatures.set(signature, now);
  if (recentLogSignatures.size > 200) {
    for (const [key, timestamp] of recentLogSignatures) {
      if (now - timestamp > 60_000) recentLogSignatures.delete(key);
    }
  }
  const time = new Date(now).toLocaleTimeString('zh-CN', { hour12: false });
  logs.push({ id: nextLogId++, time, type, content: clean, speaker });
  if (logs.length > MAX_LOGS) logs.shift();
}

export interface RuntimeController {
  start(config: WebConfig): Promise<void>;
  stop(): Promise<void>;
  restartSpeaker?(speakerId: string, config: WebConfig): Promise<void>;
  getStatuses(): SpeakerRuntimeStatus[];
}

export interface CreateAppOptions {
  configPath?: string;
  runtimeController?: RuntimeController;
}

type ServiceState = 'stopped' | 'starting' | 'running' | 'stopping' | 'error';

function validateSpeaker(speaker: SpeakerConfig): void {
  if (!speaker.userId) throw new Error(`音箱“${speaker.name}”未填写小米 ID`);
  if (!speaker.password && !speaker.passToken) {
    throw new Error(`音箱“${speaker.name}”未填写密码或 passToken`);
  }
  if (!speaker.did) throw new Error(`音箱“${speaker.name}”未填写设备名称`);
}

async function fetchUpstreamModels(config: WebConfig): Promise<string[]> {
  if (!config.openai.apiKey) throw new Error('请先填写或保存 API Key');
  const baseEndpoint = assertSafeUpstreamUrl(config.openai.baseURL, 'API Base URL');
  const url = new URL(baseEndpoint.toString().replace(/\/$/, '') + '/models');
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${config.openai.apiKey}`,
      Accept: 'application/json',
    },
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status >= 300 && response.status < 400) {
    throw new Error(`上游返回重定向 HTTP ${response.status}，请填写最终 API Base URL`);
  }
  if (!response.ok) throw new Error(`上游返回 HTTP ${response.status}`);
  const rawBody = await readBoundedText(response, 2 * 1024 * 1024);
  let body: { data?: unknown } | unknown[];
  try {
    body = JSON.parse(rawBody) as { data?: unknown } | unknown[];
  } catch {
    throw new Error('上游返回的模型列表不是有效 JSON');
  }
  const entries = Array.isArray(body) ? body : Array.isArray(body.data) ? body.data : null;
  if (!entries) throw new Error('上游返回的模型列表格式不支持');
  const models = entries
    .map((entry) => {
      if (typeof entry === 'string') return entry;
      if (entry && typeof entry === 'object' && typeof (entry as { id?: unknown }).id === 'string') {
        return (entry as { id: string }).id;
      }
      return '';
    })
    .map((model) => model.trim())
    .filter((model) => model && model.length <= 200);
  return [...new Set(models)].sort((left, right) => left.localeCompare(right));
}

function inputText(value: unknown, maxLength = 200): string {
  return typeof value === 'string' && value.length <= maxLength ? value : '';
}

function clientError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? sanitizeSecretText(error.message) : '';
  return message && message.length <= 300 ? message : fallback;
}

function createFixedWindowLimiter(limit: number, windowMs: number) {
  const entries = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const current = entries.get(key);
    if (!current || current.resetAt <= now) {
      entries.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    current.count += 1;
    if (current.count > limit) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((current.resetAt - now) / 1000))));
      res.status(429).json({ error: '请求过于频繁，请稍后再试' });
      return;
    }
    if (entries.size >= 1000) {
      for (const [entryKey, entry] of entries) {
        if (entry.resetAt <= now) entries.delete(entryKey);
      }
      if (entries.size >= 1000) entries.delete(entries.keys().next().value as string);
    }
    next();
  };
}

function requestVolcanoTts(config: WebConfig, text: string, speaker: string): Promise<Buffer> {
  const volcano = config.tts && config.tts.provider === 'volcano' ? config.tts.volcano : undefined;
  if (!volcano?.appId || !volcano.accessToken) {
    return Promise.reject(new Error('火山引擎配置不完整'));
  }

  const postData = JSON.stringify({
    app: { appid: volcano.appId, token: volcano.accessToken, cluster: 'volcano_tts' },
    user: { uid: config.speakers.find((item) => item.enabled)?.userId || 'user1' },
    audio: { voice_type: speaker, encoding: 'mp3', rate: 24000 },
    request: { reqid: nanoid(), text, text_type: 'plain', operation: 'query' },
  });

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error: Error | null, audio?: Buffer) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve(audio ?? Buffer.alloc(0));
    };

    const request = https.request(
      {
        hostname: 'openspeech.bytedance.com',
        path: '/api/v1/tts',
        method: 'POST',
        timeout: 20_000,
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer; ' + volcano.accessToken,
          'Content-Length': Buffer.byteLength(postData),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        response.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > 10 * 1024 * 1024) {
            response.destroy();
            finish(new Error('TTS response is too large'));
            return;
          }
          chunks.push(chunk);
        });
        response.on('end', () => {
          if (settled) return;
          if (response.statusCode !== 200) {
            finish(new Error('TTS upstream returned HTTP ' + response.statusCode));
            return;
          }
          try {
            const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
              code?: number;
              data?: unknown;
              message?: unknown;
            };
            if (typeof payload.data === 'string') {
              finish(null, Buffer.from(payload.data, 'base64'));
              return;
            }
            const message = typeof payload.message === 'string' ? payload.message : 'TTS 请求失败';
            finish(new Error(message));
          } catch {
            finish(new Error('TTS response is invalid JSON'));
          }
        });
        response.on('error', (error) => finish(error));
      },
    );

    request.on('timeout', () => request.destroy(new Error('TTS request timed out')));
    request.on('error', (error) => finish(error));
    request.write(postData);
    request.end();
  });
}

export interface ManagedExpressApp extends express.Express {
  shutdownRuntime?: () => Promise<void>;
}

export function createApp(options: CreateAppOptions = {}): ManagedExpressApp {
  const configPath = options.configPath ?? CONFIG_PATH;
  const app: ManagedExpressApp = express();
  let state: ServiceState = 'stopped';
  let lastError = '';
  let configLoaded = false;
  let cachedConfig: WebConfig;
  let lifecycleQueue: Promise<unknown> = Promise.resolve();
  const speakerStatuses = new Map<string, SpeakerRuntimeStatus>();

  const withLifecycleLock = <T>(task: () => Promise<T>): Promise<T> => {
    const run = lifecycleQueue.then(task, task);
    lifecycleQueue = run.then(() => undefined, () => undefined);
    return run;
  };

  const loadWebConfig = (): WebConfig => {
    if (!configLoaded) {
      cachedConfig = loadConfig(configPath);
      configLoaded = true;
    }
    return cachedConfig;
  };
  const setWebConfig = (config: WebConfig): void => {
    cachedConfig = config;
    configLoaded = true;
  };
  const refreshState = (): void => {
    const statuses = [...speakerStatuses.values()];
    const runningCount = statuses.filter((item) => item.state === 'running').length;
    const startingCount = statuses.filter((item) => item.state === 'starting').length;
    const errorCount = statuses.filter((item) => item.state === 'error').length;
    state = runningCount > 0
      ? 'running'
      : startingCount > 0
        ? 'starting'
        : errorCount > 0
          ? 'error'
          : 'stopped';
    lastError = statuses.find((item) => item.error)?.error || '';
  };
  const refreshStatuses = (): void => {
    speakerStatuses.clear();
    for (const status of runtimeController.getStatuses()) {
      speakerStatuses.set(status.id, { ...status });
    }
    refreshState();
  };
  const handleRuntimeEvent = (event: SpeakerRuntimeEvent): void => {
    if (event.type === 'log') {
      if (event.content) {
        let speakerName: string | undefined;
        try {
          speakerName = loadWebConfig().speakers.find((item) => item.id === event.speakerId)?.name;
        } catch {
          speakerName = undefined;
        }
        addLog(event.logType || 'system', event.content, speakerName);
      }
      return;
    }
    if (event.type === 'selection') {
      try {
        const saved = saveSpeakerSelection(configPath, event.speakerId, {
          model: event.model,
          thinkingLevel: event.thinkingLevel,
        });
        setWebConfig(saved);
      } catch (error) {
        console.error('Failed to persist speaker selection:', error);
      }
    }
    refreshStatuses();
  };
  const runtimeController: RuntimeController =
    options.runtimeController || new SpeakerManager({ onEvent: handleRuntimeEvent, ttsSecretPath });

  app.shutdownRuntime = async () => {
    await withLifecycleLock(async () => {
      await runtimeController.stop();
      refreshStatuses();
      state = 'stopped';
    });
  };

  app.disable('x-powered-by');
  app.set('trust proxy', false);
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('Referrer-Policy', 'no-referrer');
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.set('Cross-Origin-Opener-Policy', 'same-origin');
    if (!req.path.startsWith(ttsSecretPath + '/')) {
      res.set('Cross-Origin-Resource-Policy', 'same-origin');
    }
    if (process.env.COOKIE_SECURE === 'true') {
      res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    );
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '32kb', strict: true }));
  app.use(
    cookieSession({
      name: 'session',
      keys: [AUTH_SECRET],
      maxAge: SESSION_MAX_AGE_MS,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
    }),
  );
  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      next();
      return;
    }
    const fetchSite = req.get('sec-fetch-site');
    if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
      res.status(403).json({ error: '跨站请求被拒绝' });
      return;
    }
    const origin = req.get('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== req.get('host')) {
          res.status(403).json({ error: '跨站请求被拒绝' });
          return;
        }
      } catch {
        res.status(403).json({ error: '跨站请求被拒绝' });
        return;
      }
    }
    next();
  });

  app.get('/healthz', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ ok: true, version: APP_VERSION, state });
  });

  const failedLogins = new Map<string, { count: number; resetAt: number }>();
  const activeSessions = new Map<string, number>();

  const hasValidSession = (req: express.Request): boolean => {
    const sessionId = req.session?.sessionId;
    if (req.session?.authenticated !== true || typeof sessionId !== 'string') return false;
    const expiresAt = activeSessions.get(sessionId);
    if (expiresAt === undefined) return false;
    if (expiresAt <= Date.now()) {
      activeSessions.delete(sessionId);
      return false;
    }
    return true;
  };

  app.post('/api/login', (req, res) => {
    const key = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const failures = failedLogins.get(key);
    if (failures && failures.resetAt > now && failures.count >= 5) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((failures.resetAt - now) / 1000))));
      res.status(429).json({ success: false, error: '登录失败次数过多，请稍后再试' });
      return;
    }

    const username = inputText(req.body?.username);
    const password = inputText(req.body?.password, 4096);
    const usernameValid = secureEqual(username, AUTH_USERNAME);
    const passwordValid = secureEqual(password, AUTH_PASSWORD);
    if (!usernameValid || !passwordValid) {
      if (!failures || failures.resetAt <= now) {
        if (failedLogins.size >= 1000) {
          for (const [entryKey, entry] of failedLogins) {
            if (entry.resetAt <= now) failedLogins.delete(entryKey);
          }
          if (failedLogins.size >= 1000) failedLogins.delete(failedLogins.keys().next().value as string);
        }
        failedLogins.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
      } else {
        failures.count += 1;
      }
      res.status(401).json({ success: false, error: '用户名或密码错误' });
      return;
    }

    failedLogins.delete(key);
    for (const [sid, expiresAt] of activeSessions) {
      if (expiresAt <= now) activeSessions.delete(sid);
    }
    if (activeSessions.size >= 100) activeSessions.delete(activeSessions.keys().next().value as string);
    const sessionId = nanoid(32);
    activeSessions.set(sessionId, now + SESSION_MAX_AGE_MS);
    req.session = { authenticated: true, sessionId };
    res.json({ success: true });
  });

  app.use('/api', (req, res, next) => {
    if (hasValidSession(req)) {
      next();
      return;
    }
    res.status(401).json({ error: '未登录' });
  });

  app.get('/api/status', (_req, res) => {
    refreshStatuses();
    const speakers = [...speakerStatuses.values()];
    const primary = speakers[0];
    res.json({
      running: speakers.some((speaker) => speaker.state === 'running'),
      state,
      error: lastError || undefined,
      speakers,
      model: primary?.model || '',
      thinkingLevel: primary?.thinkingLevel || 'default',
      voiceControl: primary?.voiceControl ?? true,
    });
  });

  app.get('/api/logs', (_req, res) => res.json({ logs }));

  app.delete('/api/logs', (_req, res) => {
    logs.length = 0;
    recentLogSignatures.clear();
    res.json({ success: true });
  });

  app.get('/api/config', (_req, res) => {
    try {
      res.json(publicConfig(loadWebConfig()));
    } catch (error) {
      console.error('Failed to load configuration:', error);
      res.status(500).json({ error: '读取配置失败' });
    }
  });

  const launchSpeakers = async (announce: boolean): Promise<void> => {
    const config = loadWebConfig();
    const enabled = config.speakers.filter((speaker) => speaker.enabled);
    if (enabled.length === 0) throw new Error('没有启用任何音箱');
    for (const speaker of enabled) validateSpeaker(speaker);
    speakerStatuses.clear();
    for (const speaker of enabled) {
      speakerStatuses.set(speaker.id, {
        id: speaker.id,
        name: speaker.name,
        enabled: true,
        state: 'starting',
        model: speaker.model,
        thinkingLevel: speaker.thinkingLevel,
        voiceControl: speaker.voiceControl,
      });
    }
    state = 'starting';
    lastError = '';
    if (announce) addLog('system', '🚀 正在启动 ' + enabled.length + ' 个音箱...');
    await runtimeController.start(config);
    refreshStatuses();
  };

  app.put('/api/config', createFixedWindowLimiter(30, 60 * 1000), async (req, res) => {
    try {
      const result = await withLifecycleLock(async () => {
        const wasRunning = state === 'running' || state === 'starting';
        const saved = saveConfig(configPath, req.body);
        setWebConfig(saved);
        // 保存即在正在运行时热重启，让新配置立刻生效，无需手动重启容器。
        if (wasRunning) {
          try {
            await runtimeController.stop();
            await launchSpeakers(false);
            addLog('system', '♻️ 配置已更新并即时生效');
          } catch (error) {
            state = 'error';
            lastError = clientError(error, '配置已保存，但重新加载失败');
            addLog('system', '❌ ' + lastError);
          }
        }
        return { ...publicConfig(saved), applied: wasRunning };
      });
      res.json(result);
    } catch (error) {
      const message = clientError(error, '配置无效');
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/models', createFixedWindowLimiter(20, 60 * 1000), async (req, res) => {
    try {
      const config = loadWebConfig();
      const inputBaseURL = inputText(req.body?.baseURL, 2048);
      const inputApiKey = inputText(req.body?.apiKey, 8192);
      const nextConfig = {
        ...config,
        openai: {
          ...config.openai,
          baseURL: inputBaseURL || config.openai.baseURL,
          apiKey: inputApiKey || config.openai.apiKey,
        },
      };
      assertSafeUpstreamUrl(nextConfig.openai.baseURL, 'API Base URL');
      const models = await fetchUpstreamModels(nextConfig);
      const merged = [...new Set(config.models.concat(models))];
      const saved = saveConfig(configPath, { ...config, models: merged });
      setWebConfig(saved);
      res.json({ models: merged });
    } catch (error) {
      const message = clientError(error, '获取模型列表失败');
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/test-ai', createFixedWindowLimiter(10, 60 * 1000), async (req, res) => {
    const startedAt = Date.now();
    try {
      const config = loadWebConfig();
      const inputBaseURL = inputText(req.body?.baseURL, 2048);
      const inputApiKey = inputText(req.body?.apiKey, 8192);
      const nextConfig = {
        ...config,
        openai: {
          ...config.openai,
          baseURL: inputBaseURL || config.openai.baseURL,
          apiKey: inputApiKey || config.openai.apiKey,
        },
      };
      assertSafeUpstreamUrl(nextConfig.openai.baseURL, 'API Base URL');
      const models = await fetchUpstreamModels(nextConfig);
      res.json({
        ok: true,
        latencyMs: Math.max(1, Date.now() - startedAt),
        modelCount: models.length,
      });
    } catch (error) {
      const message = clientError(error, '连接上游 AI 服务失败');
      res.status(502).json({ ok: false, error: message });
    }
  });

  app.post('/api/start', createFixedWindowLimiter(20, 60 * 1000), async (_req, res) => {
    if (state === 'running' || state === 'starting') {
      res.json({ success: true, state, speakers: [...speakerStatuses.values()] });
      return;
    }
    if (state === 'stopping') {
      res.status(409).json({ error: '服务正在停止，请稍后重试' });
      return;
    }

    try {
      await withLifecycleLock(async () => {
        setWebConfig(loadWebConfig());
        await launchSpeakers(true);
      });
      res.status(202).json({ success: true, state, speakers: [...speakerStatuses.values()] });
    } catch (error) {
      state = 'error';
      lastError = clientError(error, '启动失败，请检查配置');
      addLog('system', '❌ ' + lastError);
      console.error('Failed to start speakers:', error);
      res.status(500).json({ error: lastError });
    }
  });

  app.post('/api/speakers/:id/restart', createFixedWindowLimiter(20, 60 * 1000), async (req, res) => {
    const speakerId = inputText(req.params.id, 64);
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(speakerId)) {
      res.status(400).json({ error: '无效的音箱 ID' });
      return;
    }
    try {
      await withLifecycleLock(async () => {
        const config = loadWebConfig();
        const speaker = config.speakers.find((item) => item.id === speakerId && item.enabled);
        if (!speaker) throw new Error('未找到已启用的音箱');
        validateSpeaker(speaker);
        if (runtimeController.restartSpeaker) {
          await runtimeController.restartSpeaker(speakerId, config);
        } else {
          await runtimeController.stop();
          await launchSpeakers(false);
        }
        refreshStatuses();
      });
      res.status(202).json({ success: true, state, speakers: [...speakerStatuses.values()] });
    } catch (error) {
      const message = clientError(error, '重启音箱失败');
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/stop', createFixedWindowLimiter(20, 60 * 1000), async (_req, res) => {
    if (state === 'stopped') {
      res.json({ success: true, state });
      return;
    }
    state = 'stopping';
    try {
      await withLifecycleLock(async () => {
        await runtimeController.stop();
        refreshStatuses();
        state = 'stopped';
        addLog('system', '🛑 所有音箱服务已停止');
      });
      res.json({ success: true, state });
    } catch (error) {
      state = 'error';
      lastError = clientError(error, '停止失败，请查看容器日志');
      addLog('system', '❌ ' + lastError);
      console.error('Failed to stop speakers:', error);
      res.status(500).json({ error: lastError });
    }
  });

  app.post('/api/logout', (req, res) => {
    const sessionId = req.session?.sessionId;
    if (typeof sessionId === 'string') activeSessions.delete(sessionId);
    req.session = null;
    res.json({ success: true });
  });

  app.get('/api/tts-speakers', (_req, res) => {
    res.json(TTS_SPEAKERS);
  });

  app.get('/api/test-tts', createFixedWindowLimiter(10, 60 * 1000), async (req, res) => {
    const text = inputText(req.query.text, 500);
    if (!text) {
      res.status(400).json({ error: 'text 参数缺失或过长' });
      return;
    }
    try {
      const config = loadWebConfig();
      const requestedSpeaker = inputText(req.query.speaker, 100);
      const defaultSpeaker = config.tts?.defaultSpeaker || 'zh_female_daimengchuanmei_moon_bigtts';
      const speaker = /^[A-Za-z0-9_]+$/.test(requestedSpeaker) ? requestedSpeaker : defaultSpeaker;
      const audio = await requestVolcanoTts(config, text, speaker);
      res.set('Content-Type', 'audio/mpeg');
      res.set('Cache-Control', 'no-store');
      res.send(audio);
    } catch (error) {
      console.error('TTS test failed:', error);
      res.status(502).json({ error: clientError(error, 'TTS 请求失败') });
    }
  });

  app.get(ttsSpeakersPath, (_req, res) => {
    res.json(TTS_SPEAKERS);
  });

  app.get(ttsPath, createFixedWindowLimiter(60, 60 * 1000), async (req, res) => {
    const text = inputText(req.query.text, 2000);
    const requestedSpeaker = inputText(req.query.speaker, 100);
    if (!text) {
      res.status(400).json({ error: 'text 参数缺失或过长' });
      return;
    }
    const config = loadWebConfig();
    if (!config?.tts?.provider) {
      res.status(503).json({ error: 'TTS 服务尚未配置' });
      return;
    }
    const defaultSpeaker = config.tts.defaultSpeaker || 'zh_female_daimengchuanmei_moon_bigtts';
    const speaker = /^[A-Za-z0-9_]+$/.test(requestedSpeaker) ? requestedSpeaker : defaultSpeaker;
    try {
      const audio = await requestVolcanoTts(config, text, speaker);
      res.set('Content-Type', 'audio/mpeg');
      res.set('Cache-Control', 'no-store');
      res.send(audio);
    } catch (error) {
      console.error('TTS synthesis failed:', error);
      res.status(502).end();
    }
  });

  app.get('/', (req, res) => {
    if (hasValidSession(req)) {
      res.send(HTML);
      return;
    }
    res.send(LOGIN_HTML);
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: '接口不存在' });
  });

  app.use(
    (
      error: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (res.headersSent) return;
      if (error instanceof SyntaxError) {
        res.status(400).json({ error: '请求 JSON 格式错误' });
        return;
      }
      console.error('Unhandled request error:', error);
      res.status(500).json({ error: '服务器内部错误' });
    },
  );

  return app;
}

async function main(): Promise<void> {
  const app = createApp();
  const port = Number.parseInt(process.env.PORT ?? String(DEFAULT_PORT), 10);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  const server = app.listen(port, () => {
    console.log('mi-paiai listening on port ' + port);
  });

  let shuttingDown = false;
  const gracefulShutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, stopping speakers and shutting down...`);
    server.close(() => {
      void (app.shutdownRuntime ? app.shutdownRuntime() : Promise.resolve())
        .catch((error) => console.error('Shutdown error:', error))
        .finally(() => process.exit(0));
    });
    const forceTimer = setTimeout(() => process.exit(1), 15_000);
    forceTimer.unref();
  };

  process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.once('SIGINT', () => gracefulShutdown('SIGINT'));
}

const entryPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : '';
if (entryPath && import.meta.url === entryPath) {
  main().catch((error) => {
    console.error('Failed to start mi-paiai:', error);
    process.exitCode = 1;
  });
}
