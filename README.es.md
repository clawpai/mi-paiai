<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — Pasarela IA Open Source 100 % Gratuita para altavoces XiaoAI" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_Gratis_%26_Open_Source-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="100% Gratis & Open Source"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 Idiomas / Languages (7):</strong><br/>
  <a href="./README.md">🇨🇳 简体中文</a> ·
  <a href="./README.en.md">🇺🇸 English</a> ·
  <a href="./README.ja.md">🇯🇵 日本語</a> ·
  <a href="./README.ko.md">🇰🇷 한국어</a> ·
  <a href="./README.de.md">🇩🇪 Deutsch</a> ·
  <a href="./README.fr.md">🇫🇷 Français</a> ·
  <strong>🇪🇸 Español</strong>
</p>

<p>
  <a href="#-características">✨ Características</a> ·
  <a href="#-arquitectura">🧭 Arquitectura</a> ·
  <a href="#-inicio-rápido">🚀 Inicio rápido</a> ·
  <a href="#-seguridad">🔐 Seguridad</a> ·
  <a href="#-documentación">📚 Documentación</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100 % Abierto y Gratis para Siempre
> **`mi-paiai` es un proyecto comunitario completamente abierto y 100 % gratuito bajo licencia MIT.**
> - **Gratis para siempre**: sin muros de pago, sin planes Pro, sin claves de licencia, sin anuncios y sin telemetría.
> - **Totalmente abierto**: todo el código fuente está disponible para autoalojar, modificar y compartir libremente. Solo conecta tu propia API key o un modelo local gratuito (Ollama, LM Studio, vLLM).

> [!IMPORTANT]
> Este es un proyecto comunitario no oficial, sin afiliación con Xiaomi ni con ningún proveedor de IA. **Nunca expongas el puerto de administración (`36592`) directamente a Internet público.**

---

## ✨ Características

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 Aislamiento Total Multi-Altavoz</h3>
      Cada altavoz XiaoAI se ejecuta en su propio subproceso Node.js y directorio aislado. Tokens, historiales, modelos y niveles de razonamiento nunca se mezclan, con <b>reinicio individual</b> y <b>recuperación automática ante fallos</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Consola Web Azul Cielo</h3>
      Interfaz adaptable en 6 secciones (Resumen, Altavoces, Servicios IA, Diálogo, TTS y Registros en vivo) para escritorio y móvil, con guardado rápido <code>Ctrl/⌘+S</code> y seguimiento inteligente de logs.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Recarga en Caliente Instantánea</h3>
      Guardar cambios recarga los workers automáticamente <b>sin reiniciar el contenedor Docker</b>. Incluye <b>prueba de conexión IA (latencia)</b>, <b>importación de modelos <code>/models</code></b> y <b>vista previa TTS</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🤖 35+ Proveedores IA y Control por Voz</h3>
      Ajustes predefinidos para OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, New API, Ollama, LM Studio y más, además de cambio local por voz de modelos (1–20) y nivel <code>reasoning_effort</code>.
    </td>
  </tr>
</table>

---

## 🧭 Arquitectura

```mermaid
flowchart LR
    A["🔊 Altavoz A"] --> W1["📦 Worker Aislado A"]
    B["🔊 Altavoz B"] --> W2["📦 Worker Aislado B"]
    W1 --> P["🤖 API compatible OpenAI / Ollama"]
    W2 --> P
    UI["💻 Consola Web"] --> M["⚙️ Gestor de Procesos"]
    M --> W1
    M --> W2
    C[("🔒 config/default.yaml (0600)")] --> M
```

---

## 🚀 Inicio rápido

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

Abre `http://<IP_SERVIDOR_O_NAS>:36592` y consulta la contraseña generada:

```bash
cat data/secrets/auth_password
```

---

## 🔐 Seguridad

- Autenticación de tiempo constante, limitación contra fuerza bruta, expiración de sesión en servidor, cookies `HttpOnly` + `SameSite=Lax`
- Protección CSRF (`Origin` / `Sec-Fetch-Site`), bloqueo SSRF de metadatos en la nube, enmascaramiento automático de claves en logs
- Contenedor sin privilegios root (`UID 1000`), sistema de archivos de solo lectura, `--cap-drop ALL`, sonda `/healthz`, cierre limpio con `SIGTERM` y **0 vulnerabilidades conocidas**

---

## 📚 Documentación

- 📘 **[Guía completa de configuración e instalación (Español)](./docs/i18n/es/CONFIGURATION.md)**
- 🌐 **Otros idiomas**: [简体中文](./docs/CONFIGURATION.md) · [English](./docs/i18n/en/CONFIGURATION.md) · [日本語](./docs/i18n/ja/CONFIGURATION.md) · [한국어](./docs/i18n/ko/CONFIGURATION.md) · [Deutsch](./docs/i18n/de/CONFIGURATION.md) · [Français](./docs/i18n/fr/CONFIGURATION.md)
- 📄 [Licencia MIT](./LICENSE) · [Política de seguridad](./SECURITY.md) · [Créditos upstream](./NOTICE.md)

---

<div align="center">

**📄 Licencia: [MIT License](./LICENSE) — 100 % Gratis y Open Source para Siempre**

</div>
