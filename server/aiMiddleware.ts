import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';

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
  kind: 'image' | 'text' | 'pdf';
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

const GEMINI_MODEL_ID_MAP: Record<string, string> = {
  'Gemini 3.5 Flash-Lite (Free)': 'gemini-3.5-flash-lite',
  'Gemini 4 Hydrogen (Free)': 'gemini-4-hydrogen',
  'Gemini 4 Hydrogen': 'gemini-4-hydrogen',
  'Gemini 4 Argon': 'gemini-4-argon',
  'Gemini 4 Neon': 'gemini-4-neon',
  'Gemini 4 Carbon': 'gemini-4-carbon',
  'Gemini Nano Banana 2.1 (Tạo Ảnh)': 'gemini-nano-banana-2.1',
  'Gemini 3.1 Flash-Lite Image (Tạo Ảnh Nhanh)': 'gemini-3.1-flash-lite-image',
  // Legacy deprecated labels automatically upgraded to current Gemini models
  'Gemini 2.5 Flash': 'gemini-3.5-flash-lite',
  'Gemini 2.0 Flash': 'gemini-3.5-flash-lite',
  'Gemini 2.5 Pro': 'gemini-4-hydrogen',
};

const GEMINI_IMAGE_MODELS = new Set([
  'gemini-nano-banana-2.1',
  'gemini-3.1-flash-lite-image',
]);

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
      if (raw.length > 18_000_000) {
        reject(new Error('Payload quá lớn (>18MB). Hãy giảm kích thước ảnh/tệp đính kèm.'));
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

export function aiOfficeApiPlugin(): Plugin {
  return {
    name: 'ai-office-api-middleware',
    configureServer(server) {
      const rootDir = process.cwd();
      const envFilePath = path.join(rootDir, '.env');
      const logsDirPath = path.join(rootDir, 'logs');
      const projectsDirPath = path.join(rootDir, 'projects');

      const initialEnv = loadEnv(server.config.mode, rootDir, '');
      const runtimeEnv = {
        GEMINI_API_KEY: initialEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '',
        GITHUB_TOKEN: initialEnv.GITHUB_TOKEN || process.env.GITHUB_TOKEN || '',
        GROQ_API_KEY: initialEnv.GROQ_API_KEY || process.env.GROQ_API_KEY || '',
        OPENROUTER_API_KEY:
          initialEnv.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY || '',
        NVIDIA_API_KEY:
          initialEnv.NVIDIA_API_KEY || process.env.NVIDIA_API_KEY || '',
        MISTRAL_API_KEY:
          initialEnv.MISTRAL_API_KEY || process.env.MISTRAL_API_KEY || '',
        CLOUDFLARE_ACCOUNT_ID:
          initialEnv.CLOUDFLARE_ACCOUNT_ID ||
          process.env.CLOUDFLARE_ACCOUNT_ID ||
          '',
        CLOUDFLARE_API_TOKEN:
          initialEnv.CLOUDFLARE_API_TOKEN ||
          process.env.CLOUDFLARE_API_TOKEN ||
          '',
        OLLAMA_BASE_URL:
          initialEnv.OLLAMA_BASE_URL ||
          process.env.OLLAMA_BASE_URL ||
          'http://localhost:11434',
        OLLAMA_MODEL:
          initialEnv.OLLAMA_MODEL || process.env.OLLAMA_MODEL || 'qwen2.5',
      };

      server.middlewares.use(async (req, res, next) => {
        // Serve generated project demos directly at /projects/<folder>/<file>
        if (req.url?.startsWith('/projects/') && req.method === 'GET') {
          try {
            const cleanUrlPath = decodeURIComponent(req.url.split('?')[0]).replace(
              /^\/projects\//,
              ''
            );
            if (!cleanUrlPath || cleanUrlPath.includes('..')) {
              res.statusCode = 400;
              return res.end('Invalid path');
            }
            const resolved = path.resolve(projectsDirPath, cleanUrlPath);
            if (
              !resolved.startsWith(path.resolve(projectsDirPath)) ||
              !fs.existsSync(resolved) ||
              fs.statSync(resolved).isDirectory()
            ) {
              res.statusCode = 404;
              return res.end('Project file not found');
            }
            res.statusCode = 200;
            res.setHeader('Content-Type', guessMimeByExt(resolved));
            return res.end(fs.readFileSync(resolved));
          } catch {
            res.statusCode = 500;
            return res.end('Failed to serve project file');
          }
        }

        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        if (req.url === '/api/config-status' && req.method === 'GET') {
          return sendJson(res, 200, {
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
          return sendJson(res, 200, {
            openRouterApiKey: runtimeEnv.OPENROUTER_API_KEY,
            groqApiKey: runtimeEnv.GROQ_API_KEY,
            geminiApiKey: runtimeEnv.GEMINI_API_KEY,
            nvidiaApiKey: runtimeEnv.NVIDIA_API_KEY,
            mistralApiKey: runtimeEnv.MISTRAL_API_KEY,
            cloudflareAccountId: runtimeEnv.CLOUDFLARE_ACCOUNT_ID,
            cloudflareApiToken: runtimeEnv.CLOUDFLARE_API_TOKEN,
            ollamaUrl: runtimeEnv.OLLAMA_BASE_URL,
            ollamaModel: runtimeEnv.OLLAMA_MODEL,
          });
        }

        if (req.url === '/api/save-env' && req.method === 'POST') {
          try {
            const body = await readJsonBody<SaveEnvPayload>(req);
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
              `OPENROUTER_API_KEY=${runtimeEnv.OPENROUTER_API_KEY}`,
              `GROQ_API_KEY=${runtimeEnv.GROQ_API_KEY}`,
              `GEMINI_API_KEY=${runtimeEnv.GEMINI_API_KEY}`,
              `NVIDIA_API_KEY=${runtimeEnv.NVIDIA_API_KEY}`,
              `MISTRAL_API_KEY=${runtimeEnv.MISTRAL_API_KEY}`,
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
              hasEnvGeminiKey: Boolean(runtimeEnv.GEMINI_API_KEY),
              hasEnvGithubToken: Boolean(runtimeEnv.GITHUB_TOKEN),
              hasEnvGroqKey: Boolean(runtimeEnv.GROQ_API_KEY),
              hasEnvOpenRouterKey: Boolean(runtimeEnv.OPENROUTER_API_KEY),
              hasEnvNvidiaKey: Boolean(runtimeEnv.NVIDIA_API_KEY),
              hasEnvMistralKey: Boolean(runtimeEnv.MISTRAL_API_KEY),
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
          const candidateModels = isImageGen
            ? [
                primaryModel,
                ...GEMINI_IMAGE_FALLBACK_ORDER.filter((m) => m !== primaryModel),
              ]
            : [
                primaryModel,
                ...GEMINI_FALLBACK_ORDER.filter((m) => m !== primaryModel),
              ];

          const { GoogleGenAI } = await import('@google/genai');
          const client = new GoogleGenAI({ apiKey: effectiveKey });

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
            const isImageModel = GEMINI_IMAGE_MODELS.has(
              GEMINI_MODEL_ID_MAP[body.modelLabel] || ''
            );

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

            const systemInstruction = isImageModel
              ? `Create a high-quality, visually clear image fulfilling the user's request as "${body.agentName}" (${body.agentRole}). Task focus: ${body.agentNote}.`
              : [
                  `Bạn là chuyên viên AI "${body.agentName}" với vai trò "${body.agentRole}" trong hệ thống AI Command Office (BIDV TTCNTT).`,
                  `Nhiệm vụ chuyên môn của bước này: ${body.agentNote}`,
                  governanceAddendum,
                  isHtmlOutput
                    ? `Tệp đầu ra là "${body.outputFile}" (ứng dụng Web/Game HTML5 chạy trực tiếp trên trình duyệt). Hãy xuất TRỌN VẸN 1 tệp HTML hoàn chỉnh duy nhất bắt đầu bằng <!DOCTYPE html>, bao gồm đầy đủ CSS nội tuyến (layout đẹp, hiện đại, hiệu ứng thị giác, responsive, giống sát mẫu ảnh nếu có đính kèm) và JavaScript nội tuyến tương tác hoạt động thật (lọc, tìm kiếm, tab, click xem chi tiết, biểu đồ/canvas...). Không dùng placeholder sơ sài, xuất mã HTML thuần trực tiếp.`
                    : `Hãy xuất nội dung trực tiếp cho tệp kết quả "${body.outputFile}" bằng tiếng Việt (kèm mã cấu hình/YAML/JSON/Markdown chuẩn kỹ thuật nếu phù hợp với định dạng file). Trình bày rõ ràng, súc tích, thực tế (khoảng 15-45 dòng).`,
                ]
                  .filter(Boolean)
                  .join('\n');

            const prevSliceLen = isHtmlOutput ? 4500 : 1200;
            const prevContext =
              body.previousOutputs && body.previousOutputs.length > 0
                ? `\n\n--- KẾT QUẢ TỪ CÁC BƯỚC TRƯỚC ---\n${body.previousOutputs
                    .map(
                      (p) =>
                        `[${p.agentName} → ${p.fileName}]:\n${p.content.slice(0, prevSliceLen)}`
                    )
                    .join('\n\n')}`
                : '';

            const userInput = isImageModel
              ? `Yêu cầu tạo hình ảnh:\n"${body.projectPrompt}"\nNhiệm vụ của bước (${body.agentName}): ${body.agentNote}${prevContext}`
              : `Yêu cầu chính từ người điều phối:\n"${body.projectPrompt}"${prevContext}\n\nHãy tạo nội dung hoàn chỉnh cho tệp "${body.outputFile}".`;

            const result = await dispatchToProvider({
              modelLabel: body.modelLabel,
              systemInstruction,
              messages: [{ role: 'user', content: userInput }],
              keys: body,
              attachments: body.attachments,
              fallbackTranscriptLabel: body.agentName,
            });

            return sendJson(res, 200, {
              provider: result.provider,
              resolvedModel: result.resolvedModel,
              content:
                result.text || '# Model hoàn tất nhưng không trả về nội dung.',
              imageDataUrl: result.imageDataUrl,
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
              'Bạn là Giám đốc Điều phối AI (Project Orchestrator). Nhiệm vụ của bạn là phân tích yêu cầu của người dùng (và ảnh/tệp đính kèm nếu có) để thiết kế đội hình Robot AI ngắn gọn, tiết kiệm token nhất và BẮT BUỘC tạo ra sản phẩm chạy được ở bước cuối.',
              countRule,
              'QUY TẮC BẮT BUỘC:',
              '1. Nếu yêu cầu liên quan tới thiết kế web, giao diện, dashboard, landing page, ứng dụng: bước CUỐI CÙNG bắt buộc xuất tệp "index.html" (HTML5+CSS+JS trọn vẹn 1 file chạy thử ngay được).',
              '2. Nếu yêu cầu là tạo game: bước CUỐI CÙNG bắt buộc xuất tệp "game.html" (chơi được ngay trên trình duyệt).',
              '3. Nếu chỉ tạo 1 Robot: Robot đó làm toàn bộ và xuất thẳng tệp kết quả cuối cùng.',
              '4. CHỈ TRẢ VỀ JSON THUẦN HỢP LỆ (không thêm markdown thừa ngoài JSON) theo đúng định dạng:',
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

            // Pick best main runnable demo file (prefer index.html -> game.html -> any .html -> image -> last file)
            const htmlFiles = savedFiles.filter((f) => /\.html?$/i.test(f));
            const mainFile =
              htmlFiles.find((f) => /^index\.html?$/i.test(f)) ||
              htmlFiles.find((f) => /game\.html?$/i.test(f)) ||
              htmlFiles[htmlFiles.length - 1] ||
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
      });
    },
  };
}
