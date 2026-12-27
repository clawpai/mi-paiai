<div align="center">

# ⚙️ Configuration & Setup Guide

**🌐 Languages (7):**
[🇨🇳 简体中文](../../CONFIGURATION.md) ·
**🇺🇸 English** ·
[🇯🇵 日本語](../ja/CONFIGURATION.md) ·
[🇰🇷 한국어](../ko/CONFIGURATION.md) ·
[🇩🇪 Deutsch](../de/CONFIGURATION.md) ·
[🇫🇷 Français](../fr/CONFIGURATION.md) ·
[🇪🇸 Español](../es/CONFIGURATION.md)

[← Back to English README](../../../README.en.md) · [Example YAML](../../../config.example.yaml)

</div>

---

> [!TIP]
> **`mi-paiai` is 100% Free & Open Source (MIT License).** Every setting can be managed from the web console, and saving while running automatically **hot-reloads speaker workers without restarting the Docker container**.

## 1. Web Console Sections

| Section | Purpose |
|---|---|
| 📊 **Overview** | Global service health, per-speaker status chips, config summary, and latest 5 log entries |
| 🔊 **Speakers** | Independent Xiaomi accounts, device names (`did`), models, reasoning levels, and **per-speaker restart** |
| 🤖 **AI Services** | 35+ provider presets or custom OpenAI-compatible URL, **Test Connection (latency)**, one-click `/models` import & voice ordering |
| 💬 **Chat Behavior** | System prompt persona and wake keywords (up to 20) |
| 🔈 **TTS** | Customizable `TTS Command (SIID/AIID)`, Volcano Engine TTS settings, and **in-browser audio preview** |
| 📜 **Live Logs** | Filter by speaker/type, smart auto-follow scroll, and one-click clear logs |

---

## 2. AI Service & Model Ordering

1. Open **AI Services** and pick a preset (OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, Ollama, LM Studio, or Custom).
2. Enter your **API Base URL** (usually ending in `/v1`) and **API Key** (saved keys are never returned to the browser; leave blank to keep existing).
3. Click **Test Connection** to verify reachability, latency (`ms`), and model count.
4. Click **Fetch Models from Upstream** to import models via `/models`.
5. Order models for voice switching:
   - **Click** a chip to set the default model.
   - **Ctrl / ⌘ + Click** (or enable **Multi-Select Order** on mobile) to pick models in sequence, then click **Pin Selected Order**.
   - Use **↑ / ↓** to fine-tune positions `1–20`.

---

## 3. Multi-Speaker Isolation

Click **+ Add Speaker** (up to 10 speakers). Each speaker runs in an **isolated Node.js worker process** with its own working directory:

| Field | Description |
|---|---|
| `Display Name` | Friendly label shown in console and logs |
| `Device Name (did)` | XiaoAI speaker name bound to that Xiaomi account |
| `Xiaomi User ID` | Numeric Xiaomi account ID |
| `Password` / `PassToken` | Prefer `PassToken` if Xiaomi login triggers CAPTCHA; leave blank to keep saved secrets |
| `Model` / `Thinking Level` | Independent per-speaker AI model and `reasoning_effort` |
| `Voice Control` | Enables hands-free model & reasoning switching on this speaker |

> Unexpected worker crashes automatically retry with exponential backoff (up to 3 times). You can also click **Restart** on any speaker card without affecting other speakers.

---

## 4. Thinking Level (`reasoning_effort`)

| Console Option | Parameter Sent | Notes |
|---|---|---|
| **Default** | *(omitted)* | Best compatibility — use this if a model returns `HTTP 400` |
| **Minimal** | `minimal` | Fastest responses |
| **Low** | `low` | Light reasoning |
| **Medium** | `medium` | Balanced depth & speed |
| **High** | `high` | Deep reasoning for complex tasks |

---

## 5. Voice Commands (Mandarin Chinese)

Voice commands work locally without wake keywords and without calling the LLM:

- **Switch by index (1–20)**: `换模型 2` / `切换到第十二个模型`
- **Switch by fuzzy name**: `切换模型 deepseek` / `换成 claude sonnet`
- **Thinking level**: `开启深度思考` / `切换思考等级 中` / `关闭思考`
- **Status & help**: `当前模型` / `有哪些模型` / `语音指令`

---

## 6. TTS & Custom `TTS Command`

- **Default**: Native XiaoAI speaker playback.
- **TTS Command (Model Presets / Custom `SIID` & `AIID`)**: If a speaker logs `🤖` replies without speaking, enable **TTS Command** and pick a model preset or enter custom `[SIID, AIID]` values. Existing `ttsCommand` values in YAML are always preserved, and each speaker can optionally set its own `ttsCommand` override under **Speakers → Account Settings**.
  - `[5, 3]`: XiaoAi Play Enhanced (`L05C`), Play (`L05B`), Smart Home Screen Mini (`ASX4B`)
  - `[5, 1]`: XiaoAi Pro (`LX06`), Play 2019 (`LX05`), `S12`, `LX5A`, `L06A`, `LX01`, `LX04`
  - `[7, 3]`: Xiaomi Smart Speaker Pro (`OH2P`), AI Gen 2 (`L15A`), Sound Pro (`L17A`), `X10A`, `X6A`, `X08E`
  - `[3, 1]`: XiaoAi Art (`L09A`)
- **Volcano Engine TTS**: Enter `App ID`, `Access Token`, voice preset, and LAN-reachable `Public URL`, then click **Preview Voice**.

---

## 7. Environment Variables & Security

| Variable | Default | Description |
|---|---|---|
| `PORT` | `36592` | Console listening port |
| `MIPAIAI_CONFIG_DIR` | `/app/config` | Persistent directory for `default.yaml` (`0600` atomic writes) |
| `AUTH_USERNAME_FILE` / `AUTH_PASSWORD_FILE` / `AUTH_SECRET_FILE` | — | Recommended Docker secret file paths (password ≥ 12 chars, secret ≥ 32 chars) |
| `COOKIE_SECURE` | `false` | Set `true` behind HTTPS reverse proxy (also enables HSTS) |
| `MIPAIAI_BLOCK_PRIVATE_UPSTREAM` | `false` | Set `true` to block private/loopback AI upstream hosts (cloud metadata endpoints are always blocked) |

Health check endpoint: `GET /healthz` → `{"ok":true,"version":"...","state":"..."}`.
