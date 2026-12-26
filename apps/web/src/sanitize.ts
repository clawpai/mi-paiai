const BLOCKED_METADATA_HOSTS = new Set([
  '169.254.169.254',
  '169.254.170.2',
  '100.100.100.200',
  'metadata.google.internal',
  'metadata.goog',
  'fd00:ec2::254',
  '[fd00:ec2::254]',
]);

function isPrivateHostLiteral(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/gu, '');
  if (host === 'localhost' || host === '::1' || host === '0.0.0.0' || host.endsWith('.local')) {
    return true;
  }
  if (/^127\./u.test(host) || /^10\./u.test(host) || /^192\.168\./u.test(host) || /^169\.254\./u.test(host)) {
    return true;
  }
  if (/^172\.(?:1[6-9]|2\d|3[01])\./u.test(host)) {
    return true;
  }
  if (/^(?:fc|fd|fe80:)/iu.test(host)) {
    return true;
  }
  return false;
}

export function sanitizeSecretText(value: string): string {
  return value
    .replace(/https?:\/\/[^\s/:@]+:[^\s/@]+@/giu, 'https://[REDACTED]@')
    .replace(/V1:[A-Za-z0-9+/=]{16,}/gu, '[REDACTED_PASSTOKEN]')
    .replace(
      /\b(passToken|pass_token|apiKey|api_key|accessToken|access_token|password|secret|token)=([^;&\s,]+)/giu,
      '$1=[REDACTED]',
    )
    .replace(
      /"(passToken|pass_token|apiKey|api_key|accessToken|access_token|password|secret|token)"\s*:\s*"[^"]*"/giu,
      '"$1":"[REDACTED]"',
    )
    .replace(/Bearer[;\s]+[A-Za-z0-9._-]+/giu, 'Bearer [REDACTED]')
    .replace(/\b(?:sk-(?:ant-)?[A-Za-z0-9._-]{8,}|xai-[A-Za-z0-9._-]{12,}|AIza[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9_-]{16,}|nvapi-[A-Za-z0-9_-]{16,})\b/gu, '[REDACTED_API_KEY]')
    .replace(/\b(?:github_pat_|gh[pousr]_)[A-Za-z0-9_]{16,}\b/gu, '[REDACTED_TOKEN]');
}

export function assertSafeUpstreamUrl(rawUrl: string, field = 'API Base URL'): URL {
  let endpoint: URL;
  try {
    endpoint = new URL(rawUrl);
  } catch {
    throw new Error(`${field} 必须是有效的 URL`);
  }
  if (endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') {
    throw new Error(`${field} 必须使用 http 或 https`);
  }
  if (endpoint.username || endpoint.password) {
    throw new Error(`${field} 不能包含账号密码`);
  }
  const normalizedHost = endpoint.hostname.toLowerCase();
  if (BLOCKED_METADATA_HOSTS.has(normalizedHost)) {
    throw new Error(`${field} 不允许访问云元数据地址`);
  }
  if (process.env.MIPAIAI_BLOCK_PRIVATE_UPSTREAM === 'true' && isPrivateHostLiteral(normalizedHost)) {
    throw new Error(`${field} 已禁止访问内网地址`);
  }
  return endpoint;
}

export async function readBoundedText(response: Response, maxBytes: number): Promise<string> {
  const declared = Number(response.headers.get('content-length') || '0');
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new Error('上游响应体积超出限制');
  }
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('上游响应体积超出限制');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8').decode(merged);
}
