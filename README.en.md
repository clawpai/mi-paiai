<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — 100% Free & Open Source Multi-Speaker XiaoAI AI Gateway" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_Free_%26_Open_Source-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="100% Free & Open Source"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 Languages (7):</strong><br/>
  <a href="./README.md">🇨🇳 简体中文</a> ·
  <strong>🇺🇸 English</strong> ·
  <a href="./README.ja.md">🇯🇵 日本語</a> ·
  <a href="./README.ko.md">🇰🇷 한국어</a> ·
  <a href="./README.de.md">🇩🇪 Deutsch</a> ·
  <a href="./README.fr.md">🇫🇷 Français</a> ·
  <a href="./README.es.md">🇪🇸 Español</a>
</p>

<p>
  <a href="#-key-features">✨ Features</a> ·
  <a href="#-architecture">🧭 Architecture</a> ·
  <a href="#-quick-start">🚀 Quick Start</a> ·
  <a href="#-voice-commands">🗣️ Voice Commands</a> ·
  <a href="#-security--privacy">🔐 Security</a> ·
  <a href="#-documentation">📚 Docs</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100% Open & Forever Free
> **`mi-paiai` is a completely free, fully open-source community project released under the MIT License.**
> - **Forever Free**: Zero paywalls, zero pro tiers, zero license keys, zero ads, zero tracking or telemetry.
> - **Fully Open**: 100% open source — freely deploy, self-host, modify, and redistribute. Simply bring your own AI API key or connect a free local model (Ollama, LM Studio, vLLM).

> [!IMPORTANT]
> This is an unofficial community project and is not affiliated with Xiaomi or any AI provider. Changes to Xiaomi's upstream APIs may temporarily affect functionality. **Never expose the management port (`36592`) directly to the public internet.**

---

## ✨ Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 Full Multi-Speaker Isolation</h3>
      Each XiaoAI speaker runs in its own isolated Node.js child process and working directory. Xiaomi token caches, chat history, models, and reasoning levels never leak across devices. Includes <b>per-speaker restart</b> and <b>automatic crash recovery with exponential backoff</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Apple-Inspired Sky-Blue Console</h3>
      Clean 6-section web console (Overview, Speakers, AI Services, Chat Behavior, TTS, Live Logs) responsive on both desktop and mobile, with <code>Ctrl/⌘+S</code> quick save and smart auto-following logs.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Instant Hot-Reload Configuration</h3>
      Saving changes automatically hot-reloads speaker workers with <b>zero Docker container restart</b>. Includes <b>one-click AI connection latency test</b>, <b>one-click <code>/models</code> discovery</b>, and <b>TTS audio preview</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🗣️ Voice Model & Reasoning Switching</h3>
      Switch AI models and thinking depth hands-free using <b>voice indices (1–20)</b>, exact IDs, or fuzzy names — intercepted locally without spending LLM tokens.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🤖 35+ Built-In AI Provider Presets</h3>
      Out-of-the-box presets for OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, Kimi, Doubao, Hunyuan, OpenRouter, New API, Ollama, LM Studio, vLLM, plus any OpenAI-compatible endpoint.
    </td>
    <td width="50%" valign="top">
      <h3>🔐 Defense-in-Depth Security</h3>
      Constant-time auth, brute-force rate limiting, server-side session expiry, CSRF & cloud-metadata SSRF blocking, automatic secret redaction, atomic <code>0600</code> config writes, read-only non-root container, and <b>zero known dependency vulnerabilities</b>.
    </td>
  </tr>
</table>

---

## 🧭 Architecture

```mermaid
flowchart LR
    subgraph Speakers["🏠 XiaoAI Speakers (Isolated Accounts)"]
        A["🔊 Living Room"]
        B["🔊 Study Room"]
    end

    subgraph Runtime["🛡️ mi-paiai Hardened Runtime (Non-Root / Read-Only)"]
        UI["💻 Web Console<br/>Session + CSRF + RateLimit"]
        M["⚙️ Process Manager<br/>Hot Reload · Per-Speaker Restart · Auto-Recovery"]
        W1["📦 Worker A<br/>Isolated Process & Workdir"]
        W2["📦 Worker B<br/>Isolated Process & Workdir"]
        C[("🔒 config/default.yaml<br/>Atomic Write · 0600")]
    end

    subgraph Upstream["☁️ OpenAI-Compatible APIs / Local LLMs"]
        P["🤖 OpenAI / DeepSeek / Gemini / Ollama ..."]
    end

    A --> W1
    B --> W2
    W1 --> P
    W2 --> P
    UI --> M
    M --> W1
    M --> W2
    C --> M
```

---

## 🚀 Quick Start

### Option 1: Docker Compose (Recommended)

