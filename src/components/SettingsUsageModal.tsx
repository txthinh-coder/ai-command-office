import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  Cpu,
  Info,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import {
  evaluateTokenBudget,
  useOfficeStore,
} from '../store/useOfficeStore';
import { AI_MODELS, UsageRecord } from '../types/office';

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function inferModelMeta(modelName: string): {
  provider: string;
  quotaLabel: string;
} {
  const lower = modelName.toLowerCase();
  if (lower.includes('ollama') || lower.includes('qwen')) {
    return { provider: 'Local Ollama', quotaLabel: 'Không giới hạn (Offline)' };
  }
  if (lower.includes('omni')) {
    return {
      provider: 'Google Gemini',
      quotaLabel: 'Free: 0 req/ngày • Paid OK',
    };
  }
  if (lower.includes('banana') || lower.includes('image')) {
    return {
      provider: 'Google Gemini',
      quotaLabel: 'Free: ~50 ảnh/ngày • Paid OK',
    };
  }
  if (lower.includes('gemini-3.5') || lower.includes('3.5 flash-lite') || lower.includes('hydrogen')) {
    return { provider: 'Google Gemini', quotaLabel: 'Free: 15 RPM / 1.000 RPD' };
  }
  if (lower.includes('gemini')) {
    return { provider: 'Google Gemini', quotaLabel: 'Free: 5-15 RPM / ~250K TPM' };
  }
  if (lower.includes('groq') || lower.includes('gpt-oss')) {
    return { provider: 'Groq Free', quotaLabel: 'Free: 30 RPM / 14.4K RPD' };
  }
  if (lower.includes('openrouter')) {
    return { provider: 'OpenRouter Free', quotaLabel: 'Free: 20 RPM / 50-200 RPD' };
  }
  if (lower.includes('nvidia') || lower.includes('nemotron') || lower.includes('llama 3.3')) {
    return { provider: 'NVIDIA NIM Free', quotaLabel: 'Free: 40 RPM / Không giới hạn token' };
  }
  if (lower.includes('cloudflare') || lower.includes('glm-4.7') || lower.includes('gemma 4')) {
    return { provider: 'Cloudflare Workers AI', quotaLabel: 'Free: 10.000 Neurons/ngày' };
  }
  return { provider: 'AI Provider', quotaLabel: 'Theo gói API cấu hình' };
}

function formatCountdownLive(ms: number): string {
  const safe = Math.max(0, ms);
  if (safe <= 0) return 'Đã hồi phục 100%';
  const totalSec = Math.floor(safe / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days} ngày ${hours} giờ ${mins} phút`;
  if (hours > 0) return `${hours} giờ ${mins} phút ${String(secs).padStart(2, '0')}s`;
  if (mins > 0) return `${mins} phút ${String(secs).padStart(2, '0')}s`;
  return `${secs} giây`;
}

function formatResetClock(targetTs: number | null): string {
  if (!targetTs) return '';
  const d = new Date(targetTs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const hhmm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const today = new Date();
  const isSameDay =
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
  if (isSameDay) return `lúc ${hhmm} hôm nay`;
  return `lúc ${hhmm} ngày ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

function formatNumber(n: number): string {
  return n.toLocaleString('vi-VN');
}

const CircularQuotaRing: React.FC<{ percent: number }> = ({ percent }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const size = 36;
  const stroke = 3.6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  const ringColor =
    clamped > 45 ? '#008A85' : clamped > 20 ? '#F59E0B' : '#EF4444';

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <span className="text-sm font-extrabold tabular-nums text-[#0F2F2E]">
        {clamped}%
      </span>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#DCEEEB"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={ringColor}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

interface WindowStats {
  usedReq: number;
  usedTokens: number;
  remainingPct: number;
  refreshInMs: number;
  resetAtTs: number | null;
}

function computeProviderWindowStats(
  records: UsageRecord[],
  predicate: (r: UsageRecord) => boolean,
  windowMs: number,
  limitReq: number,
  now: number
): WindowStats {
  const inWindow = records.filter(
    (r) => predicate(r) && now - r.timestamp <= windowMs
  );
  const usedReq = inWindow.length;
  const usedTokens = inWindow.reduce((sum, r) => sum + r.totalTokens, 0);
  const remainingPct =
    limitReq > 0
      ? Math.max(0, Math.round(((limitReq - usedReq) / limitReq) * 100))
      : 100;
  const oldestTs =
    inWindow.length > 0 ? Math.min(...inWindow.map((r) => r.timestamp)) : null;
  const resetAtTs = oldestTs ? oldestTs + windowMs : null;
  const refreshInMs = resetAtTs ? Math.max(0, resetAtTs - now) : 0;

  return { usedReq, usedTokens, remainingPct, refreshInMs, resetAtTs };
}

interface QuotaRowProps {
  title: string;
  usedReq: number;
  limitReq: number;
  usedTokens: number;
  remainingPct: number;
  refreshInMs: number;
  resetAtTs: number | null;
  periodLabel: string;
}

const QuotaRow: React.FC<QuotaRowProps> = ({
  title,
  usedReq,
  limitReq,
  usedTokens,
  remainingPct,
  refreshInMs,
  resetAtTs,
  periodLabel,
}) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3">
    <div className="min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-bold text-[#0F2F2E]">{title}</span>
        {usedReq > 0 && refreshInMs > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums">
            <Clock className="h-2.5 w-2.5 text-amber-600" />
            <span>Hồi phục sau {formatCountdownLive(refreshInMs)}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <Clock className="h-2.5 w-2.5" />
            <span>Đầy 100%</span>
          </span>
        )}
      </div>

      <div className="mt-1 text-[11px] text-slate-500">
        {usedReq > 0 ? (
          <>
            Đã dùng{' '}
            <b className="text-[#0F2F2E]">
              {usedReq}/{limitReq} req
            </b>{' '}
            ({formatNumber(usedTokens)} tokens)
            {resetAtTs ? (
              <span className="text-[#006B68] font-medium">
                {' '}
                • Reset đầy {formatResetClock(resetAtTs)}
              </span>
            ) : null}
          </>
        ) : (
          <>
            Chưa sử dụng lượt nào trong {periodLabel} (ngưỡng {limitReq} req).
          </>
        )}
      </div>
    </div>
    <CircularQuotaRing percent={remainingPct} />
  </div>
);

