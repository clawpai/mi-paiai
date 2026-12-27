import { fork, type ChildProcess } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { SpeakerConfig, ThinkingLevel, WebConfig } from './config.js';
import { sanitizeSecretText } from './sanitize.js';

export interface SpeakerRuntimeStatus {
  id: string;
  name: string;
  enabled: boolean;
  state: 'stopped' | 'starting' | 'running' | 'error';
  error?: string;
  model: string;
  thinkingLevel: ThinkingLevel;
  voiceControl: boolean;
  restartCount?: number;
}

export interface SpeakerRuntimeEvent {
  type: 'state' | 'log' | 'selection';
  speakerId: string;
  state?: SpeakerRuntimeStatus['state'];
  error?: string;
  logType?: 'user' | 'ai' | 'system';
  content?: string;
  model?: string;
  thinkingLevel?: ThinkingLevel;
}

export interface SpeakerManagerCallbacks {
  onEvent: (event: SpeakerRuntimeEvent) => void;
  ttsSecretPath: string;
}

const MAX_AUTO_RESTARTS = 3;
const RETRY_DELAYS_MS = [5_000, 15_000, 45_000];
const STABLE_UPTIME_MS = 60_000;

export class SpeakerManager {
  private workers = new Map<string, ChildProcess>();
  private directories = new Map<string, string>();
  private statuses = new Map<string, SpeakerRuntimeStatus>();
  private retryTimers = new Map<string, NodeJS.Timeout>();
  private stableTimers = new Map<string, NodeJS.Timeout>();
  private restartCounts = new Map<string, number>();
  private lastConfig: WebConfig | undefined;
  private stopping = false;
  private readonly callbacks: SpeakerManagerCallbacks;

  constructor(callbacks: SpeakerManagerCallbacks) {
    this.callbacks = callbacks;
  }

  getStatuses(): SpeakerRuntimeStatus[] {
    return [...this.statuses.values()];
  }

  async start(config: WebConfig): Promise<void> {
    await this.stop();
    this.stopping = false;
    this.lastConfig = config;
    const enabled = config.speakers.filter((speaker) => speaker.enabled);
    if (enabled.length === 0) throw new Error('没有启用任何音箱');

    this.statuses.clear();
    this.restartCounts.clear();
    for (const speaker of enabled) {
      this.statuses.set(speaker.id, {
        id: speaker.id,
        name: speaker.name,
        enabled: true,
        state: 'starting',
        model: speaker.model,
        thinkingLevel: speaker.thinkingLevel,
        voiceControl: speaker.voiceControl,
        restartCount: 0,
      });
      this.spawn(speaker, config);
    }
  }

  async restartSpeaker(speakerId: string, config: WebConfig): Promise<void> {
    const speaker = config.speakers.find((item) => item.id === speakerId && item.enabled);
    if (!speaker) throw new Error(`未找到已启用的音箱：${speakerId}`);

    this.lastConfig = config;
    this.clearTimersFor(speakerId);
    await this.stopWorker(speakerId);
    this.restartCounts.set(speakerId, 0);
    this.statuses.set(speakerId, {
      id: speaker.id,
      name: speaker.name,
      enabled: true,
      state: 'starting',
      model: speaker.model,
      thinkingLevel: speaker.thinkingLevel,
      voiceControl: speaker.voiceControl,
      restartCount: 0,
    });
    this.callbacks.onEvent({
      type: 'log',
      speakerId,
      logType: 'system',
      content: `♻️ 正在重启音箱「${speaker.name}」...`,
    });
    this.spawn(speaker, config);
  }

  async stop(): Promise<void> {
    this.stopping = true;
    for (const timer of this.retryTimers.values()) clearTimeout(timer);
    this.retryTimers.clear();
    for (const timer of this.stableTimers.values()) clearTimeout(timer);
    this.stableTimers.clear();

    const speakerIds = [...this.workers.keys()];
    await Promise.all(speakerIds.map((id) => this.stopWorker(id)));
    this.workers.clear();
    for (const directory of this.directories.values()) {
      rmSync(directory, { recursive: true, force: true });
    }
    this.directories.clear();
    for (const status of this.statuses.values()) {
      status.state = 'stopped';
      status.error = undefined;
    }
    this.callbacks.onEvent({ type: 'state', speakerId: '*', state: 'stopped' });
  }

  private clearTimersFor(speakerId: string): void {
    const retry = this.retryTimers.get(speakerId);
    if (retry) {
      clearTimeout(retry);
      this.retryTimers.delete(speakerId);
    }
    const stable = this.stableTimers.get(speakerId);
    if (stable) {
      clearTimeout(stable);
      this.stableTimers.delete(speakerId);
    }
  }

