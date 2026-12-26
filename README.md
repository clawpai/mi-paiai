<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — 完全免费的开源小爱音箱大模型网关" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_完全免费_·_开源开放-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="100% 免费开源"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 多语言文档 / Languages (7)：</strong><br/>
  <strong>🇨🇳 简体中文</strong> ·
  <a href="./README.en.md">🇺🇸 English</a> ·
  <a href="./README.ja.md">🇯🇵 日本語</a> ·
  <a href="./README.ko.md">🇰🇷 한국어</a> ·
  <a href="./README.de.md">🇩🇪 Deutsch</a> ·
  <a href="./README.fr.md">🇫🇷 Français</a> ·
  <a href="./README.es.md">🇪🇸 Español</a>
</p>

<p>
  <a href="#-核心亮点">✨ 核心亮点</a> ·
  <a href="#-架构与隔离">🧭 架构设计</a> ·
  <a href="#-极速部署">🚀 极速部署</a> ·
  <a href="#-语音指令速查">🗣️ 语音指令</a> ·
  <a href="#-安全与隐私加固">🔐 安全加固</a> ·
  <a href="#-完整文档中心">📚 文档中心</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100% 完全开放 · 永久完全免费
> **`mi-paiai` 是一个完全开放、完全免费的开源社区项目（MIT 许可证）。**
> - **永久免费**：无任何付费功能、无会员分级、无授权码、无隐藏收费、无广告、无数据收集与遥测。
> - **完全开放**：全部源码公开，欢迎自由部署、二次开发、修改与分发。你只需使用自己的大模型 API Key（或免费本地模型如 Ollama / LM Studio）即可运行。

> [!IMPORTANT]
> 本项目为非官方开源社区项目，与小米及任何 AI 厂商均无隶属关系。如小米接口变动可能导致功能暂时受影响。**请勿将管理控制台端口（默认 `36592`）直接暴露到公网。**

---

## ✨ 核心亮点

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 多音箱完全隔离</h3>
      每台音箱运行在独立的 Node.js 子进程与独立工作目录中，小米令牌缓存、对话上下文、模型与思考等级彻底隔离，互不串线；支持<b>单台音箱独立重启</b>与<b>崩溃退避自恢复</b>。
    </td>
    <td width="50%" valign="top">
      <h3>🎨 天蓝色 Apple 风网页控制台</h3>
      概览、音箱管理、AI 服务、对话行为、语音合成、实时日志六大分区清晰直观，全面适配桌面端与移动端；支持 <code>Ctrl/⌘+S</code> 快捷保存与未保存提示。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ 配置保存即热生效</h3>
      运行期间修改配置并点击保存，系统自动无缝热重载音箱进程，<b>无需重启 Docker 容器</b>；内置<b>一键测试 AI 连接（测延迟）</b>与<b>一键拉取上游模型</b>。
    </td>
    <td width="50%" valign="top">
      <h3>🗣️ 智能语音切模型 & 思考等级</h3>
      动口即可切换模型与思考深度！支持 <b>1~20 号语音序号</b>（中文数字/阿拉伯数字）、模型全名及模糊名称匹配，并支持随时语音查询可用指令。
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🤖 内置 35+ AI 厂商预设</h3>
      开箱即用支持 OpenAI、Claude、Gemini、DeepSeek、Grok、智谱 GLM、通义千问、Kimi、豆包、混元、OpenRouter、New API、Ollama、LM Studio 等任意 OpenAI 兼容接口。
    </td>
    <td width="50%" valign="top">
      <h3>🔐 纵深安全与隐私加固</h3>
      恒定时间登录校验、防暴力破解限速、会话服务端过期、CSRF / SSRF 防护、全厂商密钥自动脱敏、原子写入 <code>0600</code> 配置、只读非 root 容器、<b>零依赖高危漏洞</b>。
    </td>
  </tr>
</table>

---

## 🧭 架构与隔离

```mermaid
flowchart LR
    subgraph Speakers["🏠 小爱音箱群（独立账号与设备）"]
        A["🔊 客厅音箱"]
        B["🔊 书房音箱"]
    end

    subgraph Runtime["🛡️ mi-paiai 隔离运行时（Non-Root / Read-Only 容器）"]
        UI["💻 天蓝色网页控制台<br/>Session + CSRF + RateLimit"]
        M["⚙️ 进程管理器<br/>热重载 · 单机重启 · 崩溃自恢复"]
        W1["📦 Worker A<br/>独立进程 + 独立目录"]
        W2["📦 Worker B<br/>独立进程 + 独立目录"]
        C[("🔒 config/default.yaml<br/>原子写入 · 0600 权限")]
    end

    subgraph Upstream["☁️ 任意 OpenAI 兼容接口 / 本地模型"]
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

> 即使多台音箱同时对话、各自切换不同模型或某台音箱意外断线重启，彼此的会话历史、登录缓存与运行状态均完全独立、互不影响。

---

## 🚀 极速部署

### 方式一：Docker Compose（推荐）

```bash
# 1. 拉取仓库
git clone https://github.com/clawpai/mi-paiai.git
cd mi-paiai

