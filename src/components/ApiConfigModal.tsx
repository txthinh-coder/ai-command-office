import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Server,
  Sparkles,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';

export const ApiConfigModal: React.FC = () => {
  const isOpen = useOfficeStore((s) => s.isApiModalOpen);
  const executionMode = useOfficeStore((s) => s.executionMode);
  const geminiApiKey = useOfficeStore((s) => s.geminiApiKey);
  const ollamaUrl = useOfficeStore((s) => s.ollamaUrl);
  const hasEnvGeminiKey = useOfficeStore((s) => s.hasEnvGeminiKey);

  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setExecutionMode = useOfficeStore((s) => s.setExecutionMode);
  const setApiSettings = useOfficeStore((s) => s.setApiSettings);

  const [keyDraft, setKeyDraft] = useState(geminiApiKey);
  const [ollamaDraft, setOllamaDraft] = useState(ollamaUrl);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setKeyDraft(geminiApiKey);
      setOllamaDraft(ollamaUrl);
    }
  }, [isOpen, geminiApiKey, ollamaUrl]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setApiSettings(keyDraft, ollamaDraft);
    if (keyDraft.trim() || hasEnvGeminiKey) {
      setExecutionMode('live');
    }
    setApiModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#042423]/55 p-4 backdrop-blur-sm"
      onClick={() => setApiModalOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#B8D8D5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#D2E6E4] bg-gradient-to-r from-[#005B58] to-[#007470] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4.5 w-4.5 text-[#FFC62F]" />
            <h2 className="text-sm font-bold">
              Cấu hình kết nối AI Thật (Gemini 4 API & Ollama)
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

        <form onSubmit={handleSave} className="space-y-4 p-5 text-[#0F2F2E]">
          {/* Mode Switch */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#006B68]">
              Chế độ vận hành quy trình
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExecutionMode('demo')}
                className={`rounded-xl border p-3 text-left transition ${
                  executionMode === 'demo'
                    ? 'border-[#006B68] bg-[#E6F4F3] ring-2 ring-[#006B68]/20'
                    : 'border-[#D2E6E4] bg-white hover:border-[#006B68]/60'
                }`}
              >
                <div className="text-xs font-bold text-[#005B58]">
                  Mô phỏng nhanh (Demo)
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  Chạy thử trực quan không cần API Key, tự tạo dữ liệu mẫu.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setExecutionMode('live')}
                className={`rounded-xl border p-3 text-left transition ${
                  executionMode === 'live'
                    ? 'border-[#006B68] bg-[#E6F4F3] ring-2 ring-[#006B68]/20'
                    : 'border-[#D2E6E4] bg-white hover:border-[#006B68]/60'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#005B58]">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span>AI Thật (Live API)</span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  6 Agent gọi thật Gemini 4 SDK & Ollama, nối kết quả theo chuỗi DAG.
                </div>
              </button>
            </div>
          </div>

          {/* Gemini API Key Input */}
          <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3.5">
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-[#006B68]">
                Google Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[11px] font-semibold text-[#006B68] hover:underline"
              >
                <span>Lấy Key tại AI Studio</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {hasEnvGeminiKey && (
              <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  Đã phát hiện <code>GEMINI_API_KEY</code> trong file <code>.env</code> của server!
                </span>
              </div>
            )}

            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder={
                  hasEnvGeminiKey
                    ? 'Để trống để dùng key từ file .env, hoặc nhập key khác...'
                    : 'AIzaSy...'
                }
                className="w-full rounded-lg border border-[#BED9D6] bg-white py-2 pl-3 pr-9 font-mono text-xs text-[#0F2F2E] outline-none focus:border-[#006B68] focus:ring-2 focus:ring-[#006B68]/15"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#006B68]"
                title={showKey ? 'Ẩn key' : 'Hiện key'}
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[10.5px] text-slate-500">
              Key chỉ lưu cục bộ trên máy bạn (<code>localStorage</code>) và đi qua proxy Vite tại{' '}
              <code>localhost:5173/api/agent-run</code> (dùng SDK chính thức <code>@google/genai</code>).
            </p>
          </div>

          {/* Local Ollama URL */}
          <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3.5">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
              <Server className="h-3.5 w-3.5" />
              <span>Địa chỉ Local Ollama (cho Agent chọn Qwen2.5)</span>
            </label>
            <input
              type="text"
              value={ollamaDraft}
              onChange={(e) => setOllamaDraft(e.target.value)}
              placeholder="http://localhost:11434"
              className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-2 font-mono text-xs text-[#0F2F2E] outline-none focus:border-[#006B68]"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setApiModalOpen(false)}
              className="rounded-lg border border-[#CCE3E1] bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-[#F2F8F7]"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#006B68] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#005653]"
            >
              Lưu cấu hình
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
