<div align="center">

# ⚙️ Guide de configuration et d'installation (Français)

**🌐 Langues / Languages (7) :**
[🇨🇳 简体中文](../../CONFIGURATION.md) ·
[🇺🇸 English](../en/CONFIGURATION.md) ·
[🇯🇵 日本語](../ja/CONFIGURATION.md) ·
[🇰🇷 한국어](../ko/CONFIGURATION.md) ·
[🇩🇪 Deutsch](../de/CONFIGURATION.md) ·
**🇫🇷 Français** ·
[🇪🇸 Español](../es/CONFIGURATION.md)

[← Retour au README français](../../../README.fr.md) · [Exemple YAML](../../../config.example.yaml)

</div>

---

> [!TIP]
> **`mi-paiai` est 100 % gratuit et Open Source (licence MIT).** Toute la configuration s'effectue depuis la console web, avec **rechargement à chaud automatique des workers sans redémarrer le conteneur Docker**.

## 1. Sections de la console web

| Section | Utilisation |
|---|---|
| 📊 **Aperçu** | État global du service, pastilles par enceinte, résumé de configuration et 5 derniers journaux |
| 🔊 **Enceintes** | Comptes Xiaomi séparés, noms d'appareil (`did`), modèles, niveaux de raisonnement et **redémarrage individuel** |
| 🤖 **Services IA** | 35+ préréglages ou URL compatible OpenAI, **test de connexion (latence)**, import `/models` et classement vocal |
| 💬 **Dialogue** | Prompt système (personnalité) et mots-clés de déclenchement (jusqu'à 20) |
| 🔈 **Synthèse vocale (TTS)** | Préréglages par modèle & `TTS Command (SIID/AIID)` personnalisable (`L05C=[5,3]`, `LX06=[5,1]`, `OH2P=[7,3]`, surcharge par enceinte), Volcano Engine TTS et **aperçu audio dans le navigateur** |
| 📜 **Journaux en direct** | Filtre par enceinte/type, défilement automatique intelligent et effacement en un clic |

---

## 2. Configurer le fournisseur IA et l'ordre des modèles

1. Ouvrez **Services IA** et choisissez un préréglage (OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, OpenRouter, Ollama, LM Studio ou Personnalisé).
2. Renseignez l'`API Base URL` (généralement terminée par `/v1`) et l'`API Key` (les clés enregistrées ne sont jamais renvoyées au navigateur ; laisser vide conserve la valeur existante).
3. Cliquez sur **Tester la connexion** pour vérifier la latence (`ms`) et le nombre de modèles disponibles.
4. Cliquez sur **Récupérer les modèles** puis classez les positions vocales `1–20` par clic, `Ctrl/⌘+clic` ou `↑ / ↓`.

---

## 3. Isolation multi-enceintes et niveau de réflexion (`reasoning_effort`)

Jusqu'à 10 enceintes fonctionnent chacune dans un sous-processus Node.js et un répertoire dédiés. En cas d'incident réseau, une reprise automatique avec backoff exponentiel est effectuée (jusqu'à 3 tentatives) ; chaque enceinte peut aussi être redémarrée indépendamment.

| Option | Paramètre | Remarque |
|---|---|---|
| **Par défaut** | *(omis)* | Compatibilité maximale (à utiliser en cas de `HTTP 400`) |
| **Minimal / Bas / Moyen / Élevé** | `minimal` / `low` / `medium` / `high` | Ajuste la profondeur de raisonnement par enceinte |

---

## 4. Variables d'environnement et sécurité

| Variable | Défaut | Description |
|---|---|---|
| `PORT` | `36592` | Port d'écoute de la console web |
| `MIPAIAI_CONFIG_DIR` | `/app/config` | Répertoire persistant pour `default.yaml` (écriture atomique `0600`) |
| `AUTH_USERNAME_FILE` / `AUTH_PASSWORD_FILE` / `AUTH_SECRET_FILE` | — | Fichiers secrets Docker recommandés (mot de passe ≥ 12 car., secret ≥ 32 car.) |
| `COOKIE_SECURE` | `false` | Mettre à `true` derrière un reverse proxy HTTPS (active aussi HSTS) |
| `MIPAIAI_BLOCK_PRIVATE_UPSTREAM` | `false` | Mettre à `true` pour bloquer les hôtes IA privés/locaux (les métadonnées cloud sont toujours bloquées) |

Sonde de santé : `GET /healthz` → `{"ok":true,"version":"...","state":"..."}`