export const SettingsUsageModal: React.FC = () => {
  const isOpen = useOfficeStore((s) => s.isSettingsModalOpen);
  const usageRecords = useOfficeStore((s) => s.usageRecords);
  const quotaLimits = useOfficeStore((s) => s.quotaLimits);
  const latestRateLimits = useOfficeStore((s) => s.latestProviderRateLimits);
  const agents = useOfficeStore((s) => s.agents);
  const geminiApiKey = useOfficeStore((s) => s.geminiApiKey);
  const hasEnvGeminiKey = useOfficeStore((s) => s.hasEnvGeminiKey);
  const openRouterApiKey = useOfficeStore((s) => s.openRouterApiKey);
  const hasEnvOpenRouterKey = useOfficeStore((s) => s.hasEnvOpenRouterKey);
  const groqApiKey = useOfficeStore((s) => s.groqApiKey);
  const hasEnvGroqKey = useOfficeStore((s) => s.hasEnvGroqKey);

  const setSettingsModalOpen = useOfficeStore((s) => s.setSettingsModalOpen);
  const setQuotaLimits = useOfficeStore((s) => s.setQuotaLimits);
  const resetUsageStats = useOfficeStore((s) => s.resetUsageStats);

  const [tab, setTab] = useState<'usage' | 'limits'>('usage');
  const [limitsDraft, setLimitsDraft] = useState(quotaLimits);
  const [now, setNow] = useState(() => Date.now());

  // Live 1-second countdown ticker while modal is open
  useEffect(() => {
    if (!isOpen) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const activeProviders = useMemo(() => {
    const modelLabels = agents.map((a) => a.model.toLowerCase());
    const hasGemini =
      Boolean(geminiApiKey.trim()) ||
      hasEnvGeminiKey ||
      modelLabels.some((m) => m.includes('gemini')) ||
      usageRecords.some((r) => r.provider === 'Google Gemini');
    const hasOpenRouter =
      Boolean(openRouterApiKey.trim()) ||
      hasEnvOpenRouterKey ||
      modelLabels.some((m) => m.includes('openrouter')) ||
      usageRecords.some((r) => r.provider === 'OpenRouter Free');
    const hasGroq =
      Boolean(groqApiKey.trim()) ||
      hasEnvGroqKey ||
      modelLabels.some((m) => m.includes('groq')) ||
      usageRecords.some((r) => r.provider === 'Groq Free');
    const hasOllama =
      modelLabels.some((m) => m.includes('ollama')) ||
      usageRecords.some((r) => r.providerGroup === 'ollama');

    return { hasGemini, hasOpenRouter, hasGroq, hasOllama };
  }, [
    agents,
    geminiApiKey,
    hasEnvGeminiKey,
    openRouterApiKey,
    hasEnvOpenRouterKey,
    groqApiKey,
    hasEnvGroqKey,
    usageRecords,
  ]);

  const stats = useMemo(() => {
    const isGemini = (r: UsageRecord) =>
      r.providerGroup === 'gemini' || r.provider === 'Google Gemini';
    const isOpenRouter = (r: UsageRecord) =>
      r.provider.toLowerCase().includes('openrouter');
    const isGroq = (r: UsageRecord) =>
      r.provider.toLowerCase().includes('groq');

    const gemWeek = computeProviderWindowStats(
      usageRecords,
      isGemini,
      SEVEN_DAYS_MS,
      quotaLimits.geminiWeeklyReq,
      now
    );
    const gem5h = computeProviderWindowStats(
      usageRecords,
      isGemini,
      FIVE_HOURS_MS,
      quotaLimits.geminiFiveHourReq,
      now
    );

    const openRouterWeek = computeProviderWindowStats(
      usageRecords,
      isOpenRouter,
      SEVEN_DAYS_MS,
      quotaLimits.gptOpenWeeklyReq,
      now
    );
    const openRouter5h = computeProviderWindowStats(
      usageRecords,
      isOpenRouter,
      FIVE_HOURS_MS,
      quotaLimits.gptOpenFiveHourReq,
      now
    );

    const groqWeek = computeProviderWindowStats(
      usageRecords,
      isGroq,
      SEVEN_DAYS_MS,
      quotaLimits.gptOpenWeeklyReq,
      now
    );
    const groq5h = computeProviderWindowStats(
      usageRecords,
      isGroq,
      FIVE_HOURS_MS,
      quotaLimits.gptOpenFiveHourReq,
      now
    );

    const ollamaRecords = usageRecords.filter((r) => r.providerGroup === 'ollama');
    const ollamaTokens = ollamaRecords.reduce((s, r) => s + r.totalTokens, 0);

    const totalRequests = usageRecords.length;
    const totalInputTokens = usageRecords.reduce((s, r) => s + r.inputTokens, 0);
    const totalOutputTokens = usageRecords.reduce((s, r) => s + r.outputTokens, 0);
    const totalTokens = usageRecords.reduce((s, r) => s + r.totalTokens, 0);

    // Breakdown by model with per-model 5h reset countdown
    // Auto-synced with AI_MODELS so newly added models appear immediately
    const byModelMap = new Map<
      string,
      {
        model: string;
        provider: string;
        quotaLabel: string;
        requests: number;
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
        oldest5hTs: number | null;
      }
    >();

    // 1. Seed all registered models from AI_MODELS
    AI_MODELS.forEach((modelName) => {
      const meta = inferModelMeta(modelName);
      const key = `${meta.provider}::${modelName}`;
      byModelMap.set(key, {
        model: modelName,
        provider: meta.provider,
        quotaLabel: meta.quotaLabel,
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        oldest5hTs: null,
      });
    });

    // 2. Merge actual usage records
    usageRecords.forEach((r) => {
      const key = `${r.provider}::${r.model}`;
      const meta = inferModelMeta(r.model);
      const existing = byModelMap.get(key) ?? {
        model: r.model,
        provider: r.provider,
        quotaLabel: meta.quotaLabel,
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        oldest5hTs: null,
      };
      existing.requests += 1;
      existing.inputTokens += r.inputTokens;
      existing.outputTokens += r.outputTokens;
      existing.totalTokens += r.totalTokens;
      if (now - r.timestamp <= FIVE_HOURS_MS) {
        existing.oldest5hTs =
          existing.oldest5hTs === null
            ? r.timestamp
            : Math.min(existing.oldest5hTs, r.timestamp);
      }
      byModelMap.set(key, existing);
    });

    return {
      gemWeek,
      gem5h,
      openRouterWeek,
      openRouter5h,
      groqWeek,
      groq5h,
      ollamaRequests: ollamaRecords.length,
      ollamaTokens,
      totalRequests,
      totalInputTokens,
      totalOutputTokens,
      totalTokens,
      byModel: Array.from(byModelMap.values()).sort(
        (a, b) => b.totalTokens - a.totalTokens
      ),
    };
  }, [usageRecords, quotaLimits, now]);

  const budget = useMemo(
    () => evaluateTokenBudget(usageRecords, quotaLimits, now),
    [usageRecords, quotaLimits, now]
  );

  if (!isOpen) return null;

  const handleSaveLimits = (e: React.FormEvent) => {
    e.preventDefault();
    setQuotaLimits({
      geminiFiveHourReq: Math.max(1, Number(limitsDraft.geminiFiveHourReq) || 150),
      geminiWeeklyReq: Math.max(1, Number(limitsDraft.geminiWeeklyReq) || 1000),
      gptOpenFiveHourReq: Math.max(1, Number(limitsDraft.gptOpenFiveHourReq) || 150),
      gptOpenWeeklyReq: Math.max(1, Number(limitsDraft.gptOpenWeeklyReq) || 1000),
      maxFiveHourTokens: Math.max(
        10_000,
        Number(limitsDraft.maxFiveHourTokens) || 500_000
      ),
      autoStopOnLimit: Boolean(limitsDraft.autoStopOnLimit),
    });
    setTab('usage');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#042423]/55 p-4 backdrop-blur-sm"
      onClick={() => setSettingsModalOpen(false)}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#B8D8D5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#D2E6E4] bg-gradient-to-r from-[#005B58] to-[#007470] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Settings className="h-4.5 w-4.5 text-[#FFC62F]" />
            <h2 className="text-sm font-bold">
              Settings — Hạn mức Token &amp; Thời gian hồi phục (Live Countdown)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSettingsModalOpen(false)}
            className="rounded-lg p-1 text-teal-100 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#DCEEEB] bg-[#F4FAFA] px-5 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('usage')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'usage'
                  ? 'bg-[#006B68] text-white shadow-sm'
                  : 'text-[#005B58] hover:bg-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Hạn mức &amp; Thời gian Reset</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLimitsDraft(quotaLimits);
                setTab('limits');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'limits'
                  ? 'bg-[#006B68] text-white shadow-sm'
                  : 'text-[#005B58] hover:bg-white'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Cài đặt ngưỡng giới hạn</span>
            </button>
          </div>

          <button
            type="button"
            onClick={resetUsageStats}
            className="flex items-center gap-1 rounded-lg border border-[#CCE3E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
            title="Đặt lại toàn bộ bộ đếm request và token"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset bộ đếm</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 text-[#0F2F2E]">
          {tab === 'usage' ? (
            <div className="space-y-4">
              {/* Token Safety Guard Banner (Yellow >=75%, Red >=90%, Hard-Stop 100%) */}
              <div
                className={`rounded-xl border-2 p-3 ${
                  budget.level === 'blocked'
                    ? 'border-rose-500 bg-rose-50 text-rose-900'
                    : budget.level === 'critical'
                    ? 'border-rose-400 bg-rose-50/80 text-rose-900'
                    : budget.level === 'warn'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-emerald-300 bg-emerald-50/70 text-[#004D4A]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {budget.level === 'blocked' || budget.level === 'critical' ? (
                      <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-rose-600" />
                    ) : budget.level === 'warn' ? (
                      <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-600" />
                    ) : (
                      <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                    )}
                    <div>
                      <div className="text-xs font-extrabold">
                        {budget.level === 'blocked'
                          ? '🛑 ĐÃ TỰ NGỪNG CLOUD API (100% Hạn mức) — Bảo vệ tài khoản ngân hàng!'
                          : budget.level === 'critical'
                          ? `🔴 WARNING ĐỎ (${budget.peakPct}% hạn mức 5h) — Sắp chạm trần Token/Request!`
                          : budget.level === 'warn'
                          ? `🟡 WARNING VÀNG (${budget.peakPct}% hạn mức 5h) — Cân nhắc chuyển Local Ollama (0đ)`
                          : `🛡️ Token Safety Guard: AN TOÀN (${budget.peakPct}% hạn mức 5h)`}
                      </div>
                      <div className="text-[10.5px] opacity-85">
                        Cloud 5h: <b>{formatNumber(budget.fiveHourCloudTokens)}</b> /{' '}
                        <b>{formatNumber(budget.maxFiveHourTokens)}</b> tokens (
                        {budget.tokenUsagePct}%) • Tự động khóa ở 100%:{' '}
                        <b>{quotaLimits.autoStopOnLimit ? 'ĐANG BẬT' : 'ĐANG TẮT'}</b>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setQuotaLimits({
                        ...quotaLimits,
                        autoStopOnLimit: !quotaLimits.autoStopOnLimit,
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition ${
                      quotaLimits.autoStopOnLimit
                        ? 'bg-[#006B68] text-white'
                        : 'border border-slate-300 bg-white text-slate-600'
                    }`}
                  >
                    {quotaLimits.autoStopOnLimit
                      ? '🔒 Tự ngừng 100%: BẬT'
                      : 'Tự ngừng 100%: TẮT'}
                  </button>
                </div>
              </div>

              {/* Top 4 KPI Cards */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Tổng Request
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[#006B68] tabular-nums">
                    {formatNumber(stats.totalRequests)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Input Tokens
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[#0F2F2E] tabular-nums">
                    {formatNumber(stats.totalInputTokens)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Output Tokens
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[#0F2F2E] tabular-nums">
                    {formatNumber(stats.totalOutputTokens)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D4E7E5] bg-[#E6F4F3] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#005B58]">
                    Tổng Token
                  </div>
                  <div className="mt-1 text-lg font-extrabold text-[#006B68] tabular-nums">
                    {formatNumber(stats.totalTokens)}
                  </div>
                </div>
              </div>

              {/* 1. Google Gemini Models */}
              {activeProviders.hasGemini && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                      <span>Google Gemini Models</span>
                      <span className="rounded-full bg-[#E6F4F3] px-2 py-0.2 text-[9.5px] font-bold text-[#006B68]">
                        Đang sử dụng
                      </span>
                      <span
                        className="text-slate-400"
                        title="Theo dõi hạn mức chu kỳ 5 giờ và 7 ngày của Google Gemini API (Flash-Lite / Gemini 4 / Nano Banana)"
                      >
                        <Info className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                  <div className="divide-y divide-[#DCEEEB] overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                    <QuotaRow
                      title="Weekly Limit Remaining (7 ngày)"
                      usedReq={stats.gemWeek.usedReq}
                      limitReq={quotaLimits.geminiWeeklyReq}
                      usedTokens={stats.gemWeek.usedTokens}
                      remainingPct={stats.gemWeek.remainingPct}
                      refreshInMs={stats.gemWeek.refreshInMs}
                      resetAtTs={stats.gemWeek.resetAtTs}
                      periodLabel="7 ngày qua"
                    />
                    <QuotaRow
                      title="Five Hour Limit Remaining (5 giờ)"
                      usedReq={stats.gem5h.usedReq}
                      limitReq={quotaLimits.geminiFiveHourReq}
                      usedTokens={stats.gem5h.usedTokens}
                      remainingPct={stats.gem5h.remainingPct}
                      refreshInMs={stats.gem5h.refreshInMs}
                      resetAtTs={stats.gem5h.resetAtTs}
                      periodLabel="5 giờ qua"
                    />
                  </div>
                </div>
              )}

              {/* 2. OpenRouter Free */}
              {activeProviders.hasOpenRouter && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                      <span>OpenRouter Free (Auto Router)</span>
                      <span className="rounded-full bg-[#E6F4F3] px-2 py-0.2 text-[9.5px] font-bold text-[#006B68]">
                        Đang sử dụng
                      </span>
                    </div>
                  </div>
                  <div className="divide-y divide-[#DCEEEB] overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                    <QuotaRow
                      title="Weekly Limit Remaining (7 ngày)"
                      usedReq={stats.openRouterWeek.usedReq}
                      limitReq={quotaLimits.gptOpenWeeklyReq}
                      usedTokens={stats.openRouterWeek.usedTokens}
                      remainingPct={stats.openRouterWeek.remainingPct}
                      refreshInMs={stats.openRouterWeek.refreshInMs}
                      resetAtTs={stats.openRouterWeek.resetAtTs}
                      periodLabel="7 ngày qua"
                    />
                    <QuotaRow
                      title="Five Hour Limit Remaining (5 giờ)"
                      usedReq={stats.openRouter5h.usedReq}
                      limitReq={quotaLimits.gptOpenFiveHourReq}
                      usedTokens={stats.openRouter5h.usedTokens}
                      remainingPct={stats.openRouter5h.remainingPct}
                      refreshInMs={stats.openRouter5h.refreshInMs}
                      resetAtTs={stats.openRouter5h.resetAtTs}
                      periodLabel="5 giờ qua"
                    />
                  </div>
                </div>
              )}

              {/* 3. Groq Free */}
              {activeProviders.hasGroq && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                      <span>Groq Free (Fast Inference API)</span>
                      <span className="rounded-full bg-[#E6F4F3] px-2 py-0.2 text-[9.5px] font-bold text-[#006B68]">
                        Đang sử dụng
                      </span>
                    </div>
                    {latestRateLimits['Groq Free'] && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#B8D8D5] bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-semibold text-[#005B58]">
                        <Clock className="h-2.5 w-2.5" />
                        <span>
                          Groq Server: còn{' '}
                          {formatNumber(
                            latestRateLimits['Groq Free'].remainingRequests ?? 0
                          )}
                          /
                          {formatNumber(
                            latestRateLimits['Groq Free'].limitRequests ?? 0
                          )}{' '}
                          req
                          {latestRateLimits['Groq Free'].resetTokens
                            ? ` • Reset token: ${latestRateLimits['Groq Free'].resetTokens}`
                            : latestRateLimits['Groq Free'].resetRequests
                            ? ` • Reset req: ${latestRateLimits['Groq Free'].resetRequests}`
                            : ''}
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-[#DCEEEB] overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                    <QuotaRow
                      title="Weekly Limit Remaining (7 ngày)"
                      usedReq={stats.groqWeek.usedReq}
                      limitReq={quotaLimits.gptOpenWeeklyReq}
                      usedTokens={stats.groqWeek.usedTokens}
                      remainingPct={stats.groqWeek.remainingPct}
                      refreshInMs={stats.groqWeek.refreshInMs}
                      resetAtTs={stats.groqWeek.resetAtTs}
                      periodLabel="7 ngày qua"
                    />
                    <QuotaRow
                      title="Five Hour Limit Remaining (5 giờ)"
                      usedReq={stats.groq5h.usedReq}
                      limitReq={quotaLimits.gptOpenFiveHourReq}
                      usedTokens={stats.groq5h.usedTokens}
                      remainingPct={stats.groq5h.remainingPct}
                      refreshInMs={stats.groq5h.refreshInMs}
                      resetAtTs={stats.groq5h.resetAtTs}
                      periodLabel="5 giờ qua"
                    />
                  </div>
                </div>
              )}

              {/* 4. Local Ollama */}
              {activeProviders.hasOllama && (
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                    <span>Local Ollama Models (Offline trên máy)</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.2 text-[9.5px] font-bold text-emerald-800">
                      Không giới hạn
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[#CCE3E1] bg-white px-4 py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#0F2F2E]">
                          Unlimited Local Quota
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <Clock className="h-2.5 w-2.5" />
                          <span>Không cần chờ hồi phục</span>
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        Đã xử lý {formatNumber(stats.ollamaRequests)} requests (
                        {formatNumber(stats.ollamaTokens)} tokens) hoàn toàn miễn phí trên máy.
                      </div>
                    </div>
                    <CircularQuotaRing percent={100} />
                  </div>
                </div>
              )}

              {/* Per-Model Breakdown Table with Reset Countdown */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-bold text-[#006B68]">
                  <div className="flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    <span>Chi tiết Token, Giới hạn &amp; Thời gian hồi phục từng Model</span>
                  </div>
                  <span className="rounded-full bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-semibold text-[#005B58]">
                    Tự động đồng bộ ({AI_MODELS.length} Model)
                  </span>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                  <table className="w-full text-left text-[11px]">
                    <thead className="border-b border-[#DCEEEB] bg-[#F2F9F8] text-[10px] font-bold uppercase text-[#005B58]">
                      <tr>
                        <th className="px-3 py-2">Model</th>
                        <th className="px-2 py-2">Giới hạn / Gói</th>
                        <th className="px-2 py-2 text-right">Req</th>
                        <th className="px-2 py-2 text-right">Tổng Token</th>
                        <th className="px-3 py-2 text-right">Hồi phục (5h)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF4F3]">
                      {stats.byModel.map((row) => {
                        const isLocal = row.provider
                          .toLowerCase()
                          .includes('ollama');
                        const resetMs =
                          !isLocal && row.oldest5hTs
                            ? Math.max(0, row.oldest5hTs + FIVE_HOURS_MS - now)
                            : 0;
                        return (
                          <tr
                            key={`${row.provider}-${row.model}`}
                            className="hover:bg-[#F7FBFB]"
                          >
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1.5 font-mono font-semibold text-[#0F2F2E]">
                                <Cpu className="h-3 w-3 shrink-0 text-[#006B68]" />
                                <span>{row.model}</span>
                              </div>
                              <div className="text-[9.5px] text-slate-500">
                                {row.provider} • In {formatNumber(row.inputTokens)} / Out{' '}
                                {formatNumber(row.outputTokens)}
                              </div>
                            </td>
                            <td className="px-2 py-2">
                              <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-700">
                                {row.quotaLabel}
                              </span>
                            </td>
                            <td className="px-2 py-2 text-right font-semibold tabular-nums">
                              {formatNumber(row.requests)}
                            </td>
                            <td className="px-2 py-2 text-right font-bold text-[#006B68] tabular-nums">
                              {formatNumber(row.totalTokens)}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {isLocal ? (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Không giới hạn
                                </span>
                              ) : row.requests === 0 ? (
                                <span className="text-[10px] font-semibold text-slate-400">
                                  Sẵn sàng
                                </span>
                              ) : resetMs > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                  <Clock className="h-2.5 w-2.5" />
                                  {formatCountdownLive(resetMs)}
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-emerald-700">
                                  Đã hồi phục
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveLimits} className="space-y-4">
              <p className="text-xs text-slate-600">
                Tùy chỉnh ngưỡng tối đa để vòng tròn phần trăm <b>5 giờ</b> và{' '}
                <b>7 ngày (Tuần)</b> cùng đồng hồ hồi phục phản ánh đúng gói API bạn
                đang dùng:
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[#006B68]">
                    Google Gemini Models
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Giới hạn 5 giờ (Requests)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={limitsDraft.geminiFiveHourReq}
                      onChange={(e) =>
                        setLimitsDraft((d) => ({
                          ...d,
                          geminiFiveHourReq: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#006B68]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Giới hạn Tuần (Requests)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={limitsDraft.geminiWeeklyReq}
                      onChange={(e) =>
                        setLimitsDraft((d) => ({
                          ...d,
                          geminiWeeklyReq: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#006B68]"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[#006B68]">
                    OpenRouter Free &amp; Groq Free
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Giới hạn 5 giờ (Requests)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={limitsDraft.gptOpenFiveHourReq}
                      onChange={(e) =>
                        setLimitsDraft((d) => ({
                          ...d,
                          gptOpenFiveHourReq: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#006B68]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Giới hạn Tuần (Requests)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={limitsDraft.gptOpenWeeklyReq}
                      onChange={(e) =>
                        setLimitsDraft((d) => ({
                          ...d,
                          gptOpenWeeklyReq: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#006B68]"
                    />
                  </div>
                </div>
              </div>

              {/* Token Hard-Stop Guard Settings */}
              <div className="rounded-xl border-2 border-amber-300 bg-amber-50/60 p-3.5 space-y-2.5">
                <div className="text-xs font-extrabold text-amber-900">
                  🛡️ Bảo vệ Ngân sách Token (Warning Vàng 75% / Đỏ 90% / Tự ngắt 100%)
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Giới hạn Max Cloud Token (mỗi 5 giờ)
                    </label>
                    <input
                      type="number"
                      min={10000}
                      step={10000}
                      value={limitsDraft.maxFiveHourTokens}
                      onChange={(e) =>
                        setLimitsDraft((d) => ({
                          ...d,
                          maxFiveHourTokens: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-mono outline-none focus:border-[#006B68]"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200 bg-white p-2.5 text-xs font-bold text-[#0F2F2E]">
                    <input
                      type="checkbox"
                      checked={limitsDraft.autoStopOnLimit}
                      onChange={(e) =>
                        setLimitsDraft((d) => ({
                          ...d,
                          autoStopOnLimit: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#006B68]"
                    />
                    <span>Tự động NGỪNG mọi lệnh gọi Cloud API khi chạm 100%</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTab('usage')}
                  className="rounded-lg border border-[#CCE3E1] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-[#F2F8F7]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#006B68] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#005653]"
                >
                  Lưu ngưỡng hạn mức
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
