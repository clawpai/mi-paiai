<div align="center">

<img src="./docs/banner.svg" alt="mi-paiai — 100% 무료 오픈소스 샤오아이 AI 게이트웨이" width="900">

<br/>

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/100%25_완전_무료_·_오픈소스-MIT_License-10B981?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="100% 무료 오픈소스"></a>
  <a href="https://github.com/clawpai/mi-paiai/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/clawpai/mi-paiai/docker.yml?style=for-the-badge&label=CI%20Build&logo=githubactions&logoColor=white" alt="CI Status"></a>
  <a href="https://github.com/clawpai/mi-paiai/pkgs/container/mi-paiai"><img src="https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64%20%7C%20armv7-0A84FF?style=for-the-badge&logo=docker&logoColor=white" alt="GHCR Multi-Arch"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-%E2%89%A520-34C759?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js >= 20"></a>
</p>

<p>
  <strong>🌐 언어 선택 / Languages (7):</strong><br/>
  <a href="./README.md">🇨🇳 简体中文</a> ·
  <a href="./README.en.md">🇺🇸 English</a> ·
  <a href="./README.ja.md">🇯🇵 日本語</a> ·
  <strong>🇰🇷 한국어</strong> ·
  <a href="./README.de.md">🇩🇪 Deutsch</a> ·
  <a href="./README.fr.md">🇫🇷 Français</a> ·
  <a href="./README.es.md">🇪🇸 Español</a>
</p>

<p>
  <a href="#-주요-기능">✨ 주요 기능</a> ·
  <a href="#-아키텍처">🧭 아키텍처</a> ·
  <a href="#-빠른-시작">🚀 빠른 시작</a> ·
  <a href="#-보안-강화">🔐 보안</a> ·
  <a href="#-문서">📚 문서</a>
</p>

</div>

---

> [!TIP]
> ### 💚 100% 공개 · 평생 완전 무료
> **`mi-paiai`는 MIT 라이선스로 배포되는 완전 무료·완전 오픈소스 커뮤니티 프로젝트입니다.**
> - **평생 무료**: 유료 플랜, 기능 제한, 라이선스 키, 광고, 텔레메트리(데이터 수집)가 전혀 없습니다.
> - **완전 개방**: 모든 소스 코드가 공개되어 있으며 자유롭게 자체 호스팅, 수정, 재배포할 수 있습니다. 본인의 AI API 키나 무료 로컬 모델(Ollama, LM Studio 등)만 연결하면 바로 사용할 수 있습니다.

> [!IMPORTANT]
> 본 프로젝트는 비공식 오픈소스 커뮤니티 프로젝트이며 Xiaomi 또는 어떤 AI 공급업체와도 제휴 관계가 없습니다. **관리 콘솔 포트(기본 `36592`)를 공용 인터넷에 직접 노출하지 마세요.**

---

## ✨ 주요 기능

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🔊 다중 스피커 완전 격리</h3>
      각 샤오아이(XiaoAI) 스피커는 독립된 Node.js 자식 프로세스와 작업 디렉터리에서 실행됩니다. 토큰 캐시, 대화 맥락, 모델, 사고 수준이 서로 섞이지 않으며 <b>개별 재시작</b>과 <b>오류 자동 복구(지수 백오프)</b>를 지원합니다.
    </td>
    <td width="50%" valign="top">
      <h3>🎨 스카이블루 웹 콘솔</h3>
      개요, 스피커 관리, AI 서비스, 대화 동작, TTS, 실시간 로그 6개 메뉴로 구성되어 데스크톱과 모바일 모두에 최적화되어 있습니다. <code>Ctrl/⌘+S</code> 빠른 저장 및 스마트 로그 자동 추적을 지원합니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ 저장 즉시 핫 리로드</h3>
      설정 저장 시 Docker 컨테이너를 재시작하지 않고 워커만 즉시 반영됩니다. <b>AI 연결 지연 테스트</b>, <b>원클릭 모델 목록 가져오기</b>, <b>TTS 음성 미리듣기</b>를 제공합니다.
    </td>
    <td width="50%" valign="top">
      <h3>🗣️ 음성 모델 & 사고 깊이 전환</h3>
      <b>1~20번 모델 번호</b>, 정확한 이름 또는 퍼지 매칭으로 음성 명령만으로 모델과 추론 깊이(<code>reasoning_effort</code>)를 전환할 수 있습니다.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🤖 35+ AI 공급자 프리셋 내장</h3>
      OpenAI, Claude, Gemini, DeepSeek, Grok, GLM, Qwen, Kimi, OpenRouter, New API, Ollama, LM Studio, vLLM 등 모든 OpenAI 호환 API를 지원합니다.
    </td>
    <td width="50%" valign="top">
      <h3>🔐 심층 보안 및 개인정보 보호</h3>
      상수 시간 인증, 로그인 시도 제한, CSRF/SSRF 차단, API 키/토큰 자동 마스킹, 원자적 <code>0600</code> 설정 저장, 비-root 읽기 전용 컨테이너, <b>알려진 취약점 0건</b>.
    </td>
  </tr>
