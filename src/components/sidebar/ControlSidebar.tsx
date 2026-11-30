import React, { useEffect, useRef, useState } from 'react';
import {
  Beer,
  Bot,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  MessageSquareText,
  Monitor,
  Paperclip,
  Play,
  Rocket,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  Terminal,
  Trash2,
  Unlock,
  UsersRound,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { PROJECT_TEMPLATES, useOfficeStore } from '../../store/useOfficeStore';
import { TEAM_PRESETS } from '../../data/teamPresets';
import { AI_MODELS, AIModel, ZoneType } from '../../types/office';
import { formatFileSize, readFilesToAttachments } from '../../utils/attachments';
import { ResizeHandle } from '../ResizeHandle';
import { AgentManagerTab } from './AgentManagerTab';

const ZONE_TEXT: Record<ZoneType, string> = {
  desk: 'Bàn làm việc',
  meeting: 'Phòng họp',
  lounge: 'Phòng uống bia',
};

interface ControlSidebarProps {
  mobileSection?: 'all' | 'control' | 'log';
}

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  mobileSection = 'all',
}) => {
  const sidebarTab = useOfficeStore((s) => s.sidebarTab);
  const agents = useOfficeStore((s) => s.agents);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const selectedProjectId = useOfficeStore((s) => s.selectedProjectId);
  const taskInput = useOfficeStore((s) => s.taskInput);
  const workflow = useOfficeStore((s) => s.workflow);
  const logs = useOfficeStore((s) => s.logs);
  const executionMode = useOfficeStore((s) => s.executionMode);
  const generatedArtifacts = useOfficeStore((s) => s.generatedArtifacts);
  const isChatPanelOpen = useOfficeStore((s) => s.isChatPanelOpen);
  const autoSaveLogs = useOfficeStore((s) => s.autoSaveLogs);
  const isSavingLog = useOfficeStore((s) => s.isSavingLog);
  const contextMode = useOfficeStore((s) => s.contextMode);
  const taskAttachments = useOfficeStore((s) => s.taskAttachments);
  const activePresetId = useOfficeStore((s) => s.activePresetId);
  const isAutoPlanning = useOfficeStore((s) => s.isAutoPlanning);
  const lastCompletedProject = useOfficeStore((s) => s.lastCompletedProject);

  const setSidebarTab = useOfficeStore((s) => s.setSidebarTab);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setProject = useOfficeStore((s) => s.setProject);
  const setAgentModel = useOfficeStore((s) => s.setAgentModel);
  const setAgentNote = useOfficeStore((s) => s.setAgentNote);
  const moveAgentToZone = useOfficeStore((s) => s.moveAgentToZone);
  const setTaskInput = useOfficeStore((s) => s.setTaskInput);
  const startWorkflow = useOfficeStore((s) => s.startWorkflow);
  const runSingleAgent = useOfficeStore((s) => s.runSingleAgent);
  const toggleAgentLock = useOfficeStore((s) => s.toggleAgentLock);
  const setContextMode = useOfficeStore((s) => s.setContextMode);
  const addTaskAttachments = useOfficeStore((s) => s.addTaskAttachments);
  const removeTaskAttachment = useOfficeStore((s) => s.removeTaskAttachment);
  const applyHybridTokenSaverPreset = useOfficeStore(
    (s) => s.applyHybridTokenSaverPreset
  );
  const applyTeamPreset = useOfficeStore((s) => s.applyTeamPreset);
  const autoPlanTeam = useOfficeStore((s) => s.autoPlanTeam);
  const openCompletedProjectFolder = useOfficeStore(
    (s) => s.openCompletedProjectFolder
  );
  const stopWorkflow = useOfficeStore((s) => s.stopWorkflow);
  const clearLogs = useOfficeStore((s) => s.clearLogs);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setHelpModalOpen = useOfficeStore((s) => s.setHelpModalOpen);
  const openArtifactViewer = useOfficeStore((s) => s.openArtifactViewer);
  const setChatPanelOpen = useOfficeStore((s) => s.setChatPanelOpen);
  const toggleAutoSaveLogs = useOfficeStore((s) => s.toggleAutoSaveLogs);
  const exportLogsToFolder = useOfficeStore((s) => s.exportLogsToFolder);
  const openLogsFolder = useOfficeStore((s) => s.openLogsFolder);
  const openLogFile = useOfficeStore((s) => s.openLogFile);

  const [logHeight, setLogHeight] = useState(175);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [autoPlanCount, setAutoPlanCount] = useState<'auto' | 1 | 2 | 3 | 4 | 6>('auto');
  const logEndRef = useRef<HTMLDivElement>(null);
  const taskFileInputRef = useRef<HTMLInputElement>(null);

  const handleTaskFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setAttachError(null);
    const { items, errors } = await readFilesToAttachments(e.target.files);
    if (items.length > 0) addTaskAttachments(items);
    if (errors.length > 0) setAttachError(errors.join(' '));
    e.target.value = '';
  };

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const selectedAgent =
    agents.find((a) => a.id === selectedAgentId) ?? agents[0];

  const isMobileLogOnly = mobileSection === 'log';
  const isMobileControlOnly = mobileSection === 'control';

  return (
    <aside className="flex h-full w-full flex-col bg-white text-[#0F2F2E]">
      {/* Panel Top Switcher: Điều phối vs Quản lý Robot AI (hidden in mobile Log-only view) */}
      {!isMobileLogOnly && (
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-b border-[#CFE4E2] bg-[#F2F8F7] px-2 py-1.5">
          <div className="grid flex-1 grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setSidebarTab('control')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition ${
                sidebarTab === 'control'
                  ? 'bg-[#006B68] text-white shadow-sm'
                  : 'text-[#005B58] hover:bg-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Điều phối</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarTab('agents')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-bold transition ${
                sidebarTab === 'agents'
                  ? 'bg-[#006B68] text-white shadow-sm'
                  : 'text-[#005B58] hover:bg-white'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Nhân sự AI</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[9.5px] font-bold ${
                  sidebarTab === 'agents'
                    ? 'bg-[#FFC62F] text-[#004D4A]'
                    : 'bg-[#D6ECEA] text-[#005B58]'
                }`}
              >
                {agents.length}
              </span>
            </button>
          </div>

          {!isChatPanelOpen && !isMobileControlOnly && (
            <button
              type="button"
              onClick={() => setChatPanelOpen(true)}
              className="flex shrink-0 items-center gap-1 rounded-lg border border-[#B8D8D5] bg-white px-2 py-1 text-[10px] font-bold text-[#006B68] transition hover:bg-[#006B68] hover:text-white"
              title="Mở khung Chat Nhân viên song song bên phải"
            >
              <MessageSquareText className="h-3 w-3" />
              <span>Chat</span>
            </button>
          )}
        </div>
      )}

      {/* Tab 2: Manage Robots (Add / Remove / Rename / Per-robot Log) */}
      {!isMobileLogOnly && sidebarTab === 'agents' ? (
        <AgentManagerTab />
      ) : (
        <>
          {/* Tab 1: Scrollable upper controls (hidden in mobile Log-only view) */}
          {!isMobileLogOnly && (
            <div className="flex-1 space-y-2.5 overflow-y-auto p-3 min-h-0">
            {/* 1. Project & AI Model Config */}
            <section className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-2.5 shadow-[0_1px_2px_rgba(0,107,104,0.04)]">
              <div className="mb-1.5 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#006B68]">
                  <FolderKanban className="h-3.5 w-3.5" />
                  <span>Dự án &amp; Model ({agents.length})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={applyHybridTokenSaverPreset}
                    className="flex items-center gap-0.5 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800 transition hover:bg-amber-100"
                    title="Tự động phân tầng model: Bước 1 dùng model mạnh, các bước sau dùng model nhẹ/Free + Ngữ cảnh Gọn"
                  >
                    <Zap className="h-2.5 w-2.5" />
                    <span>Hybrid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('agents')}
                    className="text-[10px] font-bold text-[#006B68] hover:underline"
                  >
                    Thêm +
                  </button>
                </div>
              </div>

              {/* 1-Click Team Presets (Web / Game / Media / DevOps) */}
              <div className="grid grid-cols-2 gap-1">
                {TEAM_PRESETS.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={workflow.isRunning}
                      onClick={() => applyTeamPreset(preset.id)}
                      className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition disabled:opacity-50 ${
                        isActive
                          ? 'border-[#006B68] bg-[#006B68] text-white shadow-xs'
                          : 'border-[#C6DFDC] bg-white text-[#00524F] hover:border-[#006B68] hover:bg-[#E6F4F3]'
                      }`}
                      title={preset.description}
                    >
                      <span className="truncate">{preset.shortLabel}</span>
                      <span
                        className={`shrink-0 rounded px-1 py-0.2 text-[8.5px] font-mono ${
                          isActive
                            ? 'bg-[#FFC62F] text-[#004D4A]'
                            : 'bg-[#E6F4F3] text-[#006B68]'
                        }`}
                      >
                        {preset.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Flexible Robot Count Switcher (1 / 2 / 3 / 4 / 6) for Token Saving */}
              <div className="mt-1.5 flex items-center justify-between gap-1 rounded-lg border border-[#DCEEEB] bg-white px-2 py-1">
                <span className="text-[9.5px] font-bold text-[#005B58]">
                  Số Robot:
                </span>
                <div className="flex items-center gap-1">
                  {([1, 2, 3, 4, 6] as const).map((cnt) => {
                    const active = agents.length === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        disabled={workflow.isRunning}
                        onClick={() => applyTeamPreset(activePresetId, cnt)}
                        className={`h-5 min-w-[22px] rounded px-1.5 text-[10px] font-extrabold transition disabled:opacity-45 ${
                          active
                            ? 'bg-[#FFC62F] text-[#004D4A] shadow-xs'
                            : 'bg-[#F2F8F7] text-[#005B58] hover:bg-[#006B68] hover:text-white'
                        }`}
                        title={
                          cnt <= 2
                            ? `Dùng ${cnt} Robot — Tiết kiệm token tối đa!`
                            : `Dùng đội hình ${cnt} Robot`
                        }
                      >
                        {cnt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activePresetId === 'infra-auto' && (
                <select
                  value={selectedProjectId}
                  onChange={(e) => setProject(e.target.value)}
                  aria-label="Chọn dự án mẫu DevOps"
                  className="mt-1.5 w-full rounded-lg border border-[#BED9D6] bg-white px-2 py-1 text-[11px] font-medium text-[#0F2F2E] outline-none transition focus:border-[#006B68]"
                >
                  {PROJECT_TEMPLATES.map((proj) => (
                    <option key={proj.id} value={proj.id}>
                      {proj.name}
                    </option>
                  ))}
                </select>
              )}

              <div className="mt-2 space-y-1">
                {agents.map((agent) => {
                  const isSelected = agent.id === selectedAgentId;
                  const isWorking = agent.status === 'working';
                  return (
                    <div
                      key={agent.id}
                      onClick={() => selectAgent(agent.id)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2 py-1 transition ${
                        isSelected
                          ? 'border-[#006B68] bg-[#E6F4F3]'
                          : 'border-[#DCEEEB] bg-white hover:border-[#9AC6C2]'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            isWorking
                              ? 'animate-pulse bg-amber-500 shadow-[0_0_6px_#f59e0b]'
                              : 'bg-[#00A39B]'
                          }`}
                        />
                        <span className="truncate text-[11px] font-bold text-[#0F2F2E]">
                          {agent.name}
                        </span>
                        {agent.locked && (
                          <span
                            title="Node đang khóa (0 token khi chạy lại)"
                            className="shrink-0 text-amber-600"
                          >
                            <Lock className="h-2.5 w-2.5" />
                          </span>
                        )}
                        <span className="hidden 2xl:inline truncate text-[9.5px] text-slate-500">
                          • {ZONE_TEXT[agent.zone]}
                        </span>
                      </div>

                      <select
                        value={agent.model}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) =>
                          setAgentModel(agent.id, e.target.value as AIModel)
                        }
                        className="max-w-[146px] shrink-0 rounded-md border border-[#C6DFDC] bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#00524F] outline-none focus:border-[#006B68]"
                      >
                        {AI_MODELS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 2. Manual Navigation + Selected Agent Note */}
            <section className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-2.5 shadow-[0_1px_2px_rgba(0,107,104,0.04)]">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#006B68]">
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>Điều hướng thủ công</span>
                </div>
                <span className="rounded-full bg-[#006B68] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {selectedAgent.name}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    {
                      zone: 'desk' as ZoneType,
                      label: 'Bàn làm việc',
                      icon: <Monitor className="h-3.5 w-3.5" />,
                    },
                    {
                      zone: 'meeting' as ZoneType,
                      label: 'Phòng họp',
                      icon: <UsersRound className="h-3.5 w-3.5" />,
                    },
                    {
                      zone: 'lounge' as ZoneType,
                      label: 'Phòng uống bia',
                      icon: <Beer className="h-3.5 w-3.5" />,
                    },
                  ] as const
                ).map((btn) => {
                  const isCurrent = selectedAgent.zone === btn.zone;
                  return (
                    <button
                      key={btn.zone}
                      type="button"
                      onClick={() => moveAgentToZone(selectedAgent.id, btn.zone)}
                      className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border px-1.5 py-1.5 text-[10.5px] font-semibold transition ${
                        isCurrent
                          ? 'border-[#006B68] bg-[#006B68] text-white shadow-sm'
                          : 'border-[#CCE3E1] bg-white text-[#0F2F2E] hover:border-[#006B68] hover:bg-[#E6F4F3] hover:text-[#006B68]'
                      }`}
                    >
                      {btn.icon}
                      <span className="truncate">{btn.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 border-t border-[#DCEEEB] pt-2">
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-[#006B68]">
                  Ghi chú diễn giải ({selectedAgent.name})
                </label>
                <textarea
                  rows={2}
                  value={selectedAgent.note}
                  onChange={(e) => setAgentNote(selectedAgent.id, e.target.value)}
                  placeholder="Nhập ghi chú diễn giải tiếng Việt cho nhiệm vụ này..."
                  className="w-full resize-none rounded-lg border border-[#BED9D6] bg-white p-1.5 text-[11px] leading-snug text-[#0F2F2E] placeholder-slate-400 outline-none transition focus:border-[#006B68]"
                />
              </div>
            </section>

            {/* 3. Task Dispatcher */}
            <section className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-2.5 shadow-[0_1px_2px_rgba(0,107,104,0.04)]">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#006B68]">
                    Khung Giao Việc
                  </span>
                  <button
                    type="button"
                    onClick={() => setHelpModalOpen(true)}
                    className="flex h-4 w-4 items-center justify-center rounded-full border border-[#B8D8D5] bg-white text-[#006B68] transition hover:border-[#006B68] hover:bg-[#006B68] hover:text-white"
                    title="Mở Hướng dẫn phân giao việc chuẩn & Mẫu lệnh 1-Click"
                    aria-label="Hướng dẫn phân giao việc"
                  >
                    <HelpCircle className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setApiModalOpen(true)}
                  className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                    executionMode === 'live'
                      ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      : 'border-[#B8D8D5] bg-white text-[#006B68] hover:bg-[#E6F4F3]'
                  }`}
                >
                  {executionMode === 'live' ? (
                    <>
                      <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                      <span>AI Thật (Live)</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="h-2.5 w-2.5" />
                      <span>Mô phỏng Demo</span>
                    </>
                  )}
                </button>
              </div>

              <textarea
                rows={2}
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder="Nhập yêu cầu cho đội ngũ Robot AI (VD: Tạo game rắn săn mồi HTML5, vẽ poster, phân tích log)..."
                className="w-full resize-none rounded-lg border border-[#BED9D6] bg-white p-2 text-xs leading-snug text-[#0F2F2E] placeholder-slate-400 outline-none transition focus:border-[#006B68] focus:ring-2 focus:ring-[#006B68]/15"
              />

              {/* Attachment Toolbar & Context Mode Switcher */}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <input
                  ref={taskFileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.pdf,.txt,.md,.json,.yaml,.yml,.csv,.log,.html,.htm,.css,.js,.ts,.tsx,.py,.sql,.xml,.sh,.bat,.ps1"
                  onChange={handleTaskFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => taskFileInputRef.current?.click()}
                  className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-1 text-[10px] font-bold text-[#006B68] transition hover:bg-[#E6F4F3]"
                  title="Đính kèm ảnh (PNG/JPG), Video (.mp4 cho Gemini Omni 1.2 Flash), PDF, mã nguồn, log..."
                >
                  <Paperclip className="h-3 w-3" />
                  <span>Đính kèm File/Ảnh/Video</span>
                  {taskAttachments.length > 0 && (
                    <span className="rounded-full bg-[#006B68] px-1.5 text-[9px] text-white">
                      {taskAttachments.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setContextMode(contextMode === 'compact' ? 'full' : 'compact')
                  }
                  className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                    contextMode === 'compact'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-[#B8D8D5] bg-white text-slate-600 hover:bg-[#E6F4F3]'
                  }`}
                  title={
                    contextMode === 'compact'
                      ? 'Ngữ cảnh Gọn: Chỉ truyền kết quả bước liền trước (tiết kiệm 60-70% token). Nhấp để đổi sang Đầy đủ.'
                      : 'Ngữ cảnh Đầy đủ: Truyền tất cả các bước trước. Nhấp để đổi sang Gọn (tiết kiệm token).'
                  }
                >
                  <Zap className="h-2.5 w-2.5" />
                  <span>
                    Ngữ cảnh: {contextMode === 'compact' ? 'Gọn' : 'Đầy đủ'}
                  </span>
                </button>
              </div>

              {attachError && (
                <div className="mt-1 text-[10px] font-medium text-rose-600">
                  ⚠️ {attachError}
                </div>
              )}

              {/* Task Attachment Preview Chips */}
              {taskAttachments.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {taskAttachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center gap-1.5 rounded-lg border border-[#B8D8D5] bg-white px-1.5 py-1 text-[10px] text-[#0F2F2E] shadow-xs"
                    >
                      {att.kind === 'image' && att.dataUrl ? (
                        <img
                          src={att.dataUrl}
                          alt={att.name}
                          className="h-5 w-5 rounded object-cover"
                        />
                      ) : (
                        <FileText className="h-3.5 w-3.5 text-[#006B68]" />
                      )}
                      <span className="max-w-[110px] truncate font-medium">
                        {att.name}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {formatFileSize(att.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeTaskAttachment(att.id)}
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Gỡ tệp đính kèm"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* AI Auto-Plan Squad Bar (1-click auto-assign 1..4 robots from prompt + image!) */}
              <div className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-amber-300/80 bg-amber-50/75 p-1.5">
                <button
                  type="button"
                  disabled={isAutoPlanning || workflow.isRunning}
                  onClick={() => void autoPlanTeam(autoPlanCount)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#FFC62F] px-2 py-1 text-[10.5px] font-extrabold text-[#004D4A] shadow-xs transition hover:brightness-95 disabled:opacity-60"
                  title="AI đọc yêu cầu + ảnh mẫu để tự động chia vai trò & chọn ít Robot nhất (tiết kiệm token), không cần sửa tay từng bước!"
                >
                  {isAutoPlanning ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Đang chia việc...</span>
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>AI Tự chia việc</span>
                    </>
                  )}
                </button>
                <select
                  value={String(autoPlanCount)}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAutoPlanCount(
                      v === 'auto'
                        ? 'auto'
                        : (Number(v) as 1 | 2 | 3 | 4 | 6)
                    );
                  }}
                  aria-label="Số robot khi AI tự chia việc"
                  className="rounded-md border border-amber-300 bg-white px-1.5 py-1 text-[10px] font-bold text-[#004D4A] outline-none"
                >
                  <option value="auto">Tối ưu (1–4)</option>
                  <option value="1">1 Robot</option>
                  <option value="2">2 Robot</option>
                  <option value="3">3 Robot</option>
                  <option value="4">4 Robot</option>
                  <option value="6">6 Robot</option>
                </select>
              </div>

              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={startWorkflow}
                  disabled={workflow.isRunning}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold shadow-sm transition-all ${
                    workflow.isRunning
                      ? 'cursor-not-allowed bg-[#CFE4E2] text-[#4C7270]'
                      : 'bg-gradient-to-r from-[#005B58] via-[#006B68] to-[#00827E] text-white hover:brightness-110 active:scale-[0.99] shadow-[#006B68]/25'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current text-[#FFC62F]" />
                  <span>
                    {workflow.isRunning
                      ? `Đang chạy bước ${Math.max(1, workflow.activeStepIndex + 1)}/${agents.length}...`
                      : executionMode === 'live'
                      ? 'Giao Việc & Chạy AI Thật'
                      : 'Giao Việc & Chạy Quy Trình'}
                  </span>
                </button>

                {workflow.isRunning && (
                  <button
                    type="button"
                    onClick={stopWorkflow}
                    className="flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 px-3 text-rose-600 transition hover:bg-rose-100"
                    title="Dừng quy trình"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                )}
              </div>

              {/* 🎉 FINISH / SUCCESS Project Completion Card inside Dispatcher */}
              {lastCompletedProject && (
                <div className="mt-2 rounded-xl border-2 border-emerald-500 bg-gradient-to-br from-[#E6F7F5] via-white to-amber-50 p-2 shadow-sm">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-[11px] font-extrabold text-[#004D4A]">
                        FINISH • {lastCompletedProject.mainFile}
                      </span>
                    </div>
                    <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.2 text-[9px] font-black text-white">
                      SUCCESS
                    </span>
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[9.5px] text-slate-500">
                    📁 {lastCompletedProject.projectDir}
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        openArtifactViewer(lastCompletedProject.mainFile)
                      }
                      className="flex items-center justify-center gap-1 rounded-lg bg-[#FFC62F] px-2 py-1.5 text-[10.5px] font-extrabold text-[#004D4A] shadow-xs transition hover:brightness-95"
                      title="Khởi động xem Demo trực tiếp"
                    >
                      <Rocket className="h-3.5 w-3.5" />
                      <span>Khởi động Demo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void openCompletedProjectFolder()}
                      className="flex items-center justify-center gap-1 rounded-lg bg-[#006B68] px-2 py-1.5 text-[10.5px] font-bold text-white shadow-xs transition hover:bg-[#005552]"
                      title="Mở thư mục chứa toàn bộ file dự án"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>Mở thư mục</span>
                    </button>
                  </div>
                  {lastCompletedProject.isWebDemo && lastCompletedProject.mainUrl && (
                    <a
                      href={lastCompletedProject.mainUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg border border-[#006B68]/40 bg-white px-2 py-1 text-[10px] font-bold text-[#006B68] transition hover:bg-[#E6F4F3]"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Mở Web Demo trên Tab toàn màn hình</span>
                    </a>
                  )}
                </div>
              )}

              {/* Quick Single-Agent Execution & Lock for Selected Robot */}
              {selectedAgent && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={workflow.isRunning}
                    onClick={() => runSingleAgent(selectedAgent.id)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#B8D8D5] bg-white px-2 py-1 text-[10.5px] font-bold text-[#006B68] transition hover:bg-[#E6F4F3] disabled:opacity-50"
                    title={`Chỉ chạy riêng ${selectedAgent.name} — giữ nguyên kết quả các bước khác`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span className="truncate">
                      Chạy riêng {selectedAgent.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAgentLock(selectedAgent.id)}
                    className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition ${
                      selectedAgent.locked
                        ? 'border-amber-400 bg-amber-100 text-amber-800 hover:bg-amber-200'
                        : 'border-[#CCE3E1] bg-white text-slate-600 hover:border-[#006B68] hover:text-[#006B68]'
                    }`}
                    title="Khóa/Mở khóa Robot này để giữ nguyên kết quả (0 token khi chạy lại)"
                  >
                    {selectedAgent.locked ? (
                      <>
                        <Lock className="h-3 w-3" />
                        <span>Đã khóa</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3 w-3" />
                        <span>Khóa</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
            </div>
          )}

          {/* Draggable Horizontal Splitter for Live Activity Log (desktop only) */}
          {mobileSection === 'all' && (
            <ResizeHandle
              direction="vertical"
              onDrag={(dy) =>
                setLogHeight((h) => Math.max(95, Math.min(420, h - dy)))
              }
              onReset={() => setLogHeight(175)}
              title="Kéo lên/xuống để chỉnh chiều cao Nhật ký hoạt động (nhấp đúp để đặt lại)"
            />
          )}

          {/* 4. Live Activity Log Panel */}
          {!isMobileControlOnly && (
          <section
            style={isMobileLogOnly ? undefined : { height: `${logHeight}px` }}
            className={
              isMobileLogOnly
                ? 'flex flex-1 min-h-0 flex-col bg-[#F2F8F7]'
                : 'flex shrink-0 flex-col bg-[#F2F8F7]'
            }
          >
            <div className="flex items-center justify-between gap-1 border-b border-[#D7E9E7] bg-white px-2.5 py-1.5">
              <div className="flex items-center gap-1 min-w-0 text-[11px] font-bold text-[#006B68]">
                <Terminal className="h-3.5 w-3.5 shrink-0 text-[#006B68]" />
                <span className="truncate">Log</span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleAutoSaveLogs}
                  className={`flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold transition ${
                    autoSaveLogs
                      ? 'border-[#006B68] bg-[#E6F4F3] text-[#005B58]'
                      : 'border-slate-300 bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                  title={
                    autoSaveLogs
                      ? 'Tự động lưu log vào logs/ & logs/agents/: ĐANG BẬT'
                      : 'Tự động lưu log vào logs/: ĐANG TẮT'
                  }
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      autoSaveLogs ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  <span>Auto:{autoSaveLogs ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  disabled={isSavingLog}
                  onClick={() => void exportLogsToFolder()}
                  className="flex items-center gap-1 rounded-md bg-[#006B68] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#005552] disabled:opacity-60"
                  title="Lưu toàn bộ log phiên hiện tại vào thư mục logs/"
                >
                  <Save className="h-3 w-3" />
                  <span>{isSavingLog ? '...' : 'Lưu'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void openLogsFolder()}
                  className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[10px] font-bold text-[#006B68] transition hover:bg-[#E6F4F3]"
                  title="Mở thư mục logs/ trên Windows Explorer"
                >
                  <FolderOpen className="h-3 w-3" />
                  <span>Mở</span>
                </button>

                <button
                  type="button"
                  onClick={clearLogs}
                  className="rounded p-1 text-slate-400 transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
                  title="Xóa nhật ký hiển thị"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Golden Quick-Open Artifacts Strip inside Log Panel */}
            {Object.keys(generatedArtifacts).length > 0 && (
              <div className="flex flex-wrap items-center gap-1 border-b border-amber-300 bg-amber-50/90 px-2.5 py-1.5">
                <span className="text-[9.5px] font-extrabold uppercase tracking-wide text-amber-900">
                  ✨ Mở kết quả:
                </span>
                {Object.values(generatedArtifacts).map((art) => (
                  <button
                    key={art.fileName}
                    type="button"
                    onClick={() => openArtifactViewer(art.fileName)}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400 bg-[#FFC62F] px-2 py-0.5 font-mono text-[9.5px] font-extrabold text-[#004D4A] shadow-xs transition hover:brightness-95"
                    title={`Nhấp để Xem / Sửa / Chạy thử ${art.fileName}`}
                  >
                    <span>{art.fileName}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-2.5 font-mono text-[10.5px] leading-relaxed space-y-1.5">
              {logs.map((entry) => {
                const hasArtifactContent =
                  entry.artifact && Boolean(generatedArtifacts[entry.artifact]);
                return (
                  <div key={entry.id} className="flex items-start gap-1.5 break-words">
                    <span className="shrink-0 text-slate-400">[{entry.timestamp}]</span>
                    <span
                      className={
                        entry.level === 'start'
                          ? 'text-[#006B68] font-semibold'
                          : entry.level === 'success'
                          ? 'text-emerald-700 font-medium'
                          : entry.level === 'artifact'
                          ? 'text-amber-800 font-medium'
                          : entry.level === 'warn'
                          ? 'text-rose-600 font-medium'
                          : 'text-[#264645]'
                      }
                    >
                      {entry.message}
                      {entry.artifact && (
                        <button
                          type="button"
                          disabled={!hasArtifactContent}
                          onClick={() =>
                            entry.artifact && openArtifactViewer(entry.artifact)
                          }
                          className={`ml-1.5 inline-flex items-center gap-1 rounded-md border border-amber-400 bg-[#FFC62F] px-1.5 py-0.5 font-extrabold text-[#004D4A] shadow-xs transition ${
                            hasArtifactContent
                              ? 'cursor-pointer hover:brightness-95'
                              : 'cursor-default opacity-60'
                          }`}
                          title="Nhấp để Xem / Sửa / Chạy thử HTML / Tải tệp"
                        >
                          <span>📄 {entry.artifact}</span>
                        </button>
                      )}
                      {entry.logFilePath && (
                        <button
                          type="button"
                          onClick={() =>
                            entry.logFilePath && void openLogFile(entry.logFilePath)
                          }
                          className="ml-1.5 inline-flex items-center gap-1 rounded border border-[#006B68]/40 bg-white px-1.5 py-0.2 font-bold text-[#006B68] underline decoration-[#006B68]/50 transition hover:bg-[#006B68] hover:text-white"
                          title="Nhấp để mở trực tiếp file log này"
                        >
                          <span>{entry.logFilePath}</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </button>
                      )}
                    </span>
                  </div>
                );
              })}
              <div ref={logEndRef} />
            </div>
          </section>
          )}
        </>
      )}
    </aside>
  );
};
