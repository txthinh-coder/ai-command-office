import type { IncomingMessage, ServerResponse } from 'http';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';

interface AgentRunPayload {
  agentId: string;
  agentName: string;
  agentRole: string;
  agentNote: string;
  modelLabel: string;
  outputFile: string;
  projectPrompt: string;
  previousOutputs?: Array<{ agentName: string; fileName: string; content: string }>;
  apiKey?: string;
  ollamaUrl?: string;
}

const MODEL_ID_MAP: Record<string, string> = {
  'Gemini 4 Neon': 'gemini-4-neon',
  'Gemini 4 Carbon': 'gemini-4-carbon',
  'Gemini 4 Argon': 'gemini-4-argon',
  'Gemini 4 Hydrogen': 'gemini-4-hydrogen',
  // Legacy fallback mapped to current Gemini 4 Hydrogen per SDK guidelines
  'Gemini 2.5 Pro': 'gemini-4-hydrogen',
  'Gemini 2.5 Flash': 'gemini-4-hydrogen',
};

function readJsonBody(req: IncomingMessage): Promise<AgentRunPayload> {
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
        resolve(JSON.parse(raw || '{}') as AgentRunPayload);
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

export function aiOfficeApiPlugin(): Plugin {
  return {
    name: 'ai-office-api-middleware',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        const envGeminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
        const defaultOllamaUrl =
          env.OLLAMA_BASE_URL || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';

        if (req.url === '/api/config-status' && req.method === 'GET') {
          return sendJson(res, 200, {
            hasEnvGeminiKey: Boolean(envGeminiKey.trim()),
            ollamaUrl: defaultOllamaUrl,
          });
        }

        if (req.url === '/api/agent-run' && req.method === 'POST') {
          try {
            const body = await readJsonBody(req);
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

            // Provider 1: Local Ollama
            if (body.modelLabel.toLowerCase().includes('ollama')) {
              const baseUrl = (body.ollamaUrl || defaultOllamaUrl).replace(/\/$/, '');
              const ollamaRes = await fetch(`${baseUrl}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  model: 'qwen2.5',
                  stream: false,
                  messages: [
                    { role: 'system', content: systemInstruction },
                    { role: 'user', content: userInput },
                  ],
                }),
              });

              if (!ollamaRes.ok) {
                const errText = await ollamaRes.text();
                return sendJson(res, 502, {
                  error: `Local Ollama (${baseUrl}) lỗi HTTP ${ollamaRes.status}: ${errText.slice(0, 220)}`,
                });
              }

              const ollamaJson = (await ollamaRes.json()) as {
                message?: { content?: string };
              };
              return sendJson(res, 200, {
                provider: 'ollama',
                resolvedModel: 'qwen2.5',
                content:
                  ollamaJson.message?.content?.trim() ||
                  '# Ollama không trả về nội dung.',
              });
            }

            // Provider 2: Google Gemini API via official @google/genai Interactions API
            const effectiveKey = body.apiKey?.trim() || envGeminiKey.trim();
            if (!effectiveKey) {
              return sendJson(res, 400, {
                error:
                  'Chưa có GEMINI_API_KEY. Hãy bấm nút "Cấu hình API" trên thanh tiêu đề để nhập API Key (hoặc điền vào file .env), hoặc chuyển về chế độ Demo.',
              });
            }

            const resolvedModel = MODEL_ID_MAP[body.modelLabel] || 'gemini-4-hydrogen';
            const { GoogleGenAI } = await import('@google/genai');
            const client = new GoogleGenAI({ apiKey: effectiveKey });

            const interaction = await client.interactions.create({
              model: resolvedModel,
              system_instruction: systemInstruction,
              input: userInput,
            });

            return sendJson(res, 200, {
              provider: 'gemini',
              resolvedModel,
              content:
                interaction.output_text?.trim() ||
                '# Gemini API hoàn tất nhưng không có nội dung văn bản.',
            });
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            return sendJson(res, 500, {
              error: `Lỗi gọi AI: ${msg}`,
            });
          }
        }

        return next();
      });
    },
  };
}
