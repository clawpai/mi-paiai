<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — 100 % kostenloses Open-Source-AI-Gateway für XiaoAI-Lautsprecher" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_Kostenlos_%26_Open_Source-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="100% Kostenlos & Open Source"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 Sprachen / Languages (7):</strong><br/>
  <a href="./README.md">🇨🇳 简体中文</a> ·
  <a href="./README.en.md">🇺🇸 English</a> ·
  <a href="./README.ja.md">🇯🇵 日本語</a> ·
  <a href="./README.ko.md">🇰🇷 한국어</a> ·
  <strong>🇩🇪 Deutsch</strong> ·
  <a href="./README.fr.md">🇫🇷 Français</a> ·
  <a href="./README.es.md">🇪🇸 Español</a>
</p>

<p>
  <a href="#-funktionen">✨ Funktionen</a> ·
  <a href="#-architektur">🧭 Architektur</a> ·
  <a href="#-schnellstart">🚀 Schnellstart</a> ·
  <a href="#-sicherheit">🔐 Sicherheit</a> ·
  <a href="#-dokumentation">📚 Dokumentation</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100 % Offen & Dauerhaft Kostenlos
> **`mi-paiai` ist ein vollständig offenes und dauerhaft kostenloses Community-Projekt unter der MIT-Lizenz.**
> - **Für immer kostenlos**: Keine Paywalls, keine Pro-Version, keine Lizenzschlüssel, keine Werbung, keine Telemetrie.
> - **Vollständig offen**: Kompletter Quellcode verfügbar zum Selbsthosten, Anpassen und Weitergeben. Nutze einfach deinen eigenen AI-API-Key oder kostenlose lokale Modelle (z. B. Ollama / LM Studio).

> [!IMPORTANT]
> Dies ist ein inoffizielles Open-Source-Community-Projekt ohne Verbindung zu Xiaomi oder AI-Anbietern. **Mache den Verwaltungsport (Standard `36592`) niemals direkt im öffentlichen Internet erreichbar.**

---

## ✨ Funktionen

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 Vollständige Multi-Speaker-Isolation</h3>
      Jeder XiaoAI-Lautsprecher läuft in einem eigenen Node.js-Subprozess und Arbeitsverzeichnis. Token-Caches, Gesprächsverläufe, Modelle und Denkmodi bleiben strikt getrennt – inkl. <b>Einzel-Neustart</b> und <b>automatischer Crash-Wiederherstellung</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Himmelblaue Web-Konsole</h3>
      Sechs übersichtliche Bereiche (Übersicht, Lautsprecher, AI-Dienste, Chat-Verhalten, TTS, Live-Logs) für Desktop & Mobilgeräte mit <code>Ctrl/⌘+S</code>-Speicherung und intelligentem Auto-Scroll.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Hot-Reload ohne Neustart</h3>
      Gespeicherte Einstellungen laden Worker sofort neu – <b>ohne den Docker-Container neu zu starten</b>. Inklusive <b>AI-Verbindungstest (Latenzmessung)</b>, <b>Modell-Import</b> und <b>TTS-Vorschau</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🤖 35+ AI-Anbieter & Sprachsteuerung</h3>
      Fertige Presets für OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, New API, Ollama, LM Studio u. v. m. sowie lokale Sprachumschaltung für Modelle (1–20) und <code>reasoning_effort</code>.
    </td>
  </tr>
</table>

---

## 🧭 Architektur

```mermaid
flowchart LR
    A["🔊 Lautsprecher A"] --> W1["📦 Isolierter Worker A"]
    B["🔊 Lautsprecher B"] --> W2["📦 Isolierter Worker B"]
    W1 --> P["🤖 OpenAI-kompatible API / Ollama"]
    W2 --> P
    UI["💻 Web-Konsole"] --> M["⚙️ Prozess-Manager"]
    M --> W1
    M --> W2
    C[("🔒 config/default.yaml (0600)")] --> M
```

---

## 🚀 Schnellstart

```bash
git clone https://github.com/clawpai/mi-paiai.git
cd mi-paiai

mkdir -p data/config data/secrets
printf '%s\n' 'admin' > data/secrets/auth_username
openssl rand -base64 24 > data/secrets/auth_password
openssl rand -base64 48 > data/secrets/auth_secret
chmod 600 data/secrets/*
sudo chown -R 1000:1000 data

docker compose up -d
```

Öffne `http://<SERVER_ODER_NAS_IP>:36592` und lies das generierte Passwort aus:

```bash
cat data/secrets/auth_password
```

---

## 🔐 Sicherheit

- Konstante Zeit-Authentifizierung, Login-Rate-Limiting, serverseitiger Session-Ablauf, `HttpOnly` + `SameSite=Lax` Cookies
- CSRF-Schutz (`Origin` / `Sec-Fetch-Site`), SSRF-Blockierung für Cloud-Metadaten-Endpunkte, automatische Maskierung von Secrets in Logs
- Non-Root-Container (`UID 1000`), Read-Only-Dateisystem, `--cap-drop ALL`, `/healthz`-Healthcheck, sauberes `SIGTERM`-Shutdown und **0 bekannte Abhängigkeits-Schwachstellen**

---

## 📚 Dokumentation

- 📘 **[Vollständige deutsche Konfigurations- & Installationsanleitung](./docs/i18n/de/CONFIGURATION.md)**
- 🌐 **Weitere Sprachen**: [简体中文](./docs/CONFIGURATION.md) · [English](./docs/i18n/en/CONFIGURATION.md) · [日本語](./docs/i18n/ja/CONFIGURATION.md) · [한국어](./docs/i18n/ko/CONFIGURATION.md) · [Français](./docs/i18n/fr/CONFIGURATION.md) · [Español](./docs/i18n/es/CONFIGURATION.md)
- 📄 [MIT-Lizenz](./LICENSE) · [Sicherheitsrichtlinie](./SECURITY.md) · [Upstream-Hinweise](./NOTICE.md)

---

<div align="center">

**📄 Lizenz: [MIT License](./LICENSE) — 100 % kostenlos & dauerhaft Open Source**

</div>
