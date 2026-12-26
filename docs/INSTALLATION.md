<div align="center">

# 🚀 完整安装与部署教程

[← 返回主页](../README.md) · [配置教程](./CONFIGURATION.md) · [语音指令](./VOICE_COMMANDS.md) · [安全说明](./SECURITY.md)

</div>

---

> [!TIP]
> `mi-paiai` **100% 开源免费（MIT 协议）**，官方多架构镜像免费托管于 GHCR，支持 `linux/amd64`、`linux/arm64`、`linux/arm/v7`（群晖 / 威联通 / 飞牛 / 小米 NAS / 树莓派 / 通用 Linux 服务器）。

## 1. 架构支持

| 硬件平台 | 镜像架构 |
|---|---|
| x86_64 服务器 / PC / 群晖 / 飞牛 | `linux/amd64` |
| ARM64 NAS / 树莓派 4/5 / Apple Silicon | `linux/arm64` |
| 32 位 ARMv7 设备 | `linux/arm/v7` |

Docker 会自动匹配宿主机架构，无需手动指定平台后缀。

---

## 2. Docker Compose 部署（推荐）

### 2.1 拉取仓库

```bash
git clone https://github.com/clawpai/mi-paiai.git
cd mi-paiai
```

### 2.2 准备持久化目录与凭据

```bash
mkdir -p data/config data/secrets

printf '%s\n' 'admin' > data/secrets/auth_username
openssl rand -base64 24 > data/secrets/auth_password
openssl rand -base64 48 > data/secrets/auth_secret

chmod 600 data/secrets/*
sudo chown -R 1000:1000 data
```

> 凭据长度要求：`auth_username` ≥ 3 位，`auth_password` ≥ 12 位，`auth_secret` ≥ 32 位。

### 2.3 启动服务

```bash
docker compose pull
docker compose up -d
docker compose ps
```

访问 `http://<服务器IP>:36592`，查看随机密码：

```bash
cat data/secrets/auth_password
```

---

## 3. NAS 大容量数据盘部署

建议将持久化目录放在大容量数据卷中：

```yaml
volumes:
  - /mnt/storage/docker/mi-paiai/config:/app/config
  - /mnt/storage/docker/mi-paiai/secrets:/run/secrets:ro
```

> 只调整本项目自己的挂载路径，切勿改动 NAS 系统的 Docker `overlay2` 或官方系统容器。

---

## 4. Host 网络模式（Bridge 无法联网时）

如遇到容器启动成功但无法访问小米或 AI 接口、DNS 解析超时，可在 `docker-compose.yml` 中改用 `host` 网络：

```yaml
services:
  mi-paiai:
    network_mode: host
    # 启用 network_mode: host 后请移除 ports 段落
```

---

## 5. 更新与卸载

### 更新镜像（保留所有配置）

```bash
docker compose pull
docker compose up -d --remove-orphans
```

### 卸载

```bash
docker compose down
```

如需彻底清除本地配置与密钥，再手动删除项目目录下的 `data/`。

---

## 6. 环境变量说明

| 变量名 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `36592` | Web 控制台监听端口 |
| `MIPAIAI_CONFIG_DIR` | `/app/config` | 配置文件目录 |
| `AUTH_USERNAME_FILE` / `AUTH_USERNAME` | — | 控制台登录用户名（推荐 `_FILE` 挂载） |
| `AUTH_PASSWORD_FILE` / `AUTH_PASSWORD` | — | 登录密码（≥ 12 字符） |
| `AUTH_SECRET_FILE` / `AUTH_SECRET` | — | Session 签名密钥（≥ 32 字符） |
| `COOKIE_SECURE` | `false` | 经由 HTTPS 反向代理访问时设为 `true`（同时自动开启 HSTS） |
| `MIPAIAI_BLOCK_PRIVATE_UPSTREAM` | `false` | 设为 `true` 时额外禁止 AI 上游指向内网/回环 IP（如不使用本地 Ollama 时可开启） |

---

## 7. 源码构建与验证

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm privacy-check
pnpm audit --audit-level high
pnpm typecheck
pnpm test
docker build -t mi-paiai:local .
```

---

## 8. 常见问题排查

```bash
# 查看容器状态与健康检查
docker ps --filter name=mi-paiai
docker inspect mi-paiai --format '{{.State.Health.Status}}'
curl -fsS http://127.0.0.1:36592/healthz

# 查看容器日志
docker logs --tail 100 mi-paiai
```

- **Permission denied**：确认宿主机目录已赋权给 UID/GID `1000`：`sudo chown -R 1000:1000 data && sudo chmod 700 data/config data/secrets && sudo chmod 600 data/secrets/*`。
- **小米登录要求验证码**：在音箱管理卡片中优先填写 `PassToken`，切勿将 `PassToken` 粘贴到公开 Issue 或截图中。
