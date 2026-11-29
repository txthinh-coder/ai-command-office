import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Cpu,
  Info,
  RotateCcw,
  Settings,
  Sliders,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';
import { ProviderGroup, UsageRecord } from '../types/office';

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function formatDurationMs(ms: number): string {
  const safe = Math.max(0, ms);
  const totalMinutes = Math.ceil(safe / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days} ngày, ${hours} giờ`;
  if (hours > 0) return `${hours} giờ, ${mins} phút`;
  return `${Math.max(1, mins)} phút`;
}

function formatNumber(n: number): string {
  return n.toLocaleString('vi-VN');
}

const CircularQuotaRing: React.FC<{ percent: number }> = ({ percent }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const size = 34;
  const stroke = 3.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);

  const ringColor =
    clamped > 45 ? '#008A85' : clamped > 20 ? '#F59E0B' : '#EF4444';

  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <span className="text-sm font-bold tabular-nums text-[#0F2F2E]">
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

function computeWindowStats(
  records: UsageRecord[],
  group: ProviderGroup,
  windowMs: number,
  limitReq: number,
  now: number
) {
  const inWindow = records.filter(
    (r) => r.providerGroup === group && now - r.timestamp <= windowMs
  );
  const usedReq = inWindow.length;
  const usedTokens = inWindow.reduce((sum, r) => sum + r.totalTokens, 0);
  const remainingPct =
    limitReq > 0
      ? Math.max(0, Math.round(((limitReq - usedReq) / limitReq) * 100))
      : 100;
  const oldestTs =
    inWindow.length > 0 ? Math.min(...inWindow.map((r) => r.timestamp)) : null;
  const refreshInMs = oldestTs ? Math.max(0, oldestTs + windowMs - now) : 0;

  return { usedReq, usedTokens, remainingPct, refreshInMs };
}

export const SettingsUsageModal: React.FC = () => {
  const isOpen = useOfficeStore((s) => s.isSettingsModalOpen);
  const usageRecords = useOfficeStore((s) => s.usageRecords);
  const quotaLimits = useOfficeStore((s) => s.quotaLimits);
  const latestRateLimits = useOfficeStore((s) => s.latestProviderRateLimits);

  const setSettingsModalOpen = useOfficeStore((s) => s.setSettingsModalOpen);
  const setQuotaLimits = useOfficeStore((s) => s.setQuotaLimits);
  const resetUsageStats = useOfficeStore((s) => s.resetUsageStats);

  const [tab, setTab] = useState<'usage' | 'limits'>('usage');
  const [limitsDraft, setLimitsDraft] = useState(quotaLimits);

  const now = Date.now();

  const stats = useMemo(() => {
    const gemWeek = computeWindowStats(
      usageRecords,
      'gemini',
      SEVEN_DAYS_MS,
      quotaLimits.geminiWeeklyReq,
      now
    );
    const gem5h = computeWindowStats(
      usageRecords,
      'gemini',
      FIVE_HOURS_MS,
      quotaLimits.geminiFiveHourReq,
      now
    );
    const gptWeek = computeWindowStats(
      usageRecords,
      'gpt_open',
      SEVEN_DAYS_MS,
      quotaLimits.gptOpenWeeklyReq,
      now
    );
    const gpt5h = computeWindowStats(
      usageRecords,
      'gpt_open',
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

    // Breakdown by model
    const byModelMap = new Map<
      string,
      {
        model: string;
        provider: string;
        requests: number;
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
      }
    >();
    usageRecords.forEach((r) => {
      const key = `${r.provider}::${r.model}`;
      const existing = byModelMap.get(key) ?? {
        model: r.model,
        provider: r.provider,
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      };
      existing.requests += 1;
      existing.inputTokens += r.inputTokens;
      existing.outputTokens += r.outputTokens;
      existing.totalTokens += r.totalTokens;
      byModelMap.set(key, existing);
    });

    return {
      gemWeek,
      gem5h,
      gptWeek,
      gpt5h,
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

  if (!isOpen) return null;

  const handleSaveLimits = (e: React.FormEvent) => {
    e.preventDefault();
    setQuotaLimits({
      geminiFiveHourReq: Math.max(1, Number(limitsDraft.geminiFiveHourReq) || 150),
      geminiWeeklyReq: Math.max(1, Number(limitsDraft.geminiWeeklyReq) || 1000),
      gptOpenFiveHourReq: Math.max(1, Number(limitsDraft.gptOpenFiveHourReq) || 150),
      gptOpenWeeklyReq: Math.max(1, Number(limitsDraft.gptOpenWeeklyReq) || 1000),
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
              Settings — Thống kê Request & Token (Hạn mức mô phỏng Antigravity)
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
              <span>Hạn mức & Token</span>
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

              {/* Group 1: Gemini Models (Antigravity Circular Ring Card) */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                  <span>Gemini Models</span>
                  <span
                    className="text-slate-400"
                    title="Theo dõi lượng request & token thực trả về từ Google Gemini API trong chu kỳ 5 giờ và 7 ngày"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="divide-y divide-[#DCEEEB] overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F2F2E]">
                        Weekly Limit Remaining
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {stats.gemWeek.usedReq > 0
                          ? `Đã dùng ${stats.gemWeek.usedReq}/${quotaLimits.geminiWeeklyReq} req (${formatNumber(stats.gemWeek.usedTokens)} tokens) — làm mới đầy sau ${formatDurationMs(stats.gemWeek.refreshInMs)}.`
                          : `Chưa dùng request nào trong tuần (ngưỡng ${quotaLimits.geminiWeeklyReq} req/tuần).`}
                      </div>
                    </div>
                    <CircularQuotaRing percent={stats.gemWeek.remainingPct} />
                  </div>

                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F2F2E]">
                        Five Hour Limit Remaining
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {stats.gem5h.usedReq > 0
                          ? `Đã dùng ${stats.gem5h.usedReq}/${quotaLimits.geminiFiveHourReq} req (${formatNumber(stats.gem5h.usedTokens)} tokens) — làm mới sau ${formatDurationMs(stats.gem5h.refreshInMs)}.`
                          : `Chưa dùng request nào trong 5 giờ qua (ngưỡng ${quotaLimits.geminiFiveHourReq} req/5h).`}
                      </div>
                    </div>
                    <CircularQuotaRing percent={stats.gem5h.remainingPct} />
                  </div>
                </div>
              </div>

              {/* Group 2: GPT & OpenRouter Models (Groq GPT-OSS & OpenRouter Free) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                    <span>GPT &amp; OpenRouter Models (Groq / OpenRouter Free)</span>
                    <span
                      className="text-slate-400"
                      title="Theo dõi lượng request & token của OpenRouter Free và Groq GPT-OSS 120B/20B"
                    >
                      <Info className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  {latestRateLimits['Groq Free']?.remainingRequests !== undefined && (
                    <span className="rounded-full border border-[#B8D8D5] bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-semibold text-[#005B58]">
                      Groq Server: còn{' '}
                      {formatNumber(
                        latestRateLimits['Groq Free'].remainingRequests ?? 0
                      )}
                      /
                      {formatNumber(
                        latestRateLimits['Groq Free'].limitRequests ?? 0
                      )}{' '}
                      req
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[#DCEEEB] overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F2F2E]">
                        Weekly Limit Remaining
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {stats.gptWeek.usedReq > 0
                          ? `Đã dùng ${stats.gptWeek.usedReq}/${quotaLimits.gptOpenWeeklyReq} req (${formatNumber(stats.gptWeek.usedTokens)} tokens) — làm mới đầy sau ${formatDurationMs(stats.gptWeek.refreshInMs)}.`
                          : `Chưa dùng request nào trong tuần (ngưỡng ${quotaLimits.gptOpenWeeklyReq} req/tuần).`}
                      </div>
                    </div>
                    <CircularQuotaRing percent={stats.gptWeek.remainingPct} />
                  </div>

                  <div className="flex items-center justify-between gap-4 px-4 py-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F2F2E]">
                        Five Hour Limit Remaining
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {stats.gpt5h.usedReq > 0
                          ? `Đã dùng ${stats.gpt5h.usedReq}/${quotaLimits.gptOpenFiveHourReq} req (${formatNumber(stats.gpt5h.usedTokens)} tokens) — làm mới sau ${formatDurationMs(stats.gpt5h.refreshInMs)}.`
                          : `Chưa dùng request nào trong 5 giờ qua (ngưỡng ${quotaLimits.gptOpenFiveHourReq} req/5h).`}
                      </div>
                    </div>
                    <CircularQuotaRing percent={stats.gpt5h.remainingPct} />
                  </div>
                </div>
              </div>

              {/* Group 3: Local Ollama */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0F2F2E]">
                  <span>Local Ollama Models (Offline trên máy)</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-xl border border-[#CCE3E1] bg-white px-4 py-3">
                  <div>
                    <div className="text-xs font-bold text-[#0F2F2E]">
                      Unlimited Local Quota
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Đã xử lý {formatNumber(stats.ollamaRequests)} requests (
                      {formatNumber(stats.ollamaTokens)} tokens) — không giới hạn hạn mức.
                    </div>
                  </div>
                  <CircularQuotaRing percent={100} />
                </div>
              </div>

              {/* Per-Model Breakdown Table */}
              <div>
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
                  <Activity className="h-3.5 w-3.5" />
                  <span>Chi tiết Token theo từng Model đã gọi</span>
                </div>

                {stats.byModel.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#BED9D6] bg-[#F7FBFB] p-4 text-center text-xs text-slate-500">
                    Chưa có lượt gọi AI thật nào được ghi nhận. Khi bạn bấm{' '}
                    <b>Test</b>, <b>Chat Nhân viên</b> hoặc{' '}
                    <b>Giao Việc &amp; Chạy AI Thật</b>, số lượng request và token
                    sẽ tự động cập nhật trực tiếp tại đây.
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-[#DCEEEB] bg-[#F2F9F8] text-[10px] font-bold uppercase text-[#005B58]">
                        <tr>
                          <th className="px-3 py-2">Model</th>
                          <th className="px-3 py-2 text-right">Requests</th>
                          <th className="px-3 py-2 text-right">Input</th>
                          <th className="px-3 py-2 text-right">Output</th>
                          <th className="px-3 py-2 text-right">Tổng Token</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAF4F3]">
                        {stats.byModel.map((row) => (
                          <tr
                            key={`${row.provider}-${row.model}`}
                            className="hover:bg-[#F7FBFB]"
                          >
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1.5 font-mono font-semibold text-[#0F2F2E]">
                                <Cpu className="h-3 w-3 text-[#006B68]" />
                                <span>{row.model}</span>
                              </div>
                              <div className="text-[9.5px] text-slate-500">
                                {row.provider}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right font-semibold tabular-nums">
                              {formatNumber(row.requests)}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600 tabular-nums">
                              {formatNumber(row.inputTokens)}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600 tabular-nums">
                              {formatNumber(row.outputTokens)}
                            </td>
                            <td className="px-3 py-2 text-right font-bold text-[#006B68] tabular-nums">
                              {formatNumber(row.totalTokens)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveLimits} className="space-y-4">
              <p className="text-xs text-slate-600">
                Tùy chỉnh ngưỡng tối đa để vòng tròn phần trăm <b>5 giờ</b> và{' '}
                <b>7 ngày (Tuần)</b> phản ánh đúng gói API Free/Paid bạn đang dùng:
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-[#006B68]">
                    Gemini Models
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
                    GPT &amp; OpenRouter Models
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
