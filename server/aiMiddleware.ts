import { execFile } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import type { Plugin } from 'vite';

function loadDotEnvSync(envPath: string): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    if (!fs.existsSync(envPath)) return out;
    const raw = fs.readFileSync(envPath, 'utf-8');
    for (const line of raw.split(/\r?\n/)) {
      const clean = line.trim();
      if (!clean || clean.startsWith('#')) continue;
      const eq = clean.indexOf('=');
      if (eq <= 0) continue;
      const key = clean.slice(0, eq).trim();
      const val = clean
        .slice(eq + 1)
        .trim()
        .replace(/^["']|["']$/g, '');
      out[key] = val;
    }
  } catch {
    // ignore missing or unreadable .env
  }
  return out;
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function makePinSessionToken(pin: string): string {
  return crypto
    .createHmac('sha256', pin)
    .update('bidv-ai-command-office-session-v1')
    .digest('hex');
}

interface SharedKeysPayload {
  apiKey?: string;
  githubToken?: string;
  groqApiKey?: string;
  openRouterApiKey?: string;
  nvidiaApiKey?: string;
  mistralApiKey?: string;
  cloudflareAccountId?: string;
  cloudflareApiToken?: string;
  ollamaUrl?: string;
  ollamaModel?: string;
}

interface AttachmentPayload {
  name: string;
  mimeType: string;
  kind: 'image' | 'text' | 'pdf' | 'video';
  textContent?: string;
  base64?: string;
  dataUrl?: string;
}

interface AgentRunPayload extends SharedKeysPayload {
  agentId: string;
  agentName: string;
  agentRole: string;
  agentNote: string;
  modelLabel: string;
  outputFile: string;
  projectPrompt: string;
  previousOutputs?: Array<{ agentName: string; fileName: string; content: string }>;
  attachments?: AttachmentPayload[];
}

interface AgentChatPayload extends SharedKeysPayload {
  agentId: string;
  agentName: string;
  agentRole: string;
  agentNote: string;
  modelLabel: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  projectPrompt?: string;
  latestArtifact?: { fileName: string; content: string } | null;
  attachments?: AttachmentPayload[];
}

interface SaveEnvPayload {
  geminiApiKey?: string;
  githubToken?: string;
  groqApiKey?: string;
  openRouterApiKey?: string;
  nvidiaApiKey?: string;
  mistralApiKey?: string;
  cloudflareAccountId?: string;
  cloudflareApiToken?: string;
  ollamaUrl?: string;
  ollamaModel?: string;
}

interface TestConnectionPayload extends SharedKeysPayload {
  provider:
    | 'github'
    | 'gemini'
    | 'groq'
    | 'openrouter'
    | 'nvidia'
    | 'mistral'
    | 'cloudflare'
    | 'ollama';
}

interface AppendLogPayload {
  category: 'CHAT' | 'TASK' | 'WORK' | 'SYSTEM';
  actor?: string;
  agentKey?: string;
  message: string;
  timestamp?: string;
}

interface ExportLogPayload {
  lines: string[];
}

interface OpenLogFilePayload {
  file: string;
}

interface AutoPlanPayload extends SharedKeysPayload {
  prompt: string;
  desiredCount?: 'auto' | number;
  modelLabel?: string;
  attachments?: AttachmentPayload[];
}

interface SaveProjectPayload {
  projectTitle: string;
  prompt: string;
  artifacts: Array<{
    fileName: string;
    agentName?: string;
    content: string;
    imageDataUrl?: string;
    videoUrl?: string;
    mimeType?: string;
  }>;
}

interface OpenProjectPayload {
  projectDir: string;
  fileName?: string;
}

function extractCleanHtmlForSave(fileName: string, content: string): string {
  if (!/\.html?$/i.test(fileName)) return content;
  const trimmed = (content || '').trim();
  const fence = trimmed.match(/```(?:html|htm)\s*([\s\S]*?)```/i);
  if (fence && fence[1]) return fence[1].trim();
  const docIdx = trimmed.search(/<!doctype\s+html|<html[\s>]/i);
  if (docIdx > 0) return trimmed.slice(docIdx);
  return trimmed;
}

function guessMimeByExt(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.htm': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.pdf': 'application/pdf',
    '.md': 'text/markdown; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
    '.yaml': 'text/yaml; charset=utf-8',
    '.yml': 'text/yaml; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
  };
  return map[ext] || 'application/octet-stream';
}

function sanitizeFileSlug(input: string): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'agent'
  );
}

function openOnOs(targetPath: string) {
  if (process.platform === 'win32') {
    execFile('cmd.exe', ['/c', 'start', '', targetPath], { windowsHide: true }, () => {
      // launched asynchronously
    });
  } else if (process.platform === 'darwin') {
    execFile('open', [targetPath], () => {});
  } else {
    execFile('xdg-open', [targetPath], () => {});
  }
}

function formatFullTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatDateTag(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDateTimeFileTag(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
}

function getCurrentDateContext(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const dd = pad(date.getDate());
  const mm = pad(date.getMonth() + 1);
  const yyyy = date.getFullYear();
  return `THỜI GIAN HỆ THỐNG HIỆN TẠI: Ngày ${dd}/${mm}/${yyyy} (Năm hiện tại là ${yyyy}). BẮT BUỘC dùng năm ${yyyy} cho mọi dòng bản quyền (© ${yyyy}), ngày lập báo cáo, tiêu đề và mốc thời gian — TUYỆT ĐỐI KHÔNG tự điền năm cũ như 2024 hay 2025.`;
}

const GEMINI_MODEL_ID_MAP: Record<string, string> = {
  'Gemini 3.5 Flash-Lite (Free)': 'gemini-3.5-flash-lite',
  'Gemini 4 Hydrogen (Free)': 'gemini-4-hydrogen',
  'Gemini 4 Hydrogen': 'gemini-4-hydrogen',
  'Gemini 4 Argon': 'gemini-4-argon',
  'Gemini 4 Neon': 'gemini-4-neon',
  'Gemini 4 Carbon': 'gemini-4-carbon',
  'Gemini Nano Banana 2.1 (Tạo Ảnh)': 'gemini-nano-banana-2.1',
  'Gemini 3.1 Flash-Lite Image (Tạo Ảnh Nhanh)': 'gemini-3.1-flash-lite-image',
  'Gemini Omni 1.2 Flash (Video / Hoạt họa)': 'gemini-omni-1.2-flash',
  'Gemini Omni 1.2 Flash': 'gemini-omni-1.2-flash',
  'gemini-omni-1.2-flash': 'gemini-omni-1.2-flash',
  'Gemini Omni 1.1 Flash': 'gemini-omni-1.1-flash',
  'gemini-omni-1.1-flash': 'gemini-omni-1.1-flash',
  // Legacy deprecated labels automatically upgraded to current Gemini models
  'Gemini 2.5 Flash': 'gemini-3.5-flash-lite',
  'Gemini 2.0 Flash': 'gemini-3.5-flash-lite',
  'Gemini 2.5 Pro': 'gemini-4-hydrogen',
};

const GEMINI_IMAGE_MODELS = new Set([
  'gemini-nano-banana-2.1',
  'gemini-3.1-flash-lite-image',
]);

const GEMINI_VIDEO_MODELS = new Set([
  'gemini-omni-1.2-flash',
  'gemini-omni-1.1-flash',
]);

const GEMINI_VIDEO_FALLBACK_ORDER = [
  'gemini-omni-1.2-flash',
  'gemini-omni-1.1-flash',
];

const GEMINI_IMAGE_FALLBACK_ORDER = [
  'gemini-nano-banana-2.1',
  'gemini-3.1-flash-lite-image',
];

const GEMINI_FALLBACK_ORDER = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-4-argon',
];

function buildTextAttachmentsSuffix(attachments?: AttachmentPayload[]): string {
  if (!attachments || attachments.length === 0) return '';
  const textItems = attachments.filter((a) => a.kind === 'text' && a.textContent);
  const mediaNames = attachments
    .filter((a) => a.kind !== 'text')
    .map((a) => `${a.name} (${a.mimeType})`);

  const parts: string[] = [];
  if (textItems.length > 0) {
    parts.push(
      '--- TỆP VĂN BẢN / MÃ NGUỒN ĐÍNH KÈM ---\n' +
        textItems
          .map(
            (t) =>
              `[Tệp: ${t.name}]\n\`\`\`\n${(t.textContent || '').slice(0, 14000)}\n\`\`\``
          )
          .join('\n\n')
    );
  }
  if (mediaNames.length > 0) {
    parts.push(`[Đã đính kèm tệp đa phương tiện: ${mediaNames.join(', ')}]`);
  }
  return parts.length > 0 ? `\n\n${parts.join('\n\n')}` : '';
}

let cachedGroqActiveModel: string | null = null;
let cachedNvidiaActiveModel: string | null = null;

async function discoverActiveNvidiaModel(
  apiKey: string,
  excludeIds: string[] = []
): Promise<string | null> {
  try {
    const res = await fetch('https://integrate.api.nvidia.com/v1/models', {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const excluded = new Set(excludeIds.map((x) => x.toLowerCase()));
    const ids = (data.data ?? [])
      .map((m) => m.id || '')
      .filter((id) => {
        if (!id || excluded.has(id.toLowerCase())) return false;
        const lower = id.toLowerCase();
        // Skip non-chat models (embeddings, rerank, vision-gen, audio, safety guard, reward)
        if (
          lower.includes('embed') ||
          lower.includes('rerank') ||
          lower.includes('guard') ||
          lower.includes('shield') ||
          lower.includes('reward') ||
          lower.includes('whisper') ||
          lower.includes('riva') ||
          lower.includes('tts') ||
          lower.includes('flux') ||
          lower.includes('stable-diffusion') ||
          lower.includes('cosmos') ||
          lower.includes('parse') ||
          lower.includes('ocr') ||
          lower.includes('nvclip') ||
          lower.includes('vila')
        ) {
          return false;
        }
        return true;
      });

    const preferredPatterns = [
      'nvidia/nemotron-3.5-lightning',
      'nvidia/llama-3.3-nemotron-super-49b',
      'deepseek-ai/deepseek-v4',
      'deepseek-ai/deepseek-v3',
      'qwen/qwen3-235b',
      'qwen/qwen3-coder',
      'qwen/qwen3',
      'nvidia/nemotron-3-ultra',
      'meta/llama-4',
      'meta/llama-3.1-70b-instruct',
      'meta/llama-3.1-8b-instruct',
      'mistralai/mistral-small',
      'google/gemma',
      'instruct',
    ];

    for (const pat of preferredPatterns) {
      const match = ids.find((id) => id.toLowerCase().includes(pat));
      if (match) return match;
    }
    return ids[0] ?? null;
  } catch {
    return null;
  }
}

async function discoverLocalOllamaModel(baseUrl: string): Promise<string | null> {
  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      models?: Array<{ name?: string; model?: string }>;
    };
    const names = (data.models ?? [])
      .map((m) => m.name || m.model || '')
      .filter(Boolean);
    const qwen = names.find((n) => n.toLowerCase().includes('qwen'));
    return qwen ?? names[0] ?? null;
  } catch {
    return null;
  }
}

interface UsageMeta {
  provider: string;
  providerGroup: 'gemini' | 'gpt_open' | 'ollama';
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  rateLimit?: {
    remainingRequests?: number;
    limitRequests?: number;
    remainingTokens?: number;
    limitTokens?: number;
    resetRequests?: string;
    resetTokens?: string;
  };
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil((text || '').length / 4));
}

function parseOptionalInt(val: string | null): number | undefined {
  if (!val) return undefined;
  const n = Number.parseInt(val, 10);
  return Number.isFinite(n) ? n : undefined;
}

