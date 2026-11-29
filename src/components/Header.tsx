import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Columns2,
  Cpu,
  FileSpreadsheet,
  GitBranch,
  KeyRound,
  MessageSquareText,
  Moon,
  Network,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  evaluateTokenBudget,
  useOfficeStore,
} from '../store/useOfficeStore';
import { ViewMode } from '../types/office';
import {
  EXPIRY_UPDATED_EVENT,
  loadApiKeyExpiries,
  summarizeApiKeyExpiries,
} from '../utils/apiKeyExpiry';

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
  { id: 'office', label: 'Sảnh 3D/2D', icon: <Box className="h-3.5 w-3.5" /> },
  {
    id: 'split',
    label: 'Split View',
    icon: <Columns2 className="h-3.5 w-3.5" />,
  },
  {
    id: 'workflow',
    label: 'Quy trình',
    icon: <GitBranch className="h-3.5 w-3.5" />,
  },
  {
    id: 'packet-tracer',
    label: 'Packet Tracer',
    icon: <Network className="h-3.5 w-3.5" />,
  },
  {
    id: 'office-docs',
    label: 'Excel / Word',
    icon: <FileSpreadsheet className="h-3.5 w-3.5" />,
  },
  {
    id: 'silicon-lab',
    label: 'Silicon Lab',
    icon: <Cpu className="h-3.5 w-3.5" />,
  },
];

