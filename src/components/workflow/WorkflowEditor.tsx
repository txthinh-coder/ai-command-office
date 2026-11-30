import React, { useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Edge,
  MarkerType,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowDown,
  CheckCircle2,
  ClipboardList,
  Cpu,
  ExternalLink,
  FastForward,
  FileCode2,
  Film,
  FolderOpen,
  GitBranch,
  Image as ImageIcon,
  LayoutList,
  Lock,
  Play,
  Rocket,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { AI_MODELS, AIModel } from '../../types/office';
import { extractRunnableHtml } from '../../utils/attachments';
import { AgentFlowNode, AgentNode } from './AgentNode';

const nodeTypes = {
  agentNode: AgentNode,
};

export const WorkflowEditor: React.FC = () => {
  const uiLayoutMode = useOfficeStore((s) => s.uiLayoutMode);
  const agents = useOfficeStore((s) => s.agents);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const workflow = useOfficeStore((s) => s.workflow);
  const generatedArtifacts = useOfficeStore((s) => s.generatedArtifacts);
  const lastCompletedProject = useOfficeStore((s) => s.lastCompletedProject);
  const teamNote = useOfficeStore((s) => s.teamNote);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setAgentNote = useOfficeStore((s) => s.setAgentNote);
  const setAgentModel = useOfficeStore((s) => s.setAgentModel);
  const updateAgentProfile = useOfficeStore((s) => s.updateAgentProfile);
  const toggleAgentLock = useOfficeStore((s) => s.toggleAgentLock);
  const runSingleAgent = useOfficeStore((s) => s.runSingleAgent);
  const runWorkflowFromStep = useOfficeStore((s) => s.runWorkflowFromStep);
  const setTeamNote = useOfficeStore((s) => s.setTeamNote);
  const openArtifactViewer = useOfficeStore((s) => s.openArtifactViewer);
  const openCompletedProjectFolder = useOfficeStore(
    (s) => s.openCompletedProjectFolder
  );
  const openCompletedProjectDemoOs = useOfficeStore(
    (s) => s.openCompletedProjectDemoOs
  );
  const dismissCompletedBanner = useOfficeStore(
    (s) => s.dismissCompletedBanner
  );

  const isMobile = uiLayoutMode === 'mobile';
  const [mobileCanvasMode, setMobileCanvasMode] = useState(false);
  const showCardList = isMobile && !mobileCanvasMode;

  const artifactList = useMemo(
    () => Object.values(generatedArtifacts),
    [generatedArtifacts]
  );

  const orderedAgents = useMemo(
    () => [...agents].sort((a, b) => a.stepOrder - b.stepOrder),
    [agents]
  );

  const nodes: AgentFlowNode[] = useMemo(
    () =>
      orderedAgents.map((agent, index) => ({
        id: agent.id,
        type: 'agentNode',
        position: { x: 24 + index * 295, y: index % 2 === 0 ? 28 : 82 },
        draggable: true,
        data: {
          agent,
          totalSteps: orderedAgents.length,
          isSelected: agent.id === selectedAgentId,
          isCompleted: workflow.completedAgents.includes(agent.id),
          onSelect: () => selectAgent(agent.id),
          onChangeNote: (note: string) => setAgentNote(agent.id, note),
        },
      })),
    [orderedAgents, selectedAgentId, workflow.completedAgents, selectAgent, setAgentNote]
  );

  const edges: Edge[] = useMemo(() => {
    const result: Edge[] = [];
    for (let i = 0; i < orderedAgents.length - 1; i += 1) {
      const source = orderedAgents[i];
      const target = orderedAgents[i + 1];
      const id = `edge-${source.id}-${target.id}`;
      const isSourceDone = workflow.completedAgents.includes(source.id);
      const isTargetWorking = target.status === 'working';
      const isActiveEdge = workflow.activeEdgeId === id || isTargetWorking;

      result.push({
        id,
        source: source.id,
        target: target.id,
        type: 'smoothstep',
        animated: isActiveEdge,
        style: {
          stroke: isActiveEdge
            ? '#F59E0B'
            : isSourceDone
            ? '#006B68'
            : '#94B8B5',
          strokeWidth: isActiveEdge ? 3 : isSourceDone ? 2.4 : 1.8,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 16,
          height: 16,
          color: isActiveEdge
            ? '#F59E0B'
            : isSourceDone
            ? '#006B68'
            : '#7FA9A6',
        },
      });
    }
    return result;
  }, [orderedAgents, workflow.completedAgents, workflow.activeEdgeId]);

  const completedCount = workflow.completedAgents.length;

  return (
    <div className="relative flex h-full w-full flex-col bg-[#F7FBFB]">
      {/* Compact White & BIDV Emerald DAG Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D2E6E4] bg-white px-3 py-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <GitBranch className="h-4 w-4 shrink-0 text-[#006B68]" />
          <span className="truncate text-xs font-bold tracking-wide text-[#0F2F2E]">
            {isMobile
              ? `Quy trình (${orderedAgents.length} bước)`
              : 'Trình hiệu chỉnh quy trình (DAG Workflow Pipeline)'}
          </span>
          <span className="hidden sm:inline-block rounded-full border border-[#B8D8D5] bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-semibold text-[#006B68]">
            {orderedAgents.length} Nhiệm vụ • Có ghi chú diễn giải
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] shrink-0">
          {isMobile && (
            <div className="flex items-center rounded-lg border border-[#B8D8D5] bg-[#F2F9F8] p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setMobileCanvasMode(false)}
                className={`flex items-center gap-1 rounded-md px-2 py-0.5 font-bold transition ${
                  !mobileCanvasMode
                    ? 'bg-[#006B68] text-white'
                    : 'text-[#005B58]'
                }`}
              >
                <LayoutList className="h-3 w-3" />
                <span>Thẻ dọc</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileCanvasMode(true)}
                className={`flex items-center gap-1 rounded-md px-2 py-0.5 font-bold transition ${
                  mobileCanvasMode
                    ? 'bg-[#006B68] text-white'
                    : 'text-[#005B58]'
                }`}
              >
                <GitBranch className="h-3 w-3" />
                <span>Sơ đồ</span>
              </button>
            </div>
          )}

          {workflow.isRunning ? (
            <span className="flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
              <Sparkles className="h-3 w-3 animate-pulse text-amber-500" />
              Bước {Math.max(1, workflow.activeStepIndex + 1)}/{orderedAgents.length}
            </span>
          ) : completedCount === orderedAgents.length && orderedAgents.length > 0 ? (
            <span className="rounded-full border border-[#9CD0CB] bg-[#E6F4F3] px-2 py-0.5 font-semibold text-[#006B68]">
              Xong {orderedAgents.length}/{orderedAgents.length}
            </span>
          ) : !isMobile ? (
            <span className="text-slate-500 font-medium">
              Nhấp mục Ghi chú trên từng ô để sửa diễn giải
            </span>
          ) : null}
        </div>
      </div>

      {/* 🎉 FINISH / SUCCESS Project Completion Action Banner */}
      {lastCompletedProject && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-emerald-500 bg-gradient-to-r from-[#005B58] via-[#006B68] to-[#007B77] px-3.5 py-2 text-white shadow-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFC62F] text-[#004D4A] shadow-sm">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="rounded bg-[#FFC62F] px-1.5 py-0.2 text-[9.5px] font-black uppercase tracking-wider text-[#004D4A]">
                  FINISH • SUCCESS
                </span>
                <span className="truncate text-xs font-bold">
                  Dự án đã xuất xong ({lastCompletedProject.savedFiles.length} tệp)
                </span>
                <span className="hidden xl:inline font-mono text-[10px] text-teal-100">
                  → {lastCompletedProject.projectDir}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => openArtifactViewer(lastCompletedProject.mainFile)}
              className="flex items-center gap-1.5 rounded-lg bg-[#FFC62F] px-3 py-1.5 text-[11px] font-extrabold text-[#004D4A] shadow-sm transition hover:brightness-95 active:scale-95"
              title={`Xem / Chạy thử ngay ${lastCompletedProject.mainFile}`}
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>
                {lastCompletedProject.isWebDemo
                  ? `Khởi động Demo (${lastCompletedProject.mainFile})`
                  : `Mở kết quả (${lastCompletedProject.mainFile})`}
              </span>
            </button>

            {lastCompletedProject.isWebDemo && lastCompletedProject.mainUrl && (
              <a
                href={lastCompletedProject.mainUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-lg border border-white/40 bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/25"
                title="Mở trang web/game ở Tab trình duyệt mới toàn màn hình"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Mở Tab mới</span>
              </a>
            )}

            {!lastCompletedProject.isWebDemo && (
              <button
                type="button"
                onClick={() => void openCompletedProjectDemoOs()}
                className="flex items-center gap-1 rounded-lg border border-white/40 bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/25"
                title="Mở tệp chính bằng ứng dụng mặc định trên Windows"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Mở file</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void openCompletedProjectFolder()}
              className="flex items-center gap-1 rounded-lg border border-[#FFC62F]/70 bg-[#004D4A] px-2.5 py-1.5 text-[11px] font-bold text-[#FFC62F] transition hover:bg-[#003E3C]"
              title={`Mở thư mục ${lastCompletedProject.projectDir} trên Windows Explorer`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Mở thư mục dự án</span>
            </button>

            <button
              type="button"
              onClick={dismissCompletedBanner}
              className="rounded p-1 text-teal-100 transition hover:bg-white/15 hover:text-white"
              title="Ẩn thanh thông báo hoàn tất"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Highlighted Golden Quick-Open Bar for Generated Artifacts */}
      {artifactList.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-amber-300 bg-gradient-to-r from-amber-50 via-[#FFF8DC] to-amber-50 px-3.5 py-1.5">
          <span className="flex items-center gap-1 text-[10.5px] font-extrabold text-amber-900">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Kết quả đã tạo ({artifactList.length} tệp — nhấp để Xem / Sửa / Chạy thử):</span>
          </span>
          {artifactList.map((art) => {
            const isHtml = Boolean(extractRunnableHtml(art.fileName, art.content));
            const isImg = Boolean(art.imageDataUrl);
            const isVid = Boolean(art.videoUrl);
            return (
              <button
                key={art.fileName}
                type="button"
                onClick={() => openArtifactViewer(art.fileName)}
                className="flex items-center gap-1 rounded-full border border-amber-400 bg-[#FFC62F] px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-[#004D4A] shadow-sm transition hover:brightness-95 active:scale-95"
                title={`Mở ${art.fileName} (tạo bởi ${art.agentName})`}
              >
                {isVid ? (
                  <Film className="h-3 w-3 shrink-0" />
                ) : isImg ? (
                  <ImageIcon className="h-3 w-3 shrink-0" />
                ) : isHtml ? (
                  <Play className="h-3 w-3 shrink-0 fill-current" />
                ) : (
                  <FileCode2 className="h-3 w-3 shrink-0" />
                )}
                <span>{art.fileName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Mobile Vertical Stepper Cards OR React Flow Canvas */}
      {showCardList ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
          {orderedAgents.map((agent, index) => {
            const isSelected = agent.id === selectedAgentId;
            const isWorking = agent.status === 'working';
            const isCompleted = workflow.completedAgents.includes(agent.id);
            const hasArt = Boolean(generatedArtifacts[agent.outputFile]);
            return (
              <React.Fragment key={agent.id}>
                <div
                  onClick={() => selectAgent(agent.id)}
                  className={`rounded-2xl border-2 bg-white p-3 shadow-xs transition ${
                    isWorking
                      ? 'border-amber-400 ring-2 ring-amber-200'
                      : isSelected
                      ? 'border-[#006B68]'
                      : isCompleted
                      ? 'border-emerald-300'
                      : 'border-[#CFE4E2]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#006B68] text-xs font-extrabold text-white">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-[#0F2F2E]">
                          {agent.name}
                        </div>
                        <div className="truncate text-[10.5px] text-slate-500">
                          {agent.role}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                        isWorking
                          ? 'animate-ping bg-amber-500'
                          : isCompleted
                          ? 'bg-emerald-500'
                          : 'bg-[#00A39B]'
                      }`}
                    />
                  </div>

                  {/* Model Picker */}
                  <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-[#DCEEEB] bg-[#F7FBFB] px-2 py-1">
                    <Cpu className="h-3.5 w-3.5 shrink-0 text-[#006B68]" />
                    <select
                      value={agent.model}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setAgentModel(agent.id, e.target.value as AIModel)
                      }
                      className="w-full bg-transparent text-[11px] font-semibold text-[#00524F] outline-none"
                    >
                      {AI_MODELS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={workflow.isRunning}
                      onClick={(e) => {
                        e.stopPropagation();
                        runSingleAgent(agent.id);
                      }}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#B8D8D5] bg-white py-1.5 text-[11px] font-bold text-[#005B58] hover:bg-[#E6F4F3] disabled:opacity-50"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      <span>Chạy riêng</span>
                    </button>
                    <button
                      type="button"
                      disabled={workflow.isRunning}
                      onClick={(e) => {
                        e.stopPropagation();
                        runWorkflowFromStep(index);
                      }}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#B8D8D5] bg-white py-1.5 text-[11px] font-bold text-[#005B58] hover:bg-[#E6F4F3] disabled:opacity-50"
                    >
                      <FastForward className="h-3 w-3" />
                      <span>Từ bước {index + 1}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleAgentLock(agent.id);
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 transition ${
                        agent.locked
                          ? 'border-amber-400 bg-amber-50 text-amber-700'
                          : 'border-[#B8D8D5] bg-white text-slate-500'
                      }`}
                      title={agent.locked ? 'Mở khóa node' : 'Khóa kết quả node'}
                    >
                      {agent.locked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Editable Note */}
                  <div className="mt-2 rounded-lg border border-[#DCEEEB] bg-[#F8FCFC] p-2">
                    <div className="mb-1 text-[10px] font-bold uppercase text-[#006B68]">
                      Ghi chú nhiệm vụ
                    </div>
                    <textarea
                      rows={2}
                      value={agent.note}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setAgentNote(agent.id, e.target.value)}
                      className="w-full resize-none bg-transparent text-[11.5px] leading-snug text-[#0F2F2E] outline-none"
                    />
                  </div>

                  {/* Footer: Status & Editable Output File */}
                  <div
                    className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="font-semibold text-slate-500">
                      {isWorking
                        ? '⚡ Đang xử lý...'
                        : isCompleted
                        ? '✅ Hoàn thành'
                        : 'Chờ tác vụ'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {hasArt && (
                        <button
                          type="button"
                          onClick={() => openArtifactViewer(agent.outputFile)}
                          className="rounded-md border border-amber-400 bg-[#FFC62F] px-2 py-0.5 font-mono font-extrabold text-[#004D4A]"
                        >
                          📄 Xem
                        </button>
                      )}
                      <input
                        type="text"
                        value={agent.outputFile}
                        onChange={(e) =>
                          updateAgentProfile(agent.id, {
                            outputFile: e.target.value,
                          })
                        }
                        title="Đổi tên / định dạng file kết quả (.mp4, .png, .html, .csv, .md...)"
                        className="w-32 rounded-md border border-[#CFE4E2] bg-[#F7FBFB] px-2 py-0.5 text-right font-mono text-[10.5px] text-[#00524F] outline-none focus:border-[#006B68] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                {index < orderedAgents.length - 1 && (
                  <div className="flex justify-center py-0.5 text-[#006B68]/60">
                    <ArrowDown className="h-4 w-4" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <div className="flex-1 w-full min-h-0">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            minZoom={0.4}
            maxZoom={1.6}
            nodesConnectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={18}
              size={1.25}
              color="#C7DFDD"
            />
            <Controls position="bottom-left" showInteractive={false} />
          </ReactFlow>
        </div>
      )}

      {/* Team Mission Note Bar Pinned Below DAG Pipeline */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-[#D2E6E4] bg-white px-3 py-2">
        <div className="flex shrink-0 items-center gap-1 rounded-md bg-[#E6F4F3] px-2 py-1 text-[10.5px] font-bold text-[#005B58]">
          <ClipboardList className="h-3.5 w-3.5 text-[#006B68]" />
          <span>{isMobile ? 'Team:' : 'Ghi chú nhiệm vụ Team:'}</span>
        </div>
        <input
          type="text"
          value={teamNote}
          onChange={(e) => setTeamNote(e.target.value)}
          placeholder="Nhập ghi chú nhiệm vụ chung của cả đội hình..."
          className="min-w-[140px] flex-1 rounded-lg border border-[#CCE3E1] bg-[#F8FCFC] px-2.5 py-1 text-xs font-medium text-[#0F2F2E] outline-none transition focus:border-[#006B68] focus:bg-white"
        />
      </div>
    </div>
  );
};