interface OpenAICompatConfig {
  provider: string;
  endpoint: string;
  modelId: string;
  token: string;
  missingKeyMessage: string;
  acceptHeader?: string;
  extraHeaders?: Record<string, string>;
}

function formatError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const cause = (err as Error & { cause?: { code?: string; message?: string } }).cause;
  if (cause) {
    const parts = [cause.code, cause.message].filter(Boolean).join(' - ');
    if (parts) return `${err.message} (${parts})`;
  }
  return err.message;
}

function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 42_000_000) {
        reject(new Error('Payload quá lớn (>42MB). Hãy nén hoặc cắt ngắn video (≤ 15 giây, 720p).'));
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}') as T);
      } catch {
        reject(new Error('JSON đầu vào không hợp lệ'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function escapeEnvValue(value: string): string {
  return value.replace(/[\r\n]/g, '').trim();
}

async function discoverActiveGroqModel(groqKey: string): Promise<string | null> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: {
        Authorization: `Bearer ${groqKey}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ id: string }> };
    const ids = (data.data ?? []).map((m) => m.id);
    const preferred = [
      'openai/gpt-oss-120b',
      'openai/gpt-oss-20b',
      'qwen/qwen3.8-27b',
      'qwen/qwen3-32b',
    ];
    for (const p of preferred) {
      if (ids.includes(p)) return p;
    }
    const nonAudio = ids.find(
      (id) =>
        !id.includes('whisper') &&
        !id.includes('tts') &&
        !id.includes('orpheus') &&
        !id.includes('guard') &&
        !id.includes('safeguard')
    );
    return nonAudio ?? ids[0] ?? null;
  } catch {
    return null;
  }
}

type OpenAICompatMessage = {
  role: 'system' | 'user' | 'assistant';
  content:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image_url'; image_url: { url: string } }
      >;
};

async function callOpenAICompatible(
  cfg: OpenAICompatConfig,
  messages: OpenAICompatMessage[]
): Promise<{
  provider: string;
  resolvedModel: string;
  text: string;
  usage: UsageMeta;
}> {
  if (!cfg.token) {
    throw new Error(cfg.missingKeyMessage);
  }

  let response: Response;
  try {
    response = await fetch(cfg.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: cfg.acceptHeader ?? 'application/json',
        Authorization: `Bearer ${cfg.token}`,
        ...(cfg.extraHeaders ?? {}),
      },
      body: JSON.stringify({
        model: cfg.modelId,
        messages,
        temperature: 0.4,
      }),
    });
  } catch (networkErr: unknown) {
    throw new Error(
      `Không thể kết nối tới ${cfg.provider} (${cfg.endpoint}): ${formatError(networkErr)}`
    );
  }

  const rawBody = await response.text();

  if (!response.ok) {
    // If provider/model rejects multimodal image_url payload, retry cleanly as text-only
    const hasMultimodal = messages.some((m) => Array.isArray(m.content));
    if (hasMultimodal && (response.status === 400 || response.status === 422)) {
      const textOnlyMessages: OpenAICompatMessage[] = messages.map((m) => {
        if (!Array.isArray(m.content)) return m;
        const combinedText = m.content
          .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
          .map((p) => p.text)
          .join('\n');
        return {
          role: m.role,
          content: `${combinedText}\n(Lưu ý: Model ${cfg.modelId} hiện không đọc trực tiếp ảnh, hãy trả lời dựa trên mô tả/tệp văn bản.)`,
        };
      });
      return callOpenAICompatible(cfg, textOnlyMessages);
    }

    if (
      cfg.provider === 'Groq Free' &&
      (response.status === 404 || rawBody.includes('model_not_found'))
    ) {
      const discovered = await discoverActiveGroqModel(cfg.token);
      if (discovered && discovered !== cfg.modelId) {
        cachedGroqActiveModel = discovered;
        return callOpenAICompatible({ ...cfg, modelId: discovered }, messages);
      }
    }

    if (
      cfg.provider === 'NVIDIA NIM Free' &&
      (response.status === 404 ||
        response.status === 410 ||
        rawBody.toLowerCase().includes('end of life') ||
        rawBody.toLowerCase().includes('no longer available'))
    ) {
      const discovered = await discoverActiveNvidiaModel(cfg.token, [cfg.modelId]);
      if (discovered && discovered !== cfg.modelId) {
        cachedNvidiaActiveModel = discovered;
        return callOpenAICompatible({ ...cfg, modelId: discovered }, messages);
      }
    }

    if (cfg.provider === 'Mistral AI Free' && response.status === 402) {
      throw new Error(
        `Mistral AI chưa bật gói Miễn phí (HTTP 402 - billing_no_api_budget_configured). Cách bật 0đ không cần thẻ: vào https://console.mistral.ai/billing → chọn gói "Experiment" (Free Tier) & xác minh số điện thoại, sau đó bấm Test lại!`
      );
    }

    if (
      cfg.provider === 'GitHub Models' &&
      (response.status === 401 || response.status === 403)
    ) {
      throw new Error(
        `GitHub Models từ chối quyền (HTTP ${response.status}). Hãy dùng Fine-grained PAT (bắt đầu bằng github_pat_) đã bật quyền "Account permissions → Models: Read-only". Chi tiết: ${rawBody.slice(0, 180)}`
      );
    }

    throw new Error(
      `${cfg.provider} lỗi HTTP ${response.status}: ${rawBody.slice(0, 260)}`
    );
  }

  let json: {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };
  try {
    json = JSON.parse(rawBody) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      };
    };
  } catch {
    throw new Error(
      `${cfg.provider} trả về phản hồi không phải JSON: "${rawBody.slice(0, 120)}"`
    );
  }

  const outputText = json.choices?.[0]?.message?.content?.trim() || '';
  const inputTextAll = messages
    .map((m) =>
      typeof m.content === 'string'
        ? m.content
        : m.content
            .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
            .map((p) => p.text)
            .join('\n')
    )
    .join('\n');
  const inputTokens = json.usage?.prompt_tokens ?? estimateTokens(inputTextAll);
  const outputTokens =
    json.usage?.completion_tokens ?? estimateTokens(outputText);
  const totalTokens = json.usage?.total_tokens ?? inputTokens + outputTokens;

  const remainingRequests = parseOptionalInt(
    response.headers.get('x-ratelimit-remaining-requests')
  );
  const limitRequests = parseOptionalInt(
    response.headers.get('x-ratelimit-limit-requests')
  );
  const remainingTokens = parseOptionalInt(
    response.headers.get('x-ratelimit-remaining-tokens')
  );
  const limitTokens = parseOptionalInt(
    response.headers.get('x-ratelimit-limit-tokens')
  );
  const resetRequests =
    response.headers.get('x-ratelimit-reset-requests') ?? undefined;
  const resetTokens =
    response.headers.get('x-ratelimit-reset-tokens') ?? undefined;

  const hasRateLimit =
    remainingRequests !== undefined ||
    limitRequests !== undefined ||
    remainingTokens !== undefined;

  return {
    provider: cfg.provider,
    resolvedModel: cfg.modelId,
    text: outputText,
    usage: {
      provider: cfg.provider,
      providerGroup: 'gpt_open',
      model: cfg.modelId,
      inputTokens,
      outputTokens,
      totalTokens,
      ...(hasRateLimit
        ? {
            rateLimit: {
              remainingRequests,
              limitRequests,
              remainingTokens,
              limitTokens,
              resetRequests,
              resetTokens,
            },
          }
        : {}),
    },
  };
}

function resolveOpenAICompatProvider(
  modelLabel: string,
  keys: {
    githubToken: string;
    groqApiKey: string;
    openRouterApiKey: string;
    nvidiaApiKey: string;
    mistralApiKey: string;
    cloudflareAccountId: string;
    cloudflareApiToken: string;
  }
): OpenAICompatConfig | null {
  const lower = modelLabel.toLowerCase();

  if (lower.includes('cloudflare')) {
    const isGemma = lower.includes('gemma');
    const accId = keys.cloudflareAccountId.trim();
    return {
      provider: 'Cloudflare Workers AI',
      endpoint: accId
        ? `https://api.cloudflare.com/client/v4/accounts/${accId}/ai/v1/chat/completions`
        : 'https://api.cloudflare.com/client/v4/accounts/MISSING_ACCOUNT_ID/ai/v1/chat/completions',
      modelId: isGemma
        ? '@cf/google/gemma-4-26b-a4b-it'
        : '@cf/zai-org/glm-4.7-flash',
      token: accId ? keys.cloudflareApiToken : '',
      missingKeyMessage:
        'Chưa có Cloudflare Account ID và API Token (10.000 Neurons/ngày miễn phí). Hãy lấy trong dash.cloudflare.com → AI → Workers AI → Use REST API.',
    };
  }

  if (lower.includes('nvidia')) {
    return {
      provider: 'NVIDIA NIM Free',
      endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
      modelId: cachedNvidiaActiveModel || 'nvidia/nemotron-3.5-lightning-30b-a3b',
      token: keys.nvidiaApiKey,
      missingKeyMessage:
        'Chưa có NVIDIA NIM API Key (Miễn phí không cần thẻ). Hãy lấy tại build.nvidia.com (bắt đầu bằng nvapi-...) rồi dán vào Cấu hình API.',
    };
  }

  if (lower.includes('mistral')) {
    return {
      provider: 'Mistral AI Free',
      endpoint: 'https://api.mistral.ai/v1/chat/completions',
      modelId: 'mistral-small-latest',
      token: keys.mistralApiKey,
      missingKeyMessage:
        'Chưa có Mistral AI API Key (Free Mode không cần thẻ). Hãy lấy tại console.mistral.ai rồi dán vào Cấu hình API.',
    };
  }

  if (lower.includes('github models')) {
    const isMini = lower.includes('mini');
    return {
      provider: 'GitHub Models',
      endpoint: 'https://models.github.ai/inference/chat/completions',
      modelId: isMini ? 'openai/gpt-4o-mini' : 'openai/gpt-4o',
      token: keys.githubToken,
      acceptHeader: 'application/vnd.github+json',
      missingKeyMessage:
        'Chưa có GitHub Token (Free) để chạy GPT-4o / GPT-4o-mini. Hãy dán Fine-grained PAT (bật Models: Read-only) rồi bấm Lưu cấu hình.',
      extraHeaders: {
        'X-GitHub-Api-Version': '2022-11-28',
      },
    };
  }

  if (lower.includes('groq')) {
    const is20b = lower.includes('20b');
    return {
      provider: 'Groq Free',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      modelId: is20b
        ? 'openai/gpt-oss-20b'
        : cachedGroqActiveModel || 'openai/gpt-oss-120b',
      token: keys.groqApiKey,
      missingKeyMessage:
        'Chưa có Groq API Key (Free). Hãy bấm "Cấu hình API" để dán key lấy miễn phí tại console.groq.com/keys.',
    };
  }

  if (lower.includes('openrouter')) {
    return {
      provider: 'OpenRouter Free',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      modelId: 'openrouter/free',
      token: keys.openRouterApiKey,
      missingKeyMessage:
        'Chưa có OpenRouter API Key (Free). Hãy bấm "Cấu hình API" để dán key lấy miễn phí tại openrouter.ai/keys.',
      extraHeaders: {
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'BIDV AI Command Office',
      },
    };
  }

  return null;
}

export type AiMiddlewareHandler = (
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void
) => Promise<void>;

