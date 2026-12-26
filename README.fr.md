<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — Passerelle IA Open Source 100 % Gratuite pour enceintes XiaoAI" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_Gratuit_%26_Open_Source-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="100% Gratuit & Open Source"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 Langues / Languages (7) :</strong><br/>
  <a href="./README.md">🇨🇳 简体中文</a> ·
  <a href="./README.en.md">🇺🇸 English</a> ·
  <a href="./README.ja.md">🇯🇵 日本語</a> ·
  <a href="./README.ko.md">🇰🇷 한국어</a> ·
  <a href="./README.de.md">🇩🇪 Deutsch</a> ·
  <strong>🇫🇷 Français</strong> ·
  <a href="./README.es.md">🇪🇸 Español</a>
</p>

<p>
  <a href="#-fonctionnalités">✨ Fonctionnalités</a> ·
  <a href="#-architecture">🧭 Architecture</a> ·
  <a href="#-démarrage-rapide">🚀 Démarrage rapide</a> ·
  <a href="#-sécurité">🔐 Sécurité</a> ·
  <a href="#-documentation">📚 Documentation</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100 % Ouvert & Gratuit pour Toujours
> **`mi-paiai` est un projet communautaire entièrement ouvert et 100 % gratuit sous licence MIT.**
> - **Toujours gratuit** : aucun abonnement, aucune fonctionnalité payante, aucune clé de licence, aucune publicité et aucune télémétrie.
> - **Entièrement ouvert** : tout le code source est libre d'utilisation, d'auto-hébergement, de modification et de redistribution. Utilisez simplement votre clé API ou un modèle local gratuit (Ollama, LM Studio, vLLM).

> [!IMPORTANT]
> Ce projet communautaire n'est affilié ni à Xiaomi ni à aucun fournisseur d'IA. **N'exposez jamais le port d'administration (`36592`) directement sur Internet.**

---

## ✨ Fonctionnalités

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 Isolation Complète Multi-Enceintes</h3>
      Chaque enceinte XiaoAI s'exécute dans son propre sous-processus Node.js et répertoire isolé. Jetons, historiques, modèles et niveaux de raisonnement restent séparés, avec <b>redémarrage individuel</b> et <b>reprise automatique après incident</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Console Web Bleu Ciel</h3>
      Interface moderne en 6 sections (Aperçu, Enceintes, Services IA, Dialogue, TTS, Journaux en direct) adaptée bureau et mobile, avec raccourci <code>Ctrl/⌘+S</code> et suivi intelligent des journaux.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Rechargement à Chaud Instantané</h3>
      La sauvegarde recharge automatiquement les workers <b>sans redémarrer le conteneur Docker</b>. Inclut un <b>test de latence IA</b>, la <b>découverte des modèles <code>/models</code></b> et un <b>lecteur d'aperçu TTS</b>.
    </td>
    <td width="50%" valign="top">
      <h3>🤖 35+ Fournisseurs IA & Contrôle Vocal</h3>
      Préréglages prêts à l'emploi (OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, New API, Ollama, LM Studio…) et changement vocal local des modèles (1–20) et du niveau <code>reasoning_effort</code>.
    </td>
  </tr>
</table>

---

## 🧭 Architecture

```mermaid
flowchart LR
    A["🔊 Enceinte A"] --> W1["📦 Worker Isolé A"]
    B["🔊 Enceinte B"] --> W2["📦 Worker Isolé B"]
    W1 --> P["🤖 API compatible OpenAI / Ollama"]
    W2 --> P
    UI["💻 Console Web"] --> M["⚙️ Gestionnaire de processus"]
    M --> W1
    M --> W2
    C[("🔒 config/default.yaml (0600)")] --> M
```

---

## 🚀 Démarrage rapide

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

Accédez à `http://<IP_SERVEUR_OU_NAS>:36592` puis consultez le mot de passe généré :

```bash
cat data/secrets/auth_password
```

---

## 🔐 Sécurité

- Authentification à temps constant, limitation anti-bruteforce, expiration de session côté serveur, cookies `HttpOnly` + `SameSite=Lax`
- Protection CSRF (`Origin` / `Sec-Fetch-Site`), blocage SSRF des métadonnées cloud, masquage automatique des clés dans les journaux
- Conteneur non-root (`UID 1000`), système de fichiers en lecture seule, `--cap-drop ALL`, sonde `/healthz`, arrêt propre `SIGTERM` et **0 vulnérabilité connue**

---

## 📚 Documentation

- 📘 **[Guide complet de configuration et d'installation (Français)](./docs/i18n/fr/CONFIGURATION.md)**
- 🌐 **Autres langues** : [简体中文](./docs/CONFIGURATION.md) · [English](./docs/i18n/en/CONFIGURATION.md) · [日本語](./docs/i18n/ja/CONFIGURATION.md) · [한국어](./docs/i18n/ko/CONFIGURATION.md) · [Deutsch](./docs/i18n/de/CONFIGURATION.md) · [Español](./docs/i18n/es/CONFIGURATION.md)
- 📄 [Licence MIT](./LICENSE) · [Politique de sécurité](./SECURITY.md) · [Crédits amont](./NOTICE.md)

---

<div align="center">

**📄 Licence : [MIT License](./LICENSE) — 100 % Gratuit & Open Source pour Toujours**

</div>
