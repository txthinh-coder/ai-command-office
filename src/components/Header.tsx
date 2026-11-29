import React from 'react';
import {
  Box,
  Columns2,
  GitBranch,
  KeyRound,
  MessageSquareText,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';
import { ViewMode } from '../types/office';

const VIEW_MODES: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
  { id: 'office', label: 'Chỉ 3D Office', icon: <Box className="h-3.5 w-3.5" /> },
  {
    id: 'split',
    label: '3D + Quy trình (Split View)',
    icon: <Columns2 className="h-3.5 w-3.5" />,
  },
  {
    id: 'workflow',
    label: 'Chỉ Quy trình',
    icon: <GitBranch className="h-3.5 w-3.5" />,
  },
];

export const Header: React.FC = () => {
  const viewMode = useOfficeStore((s) => s.viewMode);
  const officeTheme = useOfficeStore((s) => s.officeTheme);
  const isRunning = useOfficeStore((s) => s.workflow.isRunning);
  const executionMode = useOfficeStore((s) => s.executionMode);
  const hasAnyAiKey = useOfficeStore(
    (s) =>
      Boolean(s.geminiApiKey.trim()) ||
      s.hasEnvGeminiKey ||
      Boolean(s.githubToken.trim()) ||
      s.hasEnvGithubToken ||
      Boolean(s.groqApiKey.trim()) ||
      s.hasEnvGroqKey ||
      Boolean(s.openRouterApiKey.trim()) ||
      s.hasEnvOpenRouterKey
  );

  const totalUsageReqs = useOfficeStore((s) => s.usageRecords.length);
  const isChatPanelOpen = useOfficeStore((s) => s.isChatPanelOpen);

  const setViewMode = useOfficeStore((s) => s.setViewMode);
  const toggleOfficeTheme = useOfficeStore((s) => s.toggleOfficeTheme);
  const setExecutionMode = useOfficeStore((s) => s.setExecutionMode);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setSettingsModalOpen = useOfficeStore((s) => s.setSettingsModalOpen);
  const toggleChatPanel = useOfficeStore((s) => s.toggleChatPanel);

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#005552] bg-gradient-to-r from-[#005B58] via-[#006B68] to-[#007B77] px-4 shadow-md">
      {/* Left: Authentic BIDV Brand Logo & Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white px-2.5 py-1 shadow-sm ring-1 ring-white/40">
          <img
            src="/bidv-logo.jpg"
            alt="BIDV Logo"
            className="h-6 w-auto object-contain select-none"
          />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-bold tracking-tight text-white">
              AI COMMAND OFFICE
            </h1>
            <span className="hidden xl:inline-block text-teal-200/60">-</span>
            <span className="hidden xl:inline-block truncate text-xs font-semibold text-[#FFE082]">
              Multi-Agent Orchestrator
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
                : '6 Chuyên viên AI • Sẵn sàng'}
            </span>
          </div>
        </div>
      </div>

      {/* Center: View Mode Switcher */}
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
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-all ${
                active
                  ? 'bg-white text-[#006B68] shadow-sm font-bold'
                  : 'text-teal-50 font-medium hover:bg-white/15 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Demo/Live Toggle + API Key Config + 3D Light/Dark Mode */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Execution Mode Switch */}
        <div className="hidden md:flex items-center rounded-lg border border-white/25 bg-[#004E4B]/70 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setExecutionMode('demo')}
            className={`rounded-md px-2 py-1 font-semibold transition ${
              executionMode === 'demo'
                ? 'bg-white text-[#006B68] shadow-sm'
                : 'text-teal-100 hover:text-white'
            }`}
            title="Chế độ mô phỏng nhanh không cần API Key"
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
            title="Chế độ chạy AI thật qua Gemini 4 API & Ollama"
          >
            <Sparkles className="h-3 w-3" />
            <span>AI Thật</span>
          </button>
        </div>

        {/* API Config Button */}
        <button
          type="button"
          onClick={() => setApiModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/12 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-[#006B68]"
          title="Cấu hình Gemini API Key & Local Ollama"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              hasAnyAiKey ? 'bg-emerald-300' : 'bg-[#FFC62F]'
            }`}
          />
          <KeyRound className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Cấu hình API</span>
        </button>

        {/* Toggle Parallel Employee Chat Panel */}
        <button
          type="button"
          onClick={toggleChatPanel}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
            isChatPanelOpen
              ? 'border-white bg-white text-[#006B68] shadow-sm'
              : 'border-white/30 bg-white/12 text-white hover:bg-white hover:text-[#006B68]'
          }`}
          title="Bật / Ẩn khung Chat Nhân viên song song bên phải"
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Chat AI</span>
        </button>

        {/* Settings & Token Quota Button */}
        <button
          type="button"
          onClick={() => setSettingsModalOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/12 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-[#006B68]"
          title="Settings — Xem số lượng Request, Token & Hạn mức còn lại"
        >
          <Settings className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Settings</span>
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
          className="flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/12 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-[#006B68]"
          title="Chuyển đổi ánh sáng khu vực 3D Office"
        >
          {officeTheme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#FFC62F]" />
              <span className="hidden xl:inline">3D Sáng</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">3D Tối</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
