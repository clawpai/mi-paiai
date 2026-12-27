<div align="center">

# ⚙️ Konfigurations- & Installationsanleitung (Deutsch)

**🌐 Sprachen / Languages (7):**
[🇨🇳 简体中文](../../CONFIGURATION.md) ·
[🇺🇸 English](../en/CONFIGURATION.md) ·
[🇯🇵 日本語](../ja/CONFIGURATION.md) ·
[🇰🇷 한국어](../ko/CONFIGURATION.md) ·
**🇩🇪 Deutsch** ·
[🇫🇷 Français](../fr/CONFIGURATION.md) ·
[🇪🇸 Español](../es/CONFIGURATION.md)

[← Zurück zur deutschen README](../../../README.de.md) · [Beispiel-YAML](../../../config.example.yaml)

</div>

---

> [!TIP]
> **`mi-paiai` ist 100 % kostenlos & Open Source (MIT-Lizenz).** Alle Einstellungen lassen sich über die Web-Konsole verwalten; beim Speichern werden laufende Worker automatisch **ohne Neustart des Docker-Containers per Hot-Reload** aktualisiert.

## 1. Bereiche der Web-Konsole

| Bereich | Funktion |
|---|---|
| 📊 **Übersicht** | Dienststatus, Status-Chips pro Lautsprecher, Konfigurations-Zusammenfassung & die 5 neuesten Logs |
| 🔊 **Lautsprecher** | Getrennte Xiaomi-Konten, Gerätenamen (`did`), Modelle, Denkmodi & **Einzel-Neustart** |
| 🤖 **AI-Dienste** | 35+ Presets oder eigene OpenAI-kompatible URL, **Verbindungstest (Latenz)**, `/models`-Import & Sprach-Reihenfolge |
| 💬 **Chat-Verhalten** | System-Prompt (Persona) und Aktivierungswörter (bis zu 20) |
| 🔈 **TTS** | Modell-Presets & anpassbares `TTS Command (SIID/AIID)` (`L05C=[5,3]`, `LX06=[5,1]`, `OH2P=[7,3]`, pro Lautsprecher überschreibbar), Volcano Engine TTS & **Audio-Vorschau im Browser** |
| 📜 **Live-Logs** | Filter nach Lautsprecher/Typ, intelligentes Auto-Scroll & Ein-Klick-Löschen |

---

## 2. AI-Dienst & Modellreihenfolge einrichten

1. Unter **AI-Dienste** einen Anbieter wählen (OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, Ollama, LM Studio oder Benutzerdefiniert).
2. `API Base URL` (meist mit `/v1`) und `API Key` eingeben (gespeicherte Schlüssel werden nie an den Browser zurückgesendet; leer lassen behält den gespeicherten Wert).
3. **Verbindung testen** anklicken, um Erreichbarkeit, Latenz (`ms`) und Modellanzahl zu prüfen.
4. Über **Modelle vom Upstream laden** `/models` abrufen und mit Klick, `Ctrl/⌘+Klick` oder `↑ / ↓` die Sprach-Positionen `1–20` festlegen.

---

## 3. Multi-Speaker-Isolation & Denkmodus (`reasoning_effort`)

Bis zu 10 Lautsprecher laufen jeweils in einem eigenen Node.js-Subprozess und Arbeitsverzeichnis. Bei Verbindungsabbrüchen erfolgt automatisches Exponentielles Backoff (bis zu 3 Versuche); alternativ kann jeder Lautsprecher einzeln neu gestartet werden.

| Option | Parameter | Hinweis |
|---|---|---|
| **Standard** | *(nicht gesendet)* | Maximale Kompatibilität (bei `HTTP 400` verwenden) |
| **Minimal / Niedrig / Mittel / Hoch** | `minimal` / `low` / `medium` / `high` | Steuert die Denktiefe pro Lautsprecher |

---

## 4. Umgebungsvariablen & Sicherheit

| Variable | Standard | Beschreibung |
|---|---|---|
| `PORT` | `36592` | Port der Web-Konsole |
| `MIPAIAI_CONFIG_DIR` | `/app/config` | Speicherort für `default.yaml` (atomares Schreiben, `0600`) |
| `AUTH_USERNAME_FILE` / `AUTH_PASSWORD_FILE` / `AUTH_SECRET_FILE` | — | Empfohlene Docker-Secret-Dateien (Passwort ≥ 12 Zeichen, Secret ≥ 32 Zeichen) |
| `COOKIE_SECURE` | `false` | Hinter HTTPS-Reverse-Proxy auf `true` setzen (aktiviert zusätzlich HSTS) |
| `MIPAIAI_BLOCK_PRIVATE_UPSTREAM` | `false` | Auf `true` setzen, um private/lokale Upstream-Hosts zu blockieren (Cloud-Metadaten sind immer blockiert) |

Healthcheck-Endpunkt: `GET /healthz` → `{"ok":true,"version":"...","state":"..."}`