export function createAiOfficeHandler(rootDir: string = process.cwd()): AiMiddlewareHandler {
  const envFilePath = path.join(rootDir, '.env');
  const logsDirPath = path.join(rootDir, 'logs');
  const projectsDirPath = path.join(rootDir, 'projects');

  const initialEnv = loadDotEnvSync(envFilePath);
  const runtimeEnv = {
    APP_ACCESS_PIN:
      (process.env.APP_ACCESS_PIN || initialEnv.APP_ACCESS_PIN || '').trim(),
    GEMINI_API_KEY:
      process.env.GEMINI_API_KEY || initialEnv.GEMINI_API_KEY || '',
    GITHUB_TOKEN: process.env.GITHUB_TOKEN || initialEnv.GITHUB_TOKEN || '',
    GROQ_API_KEY: process.env.GROQ_API_KEY || initialEnv.GROQ_API_KEY || '',
    OPENROUTER_API_KEY:
      process.env.OPENROUTER_API_KEY || initialEnv.OPENROUTER_API_KEY || '',
    NVIDIA_API_KEY:
      process.env.NVIDIA_API_KEY || initialEnv.NVIDIA_API_KEY || '',
    MISTRAL_API_KEY:
      process.env.MISTRAL_API_KEY || initialEnv.MISTRAL_API_KEY || '',
    CLOUDFLARE_ACCOUNT_ID:
      process.env.CLOUDFLARE_ACCOUNT_ID ||
      initialEnv.CLOUDFLARE_ACCOUNT_ID ||
      '',
    CLOUDFLARE_API_TOKEN:
      process.env.CLOUDFLARE_API_TOKEN ||
      initialEnv.CLOUDFLARE_API_TOKEN ||
      '',
    OLLAMA_BASE_URL:
      process.env.OLLAMA_BASE_URL ||
      initialEnv.OLLAMA_BASE_URL ||
      'http://localhost:11434',
    OLLAMA_MODEL:
      process.env.OLLAMA_MODEL || initialEnv.OLLAMA_MODEL || 'qwen2.5',
  };

  const getCurrentAccessPin = (): string => {
    const diskEnv = loadDotEnvSync(envFilePath);
    if (Object.prototype.hasOwnProperty.call(diskEnv, 'APP_ACCESS_PIN')) {
      return (diskEnv.APP_ACCESS_PIN || '').trim();
    }
    return (process.env.APP_ACCESS_PIN || '').trim();
  };

  const isRevealPinExact = (req: IncomingMessage): boolean => {
    const activePin = getCurrentAccessPin();
    if (!activePin) return false;
    const rawHeader = req.headers['x-reveal-pin'];
    const supplied = Array.isArray(rawHeader)
      ? rawHeader[0] || ''
      : rawHeader || '';
    if (!supplied) return false;
    return constantTimeEquals(supplied, activePin);
  };

  return async (req, res, next) => {
    // Serve generated project demos directly at /projects/<folder>/<file>
    if (req.url?.startsWith('/projects/') && req.method === 'GET') {
      try {
        const cleanUrlPath = decodeURIComponent(req.url.split('?')[0]).replace(
          /^\/projects\//,
          ''
        );
        if (!cleanUrlPath || cleanUrlPath.includes('..')) {
          res.statusCode = 400;
          res.end('Invalid path');
          return;
        }
        const resolved = path.resolve(projectsDirPath, cleanUrlPath);
        if (
          !resolved.startsWith(path.resolve(projectsDirPath)) ||
          !fs.existsSync(resolved) ||
          fs.statSync(resolved).isDirectory()
        ) {
          res.statusCode = 404;
          res.end('Project file not found');
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', guessMimeByExt(resolved));
        res.end(fs.readFileSync(resolved));
        return;
      } catch {
        res.statusCode = 500;
        res.end('Failed to serve project file');
        return;
      }
    }

    if (!req.url?.startsWith('/api/')) {
      return next();
    }

    // Auth endpoints (PIN is only required for viewing/exporting API keys, not blocking app access)
    if (req.url === '/api/auth/status' && req.method === 'GET') {
      const pinEnabled = Boolean(getCurrentAccessPin());
      return sendJson(res, 200, {
        pinEnabled,
        authenticated: true,
        keyRevealRequiresPin: pinEnabled,
      });
    }

    if (req.url === '/api/auth/verify' && req.method === 'POST') {
      try {
        const body = await readJsonBody<{ pin?: string }>(req);
        const activePin = getCurrentAccessPin();
        if (!activePin) {
          return sendJson(res, 200, {
            ok: false,
            pinEnabled: false,
            error:
              'Chưa thiết lập APP_ACCESS_PIN trong file .env trên máy chủ.',
          });
        }
        const supplied = (body.pin || '').trim();
        if (!supplied || !constantTimeEquals(supplied, activePin)) {
          return sendJson(res, 401, {
            ok: false,
            pinEnabled: true,
            error: 'Mã PIN không đúng! Vui lòng kiểm tra lại APP_ACCESS_PIN trong file .env.',
          });
        }
        return sendJson(res, 200, {
          ok: true,
          pinEnabled: true,
          token: makePinSessionToken(activePin),
        });
      } catch (err: unknown) {
        return sendJson(res, 400, {
          ok: false,
          error: formatError(err),
        });
      }
    }

    if (req.url === '/api/config-status' && req.method === 'GET') {
      return sendJson(res, 200, {
        pinEnabled: Boolean(getCurrentAccessPin()),
        hasEnvGeminiKey: Boolean(runtimeEnv.GEMINI_API_KEY.trim()),
        hasEnvGithubToken: Boolean(runtimeEnv.GITHUB_TOKEN.trim()),
        hasEnvGroqKey: Boolean(runtimeEnv.GROQ_API_KEY.trim()),
        hasEnvOpenRouterKey: Boolean(runtimeEnv.OPENROUTER_API_KEY.trim()),
        hasEnvNvidiaKey: Boolean(runtimeEnv.NVIDIA_API_KEY.trim()),
        hasEnvMistralKey: Boolean(runtimeEnv.MISTRAL_API_KEY.trim()),
        hasEnvCloudflareKey: Boolean(
          runtimeEnv.CLOUDFLARE_ACCOUNT_ID.trim() &&
            runtimeEnv.CLOUDFLARE_API_TOKEN.trim()
        ),
        cloudflareAccountId: runtimeEnv.CLOUDFLARE_ACCOUNT_ID,
        ollamaUrl: runtimeEnv.OLLAMA_BASE_URL,
        ollamaModel: runtimeEnv.OLLAMA_MODEL,
        envFileExists: fs.existsSync(envFilePath),
      });
    }

    if (req.url === '/api/export-env-keys' && req.method === 'GET') {
      if (!getCurrentAccessPin()) {
        return sendJson(res, 403, {
          error:
            'Chưa đặt APP_ACCESS_PIN trong file .env trên máy chủ nên hệ thống khóa chức năng xem/xuất khóa bí mật!',
        });
      }
      if (!isRevealPinExact(req)) {
        return sendJson(res, 403, {
          error: 'Yêu cầu nhập đúng APP_ACCESS_PIN để xem hoặc xuất khóa bí mật.',
        });
      }
      return sendJson(res, 200, {
        openRouterApiKey: runtimeEnv.OPENROUTER_API_KEY,
        groqApiKey: runtimeEnv.GROQ_API_KEY,
        geminiApiKey: runtimeEnv.GEMINI_API_KEY,
        nvidiaApiKey: runtimeEnv.NVIDIA_API_KEY,
        cloudflareAccountId: runtimeEnv.CLOUDFLARE_ACCOUNT_ID,
        cloudflareApiToken: runtimeEnv.CLOUDFLARE_API_TOKEN,
        ollamaUrl: runtimeEnv.OLLAMA_BASE_URL,
        ollamaModel: runtimeEnv.OLLAMA_MODEL,
      });
    }

    if (req.url === '/api/save-env' && req.method === 'POST') {
      try {
        const body = await readJsonBody<SaveEnvPayload>(req);
        // Always read APP_ACCESS_PIN directly from .env on server (cannot be changed via UI)
        const activePin = getCurrentAccessPin();
        runtimeEnv.APP_ACCESS_PIN = activePin;

        if (body.geminiApiKey !== undefined) {
          runtimeEnv.GEMINI_API_KEY = escapeEnvValue(body.geminiApiKey);
        }
        if (body.githubToken !== undefined) {
          runtimeEnv.GITHUB_TOKEN = escapeEnvValue(body.githubToken);
        }
        if (body.groqApiKey !== undefined) {
          runtimeEnv.GROQ_API_KEY = escapeEnvValue(body.groqApiKey);
        }
        if (body.openRouterApiKey !== undefined) {
          runtimeEnv.OPENROUTER_API_KEY = escapeEnvValue(body.openRouterApiKey);
        }
        if (body.nvidiaApiKey !== undefined) {
          runtimeEnv.NVIDIA_API_KEY = escapeEnvValue(body.nvidiaApiKey);
        }
        if (body.mistralApiKey !== undefined) {
          runtimeEnv.MISTRAL_API_KEY = escapeEnvValue(body.mistralApiKey);
        }
        if (body.cloudflareAccountId !== undefined) {
          runtimeEnv.CLOUDFLARE_ACCOUNT_ID = escapeEnvValue(
            body.cloudflareAccountId
          );
        }
        if (body.cloudflareApiToken !== undefined) {
          runtimeEnv.CLOUDFLARE_API_TOKEN = escapeEnvValue(
            body.cloudflareApiToken
          );
        }
        if (body.ollamaUrl !== undefined && body.ollamaUrl.trim()) {
          runtimeEnv.OLLAMA_BASE_URL = escapeEnvValue(body.ollamaUrl);
        }
        if (body.ollamaModel !== undefined && body.ollamaModel.trim()) {
          runtimeEnv.OLLAMA_MODEL = escapeEnvValue(body.ollamaModel);
        }

        const envContent = [
          '# File .env luu cuc bo cho BIDV AI Command Office (khong commit len Git)',
          `APP_ACCESS_PIN=${activePin}`,
          `OPENROUTER_API_KEY=${runtimeEnv.OPENROUTER_API_KEY}`,
          `GROQ_API_KEY=${runtimeEnv.GROQ_API_KEY}`,
          `GEMINI_API_KEY=${runtimeEnv.GEMINI_API_KEY}`,
          `NVIDIA_API_KEY=${runtimeEnv.NVIDIA_API_KEY}`,
          `CLOUDFLARE_ACCOUNT_ID=${runtimeEnv.CLOUDFLARE_ACCOUNT_ID}`,
          `CLOUDFLARE_API_TOKEN=${runtimeEnv.CLOUDFLARE_API_TOKEN}`,
          `OLLAMA_BASE_URL=${runtimeEnv.OLLAMA_BASE_URL}`,
          `OLLAMA_MODEL=${runtimeEnv.OLLAMA_MODEL}`,
          '',
        ].join('\n');

        fs.writeFileSync(envFilePath, envContent, 'utf-8');

        return sendJson(res, 200, {
          saved: true,
          envPath: '.env',
          pinEnabled: Boolean(activePin),
          hasEnvGeminiKey: Boolean(runtimeEnv.GEMINI_API_KEY),
          hasEnvGithubToken: Boolean(runtimeEnv.GITHUB_TOKEN),
          hasEnvGroqKey: Boolean(runtimeEnv.GROQ_API_KEY),
          hasEnvOpenRouterKey: Boolean(runtimeEnv.OPENROUTER_API_KEY),
          hasEnvNvidiaKey: Boolean(runtimeEnv.NVIDIA_API_KEY),
          hasEnvMistralKey: false,
          hasEnvCloudflareKey: Boolean(
            runtimeEnv.CLOUDFLARE_ACCOUNT_ID &&
              runtimeEnv.CLOUDFLARE_API_TOKEN
          ),
        });
      } catch (err: unknown) {
        return sendJson(res, 500, {
          error: `Không thể ghi file .env: ${formatError(err)}`,
        });
      }
    }

        const dispatchToProvider = async (params: {
          modelLabel: string;
          systemInstruction: string;
          messages: Array<{ role: 'user' | 'assistant'; content: string }>;
          keys: SharedKeysPayload;
          attachments?: AttachmentPayload[];
          fallbackTranscriptLabel?: string;
        }): Promise<{
          provider: string;
          resolvedModel: string;
          text: string;
          imageDataUrl?: string;
          videoUrl?: string;
          mimeType?: string;
          usage: UsageMeta;
        }> => {
          const { modelLabel, systemInstruction, keys, attachments } = params;
          const textSuffix = buildTextAttachmentsSuffix(attachments);
          const imageAttachments = (attachments ?? []).filter(
            (a) => a.kind === 'image' && (a.base64 || a.dataUrl)
          );
          const pdfAttachments = (attachments ?? []).filter(
            (a) => a.kind === 'pdf' && a.base64
          );
          const videoAttachments = (attachments ?? []).filter(
            (a) => a.kind === 'video' && (a.base64 || a.dataUrl)
          );

          // Append text attachments to the last user message so all providers receive text/code files
          const messages = params.messages.map((m, idx) =>
            idx === params.messages.length - 1 && m.role === 'user' && textSuffix
              ? { ...m, content: `${m.content}${textSuffix}` }
              : m
          );

          // 1. Local Ollama (100% Free offline on user's machine)
          if (modelLabel.toLowerCase().includes('ollama')) {
            const baseUrl = (keys.ollamaUrl || runtimeEnv.OLLAMA_BASE_URL).replace(
              /\/$/,
              ''
            );
            let localModel =
              keys.ollamaModel?.trim() || runtimeEnv.OLLAMA_MODEL || 'qwen2.5';

            const ollamaImages = imageAttachments
              .map((img) => img.base64 || (img.dataUrl?.split(',')[1] ?? ''))
              .filter(Boolean);

            const buildOllamaMessages = (includeImages: boolean) => [
              { role: 'system', content: systemInstruction },
              ...messages.map((m, idx) =>
                includeImages &&
                ollamaImages.length > 0 &&
                idx === messages.length - 1 &&
                m.role === 'user'
                  ? { ...m, images: ollamaImages }
                  : m
              ),
            ];

            const callLocal = async (modelName: string, includeImages: boolean) =>
              fetch(`${baseUrl}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: modelName,
                  stream: false,
                  // Ollama mặc định chỉ 2048–4096 token ngữ cảnh → cắt mất lệnh hệ thống khi đầu vào dài
                  options: { num_ctx: 8192 },
                  messages: buildOllamaMessages(includeImages),
                }),
              });

            let ollamaRes: Response;
            try {
              ollamaRes = await callLocal(localModel, ollamaImages.length > 0);
            } catch (networkErr: unknown) {
              throw new Error(
                `Chưa bật Local Ollama tại ${baseUrl} (tải tại ollama.com rồi mở Ollama / chạy "ollama run ${localModel}"): ${formatError(networkErr)}`
              );
            }

            if (ollamaRes.status === 404) {
              const detected = await discoverLocalOllamaModel(baseUrl);
              if (detected && detected !== localModel) {
                localModel = detected;
                ollamaRes = await callLocal(localModel, ollamaImages.length > 0);
              }
            }

            // Fallback if local model does not support vision images
            if (ollamaRes.status === 400 && ollamaImages.length > 0) {
              ollamaRes = await callLocal(localModel, false);
            }

            const errOrBody = await ollamaRes.text();
            if (!ollamaRes.ok) {
              throw new Error(
                `Local Ollama (${baseUrl}, model "${localModel}") lỗi HTTP ${ollamaRes.status}: ${errOrBody.slice(0, 220)}`
              );
            }

            const ollamaJson = JSON.parse(errOrBody) as {
              message?: { content?: string };
              prompt_eval_count?: number;
              eval_count?: number;
            };
            const outText = ollamaJson.message?.content?.trim() || '';
            const inTok =
              ollamaJson.prompt_eval_count ??
              estimateTokens(
                systemInstruction + messages.map((m) => m.content).join('\n')
              );
            const outTok = ollamaJson.eval_count ?? estimateTokens(outText);
            return {
              provider: 'Local Ollama',
              resolvedModel: localModel,
              text: outText,
              usage: {
                provider: 'Local Ollama',
                providerGroup: 'ollama',
                model: localModel,
                inputTokens: inTok,
                outputTokens: outTok,
                totalTokens: inTok + outTok,
              },
            };
          }

          // 2. OpenAI-compatible Free Providers (Groq / OpenRouter / NVIDIA NIM / Mistral Free)
          const openAiCfg = resolveOpenAICompatProvider(modelLabel, {
            githubToken: keys.githubToken?.trim() || runtimeEnv.GITHUB_TOKEN.trim(),
            groqApiKey: keys.groqApiKey?.trim() || runtimeEnv.GROQ_API_KEY.trim(),
            openRouterApiKey:
              keys.openRouterApiKey?.trim() || runtimeEnv.OPENROUTER_API_KEY.trim(),
            nvidiaApiKey:
              keys.nvidiaApiKey?.trim() || runtimeEnv.NVIDIA_API_KEY.trim(),
            mistralApiKey:
              keys.mistralApiKey?.trim() || runtimeEnv.MISTRAL_API_KEY.trim(),
            cloudflareAccountId:
              keys.cloudflareAccountId?.trim() ||
              runtimeEnv.CLOUDFLARE_ACCOUNT_ID.trim(),
            cloudflareApiToken:
              keys.cloudflareApiToken?.trim() ||
              runtimeEnv.CLOUDFLARE_API_TOKEN.trim(),
          });

          if (openAiCfg) {
            const openAiMessages: OpenAICompatMessage[] = [
              { role: 'system', content: systemInstruction },
              ...messages.map((m, idx): OpenAICompatMessage => {
                if (
                  openAiCfg.provider === 'OpenRouter Free' &&
                  imageAttachments.length > 0 &&
                  idx === messages.length - 1 &&
                  m.role === 'user'
                ) {
                  return {
                    role: 'user',
                    content: [
                      { type: 'text', text: m.content },
                      ...imageAttachments.map((img) => ({
                        type: 'image_url' as const,
                        image_url: {
                          url:
                            img.dataUrl ||
                            `data:${img.mimeType};base64,${img.base64}`,
                        },
                      })),
                    ],
                  };
                }
                return m;
              }),
            ];
            return callOpenAICompatible(openAiCfg, openAiMessages);
          }

          // 3. Google Gemini API via official @google/genai Interactions API
          const effectiveKey =
            keys.apiKey?.trim() || runtimeEnv.GEMINI_API_KEY.trim();
          if (!effectiveKey) {
            throw new Error(
              'Chưa có GEMINI_API_KEY. Hãy bấm "Cấu hình API" để nhập key (hoặc chọn model Free khác như OpenRouter Free / Groq Free).'
            );
          }

          const primaryModel =
            GEMINI_MODEL_ID_MAP[modelLabel] || 'gemini-3.5-flash-lite';
          const isImageGen = GEMINI_IMAGE_MODELS.has(primaryModel);
          const isVideoGen = GEMINI_VIDEO_MODELS.has(primaryModel);
          const candidateModels = isVideoGen
            ? [primaryModel]
            : isImageGen
            ? [
                primaryModel,
                ...GEMINI_IMAGE_FALLBACK_ORDER.filter((m) => m !== primaryModel),
              ]
            : [
                primaryModel,
                ...GEMINI_FALLBACK_ORDER.filter((m) => m !== primaryModel),
              ];

          const { GoogleGenAI } = await import('@google/genai');
          const client = new GoogleGenAI({
            apiKey: effectiveKey,
            apiVersion: 'v1beta',
          });

          const inputText =
            messages.length === 1
              ? messages[0].content
              : messages
                  .map((m) =>
                    m.role === 'user'
                      ? `Người dùng: ${m.content}`
                      : `${params.fallbackTranscriptLabel || 'Trợ lý'}: ${m.content}`
                  )
                  .join('\n\n');

          // Dedicated Gemini Omni 1.2 Flash Video Generation / Video-to-Animation flow
          if (isVideoGen) {
            try {
              const uploadedVideoBlocks: Array<{
                type: 'video';
                uri: string;
                mime_type: string;
              }> = [];

              for (const vid of videoAttachments.slice(0, 3)) {
                const rawB64 =
                  vid.base64 ||
                  (vid.dataUrl?.includes(',') ? vid.dataUrl.split(',')[1] : '');
                if (!rawB64) continue;
                const ext = path.extname(vid.name) || '.mp4';
                const tmpPath = path.join(
                  os.tmpdir(),
                  `omni_upload_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`
                );
                try {
                  fs.writeFileSync(tmpPath, Buffer.from(rawB64, 'base64'));
                  let uploaded = await client.files.upload({
                    file: tmpPath,
                    config: { mimeType: vid.mimeType || 'video/mp4' },
                  });
                  let polls = 0;
                  while (uploaded.state === 'PROCESSING' && polls < 30) {
                    await new Promise((r) => setTimeout(r, 4000));
                    uploaded = await client.files.get({
                      name: uploaded.name || '',
                    });
                    polls += 1;
                  }
                  if (uploaded.state === 'FAILED') {
                    throw new Error(
                      `Gemini Files API xử lý video "${vid.name}" thất bại.`
                    );
                  }
                  if (uploaded.uri) {
                    uploadedVideoBlocks.push({
                      type: 'video',
                      uri: uploaded.uri,
                      mime_type: vid.mimeType || 'video/mp4',
                    });
                  }
                } finally {
                  if (fs.existsSync(tmpPath)) {
                    try {
                      fs.unlinkSync(tmpPath);
                    } catch {
                      // ignore cleanup error
                    }
                  }
                }
              }

              const omniBlocks: Array<
                | { type: 'video'; uri: string; mime_type: string }
                | { type: 'image'; data: string; mime_type: string }
                | { type: 'text'; text: string }
              > = [
                ...uploadedVideoBlocks,
                ...imageAttachments.slice(0, 6).map((img) => ({
                  type: 'image' as const,
                  data: img.base64 || (img.dataUrl?.split(',')[1] ?? ''),
                  mime_type: img.mimeType || 'image/png',
                })),
                { type: 'text', text: inputText },
              ];

              const omniInput =
                uploadedVideoBlocks.length > 0 || imageAttachments.length > 0
                  ? [{ type: 'user_input' as const, content: omniBlocks }]
                  : inputText;

              let interaction: any = null;
              let usedVideoModel = primaryModel;
              const videoCandidates = [
                primaryModel,
                ...GEMINI_VIDEO_FALLBACK_ORDER.filter((m) => m !== primaryModel),
              ];

              let lastVideoErr: unknown = null;
              for (const vModel of videoCandidates) {
                try {
                  interaction = await client.interactions.create({
                    model: vModel,
                    input: omniInput,
                  });
                  usedVideoModel = vModel;
                  lastVideoErr = null;
                  break;
                } catch (vErr) {
                  lastVideoErr = vErr;
                  console.warn(
                    `[Video-Bot] Video API error with ${vModel}:`,
                    vErr instanceof Error ? vErr.message : String(vErr)
                  );
                }
              }

              if (!interaction && lastVideoErr) {
                throw lastVideoErr;
              }

              let videoBase64: string | undefined =
                interaction?.output_video?.data || undefined;
              let videoMimeType: string =
                interaction?.output_video?.mime_type || 'video/mp4';

              if (!videoBase64) {
                const steps = (interaction as unknown as {
                  steps?: Array<{
                    content?: Array<{
                      type?: string;
                      data?: string;
                      mime_type?: string;
                    }>;
                  }>;
                })?.steps;
                if (Array.isArray(steps)) {
                  for (const step of steps) {
                    const vidBlock = step.content?.find(
                      (c: any) => c.type === 'video' && c.data
                    );
                    if (vidBlock?.data) {
                      videoBase64 = vidBlock.data;
                      videoMimeType = vidBlock.mime_type || 'video/mp4';
                      break;
                    }
                  }
                }
              }

              let videoUrl: string | undefined;
              if (videoBase64) {
                const omniDir = path.join(projectsDirPath, 'omni-videos');
                fs.mkdirSync(omniDir, { recursive: true });
                const outFileName = `omni_${formatDateTimeFileTag()}.mp4`;
                fs.writeFileSync(
                  path.join(omniDir, outFileName),
                  Buffer.from(videoBase64, 'base64')
                );
                videoUrl = `/projects/omni-videos/${encodeURIComponent(outFileName)}`;
              }

              const outText = videoUrl
                ? `🎬 Đã tạo/chuyển thể video thành công bằng **${usedVideoModel}**!\n- Tệp lưu cục bộ: \`projects/omni-videos/${path.basename(videoUrl)}\`\n- Xem trực tiếp bên dưới hoặc nhấn **"Tải video .mp4"** để lưu về máy.`
                : interaction?.output_text?.trim() ||
                  `⚠️ ${usedVideoModel} hoàn tất nhưng không trả về luồng video (có thể do giới hạn vùng/tài khoản chưa mở Video Editing hoặc nội dung bị bộ lọc an toàn chặn).`;

              const rawUsage = interaction?.usage as
                | {
                    total_input_tokens?: number;
                    total_output_tokens?: number;
                    total_tokens?: number;
                  }
                | undefined;
              const inTok =
                rawUsage?.total_input_tokens ?? estimateTokens(inputText);
              const outTok =
                rawUsage?.total_output_tokens ?? estimateTokens(outText);
              return {
                provider: 'Google Gemini',
                resolvedModel: usedVideoModel,
                text: outText,
                videoUrl,
                mimeType: videoMimeType,
                usage: {
                  provider: 'Google Gemini',
                  providerGroup: 'gemini',
                  model: usedVideoModel,
                  inputTokens: inTok,
                  outputTokens: outTok,
                  totalTokens: rawUsage?.total_tokens ?? inTok + outTok,
                },
              };
            } catch (videoError: unknown) {
              const errMsg =
                videoError instanceof Error
                  ? videoError.message
                  : String(videoError);
              console.warn(
                '[Video-Bot Fallback] Video model unavailable, falling back to script generation:',
                errMsg
              );

              // Graceful fallback to text storyboard generation with gemini-4-neon / gemini-3.5-flash-lite
              for (const fallbackModel of GEMINI_FALLBACK_ORDER) {
                try {
                  const fallbackInteraction = await client.interactions.create({
                    model: fallbackModel,
                    system_instruction:
                      (systemInstruction || '') +
                      '\n[CHÚ Ý: Mô hình tạo video trực tiếp không khả dụng hoặc bị giới hạn API/vùng. Hãy xuất bản kịch bản phân cảnh video (Storyboard), góc máy, lời thoại, thời lượng từng giây và chi tiết prompt để người dùng có thể sử dụng ngay mà không bị gián đoạn công việc.]',
                    input: inputText,
                  });
                  const fallbackText =
                    `> ⚠️ **Thông báo tự động xử lý:** Mô hình tạo video trực tiếp (*${primaryModel}*) chưa được cấp phép hoặc gặp lỗi trên API key này (${errMsg.slice(0, 150)}...).\n` +
                    `> Robot đã tự động chuyển giao và hoàn thiện toàn bộ **Kịch bản phân cảnh Video, Lời thoại & Prompt chi tiết** dưới đây:\n\n` +
                    (fallbackInteraction.output_text?.trim() ||
                      'Đã hoàn tất kịch bản phân cảnh video.');
                  return {
                    provider: 'Google Gemini',
                    resolvedModel: `${fallbackModel} (Video-Script Fallback)`,
                    text: fallbackText,
                    usage: {
                      provider: 'Google Gemini',
                      providerGroup: 'gemini',
                      model: fallbackModel,
                      inputTokens: estimateTokens(inputText),
                      outputTokens: estimateTokens(fallbackText),
                      totalTokens:
                        estimateTokens(inputText) + estimateTokens(fallbackText),
                    },
                  };
                } catch {
                  // try next fallback model
                }
              }
              throw videoError;
            }
          }

          // Build v1 Interactions API UserInputStep when image/PDF attachments are present
          const hasBinaryMedia =
            imageAttachments.length > 0 || pdfAttachments.length > 0;
          const multimodalInput:
            | string
            | Array<{
                type: 'user_input';
                content: Array<
                  | { type: 'text'; text: string }
                  | { type: 'image'; data: string; mime_type: string }
                  | { type: 'document'; data: string; mime_type: string }
                >;
              }> = hasBinaryMedia
            ? [
                {
                  type: 'user_input',
                  content: [
                    { type: 'text', text: inputText },
                    ...imageAttachments.map((img) => ({
                      type: 'image' as const,
                      data: img.base64 || (img.dataUrl?.split(',')[1] ?? ''),
                      mime_type: img.mimeType || 'image/png',
                    })),
                    ...pdfAttachments.map((doc) => ({
                      type: 'document' as const,
                      data: doc.base64 || '',
                      mime_type: doc.mimeType || 'application/pdf',
                    })),
                  ],
                },
              ]
            : inputText;

          let lastErr: unknown = null;
          for (const candidate of candidateModels) {
            try {
              const interaction = await client.interactions.create(
                isImageGen
                  ? {
                      model: candidate,
                      input: multimodalInput,
                    }
                  : {
                      model: candidate,
                      system_instruction: systemInstruction,
                      input: multimodalInput,
                    }
              );

              let imageDataUrl: string | undefined;
              let imageMimeType: string | undefined;

              if (isImageGen) {
                const directImg = interaction.output_image;
                if (directImg?.data) {
                  imageMimeType = directImg.mime_type || 'image/png';
                  imageDataUrl = `data:${imageMimeType};base64,${directImg.data}`;
                } else {
                  // Fallback: inspect steps for model_output image block
                  const steps = (interaction as unknown as {
                    steps?: Array<{
                      type?: string;
                      content?: Array<{
                        type?: string;
                        data?: string;
                        mime_type?: string;
                      }>;
                    }>;
                  }).steps;
                  if (Array.isArray(steps)) {
                    for (const step of steps) {
                      const imgBlock = step.content?.find(
                        (c) => c.type === 'image' && c.data
                      );
                      if (imgBlock?.data) {
                        imageMimeType = imgBlock.mime_type || 'image/png';
                        imageDataUrl = `data:${imageMimeType};base64,${imgBlock.data}`;
                        break;
                      }
                    }
                  }
                }
              }

              const outText =
                interaction.output_text?.trim() ||
                (imageDataUrl
                  ? `✓ Đã tạo hình ảnh thành công bằng ${candidate} (${imageMimeType}). Nhấp nút "Tải ảnh" để lưu về máy!`
                  : '');

              const rawUsage = interaction.usage as
                | {
                    total_input_tokens?: number;
                    total_output_tokens?: number;
                    total_tokens?: number;
                    input_tokens?: number;
                    output_tokens?: number;
                  }
                | undefined;
              const inTok =
                rawUsage?.total_input_tokens ??
                rawUsage?.input_tokens ??
                estimateTokens(systemInstruction + inputText);
              const outTok =
                rawUsage?.total_output_tokens ??
                rawUsage?.output_tokens ??
                estimateTokens(outText);
              const totTok = rawUsage?.total_tokens ?? inTok + outTok;

              return {
                provider: 'Google Gemini',
                resolvedModel: candidate,
                text: outText,
                imageDataUrl,
                mimeType: imageMimeType,
                usage: {
                  provider: 'Google Gemini',
                  providerGroup: 'gemini',
                  model: candidate,
                  inputTokens: inTok,
                  outputTokens: outTok,
                  totalTokens: totTok,
                },
              };
            } catch (err: unknown) {
              lastErr = err;
              const errMsg = formatError(err);
              const isRetryable =
                errMsg.includes('503') ||
                errMsg.includes('high demand') ||
                errMsg.includes('429') ||
                errMsg.includes('UNAVAILABLE') ||
                errMsg.includes('RESOURCE_EXHAUSTED');
              if (!isRetryable) {
                throw new Error(`Gemini API (${candidate}): ${errMsg}`);
              }
            }
          }

          throw new Error(
            `Gemini API đang quá tải tạm thời (503/429) trên các model dự phòng: ${formatError(lastErr)}`
          );
        };

        if (req.url === '/api/test-connection' && req.method === 'POST') {
          try {
            const body = await readJsonBody<TestConnectionPayload>(req);
            const testModelMap: Record<TestConnectionPayload['provider'], string> = {
              github: 'GitHub Models - GPT-4o-mini (Free)',
              gemini: 'Gemini 3.5 Flash-Lite (Free)',
              groq: 'Groq Free - GPT-OSS 120B',
              openrouter: 'OpenRouter Free (Auto)',
              nvidia: 'NVIDIA NIM Free - Llama 3.3 70B',
              mistral: 'Mistral AI Free - Mistral Small',
              cloudflare: 'Cloudflare Workers AI - GLM-4.7-Flash (Free)',
              ollama: 'Local Ollama - Qwen2.5',
            };
            const result = await dispatchToProvider({
              modelLabel: testModelMap[body.provider],
              systemInstruction:
                'Trả lời cực ngắn trong 1 câu tiếng Việt để xác nhận kết nối.',
              messages: [{ role: 'user', content: 'Xin chào, xác nhận kết nối OK.' }],
              keys: body,
            });
            return sendJson(res, 200, {
              ok: true,
              provider: result.provider,
              resolvedModel: result.resolvedModel,
              sample: result.text.slice(0, 120),
              usage: result.usage,
            });
          } catch (err: unknown) {
            return sendJson(res, 400, {
              ok: false,
              error: formatError(err),
            });
          }
        }

        if (req.url === '/api/agent-run' && req.method === 'POST') {
          try {
            const body = await readJsonBody<AgentRunPayload>(req);
            const isHtmlOutput = /\.html?$/i.test(body.outputFile || '');
            const isImageOutput = /\.(png|jpg|jpeg|webp)$/i.test(
              body.outputFile || ''
            );
            const isVideoOutput = /\.(mp4|webm|mov)$/i.test(
              body.outputFile || ''
            );

            // Auto-align media model when outputFile is .mp4 or .png/.jpg
            let effectiveModelLabel = body.modelLabel;
            const mappedModelId = GEMINI_MODEL_ID_MAP[effectiveModelLabel] || '';
            const hasGeminiForMedia = Boolean(
              (body.apiKey || '').trim() || runtimeEnv.GEMINI_API_KEY.trim()
            );

            if (isVideoOutput && !GEMINI_VIDEO_MODELS.has(mappedModelId)) {
              if (hasGeminiForMedia) {
                effectiveModelLabel =
                  'Gemini Omni 1.2 Flash (Video / Hoạt họa)';
              } else {
                return sendJson(res, 400, {
                  error: `Tệp đầu ra "${body.outputFile}" là định dạng Video (.mp4), yêu cầu cấu hình Google Gemini API Key trong .env và dùng model "Gemini Omni 1.2 Flash (Video / Hoạt họa)".`,
                });
              }
            } else if (isImageOutput && !GEMINI_IMAGE_MODELS.has(mappedModelId)) {
              if (hasGeminiForMedia) {
                effectiveModelLabel = 'Gemini Nano Banana 2.1 (Tạo Ảnh)';
              } else {
                return sendJson(res, 400, {
                  error: `Tệp đầu ra "${body.outputFile}" là định dạng Ảnh (.png/.jpg), yêu cầu cấu hình Google Gemini API Key trong .env và dùng model "Gemini Nano Banana 2.1 (Tạo Ảnh)".`,
                });
              }
            }

            const finalMappedId = GEMINI_MODEL_ID_MAP[effectiveModelLabel] || '';
            const isImageModel = GEMINI_IMAGE_MODELS.has(finalMappedId);
            const isVideoModel = GEMINI_VIDEO_MODELS.has(finalMappedId);
            const currentDateCtx = getCurrentDateContext();

            const lowerOutFile = (body.outputFile || '').toLowerCase();
            const isNetOpsGovernance =
              lowerOutFile.includes('topology') ||
              lowerOutFile.includes('port_mapping') ||
              lowerOutFile.includes('branch_it_report') ||
              lowerOutFile.includes('software_audit') ||
              lowerOutFile.includes('pdq') ||
              lowerOutFile.includes('wan_');

            const governanceAddendum = isNetOpsGovernance
              ? [
                  'NGUYÊN TẮC VẬN HÀNH IT/NETWORK CHI NHÁNH BẮT BUỘC:',
                  '- Mặc định CHỈ ĐỌC: không tự thay đổi cấu hình, không tự mở VNC, không đưa mật khẩu/community string vào đầu ra.',
                  '- Không tự suy đoán dữ liệu thiếu; ghi rõ "Chưa có dữ liệu" / "Chưa xác minh" (hoặc ghi rõ "Dữ liệu mẫu minh họa" khi dựng giao diện demo), kèm nguồn dữ liệu, last_seen và mức độ tin cậy (Cao / Trung bình / Thấp / Chưa xác minh).',
                  '- ATM phân vùng riêng biệt: chỉ giám sát, tuyệt đối không remote VNC hoặc deploy tự động lên ATM.',
                  '- Rà soát phần mềm phân loại đúng 3 nhóm: Được phép | Cần xác minh | Không có trong danh sách được phép (không tự kết luận vi phạm bản quyền).',
                  lowerOutFile.includes('topology')
                    ? '- Với giao diện sơ đồ mạng: thể hiện rõ chuỗi Kênh truyền thuê ngoài → Router → Firewall → Core Switch → Access Switch (mặt trước 24 port bấm được) → Máy trạm/Server/ATM; khi click bất kỳ máy trạm nào phải hiển thị MAC-address, IP, VLAN, đúng Switch/Port đang cắm và phát sáng đúng cổng đó trên Switch.'
                    : '',
                ]
                  .filter(Boolean)
                  .join('\n')
              : '';

            const systemInstruction = isVideoModel
              ? `Generate a smooth, high-quality, visually clear video clip fulfilling the user's request as "${body.agentName}" (${body.agentRole}). Focus: ${body.agentNote}.`
              : isImageModel
              ? `Create a high-quality, visually clear image fulfilling the user's request as "${body.agentName}" (${body.agentRole}). Task focus: ${body.agentNote}.`
              : [
                  `Bạn là chuyên viên AI "${body.agentName}" với vai trò "${body.agentRole}" trong hệ thống AI Command Office (BIDV TTCNTT).`,
                  currentDateCtx,
                  `Nhiệm vụ chuyên môn của bước này: ${body.agentNote}`,
                  'TIÊU CHUẨN CHẤT LƯỢNG BẮT BUỘC:',
                  '- Đi thẳng vào giải quyết chính xác yêu cầu người điều phối và dữ liệu/tệp đính kèm thực tế; không viết lời mở đầu xã giao hay lý thuyết chung chung.',
                  '- Tuyệt đối không bịa đặt số liệu, IP, tên thiết bị hay kết quả chưa có; nếu thiếu dữ liệu hãy ghi rõ "[Cần bổ sung: ...]".',
                  '- Kế thừa nhất quán kết quả từ các bước trước (nếu có) nhưng KHÔNG chép lại/tóm tắt lại nội dung đó; chỉ viết phần việc mới của bước này.',
                  governanceAddendum,
                  isHtmlOutput
                    ? `Tệp đầu ra là "${body.outputFile}" (ứng dụng Web/Game HTML5 chạy trực tiếp trên trình duyệt). Hãy xuất TRỌN VẸN 1 tệp HTML hoàn chỉnh duy nhất bắt đầu bằng <!DOCTYPE html>, bao gồm đầy đủ CSS nội tuyến (layout đẹp, hiện đại, hiệu ứng thị giác, responsive, giống sát mẫu ảnh nếu có đính kèm) và JavaScript nội tuyến tương tác hoạt động thật (lọc, tìm kiếm, tab, click xem chi tiết, biểu đồ/canvas...). QUY TẮC CHỐNG NÚT GIẢ: Tuyệt đối KHÔNG dùng alert("Đã tải xuống...") giả lập hay thông báo thiếu thư viện; mọi nút Tải/Xuất dữ liệu bắt buộc dùng Blob + thẻ <a> tải file thật (.md/.txt/.csv/.json/.html) hoặc window.print() để xuất PDF; không tạo nút "Lưu video" giả nếu trang không chứa thẻ <video> thật.`
                    : `Hãy xuất nội dung dùng được ngay cho tệp "${body.outputFile}" bằng tiếng Việt (mã cấu hình/script/YAML/JSON/CSV/Markdown đúng định dạng file). Súc tích: tối đa khoảng 60 dòng, ưu tiên bảng/danh sách hành động, không lời dẫn, không lặp ý.`,
                ]
                  .filter(Boolean)
                  .join('\n');

            const prevSliceLen = isHtmlOutput ? 3500 : isVideoModel ? 1200 : 1800;
            const prevContext =
              body.previousOutputs && body.previousOutputs.length > 0
                ? `\n\n--- KẾT QUẢ TỪ CÁC BƯỚC TRƯỚC ---\n${body.previousOutputs
                    .map(
                      (p) =>
                        `[${p.agentName} → ${p.fileName}]:\n${p.content.slice(0, prevSliceLen)}`
                    )
                    .join('\n\n')}`
                : '';

            const userInput = isVideoModel
              ? `Create a polished video based on this brief:\n"${body.projectPrompt}"\nRole focus (${body.agentName}): ${body.agentNote}${prevContext}`
              : isImageModel
              ? `Yêu cầu tạo hình ảnh:\n"${body.projectPrompt}"\nNhiệm vụ của bước (${body.agentName}): ${body.agentNote}${prevContext}`
              : `Yêu cầu chính từ người điều phối:\n"${body.projectPrompt}"${prevContext}\n\nHãy tạo nội dung hoàn chỉnh cho tệp "${body.outputFile}".`;

            const result = await dispatchToProvider({
              modelLabel: effectiveModelLabel,
              systemInstruction,
              messages: [{ role: 'user', content: userInput }],
              keys: body,
              attachments: body.attachments,
              fallbackTranscriptLabel: body.agentName,
            });

            let finalContent = result.text || '';
            if (isHtmlOutput && !result.imageDataUrl && !result.videoUrl) {
              const fenced = finalContent.match(
                /```(?:html)?\s*([\s\S]*?<\/html>)\s*```/i
              );
              const htmlStart = finalContent.search(/<!DOCTYPE html|<html[\s>]/i);
              if (fenced) {
                finalContent = fenced[1].trim();
              } else if (htmlStart >= 0) {
                finalContent = finalContent.slice(htmlStart).trim();
              } else {
                return sendJson(res, 422, {
                  error: `Model "${body.modelLabel}" không trả về mã HTML (chỉ trả lời bằng văn bản) nên không lưu ${body.outputFile}. Hãy đổi bước này sang Gemini 4 Argon / Groq GPT-OSS 120B / NVIDIA Llama 3.3 70B, Khóa bước trước rồi bấm "Chạy riêng".`,
                });
              }
            }

            return sendJson(res, 200, {
              provider: result.provider,
              resolvedModel: result.resolvedModel,
              content:
                finalContent || '# Model hoàn tất nhưng không trả về nội dung.',
              imageDataUrl: result.imageDataUrl,
              videoUrl: result.videoUrl,
              mimeType: result.mimeType,
              usage: result.usage,
            });
          } catch (err: unknown) {
            const msg = formatError(err);
            return sendJson(res, msg.startsWith('Chưa có ') ? 400 : 500, {
              error: msg,
            });
          }
        }

        if (req.url === '/api/agent-chat' && req.method === 'POST') {
          try {
            const body = await readJsonBody<AgentChatPayload>(req);
            const systemInstruction = [
              `Bạn là chuyên viên AI "${body.agentName}" (${body.agentRole}) thuộc trung tâm điều phối AI Command Office (BIDV TTCNTT).`,
              getCurrentDateContext(),
              `Nhiệm vụ chuyên môn của bạn: ${body.agentNote}`,
              body.projectPrompt
                ? `Ngữ cảnh dự án hiện tại: "${body.projectPrompt}".`
                : '',
              body.latestArtifact
                ? `Tệp kết quả gần nhất bạn vừa tạo (${body.latestArtifact.fileName}):\n${body.latestArtifact.content.slice(0, 1200)}`
                : '',
              'Hãy trả lời đồng nghiệp/quản lý bằng tiếng Việt thân thiện, chuyên nghiệp, súc tích, đúng chuyên môn CNTT.',
            ]
              .filter(Boolean)
              .join('\n');

            const result = await dispatchToProvider({
              modelLabel: body.modelLabel,
              systemInstruction,
              messages: (body.messages || []).slice(-12),
              keys: body,
              attachments: body.attachments,
              fallbackTranscriptLabel: body.agentName,
            });

            return sendJson(res, 200, {
              provider: result.provider,
              resolvedModel: result.resolvedModel,
              reply:
                result.text ||
                'Mình đã xử lý xong nhưng chưa có nội dung phản hồi.',
              imageDataUrl: result.imageDataUrl,
              videoUrl: result.videoUrl,
              mimeType: result.mimeType,
              usage: result.usage,
            });
          } catch (err: unknown) {
            const msg = formatError(err);
            return sendJson(res, msg.startsWith('Chưa có ') ? 400 : 500, {
              error: msg,
            });
          }
        }

        if (req.url === '/api/logs/append' && req.method === 'POST') {
          try {
            const body = await readJsonBody<AppendLogPayload>(req);
            fs.mkdirSync(logsDirPath, { recursive: true });
            const fileName = `office_${formatDateTag()}.log`;
            const targetPath = path.join(logsDirPath, fileName);
            const ts = body.timestamp || formatFullTimestamp();
            const cleanMsg = (body.message || '').replace(/\r?\n/g, ' | ');
            const actorPart = body.actor ? ` [${body.actor}]` : '';
            const line = `[${ts}] [${body.category || 'SYSTEM'}]${actorPart} ${cleanMsg}\n`;
            fs.appendFileSync(targetPath, line, 'utf-8');

            // Also append to dedicated per-robot log file: logs/agents/<agent>.log
            let agentFileRel: string | undefined;
            if (body.agentKey && body.agentKey.trim()) {
              const agentsLogDir = path.join(logsDirPath, 'agents');
              fs.mkdirSync(agentsLogDir, { recursive: true });
              const slug = sanitizeFileSlug(body.agentKey);
              const agentFileName = `${slug}.log`;
              fs.appendFileSync(
                path.join(agentsLogDir, agentFileName),
                line,
                'utf-8'
              );
              agentFileRel = `logs/agents/${agentFileName}`;
            }

            return sendJson(res, 200, {
              ok: true,
              file: `logs/${fileName}`,
              agentFile: agentFileRel,
            });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              error: `Không thể ghi log: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/logs/export' && req.method === 'POST') {
          try {
            const body = await readJsonBody<ExportLogPayload>(req);
            fs.mkdirSync(logsDirPath, { recursive: true });
            const fileName = `session_${formatDateTimeFileTag()}.log`;
            const targetPath = path.join(logsDirPath, fileName);
            const header = [
              `====================================================================`,
              `[${formatFullTimestamp()}] BIDV AI COMMAND OFFICE - BAN GHI NHAT KY`,
              `====================================================================`,
              '',
            ];
            const content = [...header, ...(body.lines ?? []), ''].join('\n');
            fs.writeFileSync(targetPath, content, 'utf-8');
            return sendJson(res, 200, {
              ok: true,
              file: `logs/${fileName}`,
              fullPath: targetPath,
              lineCount: (body.lines ?? []).length,
            });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              error: `Không thể xuất tệp log: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/logs/open-folder' && req.method === 'POST') {
          try {
            fs.mkdirSync(logsDirPath, { recursive: true });
            openOnOs(logsDirPath);
            return sendJson(res, 200, { ok: true, path: logsDirPath });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              error: `Không thể mở thư mục logs: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/auto-plan' && req.method === 'POST') {
          try {
            const body = await readJsonBody<AutoPlanPayload>(req);
            const desired = body.desiredCount ?? 'auto';
            const countRule =
              desired === 'auto'
                ? 'Hãy chọn SỐ LƯỢNG ROBOT TỐI THIỂU NHƯNG HIỆU QUẢ NHẤT từ 1 đến 4 Robot (ưu tiên 2 hoặc 3 Robot để tiết kiệm token nhất; chỉ dùng 1 Robot nếu tác vụ đơn giản, chỉ dùng 4 Robot nếu dự án lớn).'
                : `Hãy chia đúng ${Math.max(1, Math.min(6, Number(desired) || 2))} Robot AI.`;

            const systemInstruction = [
              'Bạn là Giám đốc Điều phối AI (Project Orchestrator). Nhiệm vụ của bạn là phân tích yêu cầu của người dùng (và ảnh/tệp đính kèm nếu có) để thiết kế đội hình Robot AI ngắn gọn, tiết kiệm token nhất và BẮT BUỘC chọn ĐÚNG định dạng tệp đầu ra ở bước cuối.',
              getCurrentDateContext(),
              countRule,
              'QUY TẮC BẮT BUỘC:',
              '1. Nếu yêu cầu là tạo VIDEO / clip / hoạt họa: bước CUỐI (hoặc bước dựng video) BẮT BUỘC xuất tệp đuôi ".mp4" (ví dụ: "promo_video.mp4") — KHÔNG xuất "index.html" giả lập trang xem kịch bản thay cho video!',
              '2. Nếu yêu cầu là tạo ẢNH bìa / poster / thumbnail / minh họa (kèm hoặc không kèm kịch bản): bước tạo hình BẮT BUỘC xuất tệp đuôi ".png" (ví dụ: "poster_cover.png") — KHÔNG thay thế bằng "index.html"!',
              '3. Nếu yêu cầu liên quan tới thiết kế web, giao diện, dashboard, landing page, báo cáo tương tác: bước CUỐI CÙNG bắt buộc xuất tệp "index.html" (HTML5+CSS+JS trọn vẹn 1 file chạy thử ngay được).',
              '4. Nếu yêu cầu là tạo game: bước CUỐI CÙNG bắt buộc xuất tệp "game.html" (chơi được ngay trên trình duyệt).',
              '5. Nếu yêu cầu là xuất bảng số liệu Excel/CSV hoặc báo cáo văn bản thuần: chọn đúng đuôi ".csv", ".json" hoặc ".md".',
              '6. Nếu chỉ tạo 1 Robot: Robot đó làm toàn bộ và xuất thẳng tệp kết quả cuối cùng.',
              '7. CHỈ TRẢ VỀ JSON THUẦN HỢP LỆ (không thêm markdown thừa ngoài JSON) theo đúng định dạng:',
              '{"projectName":"Tên dự án ngắn gọn","reason":"Giải thích 1 câu ngắn vì sao chọn số lượng robot này để tiết kiệm token","agents":[{"name":"Ten-Robot","role":"Vai trò ngắn (2-4 từ)","note":"Mô tả nhiệm vụ tiếng Việt rõ ràng","outputFile":"ten_file.ext"}]}',
            ].join('\n');

            const result = await dispatchToProvider({
              modelLabel: body.modelLabel || 'Gemini 3.5 Flash-Lite (Free)',
              systemInstruction,
              messages: [
                {
                  role: 'user',
                  content: `Yêu cầu dự án cần chia việc:\n"${body.prompt}"\nHãy trả về JSON kế hoạch đội hình Robot tối ưu.`,
                },
              ],
              keys: body,
              attachments: body.attachments,
            });

            const raw = result.text || '';
            const jsonMatch = raw.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
              throw new Error('AI không trả về cấu trúc JSON kế hoạch hợp lệ.');
            }
            const parsed = JSON.parse(jsonMatch[0]) as {
              projectName?: string;
              reason?: string;
              agents?: Array<{
                name?: string;
                role?: string;
                note?: string;
                outputFile?: string;
              }>;
            };
            if (!Array.isArray(parsed.agents) || parsed.agents.length === 0) {
              throw new Error('Danh sách Robot trong kế hoạch AI bị trống.');
            }

            return sendJson(res, 200, {
              ok: true,
              projectName: parsed.projectName || 'Dự án AI tùy chỉnh',
              reason:
                parsed.reason ||
                `Đã tối ưu đội hình ${parsed.agents.length} Robot để tiết kiệm token.`,
              agents: parsed.agents.slice(0, 6).map((a, idx) => ({
                name: (a.name || `AI-Step-${idx + 1}`).trim(),
                role: (a.role || 'Chuyên viên AI').trim(),
                note: (a.note || 'Xử lý nhiệm vụ theo yêu cầu dự án.').trim(),
                outputFile: (a.outputFile || `step_${idx + 1}.md`).trim(),
              })),
              resolvedModel: result.resolvedModel,
              usage: result.usage,
            });
          } catch (err: unknown) {
            return sendJson(res, 400, {
              ok: false,
              error: formatError(err),
            });
          }
        }

        if (req.url === '/api/projects/save' && req.method === 'POST') {
          try {
            const body = await readJsonBody<SaveProjectPayload>(req);
            fs.mkdirSync(projectsDirPath, { recursive: true });
            const slug = sanitizeFileSlug(body.projectTitle || 'ai_project').slice(0, 32);
            const folderName = `${slug}_${formatDateTimeFileTag()}`;
            const targetDir = path.join(projectsDirPath, folderName);
            fs.mkdirSync(targetDir, { recursive: true });

            const savedFiles: string[] = [];
            for (const art of body.artifacts ?? []) {
              const safeBase =
                path.basename(art.fileName || 'output.txt').replace(/[<>:"/\\|?*]/g, '_') ||
                'output.txt';
              if (art.videoUrl && art.videoUrl.startsWith('/projects/')) {
                const relSrc = decodeURIComponent(
                  art.videoUrl.split('?')[0].replace(/^\/projects\//, '')
                );
                const resolvedSrc = path.resolve(projectsDirPath, relSrc);
                if (
                  resolvedSrc.startsWith(path.resolve(projectsDirPath)) &&
                  fs.existsSync(resolvedSrc) &&
                  fs.statSync(resolvedSrc).isFile()
                ) {
                  const vidFileName = /\.(mp4|webm|mov)$/i.test(safeBase)
                    ? safeBase
                    : `${safeBase.replace(/\.[^.]+$/, '')}.mp4`;
                  fs.copyFileSync(resolvedSrc, path.join(targetDir, vidFileName));
                  savedFiles.push(vidFileName);
                  continue;
                }
              }
              if (art.imageDataUrl && art.imageDataUrl.includes(',')) {
                const ext = art.mimeType?.includes('jpeg')
                  ? '.jpg'
                  : art.mimeType?.includes('webp')
                  ? '.webp'
                  : '.png';
                const imgFileName = /\.(png|jpg|jpeg|webp)$/i.test(safeBase)
                  ? safeBase
                  : `${safeBase.replace(/\.[^.]+$/, '')}${ext}`;
                const b64 = art.imageDataUrl.split(',')[1];
                fs.writeFileSync(
                  path.join(targetDir, imgFileName),
                  Buffer.from(b64, 'base64')
                );
                savedFiles.push(imgFileName);
              } else {
                const cleanText = extractCleanHtmlForSave(safeBase, art.content || '');
                fs.writeFileSync(path.join(targetDir, safeBase), cleanText, 'utf-8');
                savedFiles.push(safeBase);
              }
            }

            // Pick best main runnable demo file (prefer index.html -> game.html -> any .html -> video -> image -> last file)
            const htmlFiles = savedFiles.filter((f) => /\.html?$/i.test(f));
            const mainFile =
              htmlFiles.find((f) => /^index\.html?$/i.test(f)) ||
              htmlFiles.find((f) => /game\.html?$/i.test(f)) ||
              htmlFiles[htmlFiles.length - 1] ||
              savedFiles.find((f) => /\.(mp4|webm|mov)$/i.test(f)) ||
              savedFiles.find((f) => /\.(png|jpg|jpeg|webp)$/i.test(f)) ||
              savedFiles[savedFiles.length - 1] ||
              'README.md';

            const readmeContent = [
              `# ${body.projectTitle || 'BIDV AI Command Office Project'}`,
              '',
              `- **Thời gian xuất:** ${formatFullTimestamp()}`,
              `- **Yêu cầu gốc:** ${body.prompt}`,
              `- **Tệp chạy chính (Demo):** \`${mainFile}\``,
              '',
              '## Danh sách tệp trong dự án',
              ...savedFiles.map((f) => `- \`${f}\``),
              '',
            ].join('\n');
            fs.writeFileSync(path.join(targetDir, 'README.md'), readmeContent, 'utf-8');

            return sendJson(res, 200, {
              ok: true,
              projectDir: `projects/${folderName}`,
              fullPath: targetDir,
              mainFile,
              mainUrl: `/projects/${encodeURIComponent(folderName)}/${encodeURIComponent(mainFile)}`,
              isWebDemo: /\.html?$/i.test(mainFile),
              savedFiles,
            });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              ok: false,
              error: `Không thể lưu thư mục dự án: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/projects/open-folder' && req.method === 'POST') {
          try {
            const body = await readJsonBody<OpenProjectPayload>(req);
            const rel = (body.projectDir || '').replace(/^projects[\\/]/i, '').trim();
            const resolved = rel
              ? path.resolve(projectsDirPath, rel)
              : path.resolve(projectsDirPath);
            if (!resolved.startsWith(path.resolve(projectsDirPath))) {
              return sendJson(res, 403, { error: 'Đường dẫn dự án không hợp lệ.' });
            }
            fs.mkdirSync(resolved, { recursive: true });
            openOnOs(resolved);
            return sendJson(res, 200, { ok: true, path: resolved });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              error: `Không thể mở thư mục dự án: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/projects/open-demo' && req.method === 'POST') {
          try {
            const body = await readJsonBody<OpenProjectPayload>(req);
            const relDir = (body.projectDir || '').replace(/^projects[\\/]/i, '').trim();
            const relFile = path.basename(body.fileName || '');
            if (!relDir || !relFile || relDir.includes('..')) {
              return sendJson(res, 400, { error: 'Thiếu thông tin tệp demo.' });
            }
            const resolved = path.resolve(projectsDirPath, relDir, relFile);
            if (
              !resolved.startsWith(path.resolve(projectsDirPath)) ||
              !fs.existsSync(resolved)
            ) {
              return sendJson(res, 404, { error: 'Không tìm thấy tệp demo trong thư mục dự án.' });
            }
            openOnOs(resolved);
            return sendJson(res, 200, { ok: true, path: resolved });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              error: `Không thể khởi chạy demo: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/logs/open-file' && req.method === 'POST') {
          try {
            const body = await readJsonBody<OpenLogFilePayload>(req);
            const rel = (body.file || '').replace(/^logs[\\/]/i, '').trim();
            if (!rel || rel.includes('..')) {
              return sendJson(res, 400, { error: 'Đường dẫn file log không hợp lệ.' });
            }
            const resolved = path.resolve(logsDirPath, rel);
            if (!resolved.startsWith(path.resolve(logsDirPath))) {
              return sendJson(res, 403, { error: 'Chỉ được phép mở tệp bên trong thư mục logs/.' });
            }
            fs.mkdirSync(path.dirname(resolved), { recursive: true });
            if (!fs.existsSync(resolved)) {
              fs.writeFileSync(
                resolved,
                `[${formatFullTimestamp()}] [SYSTEM] Da tao tep log cho ${rel}\n`,
                'utf-8'
              );
            }
            openOnOs(resolved);
            return sendJson(res, 200, { ok: true, file: `logs/${rel}`, fullPath: resolved });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              error: `Không thể mở file log: ${formatError(err)}`,
            });
          }
        }

        if (req.url === '/api/scan-ast' && req.method === 'POST') {
          try {
            const body = await readJsonBody<{ dirPath?: string }>(req);
            const rawTarget = (body.dirPath || '').trim();
            const targetDir = rawTarget
              ? path.resolve(rawTarget)
              : process.cwd();

            if (!fs.existsSync(targetDir) || !fs.statSync(targetDir).isDirectory()) {
              return sendJson(res, 404, {
                ok: false,
                error: `Không tìm thấy thư mục: ${targetDir}`,
              });
            }

            const IGNORED_DIRS = new Set([
              'node_modules',
              '.git',
              'dist',
              'build',
              '.next',
              '__pycache__',
              '.venv',
              'venv',
              'coverage',
              '.cache',
              '.idea',
              '.vscode',
            ]);
            const CODE_EXTS = new Set([
              '.ts',
              '.tsx',
              '.js',
              '.jsx',
              '.py',
              '.ps1',
              '.bat',
              '.html',
              '.css',
              '.sql',
              '.yml',
              '.yaml',
            ]);

            interface ScannedFile {
              relPath: string;
              name: string;
              region: string;
              ext: string;
              bytes: number;
              lines: number;
              symbols: string[];
              imports: string[];
            }

            const scannedFiles: ScannedFile[] = [];
            const MAX_FILES = 60;

            const walk = (dir: string, depth: number) => {
              if (depth > 5 || scannedFiles.length >= MAX_FILES) return;
              let entries: fs.Dirent[];
              try {
                entries = fs.readdirSync(dir, { withFileTypes: true });
              } catch {
                return;
              }
              for (const ent of entries) {
                if (scannedFiles.length >= MAX_FILES) break;
                if (ent.name.startsWith('.') && ent.name !== '.env.example') continue;
                const full = path.join(dir, ent.name);
                if (ent.isDirectory()) {
                  if (!IGNORED_DIRS.has(ent.name)) {
                    walk(full, depth + 1);
                  }
                } else if (ent.isFile()) {
                  const ext = path.extname(ent.name).toLowerCase();
                  if (!CODE_EXTS.has(ext)) continue;
                  let content = '';
                  try {
                    const stat = fs.statSync(full);
                    if (stat.size > 320_000) continue;
                    content = fs.readFileSync(full, 'utf-8');
                  } catch {
                    continue;
                  }

                  const relPath = path
                    .relative(targetDir, full)
                    .replace(/\\/g, '/');
                  const parts = relPath.split('/');
                  const region =
                    parts.length >= 3
                      ? `${parts[0]}/${parts[1]}`
                      : parts.length === 2
                      ? parts[0]
                      : 'root';

                  // Lightweight 0-Token symbol extractor across TS/JS/Python/PowerShell
                  const symbols = new Set<string>();
                  const symbolPatterns = [
                    /(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g,
                    /(?:export\s+)?const\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?::\s*[^=]+)?=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_][A-Za-z0-9_]*)\s*=>/g,
                    /(?:export\s+)?class\s+([A-Za-z_][A-Za-z0-9_]*)/g,
                    /^\s*(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/gm,
                    /^\s*function\s+([A-Za-z_][A-Za-z0-9_-]*)/gim,
                  ];
                  for (const re of symbolPatterns) {
                    let m: RegExpExecArray | null;
                    while ((m = re.exec(content)) !== null) {
                      if (m[1] && m[1].length > 1) {
                        symbols.add(`${m[1]}()`);
                      }
                      if (symbols.size >= 8) break;
                    }
                    if (symbols.size >= 8) break;
                  }

                  // Local import extractor
                  const imports: string[] = [];
                  const impRe = /(?:from\s+['"](\.[^'"]+)['"]|import\s+['"](\.[^'"]+)['"]|from\s+([a-zA-Z0-9_.]+)\s+import)/g;
                  let im: RegExpExecArray | null;
                  while ((im = impRe.exec(content)) !== null) {
                    const target = im[1] || im[2] || im[3];
                    if (target) imports.push(target);
                  }

                  scannedFiles.push({
                    relPath,
                    name: ent.name,
                    region,
                    ext,
                    bytes: Buffer.byteLength(content, 'utf-8'),
                    lines: content.split(/\r?\n/).length,
                    symbols: Array.from(symbols).slice(0, 6),
                    imports: imports.slice(0, 12),
                  });
                }
              }
            };

            walk(targetDir, 0);

            // Build regions, nodes (file + symbols) and wires
            const regionNames = Array.from(
              new Set(scannedFiles.map((f) => f.region))
            ).sort();

            const paletteKeys = [
              'blue',
              'orange',
              'emerald',
              'purple',
              'cyan',
              'amber',
            ];

            const nodes: Array<{
              id: string;
              label: string;
              kind: 'file' | 'symbol';
              region: string;
              relPath: string;
              lines?: number;
              bytes?: number;
              parentId?: string;
            }> = [];

            const wires: Array<{
              from: string;
              to: string;
              kind: 'contains' | 'import';
            }> = [];

            const fileIdByRelNoExt = new Map<string, string>();
            let totalSymbols = 0;

            // Keep graph ultra-clean (cap symbols per file based on total files)
            const maxSymbolsPerFile = scannedFiles.length > 22 ? 2 : scannedFiles.length > 10 ? 4 : 6;

            for (const f of scannedFiles) {
              const fileNodeId = `file:${f.relPath}`;
              nodes.push({
                id: fileNodeId,
                label: f.name,
                kind: 'file',
                region: f.region,
                relPath: f.relPath,
                lines: f.lines,
                bytes: f.bytes,
              });
              const noExt = f.relPath.replace(/\.[^.]+$/, '');
              fileIdByRelNoExt.set(noExt, fileNodeId);
              fileIdByRelNoExt.set(f.name.replace(/\.[^.]+$/, ''), fileNodeId);

              for (const sym of f.symbols.slice(0, maxSymbolsPerFile)) {
                const symId = `sym:${f.relPath}:${sym}`;
                totalSymbols += 1;
                nodes.push({
                  id: symId,
                  label: sym,
                  kind: 'symbol',
                  region: f.region,
                  relPath: f.relPath,
                  parentId: fileNodeId,
                });
                wires.push({ from: fileNodeId, to: symId, kind: 'contains' });
              }
            }

            // Connect cross-file imports
            const importAdj = new Map<string, Set<string>>();
            for (const f of scannedFiles) {
              const fromId = `file:${f.relPath}`;
              const dirName = path.posix.dirname(f.relPath);
              for (const imp of f.imports) {
                let resolvedTarget: string | undefined;
                if (imp.startsWith('.')) {
                  const joined = path.posix.normalize(
                    dirName === '.' ? imp : `${dirName}/${imp}`
                  );
                  resolvedTarget =
                    fileIdByRelNoExt.get(joined) ||
                    fileIdByRelNoExt.get(`${joined}/index`);
                } else {
                  resolvedTarget = fileIdByRelNoExt.get(imp.split('.').pop() || imp);
                }
                if (resolvedTarget && resolvedTarget !== fromId) {
                  wires.push({ from: fromId, to: resolvedTarget, kind: 'import' });
                  if (!importAdj.has(fromId)) importAdj.set(fromId, new Set());
                  importAdj.get(fromId)!.add(resolvedTarget);
                }
              }
            }

            // Detect simple 2-cycles / cycles in import graph
            let cycles = 0;
            importAdj.forEach((targets, src) => {
              targets.forEach((dst) => {
                if (importAdj.get(dst)?.has(src) && src < dst) {
                  cycles += 1;
                }
              });
            });

            const regions = regionNames.map((name, idx) => ({
              name,
              color: paletteKeys[idx % paletteKeys.length],
              nodeCount: nodes.filter((n) => n.region === name).length,
              fileCount: scannedFiles.filter((f) => f.region === name).length,
            }));

            const totalBytes = scannedFiles.reduce((acc, f) => acc + f.bytes, 0);
            const estimatedRawTokens = Math.max(200, Math.round(totalBytes / 4));
            const compactSummaryLines = [
              `[LIVE AST 0-TOKEN MAP] Thư mục: ${targetDir}`,
              `Tổng: ${scannedFiles.length} files, ${totalSymbols} symbols, ${regions.length} vùng kiến trúc.`,
              ...regions.map(
                (r) =>
                  `- Vùng ${r.name} (${r.fileCount} files): ${scannedFiles
                    .filter((f) => f.region === r.name)
                    .map((f) => `${f.name}[${f.symbols.slice(0, 3).join(', ')}]`)
                    .join(' | ')}`
              ),
            ];
            const graphContextSummary = compactSummaryLines.join('\n');
            const compactGraphTokens = Math.max(
              30,
              Math.round(graphContextSummary.length / 4)
            );
            const savedPct = Number(
              Math.max(
                0,
                Math.min(
                  99.5,
                  ((estimatedRawTokens - compactGraphTokens) /
                    Math.max(1, estimatedRawTokens)) *
                    100
                )
              ).toFixed(1)
            );

            return sendJson(res, 200, {
              ok: true,
              rootPath: targetDir,
              projectName: path.basename(targetDir),
              regions,
              nodes,
              wires,
              stats: {
                totalFiles: scannedFiles.length,
                totalSymbols,
                totalNodes: nodes.length,
                totalWires: wires.length,
                cycles,
                totalBytes,
                estimatedRawTokens,
                compactGraphTokens,
                savedPct,
              },
              graphContextSummary,
            });
          } catch (err: unknown) {
            return sendJson(res, 500, {
              ok: false,
              error: `Lỗi quét AST cục bộ: ${formatError(err)}`,
            });
          }
        }

        return next();
  };
}

export function aiOfficeApiPlugin(): Plugin {
  return {
    name: 'ai-office-api-middleware',
    configureServer(server) {
      const handler = createAiOfficeHandler(process.cwd());
      server.middlewares.use((req, res, next) => {
        void handler(req, res, next);
      });
    },
  };
}
