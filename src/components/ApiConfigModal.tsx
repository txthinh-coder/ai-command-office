import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  PlugZap,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';
import { AIModel, TokenUsageInfo } from '../types/office';

type ProviderKey = 'openrouter' | 'groq' | 'gemini' | 'ollama';

interface TestResult {
  status: 'idle' | 'testing' | 'ok' | 'error';
  message?: string;
}

export const ApiConfigModal: React.FC = () => {
  const isOpen = useOfficeStore((s) => s.isApiModalOpen);
  const executionMode = useOfficeStore((s) => s.executionMode);
  const geminiApiKey = useOfficeStore((s) => s.geminiApiKey);
  const groqApiKey = useOfficeStore((s) => s.groqApiKey);
  const openRouterApiKey = useOfficeStore((s) => s.openRouterApiKey);
  const ollamaUrl = useOfficeStore((s) => s.ollamaUrl);
  const ollamaModel = useOfficeStore((s) => s.ollamaModel);

  const hasEnvGeminiKey = useOfficeStore((s) => s.hasEnvGeminiKey);
  const hasEnvGroqKey = useOfficeStore((s) => s.hasEnvGroqKey);
  const hasEnvOpenRouterKey = useOfficeStore((s) => s.hasEnvOpenRouterKey);

  const agents = useOfficeStore((s) => s.agents);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setExecutionMode = useOfficeStore((s) => s.setExecutionMode);
  const setApiSettings = useOfficeStore((s) => s.setApiSettings);
  const setAgentModel = useOfficeStore((s) => s.setAgentModel);
  const recordTokenUsage = useOfficeStore((s) => s.recordTokenUsage);

  const [geminiDraft, setGeminiDraft] = useState(geminiApiKey);
  const [groqDraft, setGroqDraft] = useState(groqApiKey);
  const [openRouterDraft, setOpenRouterDraft] = useState(openRouterApiKey);
  const [ollamaDraft, setOllamaDraft] = useState(ollamaUrl);
  const [ollamaModelDraft, setOllamaModelDraft] = useState(ollamaModel);
  const [showSecrets, setShowSecrets] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testResults, setTestResults] = useState<Record<ProviderKey, TestResult>>({
    openrouter: { status: 'idle' },
    groq: { status: 'idle' },
    gemini: { status: 'idle' },
    ollama: { status: 'idle' },
  });

  useEffect(() => {
    if (isOpen) {
      setGeminiDraft(geminiApiKey);
      setGroqDraft(groqApiKey);
      setOpenRouterDraft(openRouterApiKey);
      setOllamaDraft(ollamaUrl);
      setOllamaModelDraft(ollamaModel);
      setTestResults({
        openrouter: { status: 'idle' },
        groq: { status: 'idle' },
        gemini: { status: 'idle' },
        ollama: { status: 'idle' },
      });
    }
  }, [isOpen, geminiApiKey, groqApiKey, openRouterApiKey, ollamaUrl, ollamaModel]);

  if (!isOpen) return null;

  const applyModelToAllAgents = (model: AIModel) => {
    agents.forEach((a) => setAgentModel(a.id, model));
  };

  const handleTestProvider = async (provider: ProviderKey) => {
    setTestResults((prev) => ({
      ...prev,
      [provider]: { status: 'testing' },
    }));

    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          apiKey: geminiDraft.trim() || undefined,
          groqApiKey: groqDraft.trim() || undefined,
          openRouterApiKey: openRouterDraft.trim() || undefined,
          ollamaUrl: ollamaDraft.trim() || undefined,
          ollamaModel: ollamaModelDraft.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        resolvedModel?: string;
        sample?: string;
        usage?: TokenUsageInfo;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setTestResults((prev) => ({
          ...prev,
          [provider]: {
            status: 'error',
            message: data.error || `Lỗi HTTP ${res.status}`,
          },
        }));
      } else {
        recordTokenUsage(data.usage, { source: 'test' });
        setTestResults((prev) => ({
          ...prev,
          [provider]: {
            status: 'ok',
            message: `Kết nối OK (${data.resolvedModel}): "${data.sample || 'Sẵn sàng'}"`,
          },
        }));
      }
    } catch (err: unknown) {
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          status: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Không gọi được backend /api/test-connection (hãy khởi động lại start-dashboard.bat)',
        },
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await setApiSettings({
      geminiApiKey: geminiDraft,
      githubToken: '',
      groqApiKey: groqDraft,
      openRouterApiKey: openRouterDraft,
      ollamaUrl: ollamaDraft,
      ollamaModel: ollamaModelDraft,
    });
    const anyKey =
      Boolean(geminiDraft.trim()) ||
      Boolean(groqDraft.trim()) ||
      Boolean(openRouterDraft.trim()) ||
      hasEnvGeminiKey ||
      hasEnvGroqKey ||
      hasEnvOpenRouterKey;
    if (anyKey) {
      setExecutionMode('live');
    }
    setIsSaving(false);
    setApiModalOpen(false);
  };

  const renderTestStatus = (provider: ProviderKey) => {
    const r = testResults[provider];
    if (r.status === 'idle') return null;
    if (r.status === 'testing') {
      return (
        <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] font-medium text-[#006B68]">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Đang kiểm tra kết nối...</span>
        </div>
      );
    }
    if (r.status === 'ok') {
      return (
        <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10.5px] font-medium text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{r.message}</span>
        </div>
      );
    }
    return (
      <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10.5px] font-medium text-rose-700 break-words">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
        <span>{r.message}</span>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#042423]/55 p-4 backdrop-blur-sm"
      onClick={() => setApiModalOpen(false)}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#B8D8D5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#D2E6E4] bg-gradient-to-r from-[#005B58] to-[#007470] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4.5 w-4.5 text-[#FFC62F]" />
            <h2 className="text-sm font-bold">
              Cấu hình API AI Miễn Phí (OpenRouter / Groq GPT / Gemini / Ollama)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setApiModalOpen(false)}
            className="rounded-lg p-1 text-teal-100 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="flex flex-1 flex-col overflow-hidden text-[#0F2F2E]"
        >
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExecutionMode('demo')}
                className={`rounded-xl border p-2.5 text-left transition ${
                  executionMode === 'demo'
                    ? 'border-[#006B68] bg-[#E6F4F3] ring-2 ring-[#006B68]/20'
                    : 'border-[#D2E6E4] bg-white hover:border-[#006B68]/60'
                }`}
              >
                <div className="text-xs font-bold text-[#005B58]">
                  Mô phỏng nhanh (Demo)
                </div>
                <div className="mt-0.5 text-[10.5px] text-slate-600">
                  Không cần API Key, tự tạo file mẫu để trình diễn.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setExecutionMode('live')}
                className={`rounded-xl border p-2.5 text-left transition ${
                  executionMode === 'live'
                    ? 'border-[#006B68] bg-[#E6F4F3] ring-2 ring-[#006B68]/20'
                    : 'border-[#D2E6E4] bg-white hover:border-[#006B68]/60'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#005B58]">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>AI Thật (Live API)</span>
                </div>
                <div className="mt-0.5 text-[10.5px] text-slate-600">
                  Gọi thật OpenRouter Free, Groq GPT-OSS, Gemini Free hoặc Ollama.
                </div>
              </button>
            </div>

            {/* Quick Assign All 6 Agents to a Free Provider */}
            <div className="rounded-xl border border-[#DCEEEB] bg-[#F2F9F8] px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10.5px] font-bold text-[#006B68]">
                  Gán nhanh 1 nhà cung cấp Free cho cả 6 Agent:
                </span>
                <button
                  type="button"
                  onClick={() => setShowSecrets((v) => !v)}
                  className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 hover:text-[#006B68]"
                >
                  {showSecrets ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>Ẩn key</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Hiện key</span>
                    </>
                  )}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'OpenRouter Free (Auto)',
                    'Groq Free - GPT-OSS 120B',
                    'Groq Free - GPT-OSS 20B',
                    'Gemini 3.5 Flash-Lite (Free)',
                    'Gemini 4 Hydrogen (Free)',
                    'Local Ollama - Qwen2.5',
                  ] as AIModel[]
                ).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => applyModelToAllAgents(m)}
                    className="rounded-full border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#005B58] transition hover:bg-[#006B68] hover:text-white"
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* 1. OpenRouter Free API */}
            <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#006B68]">
                  1. OpenRouter Free API Key — Router :free tự động (Khuyên dùng)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTestProvider('openrouter')}
                    className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                  >
                    <PlugZap className="h-3 w-3" />
                    <span>Test</span>
                  </button>
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                  >
                    <span>Lấy Key</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              {hasEnvOpenRouterKey && (
                <div className="mb-1.5 flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Đã lưu OPENROUTER_API_KEY trong file .env</span>
                </div>
              )}
              <input
                type={showSecrets ? 'text' : 'password'}
                value={openRouterDraft}
                onChange={(e) => setOpenRouterDraft(e.target.value)}
                placeholder="sk-or-v1-..."
                className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
              />
              {renderTestStatus('openrouter')}
            </div>

            {/* 2. Groq Free API (OpenAI GPT-OSS 120B / 20B) */}
            <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#006B68]">
                  2. Groq Free API Key — OpenAI GPT-OSS 120B & 20B (Siêu nhanh)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTestProvider('groq')}
                    className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                  >
                    <PlugZap className="h-3 w-3" />
                    <span>Test</span>
                  </button>
                  <a
                    href="https://console.groq.com/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                  >
                    <span>Lấy Key</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              {hasEnvGroqKey && (
                <div className="mb-1.5 flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Đã lưu GROQ_API_KEY trong file .env</span>
                </div>
              )}
              <input
                type={showSecrets ? 'text' : 'password'}
                value={groqDraft}
                onChange={(e) => setGroqDraft(e.target.value)}
                placeholder="gsk_..."
                className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
              />
              {renderTestStatus('groq')}
            </div>

            {/* 3. Google Gemini API Key */}
            <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#006B68]">
                  3. Google Gemini API Key (Free Tier — Flash-Lite & Gemini 4)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTestProvider('gemini')}
                    className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                  >
                    <PlugZap className="h-3 w-3" />
                    <span>Test</span>
                  </button>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                  >
                    <span>Lấy Key</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              {hasEnvGeminiKey && (
                <div className="mb-1.5 flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Đã lưu GEMINI_API_KEY trong file .env</span>
                </div>
              )}
              <input
                type={showSecrets ? 'text' : 'password'}
                value={geminiDraft}
                onChange={(e) => setGeminiDraft(e.target.value)}
                placeholder="AIzaSy... hoặc AQ...."
                className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
              />
              {renderTestStatus('gemini')}
            </div>

            {/* 4. Local Ollama (100% Free Offline) */}
            <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
                  <Server className="h-3.5 w-3.5" />
                  <span>4. Local Ollama (100% Free Offline — không cần API Key)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTestProvider('ollama')}
                    className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                  >
                    <PlugZap className="h-3 w-3" />
                    <span>Test</span>
                  </button>
                  <a
                    href="https://ollama.com/download"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                  >
                    <span>Tải Ollama</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <p className="mb-1.5 text-[10px] text-slate-500">
                Cài Ollama trên máy rồi chạy <code>ollama run qwen2.5</code> (tự nhận model có sẵn nếu bạn tải bản khác).
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="text"
                  value={ollamaDraft}
                  onChange={(e) => setOllamaDraft(e.target.value)}
                  placeholder="http://localhost:11434"
                  className="col-span-2 rounded-lg border border-[#BED9D6] bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                />
                <input
                  type="text"
                  value={ollamaModelDraft}
                  onChange={(e) => setOllamaModelDraft(e.target.value)}
                  placeholder="qwen2.5"
                  title="Tên model Local Ollama"
                  className="rounded-lg border border-[#BED9D6] bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                />
              </div>
              {renderTestStatus('ollama')}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#D2E6E4] bg-white px-5 py-3">
            <span className="text-[10.5px] text-slate-500">
              Bấm <b>Lưu cấu hình</b> sẽ tự động ghi vào file <code>.env</code> thật.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setApiModalOpen(false)}
                className="rounded-lg border border-[#CCE3E1] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-[#F2F8F7]"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-[#006B68] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#005653] disabled:opacity-60"
              >
                {isSaving ? 'Đang lưu...' : 'Lưu cấu hình (.env)'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