</table>

---

## 🧭 아키텍처

```mermaid
flowchart LR
    subgraph Speakers["🏠 샤오아이 스피커 (계정 및 컨텍스트 격리)"]
        A["🔊 거실 스피커"]
        B["🔊 서재 스피커"]
    end

    subgraph Runtime["🛡️ mi-paiai 보안 런타임 (Non-Root / Read-Only)"]
        UI["💻 웹 콘솔<br/>Session + CSRF + RateLimit"]
        M["⚙️ 프로세스 매니저<br/>핫 리로드 · 개별 재시작 · 자동 복구"]
        W1["📦 Worker A<br/>독립 프로세스 및 작업 폴더"]
        W2["📦 Worker B<br/>독립 프로세스 및 작업 폴더"]
        C[("🔒 config/default.yaml<br/>원자적 쓰기 · 0600")]
    end

    subgraph Upstream["☁️ OpenAI 호환 API / 로컬 LLM"]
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

## 🚀 빠른 시작

### 방법 1: Docker Compose (권장)

```bash
git clone https://github.com/clawpai/mi-paiai.git
cd mi-paiai

mkdir -p data/config data/secrets
printf '%s\n' 'admin' > data/secrets/auth_username
openssl rand -base64 24 > data/secrets/auth_password
openssl rand -base64 48 > data/secrets/auth_secret
chmod 600 data/secrets/*

# 컨테이너 기본 실행 UID/GID 1000 권한 설정
sudo chown -R 1000:1000 data

docker compose up -d
```

브라우저에서 `http://<서버_또는_NAS_IP>:36592`로 접속하고, 생성된 비밀번호를 확인합니다:

```bash
cat data/secrets/auth_password
```

<details>
<summary>🐳 <strong>방법 2: <code>docker run</code>으로 직접 실행</strong></summary>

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

## 🔐 보안 강화

- 모든 API 로그인 필수, 상수 시간 HMAC 검증, 로그인 무차별 대입 방지 속도 제한 및 서버 측 세션 만료
- `Origin` / `Sec-Fetch-Site` 기반 CSRF 차단 및 클라우드 메타데이터 주소 SSRF 차단
- 저장된 비밀번호·`PassToken`·API 키는 브라우저로 절대 반환되지 않으며 로그/오류에서도 자동 마스킹
- 비-root, 읽기 전용 루트 파일시스템, `--cap-drop ALL`, `/healthz` 헬스체크 및 `SIGTERM` 정상 종료 지원

---

## 📚 문서

- 📘 **[한국어 설정 및 배포 완전 가이드](./docs/i18n/ko/CONFIGURATION.md)**
- 🌐 **다른 언어 가이드**: [简体中文](./docs/CONFIGURATION.md) · [English](./docs/i18n/en/CONFIGURATION.md) · [日本語](./docs/i18n/ja/CONFIGURATION.md) · [Deutsch](./docs/i18n/de/CONFIGURATION.md) · [Français](./docs/i18n/fr/CONFIGURATION.md) · [Español](./docs/i18n/es/CONFIGURATION.md)
- 📄 [MIT 라이선스](./LICENSE) · [보안 정책](./SECURITY.md) · [업스트림 크레딧](./NOTICE.md)

---

<div align="center">

**📄 라이선스: [MIT License](./LICENSE) — 100% 완전 무료 · 영구 오픈소스**

이 무료 오픈소스 프로젝트가 도움이 되었다면 ⭐ Star를 눌러 응원해 주세요!

</div>
