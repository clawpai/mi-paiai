# 安全策略 / Security Policy

[中文](#支持的版本) · [English](#english)

---

## 支持的版本

仅最新 release tag 与 `master` 分支接受安全修复。

## 报告漏洞

请通过 GitHub 的 **Security → Report a vulnerability** 私密渠道报告，
不要创建公开 Issue，也不要在任何渠道粘贴：

- 小米账号、密码、PassToken
- 模型 API Key、TTS Token
- 面板密码与会话 Cookie
- 家庭 IP、私有域名、NAS 路径
- 未脱敏的完整日志

## 响应流程

1. 确认收到报告（通常 3 天内）。
2. 复现并评估影响范围。
3. 在私有分支修复并测试。
4. 发布新版本并在 Release Notes 中致谢（如你希望署名）。

## 使用者自查

```bash
pnpm privacy-check
```

仓库的 CI 也会在每次构建前运行相同的检查。
如发现密钥曾出现在 Git 历史中，仅删除文件是不够的：请先轮换密钥，再重建仓库历史。

---

<a id="english"></a>

## English

### Supported Versions

Only the latest release tag and the `master` branch receive security fixes.

### Reporting a Vulnerability

Please report security issues privately via GitHub **Security → Report a vulnerability**.
Do **not** open a public issue, and never paste any of the following in public channels:

- Xiaomi account IDs, passwords, or `PassToken` values
- LLM API keys or TTS tokens
- Web console passwords or session cookies
- Home/LAN IP addresses, private domains, or NAS paths
- Unredacted runtime logs

### Response Process

1. Acknowledge receipt of the report (typically within 3 days).
2. Reproduce and assess impact.
3. Develop and verify the fix on a private branch.
4. Publish a new release and credit the reporter in the Release Notes (if desired).

### Self-Check Before Committing

```bash
pnpm privacy-check
```

Repository CI runs the exact same check on every build.
If a secret was ever committed to Git history, deleting the file alone is not enough — revoke and rotate the credential immediately, then rewrite repository history.
