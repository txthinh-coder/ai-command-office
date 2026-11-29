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
  ollamaUrl?: string;
  ollamaModel?: string;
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
}

interface SaveEnvPayload {
  geminiApiKey?: string;
  githubToken?: string;
  groqApiKey?: string;
  openRouterApiKey?: string;
  ollamaUrl?: string;
  ollamaModel?: string;
}

interface TestConnectionPayload extends SharedKeysPayload {
  provider: 'github' | 'gemini' | 'groq' | 'openrouter' | 'ollama';
}

interface AppendLogPayload {
  category: 'CHAT' | 'TASK' | 'WORK' | 'SYSTEM';
  actor?: string;
  message: string;
  timestamp?: string;
}

interface ExportLogPayload {
  lines: string[];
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
  // Legacy deprecated labels automatically upgraded to current Gemini models
  'Gemini 2.5 Flash': 'gemini-3.5-flash-lite',
  'Gemini 2.0 Flash': 'gemini-3.5-flash-lite',
  'Gemini 2.5 Pro': 'gemini-4-hydrogen',
};

const GEMINI_FALLBACK_ORDER = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-4-argon',
];

let cachedGroqActiveModel: string | null = null;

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
      if (raw.length > 2_000_000) {
        reject(new Error('Payload quá lớn'));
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

async function callOpenAICompatible(
  cfg: OpenAICompatConfig,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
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
  const inputTextAll = messages.map((m) => m.content).join('\n');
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
  }
): OpenAICompatConfig | null {
  const lower = modelLabel.toLowerCase();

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

      const initialEnv = loadEnv(server.config.mode, rootDir, '');
      const runtimeEnv = {
        GEMINI_API_KEY: initialEnv.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '',
        GITHUB_TOKEN: initialEnv.GITHUB_TOKEN || process.env.GITHUB_TOKEN || '',
        GROQ_API_KEY: initialEnv.GROQ_API_KEY || process.env.GROQ_API_KEY || '',
        OPENROUTER_API_KEY:
          initialEnv.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY || '',
        OLLAMA_BASE_URL:
          initialEnv.OLLAMA_BASE_URL ||
          process.env.OLLAMA_BASE_URL ||
          'http://localhost:11434',
        OLLAMA_MODEL:
          initialEnv.OLLAMA_MODEL || process.env.OLLAMA_MODEL || 'qwen2.5',
      };

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        if (req.url === '/api/config-status' && req.method === 'GET') {
          return sendJson(res, 200, {
            hasEnvGeminiKey: Boolean(runtimeEnv.GEMINI_API_KEY.trim()),
            hasEnvGithubToken: Boolean(runtimeEnv.GITHUB_TOKEN.trim()),
            hasEnvGroqKey: Boolean(runtimeEnv.GROQ_API_KEY.trim()),
            hasEnvOpenRouterKey: Boolean(runtimeEnv.OPENROUTER_API_KEY.trim()),
            ollamaUrl: runtimeEnv.OLLAMA_BASE_URL,
            ollamaModel: runtimeEnv.OLLAMA_MODEL,
            envFileExists: fs.existsSync(envFilePath),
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
          fallbackTranscriptLabel?: string;
        }): Promise<{
          provider: string;
          resolvedModel: string;
          text: string;
          usage: UsageMeta;
        }> => {
          const { modelLabel, systemInstruction, messages, keys } = params;

          // 1. Local Ollama (100% Free offline on user's machine)
          if (modelLabel.toLowerCase().includes('ollama')) {
            const baseUrl = (keys.ollamaUrl || runtimeEnv.OLLAMA_BASE_URL).replace(
              /\/$/,
              ''
            );
            let localModel =
              keys.ollamaModel?.trim() || runtimeEnv.OLLAMA_MODEL || 'qwen2.5';

            const callLocal = async (modelName: string) =>
              fetch(`${baseUrl}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: modelName,
                  stream: false,
                  messages: [
                    { role: 'system', content: systemInstruction },
                    ...messages,
                  ],
                }),
              });

            let ollamaRes: Response;
            try {
              ollamaRes = await callLocal(localModel);
            } catch (networkErr: unknown) {
              throw new Error(
                `Chưa bật Local Ollama tại ${baseUrl} (tải tại ollama.com rồi mở Ollama / chạy "ollama run ${localModel}"): ${formatError(networkErr)}`
              );
            }

            if (ollamaRes.status === 404) {
              const detected = await discoverLocalOllamaModel(baseUrl);
              if (detected && detected !== localModel) {
                localModel = detected;
                ollamaRes = await callLocal(localModel);
              }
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

          // 2. OpenAI-compatible Free Providers (Groq / OpenRouter Free)
          const openAiCfg = resolveOpenAICompatProvider(modelLabel, {
            githubToken: keys.githubToken?.trim() || runtimeEnv.GITHUB_TOKEN.trim(),
            groqApiKey: keys.groqApiKey?.trim() || runtimeEnv.GROQ_API_KEY.trim(),
            openRouterApiKey:
              keys.openRouterApiKey?.trim() || runtimeEnv.OPENROUTER_API_KEY.trim(),
          });

          if (openAiCfg) {
            return callOpenAICompatible(openAiCfg, [
              { role: 'system', content: systemInstruction },
              ...messages,
            ]);
          }

          // 3. Google Gemini API via official @google/genai Interactions API with automatic 503/429 fallback
          const effectiveKey =
            keys.apiKey?.trim() || runtimeEnv.GEMINI_API_KEY.trim();
          if (!effectiveKey) {
            throw new Error(
              'Chưa có GEMINI_API_KEY. Hãy bấm "Cấu hình API" để nhập key (hoặc chọn model Free khác như OpenRouter Free / Groq Free).'
            );
          }

          const primaryModel =
            GEMINI_MODEL_ID_MAP[modelLabel] || 'gemini-3.5-flash-lite';
          const candidateModels = [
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

          let lastErr: unknown = null;
          for (const candidate of candidateModels) {
            try {
              const interaction = await client.interactions.create({
                model: candidate,
                system_instruction: systemInstruction,
                input: inputText,
              });
              const outText = interaction.output_text?.trim() || '';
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
            const systemInstruction = [
              `Bạn là chuyên viên AI "${body.agentName}" với vai trò "${body.agentRole}" trong hệ thống AI Command Office (BIDV TTCNTT).`,
              `Nhiệm vụ chuyên môn của bước này: ${body.agentNote}`,
              `Hãy xuất nội dung trực tiếp cho tệp kết quả "${body.outputFile}" bằng tiếng Việt (kèm mã cấu hình/YAML/JSON/Markdown chuẩn kỹ thuật nếu phù hợp với định dạng file). Trình bày rõ ràng, súc tích, thực tế (khoảng 15-40 dòng).`,
            ].join('\n');

            const prevContext =
              body.previousOutputs && body.previousOutputs.length > 0
                ? `\n\n--- KẾT QUẢ TỪ CÁC BƯỚC TRƯỚC ---\n${body.previousOutputs
                    .map(
                      (p) =>
                        `[${p.agentName} → ${p.fileName}]:\n${p.content.slice(0, 1200)}`
                    )
                    .join('\n\n')}`
                : '';

            const userInput = `Yêu cầu chính từ người điều phối:\n"${body.projectPrompt}"${prevContext}\n\nHãy tạo nội dung hoàn chỉnh cho tệp "${body.outputFile}".`;

            const result = await dispatchToProvider({
              modelLabel: body.modelLabel,
              systemInstruction,
              messages: [{ role: 'user', content: userInput }],
              keys: body,
              fallbackTranscriptLabel: body.agentName,
            });

            return sendJson(res, 200, {
              provider: result.provider,
              resolvedModel: result.resolvedModel,
              content:
                result.text || '# Model hoàn tất nhưng không trả về nội dung.',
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
              fallbackTranscriptLabel: body.agentName,
            });

            return sendJson(res, 200, {
              provider: result.provider,
              resolvedModel: result.resolvedModel,
              reply:
                result.text ||
                'Mình đã xử lý xong nhưng chưa có nội dung phản hồi.',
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
            return sendJson(res, 200, {
              ok: true,
              file: `logs/${fileName}`,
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

        return next();
      });
    },
  };
}
