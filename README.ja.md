<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — 完全無料・オープンソースの XiaoAI 大規模言語モデルゲートウェイ" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_完全無料_·_オープンソース-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="完全無料・オープンソース"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 言語切替 / Languages (7)：</strong><br/>
  <a href="./README.md">🇨🇳 简体中文</a> ·
  <a href="./README.en.md">🇺🇸 English</a> ·
  <strong>🇯🇵 日本語</strong> ·
  <a href="./README.ko.md">🇰🇷 한국어</a> ·
  <a href="./README.de.md">🇩🇪 Deutsch</a> ·
  <a href="./README.fr.md">🇫🇷 Français</a> ·
  <a href="./README.es.md">🇪🇸 Español</a>
</p>

<p>
  <a href="#-主な機能">✨ 主な機能</a> ·
  <a href="#-アーキテクチャ">🧭 アーキテクチャ</a> ·
  <a href="#-クイックスタート">🚀 クイックスタート</a> ·
  <a href="#-セキュリティ対策">🔐 セキュリティ</a> ·
  <a href="#-ドキュメント">📚 ドキュメント</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100% オープン・永久完全無料
> **`mi-paiai` は MIT ライセンスで公開されている完全無料・完全オープンソースのコミュニティプロジェクトです。**
> - **永久無料**：有料プラン・課金機能・ライセンスキー・広告・テレメトリ（データ収集）は一切ありません。
> - **完全オープン**：すべてのソースコードを公開しており、自由にセルフホスト・改変・再配布が可能です。ご自身の AI API キー、または無料のローカルモデル（Ollama / LM Studio 等）だけで動作します。

> [!IMPORTANT]
> 本プロジェクトは非公式のコミュニティプロジェクトであり、Xiaomi および各 AI プロバイダーとは一切関係ありません。**管理画面のポート（デフォルト `36592`）をインターネットに直接公開しないでください。**

---

## ✨ 主な機能

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 複数スピーカーの完全分離</h3>
      各 XiaoAI スピーカーは独立した Node.js 子プロセスと作業ディレクトリで動作します。トークンキャッシュ・会話履歴・モデル・推論レベルが混線せず、<b>個別再起動</b>と<b>クラッシュ自動復旧（指数バックオフ）</b>にも対応。
    </td>
    <td width="50%" valign="top">
      <h3>🎨 スカイブルー Web コンソール</h3>
      概要・スピーカー管理・AI サービス・会話設定・TTS・リアルタイムログの 6 セクション構成。PC・スマホ両対応、<code>Ctrl/⌘+S</code> 保存、自動追従スマートログを搭載。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ 設定保存で即座にホットリロード</h3>
      設定保存時に Docker コンテナを再起動せずワーカーのみ自動リロード。<b>AI 接続＆レイテンシテスト</b>、<b>ワンクリックモデル取得</b>、<b>TTS 音声試聴</b>を内蔵。
    </td>
    <td width="50%" valign="top">
      <h3>🗣️ 音声によるモデル＆推論レベル切替</h3>
      声だけで <b>1〜20 番のモデル番号</b>、モデル名（あいまい一致対応）、思考レベル（<code>reasoning_effort</code>）を即時切替。ローカル処理のため LLM トークンを消費しません。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🤖 35 以上の AI プロバイダープリセット</h3>
      OpenAI、Claude、Gemini、DeepSeek、Grok、GLM、Qwen、Kimi、OpenRouter、New API、Ollama、LM Studio、vLLM など、あらゆる OpenAI 互換 API に対応。
    </td>
    <td width="50%" valign="top">
      <h3>🔐 多層防御セキュリティ</h3>
      定数時間認証、ログイン回数制限、CSRF / クラウドメタデータ SSRF 防御、ログ・エラーからの API キー自動マスク、原子的 <code>0600</code> 設定書込、非 root 読み取り専用コンテナ、<b>既知の脆弱性ゼロ</b>。
    </td>
  </tr>
</table>

---

## 🧭 アーキテクチャ

```mermaid
flowchart LR
    subgraph Speakers["🏠 XiaoAI スピーカー（アカウント・履歴分離）"]
        A["🔊 リビング"]
        B["🔊 書斎"]
    end

    subgraph Runtime["🛡️ mi-paiai セキュアランタイム (Non-Root / Read-Only)"]
        UI["💻 Web コンソール<br/>Session + CSRF + RateLimit"]
        M["⚙️ プロセスマネージャー<br/>ホットリロード · 個別再起動 · 自動復旧"]
        W1["📦 Worker A<br/>独立プロセス＆ディレクトリ"]
        W2["📦 Worker B<br/>独立プロセス＆ディレクトリ"]
        C[("🔒 config/default.yaml<br/>原子書込 · 0600")]
    end

    subgraph Upstream["☁️ OpenAI 互換 API / ローカル LLM"]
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

## 🚀 クイックスタート

### 方法 1：Docker Compose（推奨）

```bash
git clone https://github.com/clawpai/mi-paiai.git
cd mi-paiai

mkdir -p data/config data/secrets
printf '%s\n' 'admin' > data/secrets/auth_username
openssl rand -base64 24 > data/secrets/auth_password
openssl rand -base64 48 > data/secrets/auth_secret
chmod 600 data/secrets/*

# コンテナの実行ユーザー UID/GID 1000 に権限を付与
sudo chown -R 1000:1000 data

docker compose up -d
```

ブラウザで `http://<サーバーまたはNASのIP>:36592` にアクセスし、生成されたパスワードを確認してください：

```bash
cat data/secrets/auth_password
```

<details>
<summary>🐳 <strong>方法 2：<code>docker run</code> で直接起動</strong></summary>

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

</details>

---

## 🔐 セキュリティ対策

- すべての管理 API にログイン必須（定数時間比較・レート制限・サーバー側セッション有効期限）
- CSRF 検証（`Origin` / `Sec-Fetch-Site`）およびクラウドメタデータ向け SSRF ブロック
- パスワード・`PassToken`・API キーはブラウザへ一切返却せず、ログ出力時にも自動マスク
- コンテナは非 root・読み取り専用・全 Linux Capability 削除・`/healthz` ヘルスチェック・`SIGTERM` グレースフル終了に対応

---

## 📚 ドキュメント

- 📘 **[日本語 設定・デプロイ完全ガイド](./docs/i18n/ja/CONFIGURATION.md)**
- 🌐 **他言語ガイド**：[简体中文](./docs/CONFIGURATION.md) · [English](./docs/i18n/en/CONFIGURATION.md) · [한국어](./docs/i18n/ko/CONFIGURATION.md) · [Deutsch](./docs/i18n/de/CONFIGURATION.md) · [Français](./docs/i18n/fr/CONFIGURATION.md) · [Español](./docs/i18n/es/CONFIGURATION.md)
- 📄 [MIT ライセンス](./LICENSE) · [セキュリティポリシー](./SECURITY.md) · [謝辞・クレジット](./NOTICE.md)

---

<div align="center">

**📄 ライセンス：[MIT License](./LICENSE) — 100% 完全無料・永久オープンソース**

役に立ったらぜひ ⭐ Star をお願いします！

</div>
