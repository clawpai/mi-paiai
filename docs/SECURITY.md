<div align="center">

# 🔐 安全、隐私与故障排查

[← 返回主页](../README.md) · [安装教程](./INSTALLATION.md) · [配置教程](./CONFIGURATION.md) · [语音指令](./VOICE_COMMANDS.md)

</div>

---

## 1. 纵深安全设计

| 安全领域 | 已实施机制 |
|---|---|
| **身份认证** | 所有配置/状态/日志 API 均需登录；HMAC-SHA256 恒定时间比较；失败 5 次自动限流 15 分钟 |
| **会话安全** | `HttpOnly` + `SameSite=Lax` 签名 Cookie；服务端维护会话绝对过期时间；登出即时吊销 |
| **跨站与请求限制** | `Origin` 与 `Sec-Fetch-Site` 阻断 CSRF；敏感写接口与上游探测接口均有限流；`COOP` / `CORP` / `CSP` / `X-Frame-Options: DENY` 安全响应头 |
| **SSRF 防护** | 无条件阻断云元数据地址（`169.254.169.254`、`metadata.google.internal`、`100.100.100.200` 等）；禁止重定向跟随；可选 `MIPAIAI_BLOCK_PRIVATE_UPSTREAM=true` 禁止内网探测；响应体流式硬上限 2 MiB |
| **密钥与配置安全** | 配置读取接口永不回传密码 / `PassToken` / API Key / TTS Token；空输入自动保留旧值；随机临时文件原子重命名 + `0600` 权限 |
| **日志脱敏** | 统一脱敏器自动清除小米 `PassToken`、Bearer Token、OpenAI / Anthropic / Gemini / xAI / Groq / NVIDIA / GitHub 密钥、JSON 凭据字段及 URL 内嵌密码 |
| **容器与运行时** | 非 `root` (`node:1000`)、只读根文件系统、`--cap-drop ALL`、`no-new-privileges`、512 MiB 内存与 200 PIDs 限额、`SIGTERM` 优雅清理子进程与临时目录 |
| **依赖安全** | CI 强制运行 `pnpm privacy-check` 与 `pnpm audit --audit-level high`，当前 **0 已知安全漏洞** |

---

## 2. 发布前隐私自查

```bash
pnpm privacy-check
```

自动扫描范围包括：
- GitHub Token（`ghp_` / `github_pat_` 等）
- OpenAI / Anthropic / xAI / Google / Groq / NVIDIA API Key
- PEM 私钥与带账号密码的 URL
- 小米 `PassToken`（`V1:...`）
- 私有 IPv4 地址
- 敏感文件误提交（`.mi.json`、`.env`、`config/default.yaml`）
- 可通过 `PRIVACY_BLOCKED_LITERALS` 环境变量追加自定义关键词检查

---

## 3. 切勿提交或公开以下信息

```text
data/
config/default.yaml
secrets/
.mi.json
.env
容器导出的环境变量
真实家庭网络截图与未脱敏日志
```

如不慎泄露令牌：请**立即在对应平台吊销并轮换密钥**，然后清理本地 secret 文件并重建仓库历史。

---

## 4. 网络部署建议

- 仅在局域网、Tailscale / WireGuard VPN 或受信任的反向代理后访问 `36592` 端口；
- 经由 HTTPS 反向代理访问时，设置环境变量 `COOKIE_SECURE=true`（自动启用 Secure Cookie 与 HSTS）；
- 若不需要连接本机 Ollama / LM Studio 等内网服务，可额外设置 `MIPAIAI_BLOCK_PRIVATE_UPSTREAM=true`。

---

## 5. 快速故障排查

```bash
# 1. 检查轻量健康探针
curl -fsS http://127.0.0.1:36592/healthz

# 2. 检查容器健康状态与日志
docker inspect mi-paiai --format '{{.State.Health.Status}}'
docker logs --tail 200 mi-paiai
```

| 现象 | 排查建议 |
|---|---|
| 服务在线但音箱无回复 | 在控制台 **AI 服务** 点击 **测试连接**；检查小米 ID / `PassToken` / `did`、唤醒关键词与实时日志报错 |
| 上游返回 `HTTP 400` | 所选模型可能不支持 `reasoning_effort`，在音箱卡片中将 **思考等级** 改为 **默认** |
| 某台音箱掉线 | 系统会自动指数退避重连（最多 3 次）；也可在 **音箱管理** 点击该卡片的 **重启** 按钮单独重启，不影响其他音箱 |
| 保存配置后短暂显示「启动中」 | 正常的热重载过程，仅重启音箱 Worker 进程，几秒内自动恢复 |
