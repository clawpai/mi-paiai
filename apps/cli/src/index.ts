#!/usr/bin/env node

import { Command } from 'commander';
import { ConfigLoader, MiGPTUltimate } from '@mi-paiai/core';

const program = new Command();

program
  .name('mi-paiai')
  .description('mi-paiai - 100% Free & Open Source Multi-Speaker XiaoAI AI Gateway')
  .version('0.10.0');

program
  .command('start')
  .description('启动 mi-paiai CLI 模式')
  .option('-c, --config <path>', '配置文件路径 (.yaml / .yml / .json)', './config.yaml')
  .action(async (options) => {
    try {
      console.log('🚀 正在启动 mi-paiai...\n');

      const config = ConfigLoader.load(options.config);
      const engine = new MiGPTUltimate();
      await engine.start(config);

      console.log('\n✅ mi-paiai 已启动');
      console.log('按 Ctrl+C 停止\n');

      const shutdown = async () => {
        console.log('\n🛑 正在停止...');
        await engine.stop();
        process.exit(0);
      };
      process.once('SIGINT', () => void shutdown());
      process.once('SIGTERM', () => void shutdown());
    } catch (error) {
      console.error('❌ 启动失败:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('validate')
  .description('校验配置文件语法与基础结构')
  .option('-c, --config <path>', '配置文件路径 (.yaml / .yml / .json)', './config.yaml')
  .action((options) => {
    try {
      const config = ConfigLoader.load(options.config);
      const hasOpenAI = Boolean(config.openai?.baseURL || config.openai?.model);
      console.log(`✅ 配置文件校验通过：${options.config}`);
      console.log(`   AI 配置：${hasOpenAI ? '已设置' : '未设置'}`);
      console.log(`   唤醒关键词数：${Array.isArray(config.callAIKeywords) ? config.callAIKeywords.length : 0}`);
    } catch (error) {
      console.error('❌ 配置校验失败:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program
  .command('status')
  .description('查看 Web 控制台健康状态')
  .option('-u, --url <url>', 'Web 控制台地址', 'http://127.0.0.1:36592')
  .action(async (options) => {
    try {
      const target = new URL('/healthz', options.url);
      const response = await fetch(target, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json() as { ok?: boolean; version?: string; state?: string };
      console.log(`✅ mi-paiai Web 服务在线 (v${data.version ?? 'unknown'})`);
      if (data.state) console.log(`   当前状态：${data.state}`);
    } catch (error) {
      console.error('❌ 无法连接 mi-paiai Web 服务:', error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  });

program.parse();