  private async stopWorker(speakerId: string): Promise<void> {
    const worker = this.workers.get(speakerId);
    this.workers.delete(speakerId);
    if (worker) {
      if (worker.connected) worker.send({ type: 'stop' });
      else worker.kill('SIGTERM');
      await new Promise<void>((resolve) => {
        if (worker.exitCode !== null || worker.signalCode !== null) {
          resolve();
          return;
        }
        const timer = setTimeout(() => {
          worker.kill('SIGKILL');
          resolve();
        }, 3000);
        worker.once('exit', () => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    const directory = this.directories.get(speakerId);
    if (directory) {
      rmSync(directory, { recursive: true, force: true });
      this.directories.delete(speakerId);
    }
  }

  private scheduleAutoRestart(speaker: SpeakerConfig, reason: string): void {
    if (this.stopping || process.env.MIPAIAI_WORKER_TEST_MODE === '1' || !this.lastConfig) return;
    if (this.retryTimers.has(speaker.id)) return;
    const count = this.restartCounts.get(speaker.id) ?? 0;
    if (count >= MAX_AUTO_RESTARTS) {
      this.callbacks.onEvent({
        type: 'log',
        speakerId: speaker.id,
        logType: 'system',
        content: `⚠️ 音箱「${speaker.name}」连续异常 ${MAX_AUTO_RESTARTS} 次，已暂停自动重试（${sanitizeSecretText(reason)}）`,
      });
      return;
    }
    const nextAttempt = count + 1;
    const delayMs = RETRY_DELAYS_MS[Math.min(count, RETRY_DELAYS_MS.length - 1)];
    this.restartCounts.set(speaker.id, nextAttempt);
    const status = this.statuses.get(speaker.id);
    if (status) status.restartCount = nextAttempt;
    this.callbacks.onEvent({
      type: 'log',
      speakerId: speaker.id,
      logType: 'system',
      content: `🔄 音箱「${speaker.name}」将在 ${Math.round(delayMs / 1000)} 秒后自动重试（第 ${nextAttempt}/${MAX_AUTO_RESTARTS} 次）`,
    });
    const timer = setTimeout(() => {
      this.retryTimers.delete(speaker.id);
      if (this.stopping || !this.lastConfig) return;
      const latestSpeaker = this.lastConfig.speakers.find(
        (item) => item.id === speaker.id && item.enabled,
      );
      if (!latestSpeaker) return;
      const currentStatus = this.statuses.get(speaker.id);
      if (currentStatus) {
        currentStatus.state = 'starting';
        currentStatus.error = undefined;
      }
      this.spawn(latestSpeaker, this.lastConfig);
    }, delayMs);
    timer.unref?.();
    this.retryTimers.set(speaker.id, timer);
  }

  private spawn(speaker: SpeakerConfig, config: WebConfig): void {
    const runtimeDirectory = join(tmpdir(), `mi-paiai-${process.pid}`, speaker.id);
    mkdirSync(runtimeDirectory, { recursive: true, mode: 0o700 });
    this.directories.set(speaker.id, runtimeDirectory);

    const worker = fork(fileURLToPath(new URL('./speaker-worker.js', import.meta.url)), [], {
      cwd: runtimeDirectory,
      detached: false,
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    this.workers.set(speaker.id, worker);
    worker.send({
      type: 'init',
      payload: {
        speaker,
        openai: config.openai,
        prompt: config.prompt,
        callAIKeywords: config.callAIKeywords,
        models: config.models,
        ttsCommand: speaker.ttsCommand ?? config.ttsCommand,
        tts: config.tts,
        publicURL: config.publicURL,
        ttsSecretPath: this.callbacks.ttsSecretPath,
      },
    });

    worker.on('message', (event: SpeakerRuntimeEvent) => {
      if (this.workers.get(speaker.id) !== worker) return;
      const status = this.statuses.get(event.speakerId);
      if (status && event.type === 'state' && event.state) {
        status.state = event.state;
        status.error = event.error ? sanitizeSecretText(event.error) : undefined;
        if (event.state === 'running') {
          this.clearTimersFor(speaker.id);
          const stableTimer = setTimeout(() => {
            this.restartCounts.set(speaker.id, 0);
            const latest = this.statuses.get(speaker.id);
            if (latest) latest.restartCount = 0;
            this.stableTimers.delete(speaker.id);
          }, STABLE_UPTIME_MS);
          stableTimer.unref?.();
          this.stableTimers.set(speaker.id, stableTimer);
        }
      }
      if (status && event.type === 'selection') {
        if (event.model) status.model = event.model;
        if (event.thinkingLevel) status.thinkingLevel = event.thinkingLevel;
      }
      this.callbacks.onEvent(event);
    });

    worker.on('error', (error) => {
      if (this.workers.get(speaker.id) !== worker) return;
      const safeMessage = sanitizeSecretText(error.message);
      const status = this.statuses.get(speaker.id);
      if (status) {
        status.state = 'error';
        status.error = safeMessage;
      }
      this.callbacks.onEvent({ type: 'state', speakerId: speaker.id, state: 'error', error: safeMessage });
    });

    worker.on('exit', (code) => {
      if (this.workers.get(speaker.id) !== worker) return;
      this.workers.delete(speaker.id);
      const stable = this.stableTimers.get(speaker.id);
      if (stable) {
        clearTimeout(stable);
        this.stableTimers.delete(speaker.id);
      }
      const status = this.statuses.get(speaker.id);
      if (!status) return;
      if (!this.stopping && code !== 0) {
        if (status.state !== 'error') {
          status.state = 'error';
          status.error = `worker exited with code ${code}`;
        }
        this.callbacks.onEvent({
          type: 'state',
          speakerId: speaker.id,
          state: 'error',
          error: status.error,
        });
        this.scheduleAutoRestart(speaker, status.error || `exit code ${code}`);
        return;
      }
      if (status.state !== 'error') {
        status.state = 'stopped';
      }
      this.callbacks.onEvent({ type: 'state', speakerId: speaker.id, state: status.state });
    });
  }
}