```bash
git clone https://github.com/clawpai/mi-paiai.git
cd mi-paiai

mkdir -p data/config data/secrets
printf '%s\n' 'admin' > data/secrets/auth_username
openssl rand -base64 24 > data/secrets/auth_password
openssl rand -base64 48 > data/secrets/auth_secret
chmod 600 data/secrets/*

# Container runs as UID/GID 1000 by default
sudo chown -R 1000:1000 data

docker compose up -d
```

Open `http://<YOUR_SERVER_OR_NAS_IP>:36592` and view your generated password:

```bash
cat data/secrets/auth_password
```

<details>
<summary>🐳 <strong>Option 2: Run directly with <code>docker run</code></strong></summary>

```bash
docker run -d \
  --name mi-paiai \
  --restart unless-stopped \
  -p 36592:36592 \
  --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,nodev,size=16m \
  --cap-drop ALL \
  --security-opt no-new-privileges=true \
  --memory 512m \
  --pids-limit 200 \
  -e NODE_ENV=production \
  -e MIPAIAI_CONFIG_DIR=/app/config \
  -e AUTH_USERNAME_FILE=/run/secrets/auth_username \
  -e AUTH_PASSWORD_FILE=/run/secrets/auth_password \
  -e AUTH_SECRET_FILE=/run/secrets/auth_secret \
  -v "$PWD/data/config:/app/config" \
  -v "$PWD/data/secrets:/run/secrets:ro" \
  ghcr.io/clawpai/mi-paiai:latest
```

> Tip: On NAS devices where Docker bridge networking cannot reach the internet, use `--network host` and remove `-p 36592:36592`.

</details>

<details>
<summary>📦 <strong>Option 3: Local Development & Source Build</strong></summary>

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm privacy-check
pnpm audit --audit-level high
pnpm typecheck
pnpm test
pnpm build
```

</details>

---

## 🗣️ Voice Commands

When **Voice Control** is enabled on a speaker, commands are handled locally in Mandarin Chinese (matching XiaoAI's voice recognition) without calling the LLM:

| Action | Spoken Example (to XiaoAI) | Meaning |
|---|---|---|
| 🔢 **Switch by index (1–20)** | `换模型 2` / `切换到第十二个模型` | Switch to model #2 or #12 |
| 🏷️ **Fuzzy name match** | `切换模型 deepseek` / `换成 claude sonnet` | Case- and hyphen-insensitive model match |
| 🧠 **Reasoning depth** | `开启深度思考` / `切换思考等级 中` / `关闭思考` | Toggle `reasoning_effort` (`default` / `minimal` / `low` / `medium` / `high`) |
| 🔎 **Query status** | `当前模型` / `有哪些模型` / `当前思考等级` | Speak current model, reasoning level, or top 10 models |
| ❓ **Voice help** | `语音指令` / `怎么切换模型` | Read out available voice control commands |

---

## 🔐 Security & Privacy

- **Authenticated APIs**: Constant-time HMAC comparison, login brute-force rate limiting, server-side session expiration, `HttpOnly` + `SameSite=Lax` cookies, optional HSTS (`COOKIE_SECURE=true`).
- **CSRF & SSRF Protection**: `Origin` / `Sec-Fetch-Site` enforcement on state-changing routes; cloud metadata endpoints (`169.254.169.254`, `metadata.google.internal`, `100.100.100.200`) blocked unconditionally; optional `MIPAIAI_BLOCK_PRIVATE_UPSTREAM=true`; bounded response streaming.
- **Secret Hygiene**: Saved passwords, `PassToken`, API keys, and TTS tokens are never sent back to the browser. Empty fields preserve saved values. Config writes are atomic (`0600`). Logs and errors automatically redact keys, tokens, and URL credentials.
- **Container Hardening**: Non-root (`node:1000`), read-only rootfs, `--cap-drop ALL`, `no-new-privileges`, 512 MiB RAM / 200 PIDs limits, lightweight `/healthz` probe, and graceful `SIGTERM` worker cleanup.
- **Automated Checks**: CI enforces `pnpm privacy-check` and `pnpm audit --audit-level high` (**0 known vulnerabilities**).

---

## 📚 Documentation

- 📘 **[Complete English Configuration & Setup Guide](./docs/i18n/en/CONFIGURATION.md)**
- 🌐 **Other Languages**: [简体中文](./docs/CONFIGURATION.md) · [日本語](./docs/i18n/ja/CONFIGURATION.md) · [한국어](./docs/i18n/ko/CONFIGURATION.md) · [Deutsch](./docs/i18n/de/CONFIGURATION.md) · [Français](./docs/i18n/fr/CONFIGURATION.md) · [Español](./docs/i18n/es/CONFIGURATION.md)
- 🛡️ [Security Policy](./SECURITY.md) · [Contributing](./CONTRIBUTING.md) · [Upstream Attribution & Notices](./NOTICE.md) · [Example Config](./config.example.yaml)

---

<div align="center">

**📄 License: [MIT License](./LICENSE) — 100% Free & Open Source Forever**

If this free open-source project helps you, consider giving it a ⭐ Star!

</div>