# 2. 创建配置与密钥目录（通过只读 secret 文件安全挂载）
mkdir -p data/config data/secrets
printf '%s\n' 'admin' > data/secrets/auth_username
openssl rand -base64 24 > data/secrets/auth_password
openssl rand -base64 48 > data/secrets/auth_secret
chmod 600 data/secrets/*

# 3. 赋权给容器默认 UID/GID 1000 并启动
sudo chown -R 1000:1000 data
docker compose up -d
```

打开浏览器访问 `http://你的服务器或NAS地址:36592`，通过以下命令查看自动生成的初始登录密码：

```bash
cat data/secrets/auth_password
```

<details>
<summary>🐳 <strong>方式二：单条 <code>docker run</code> 命令直接运行</strong>（点击展开）</summary>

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

> 💡 如果在小米 NAS 或部分路由器上遇到容器 bridge 无法联网，可改用 `--network host` 并移除 `-p 36592:36592`。请勿修改 NAS 的官方 Docker daemon、DNS 或路由配置。

</details>

<details>
<summary>📦 <strong>方式三：本地源码开发与构建</strong>（点击展开）</summary>

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm privacy-check   # 隐私与密钥防泄漏扫描
pnpm audit --audit-level high
pnpm typecheck
pnpm test
pnpm build
```

</details>

---

## 🛠️ 三分钟完成首次配置

| 步骤 | 控制台位置 | 操作说明 |
|:---:|---|---|
| **1** | **AI 服务** | 选择 AI 厂商预设（或自定义接口）→ 填写 API Key → 点击 **测试连接** 验证延迟 → 点击 **从上游获取模型** 并拖动/多选排好语音序号 |
| **2** | **音箱管理** | 填写小米账号 ID、密码或 `PassToken`、设备名称（`did`），为每台音箱选择独立模型、思考等级与语音控制开关 |
| **3** | **顶部操作栏** | 点击 **保存配置**（运行中将自动热重载），然后点击 **启动服务**，在 **实时日志** 中查看上线状态与对话记录 |

> 📘 需要详细图解与参数说明？请查看 **[完整配置与厂商教程](./docs/CONFIGURATION.md)**（支持 7 国语言）。

---

## 🗣️ 语音指令速查

开启对应音箱的 **语音切换** 后，指令由 `mi-paiai` 本地即时拦截并播报，**不消耗大模型 Token**：

| 场景 | 语音指令示例 | 效果说明 |
|---|---|---|
| 🔢 **按序号切换（1~20）** | `小爱同学，换模型 2` / `切换到第十二个模型` | 按模型目录顺序切换，支持阿拉伯数字与中文数字 |
| 🏷️ **按名称模糊切换** | `小爱同学，切换模型 deepseek` / `换成 claude sonnet` | 忽略大小写、空格和连字符，智能模糊匹配 |
| 🧠 **调整思考等级** | `开启深度思考` / `切换思考等级 中` / `关闭思考` | 动态控制 `reasoning_effort`（默认/最低/低/中/高） |
| 🔎 **查询当前状态** | `当前模型` / `有哪些模型` / `当前思考等级` | 播报当前音箱模型、思考等级或前 10 个模型序号 |
| ❓ **语音指令帮助** | `小爱同学，语音指令` / `怎么切换模型` | 播报常用语音控制命令清单 |

更多用法见 **[语音控制完整教程](./docs/VOICE_COMMANDS.md)**。

---

## 🤖 内置 AI 厂商生态

| 分类 | 内置预设 |
|---|---|
| **🌐 聚合 / 中转** | Sub2API · New API · One API · OpenCode Zen · OpenRouter · AiHubMix |
| **🌍 国际主流** | OpenAI · Anthropic (Claude) · Google Gemini · xAI (Grok) · Mistral · Groq · Perplexity · Cohere · Together · Cerebras · DeepInfra · Fireworks · GitHub Models · NVIDIA NIM |
| **🇨🇳 国内主流** | DeepSeek · 智谱 GLM · 通义千问 · 月之暗面 Kimi · MiniMax · 火山方舟（豆包）· 腾讯混元 · 阶跃星辰 · 零一万物 · 硅基流动 · 魔搭 ModelScope |
| **🏠 本地 / 自建** | Ollama · LM Studio · vLLM / SGLang · Azure OpenAI · **任意 OpenAI 兼容接口** |

> 部分模型不支持 `reasoning_effort` 参数；若上游返回 `HTTP 400`，将该音箱的思考等级设为 **默认** 即可。

---

## 🔐 安全与隐私加固

| 防护层面 | 实现机制 |
|---|---|
| **🔑 身份认证与会话** | 恒定时间 HMAC 比较防时序攻击 · 登录失败 5 次自动限流 · 服务端绝对过期校验 · `HttpOnly` + `SameSite=Lax` Cookie（支持 `COOKIE_SECURE=true` 自动开启 HSTS） |
| **🛡️ 请求与边界防护** | Origin / `Sec-Fetch-Site` 阻断跨站请求（CSRF）· 云元数据地址 SSRF 阻断（`169.254.169.254` 等，支持 `MIPAIAI_BLOCK_PRIVATE_UPSTREAM=true`）· 流式响应体积硬上限 |
| **🙈 密钥全链路保护** | 配置 API 永不回传已保存的密码/PassToken/API Key · 留空自动保留原值 · 原子写文件 + `0600` 权限 · 日志与错误自动脱敏主流厂商 Key / PassToken / 凭据 URL |
| **📦 容器最小权限** | 非 `root` (`node:1000`) · 只读根文件系统 · `--cap-drop ALL` · `no-new-privileges` · 内存 512 MiB & 200 PIDs 限制 · `/healthz` 健康探针 · `SIGTERM` 优雅清理子进程 |
| **🔍 持续安全审计** | CI 强制执行 `pnpm privacy-check` 隐私防泄漏扫描 + `pnpm audit --audit-level high`（当前 **0 已知漏洞**） |

详情请查阅 **[安全、隐私与故障排查指南](./docs/SECURITY.md)** 及 **[安全策略](./SECURITY.md)**。

---

## 📚 完整文档中心

| 语言 | README | 配置与部署文档 |
|---|---|---|
| 🇨🇳 **简体中文** | [README.md](./README.md) | [安装教程](./docs/INSTALLATION.md) · [配置教程](./docs/CONFIGURATION.md) · [语音指令](./docs/VOICE_COMMANDS.md) · [安全说明](./docs/SECURITY.md) |
| 🇺🇸 **English** | [README.en.md](./README.en.md) | [Configuration & Setup Guide](./docs/i18n/en/CONFIGURATION.md) |
| 🇯🇵 **日本語** | [README.ja.md](./README.ja.md) | [設定・デプロイガイド](./docs/i18n/ja/CONFIGURATION.md) |
| 🇰🇷 **한국어** | [README.ko.md](./README.ko.md) | [설정 및 배포 가이드](./docs/i18n/ko/CONFIGURATION.md) |
| 🇩🇪 **Deutsch** | [README.de.md](./README.de.md) | [Konfigurations- & Installationsanleitung](./docs/i18n/de/CONFIGURATION.md) |
| 🇫🇷 **Français** | [README.fr.md](./README.fr.md) | [Guide de configuration et d'installation](./docs/i18n/fr/CONFIGURATION.md) |
| 🇪🇸 **Español** | [README.es.md](./README.es.md) | [Guía de configuración e instalación](./docs/i18n/es/CONFIGURATION.md) |

其他项目文档：[贡献指南](./CONTRIBUTING.md) · [安全策略](./SECURITY.md) · [上游署名与修改说明](./NOTICE.md) · [配置模板](./config.example.yaml)

---

## 🙏 上游致谢与开源精神

`mi-paiai` 是一个独立维护、永久免费的开源衍生项目：
- 最初的 Web / CLI 单仓结构改自 [`zhuzhu88920/migpt-ultimate`](https://github.com/zhuzhu88920/migpt-ultimate)。
- 核心音箱通信继续基于 [`idootop/migpt-next`](https://github.com/idootop/migpt-next) 及 `@mi-gpt/*` 生态包。
- 详细修改范围、版权与商标声明请见 [NOTICE.md](./NOTICE.md)。

感谢所有上游作者、开源社区与每一位提交反馈的朋友！

---

<div align="center">

**📄 开源协议：[MIT License](./LICENSE) — 100% 完全开放 · 永久免费使用、修改与分享**

如果这个免费开源项目对你有帮助，欢迎点一个 ⭐ Star 支持社区持续维护！

</div>
