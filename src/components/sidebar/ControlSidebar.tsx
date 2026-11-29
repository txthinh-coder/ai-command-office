import React, { useEffect, useRef, useState } from 'react';
import {
  Beer,
  Briefcase,
  FolderKanban,
  KeyRound,
  MessageSquareText,
  Monitor,
  Play,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  Terminal,
  Trash2,
  UsersRound,
} from 'lucide-react';
import { PROJECT_TEMPLATES, useOfficeStore } from '../../store/useOfficeStore';
import { AI_MODELS, AIModel, ZoneType } from '../../types/office';
import { ResizeHandle } from '../ResizeHandle';

const ZONE_TEXT: Record<ZoneType, string> = {
  desk: 'Bàn làm việc',
  meeting: 'Phòng họp',
  lounge: 'Phòng uống bia',
};

export const ControlSidebar: React.FC = () => {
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

  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setProject = useOfficeStore((s) => s.setProject);
  const setAgentModel = useOfficeStore((s) => s.setAgentModel);
  const setAgentNote = useOfficeStore((s) => s.setAgentNote);
  const moveAgentToZone = useOfficeStore((s) => s.moveAgentToZone);
  const setTaskInput = useOfficeStore((s) => s.setTaskInput);
  const startWorkflow = useOfficeStore((s) => s.startWorkflow);
  const stopWorkflow = useOfficeStore((s) => s.stopWorkflow);
  const clearLogs = useOfficeStore((s) => s.clearLogs);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const openArtifactViewer = useOfficeStore((s) => s.openArtifactViewer);
  const setChatPanelOpen = useOfficeStore((s) => s.setChatPanelOpen);
  const toggleAutoSaveLogs = useOfficeStore((s) => s.toggleAutoSaveLogs);
  const exportLogsToFolder = useOfficeStore((s) => s.exportLogsToFolder);

  // Draggable vertical height for Live Activity Log panel
  const [logHeight, setLogHeight] = useState(175);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const selectedAgent =
    agents.find((a) => a.id === selectedAgentId) ?? agents[0];

  return (
    <aside className="flex h-full w-full flex-col bg-white text-[#0F2F2E]">
      {/* Panel Title Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#CFE4E2] bg-[#F2F8F7] px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Bảng Điều Phối AI</span>
        </div>
        {!isChatPanelOpen && (
          <button
            type="button"
            onClick={() => setChatPanelOpen(true)}
            className="flex items-center gap-1 rounded-full border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] transition hover:bg-[#006B68] hover:text-white"
            title="Mở khung Chat Nhân viên song song bên phải"
          >
            <MessageSquareText className="h-3 w-3" />
            <span>Mở Chat</span>
          </button>
        )}
      </div>

      {/* Scrollable upper controls */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3 min-h-0">
        {/* 1. Project & AI Model Config */}
        <section className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-2.5 shadow-[0_1px_2px_rgba(0,107,104,0.04)]">
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#006B68]">
            <FolderKanban className="h-3.5 w-3.5" />
            <span>Dự án &amp; Cấu hình Model AI</span>
          </div>

          <select
            value={selectedProjectId}
            onChange={(e) => setProject(e.target.value)}
            aria-label="Chọn dự án mẫu"
            className="w-full rounded-lg border border-[#BED9D6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F2F2E] outline-none transition focus:border-[#006B68] focus:ring-2 focus:ring-[#006B68]/15"
          >
            {PROJECT_TEMPLATES.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.name}
              </option>
            ))}
          </select>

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

          {/* Quick-edit Vietnamese Note for Selected Agent */}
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
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#006B68]">
              Khung Giao Việc
            </span>
            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                executionMode === 'live'
                  ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-[#B8D8D5] bg-white text-[#006B68] hover:bg-[#E6F4F3]'
              }`}
              title="Đổi chế độ Demo / AI Thật hoặc cấu hình API Key"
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
            placeholder="Nhập yêu cầu cho đội ngũ Robot AI..."
            className="w-full resize-none rounded-lg border border-[#BED9D6] bg-white p-2 text-xs leading-snug text-[#0F2F2E] placeholder-slate-400 outline-none transition focus:border-[#006B68] focus:ring-2 focus:ring-[#006B68]/15"
          />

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
                  ? `Đang chạy bước ${Math.max(1, workflow.activeStepIndex + 1)}/6...`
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
        </section>
      </div>

      {/* Draggable Horizontal Splitter for Live Activity Log */}
      <ResizeHandle
        direction="vertical"
        onDrag={(dy) =>
          setLogHeight((h) => Math.max(95, Math.min(420, h - dy)))
        }
        onReset={() => setLogHeight(175)}
        title="Kéo lên/xuống để chỉnh chiều cao Nhật ký hoạt động (nhấp đúp để đặt lại)"
      />

      {/* 4. Live Activity Log Panel */}
      <section
        style={{ height: `${logHeight}px` }}
        className="flex shrink-0 flex-col bg-[#F2F8F7]"
      >
        <div className="flex items-center justify-between gap-1.5 border-b border-[#D7E9E7] bg-white px-2.5 py-1.5">
          <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-bold text-[#006B68]">
            <Terminal className="h-3.5 w-3.5 shrink-0 text-[#006B68]" />
            <span className="truncate">Nhật ký (Log)</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* ON/OFF Auto-save to logs/ toggle */}
            <button
              type="button"
              onClick={toggleAutoSaveLogs}
              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold transition ${
                autoSaveLogs
                  ? 'border-[#006B68] bg-[#E6F4F3] text-[#005B58]'
                  : 'border-slate-300 bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
              title={
                autoSaveLogs
                  ? 'Tự động lưu log vào thư mục logs/: ĐANG BẬT (nhấp để tắt)'
                  : 'Tự động lưu log vào thư mục logs/: ĐANG TẮT (nhấp để bật)'
              }
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  autoSaveLogs ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              <span>Auto: {autoSaveLogs ? 'ON' : 'OFF'}</span>
            </button>

            {/* Manual Save Log Snapshot to logs/ folder */}
            <button
              type="button"
              disabled={isSavingLog}
              onClick={() => void exportLogsToFolder()}
              className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-[#006B68] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm transition hover:bg-[#005552] disabled:opacity-60"
              title="Lưu toàn bộ log chat, giao việc và làm việc (có mốc thời gian) vào thư mục logs/"
            >
              <Save className="h-3 w-3" />
              <span>{isSavingLog ? 'Đang lưu...' : 'Lưu Log'}</span>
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
                      className={`ml-1.5 inline-block rounded border border-[#A5D3CE] bg-[#E6F4F3] px-1.5 py-0.2 font-bold text-[#005B58] transition ${
                        hasArtifactContent
                          ? 'cursor-pointer hover:bg-[#006B68] hover:text-white'
                          : 'cursor-default opacity-80'
                      }`}
                      title="Nhấp để xem nội dung tệp"
                    >
                      {entry.artifact}
                    </button>
                  )}
                </span>
              </div>
            );
          })}
          <div ref={logEndRef} />
        </div>
      </section>
    </aside>
  );
};