export const Header: React.FC = () => {
  const viewMode = useOfficeStore((s) => s.viewMode);
  const officeTheme = useOfficeStore((s) => s.officeTheme);
  const isRunning = useOfficeStore((s) => s.workflow.isRunning);
  const executionMode = useOfficeStore((s) => s.executionMode);
  const agentCount = useOfficeStore((s) => s.agents.length);
  const usageRecords = useOfficeStore((s) => s.usageRecords);
  const quotaLimits = useOfficeStore((s) => s.quotaLimits);
  const hasAnyAiKey = useOfficeStore(
    (s) =>
      Boolean(s.geminiApiKey.trim()) ||
      s.hasEnvGeminiKey ||
      Boolean(s.groqApiKey.trim()) ||
      s.hasEnvGroqKey ||
      Boolean(s.openRouterApiKey.trim()) ||
      s.hasEnvOpenRouterKey ||
      Boolean(s.nvidiaApiKey.trim()) ||
      s.hasEnvNvidiaKey ||
      (Boolean(s.cloudflareAccountId.trim()) &&
        Boolean(s.cloudflareApiToken.trim())) ||
      s.hasEnvCloudflareKey
  );

  const totalUsageReqs = usageRecords.length;
  const isChatPanelOpen = useOfficeStore((s) => s.isChatPanelOpen);

  const setViewMode = useOfficeStore((s) => s.setViewMode);
  const toggleOfficeTheme = useOfficeStore((s) => s.toggleOfficeTheme);
  const setExecutionMode = useOfficeStore((s) => s.setExecutionMode);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setSettingsModalOpen = useOfficeStore((s) => s.setSettingsModalOpen);
  const toggleChatPanel = useOfficeStore((s) => s.toggleChatPanel);

  const budget = useMemo(
    () => evaluateTokenBudget(usageRecords, quotaLimits),
    [usageRecords, quotaLimits]
  );

  const [keyExpiries, setKeyExpiries] = useState(() => loadApiKeyExpiries());
  useEffect(() => {
    const sync = () => setKeyExpiries(loadApiKeyExpiries());
    window.addEventListener(EXPIRY_UPDATED_EVENT, sync);
    return () => window.removeEventListener(EXPIRY_UPDATED_EVENT, sync);
  }, []);
  const expirySummary = useMemo(
    () => summarizeApiKeyExpiries(keyExpiries),
    [keyExpiries]
  );

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#005552] bg-gradient-to-r from-[#005B58] via-[#006B68] to-[#007B77] px-3.5 shadow-md">
      {/* Left: Authentic BIDV Brand Logo & Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white px-2 py-1 shadow-sm ring-1 ring-white/40">
          <img
            src="/bidv-logo.jpg"
            alt="BIDV Logo"
            className="h-6 w-auto object-contain select-none"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate text-sm font-bold tracking-tight text-white">
              AI COMMAND OFFICE
            </h1>
            <span className="hidden 2xl:inline-block truncate text-xs font-semibold text-[#FFE082]">
              • BIDV Smart Branch
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-teal-100/90">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isRunning ? 'animate-pulse bg-[#FFC62F]' : 'bg-emerald-300'
              }`}
            />
            <span className="truncate">
              {isRunning
                ? executionMode === 'live'
                  ? 'Đang chạy AI Thật (Live API)...'
                  : 'Pipeline đang thực thi mô phỏng DAG'
                : `${agentCount} Chuyên viên AI • Sẵn sàng`}
            </span>
          </div>
        </div>
      </div>

      {/* Center: View Mode Switcher (including Packet Tracer & Excel/Word Tabs!) */}
      <nav
        aria-label="Chế độ xem"
        className="flex items-center gap-1 rounded-xl border border-white/20 bg-[#004E4B]/70 p-1 backdrop-blur-sm"
      >
        {VIEW_MODES.map((item) => {
          const active = viewMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setViewMode(item.id)}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] transition-all ${
                active
                  ? 'bg-white text-[#006B68] shadow-sm font-bold'
                  : 'text-teal-50 font-medium hover:bg-white/15 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="hidden md:inline">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Token Safety Alert + Demo/Live + API + Chat + Settings + Theme */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Live Token Warning / Hard-Stop Pill (Yellow >=75%, Red >=90%, Blocked 100%) */}
        {budget.level !== 'safe' && (
          <button
            type="button"
            onClick={() => setSettingsModalOpen(true)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-extrabold shadow-sm transition ${
              budget.level === 'blocked'
                ? 'animate-pulse bg-rose-600 text-white ring-2 ring-white/60'
                : budget.level === 'critical'
                ? 'animate-pulse bg-rose-500 text-white'
                : 'bg-[#FFC62F] text-[#004D4A]'
            }`}
            title={budget.reason || 'Cảnh báo hạn mức Token'}
          >
            {budget.level === 'blocked' || budget.level === 'critical' ? (
              <ShieldAlert className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">
              {budget.level === 'blocked'
                ? 'ĐÃ KHÓA 100%'
                : `Token ${budget.peakPct}%`}
            </span>
          </button>
        )}

        {/* Execution Mode Switch */}
        <div className="hidden lg:flex items-center rounded-lg border border-white/25 bg-[#004E4B]/70 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setExecutionMode('demo')}
            className={`rounded-md px-2 py-1 font-semibold transition ${
              executionMode === 'demo'
                ? 'bg-white text-[#006B68] shadow-sm'
                : 'text-teal-100 hover:text-white'
            }`}
          >
            Demo
          </button>
          <button
            type="button"
            onClick={() => setExecutionMode('live')}
            className={`flex items-center gap-1 rounded-md px-2 py-1 font-semibold transition ${
              executionMode === 'live'
                ? 'bg-[#FFC62F] text-[#004D4A] shadow-sm'
                : 'text-teal-100 hover:text-white'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>AI Thật</span>
          </button>
        </div>

        {/* API Config Button + Live Expiry Alert Badge */}
        <button
          type="button"
          onClick={() => setApiModalOpen(true)}
          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
            expirySummary.worst === 'expired'
              ? 'animate-pulse border-rose-300 bg-rose-600 text-white hover:bg-rose-700'
              : expirySummary.worst === 'warning'
              ? 'border-amber-300 bg-amber-400 text-[#004D4A] hover:bg-amber-300'
              : 'border-white/30 bg-white/12 text-white hover:bg-white hover:text-[#006B68]'
          }`}
          title={
            expirySummary.worst !== 'ok'
              ? [...expirySummary.expired, ...expirySummary.warning]
                  .map((i) => `${i.name}: ${i.label}`)
                  .join(' | ')
              : 'Cấu hình API Key (7 nguồn miễn phí + Hạn dùng + Import/Export file)'
          }
        >
          <span
            className={`h-2 w-2 rounded-full ${
              expirySummary.worst === 'expired'
                ? 'bg-white'
                : expirySummary.worst === 'warning'
                ? 'bg-rose-600'
                : hasAnyAiKey
                ? 'bg-emerald-300'
                : 'bg-[#FFC62F]'
            }`}
          />
          <KeyRound className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">
            {expirySummary.worst === 'expired'
              ? `Key hết hạn (${expirySummary.expired.length})`
              : expirySummary.worst === 'warning'
              ? `Key sắp hết hạn (${expirySummary.warning.length})`
              : 'API Key'}
          </span>
        </button>

        {/* Toggle Parallel Employee Chat Panel */}
        <button
          type="button"
          onClick={toggleChatPanel}
          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
            isChatPanelOpen
              ? 'border-white bg-white text-[#006B68] shadow-sm'
              : 'border-white/30 bg-white/12 text-white hover:bg-white hover:text-[#006B68]'
          }`}
          title="Bật / Ẩn khung Chat Nhân viên song song bên phải"
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Chat AI</span>
        </button>

        {/* Settings & Token Quota Button */}
        <button
          type="button"
          onClick={() => setSettingsModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/12 px-2 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-[#006B68]"
          title="Settings — Thống kê Token, Đồng hồ hồi phục & Cảnh báo chống quá hạn mức"
        >
          <Settings className="h-3.5 w-3.5" />
          {totalUsageReqs > 0 && (
            <span className="rounded-full bg-[#FFC62F] px-1.5 py-0.2 text-[9.5px] font-extrabold text-[#004D4A]">
              {totalUsageReqs}
            </span>
          )}
        </button>

        {/* 3D Light/Dark Mode Toggle */}
        <button
          type="button"
          onClick={toggleOfficeTheme}
          className="flex items-center gap-1 rounded-lg border border-white/30 bg-white/12 px-2 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-[#006B68]"
          title="Chuyển đổi ánh sáng khu vực 3D Office"
        >
          {officeTheme === 'dark' ? (
            <Sun className="h-3.5 w-3.5 text-[#FFC62F]" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </header>
  );
};
