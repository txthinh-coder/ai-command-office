import React, { useMemo } from 'react';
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
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileCode2,
  FolderOpen,
  GitBranch,
  Image as ImageIcon,
  Play,
  Rocket,
  Sparkles,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { extractRunnableHtml } from '../../utils/attachments';
import { AgentFlowNode, AgentNode } from './AgentNode';

const nodeTypes = {
  agentNode: AgentNode,
};

export const WorkflowEditor: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const workflow = useOfficeStore((s) => s.workflow);
  const generatedArtifacts = useOfficeStore((s) => s.generatedArtifacts);
  const lastCompletedProject = useOfficeStore((s) => s.lastCompletedProject);
  const teamNote = useOfficeStore((s) => s.teamNote);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setAgentNote = useOfficeStore((s) => s.setAgentNote);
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
      <div className="flex items-center justify-between border-b border-[#D2E6E4] bg-white px-3.5 py-2">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-[#006B68]" />
          <span className="text-xs font-bold tracking-wide text-[#0F2F2E]">
            Trình hiệu chỉnh quy trình (DAG Workflow Pipeline)
          </span>
          <span className="hidden sm:inline-block rounded-full border border-[#B8D8D5] bg-[#E6F4F3] px-2 py-0.5 text-[10px] font-semibold text-[#006B68]">
            {orderedAgents.length} Nhiệm vụ • Có ghi chú diễn giải
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[11px]">
          {workflow.isRunning ? (
            <span className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
              <Sparkles className="h-3 w-3 animate-pulse text-amber-500" />
              Đang thực thi bước {Math.max(1, workflow.activeStepIndex + 1)}/
              {orderedAgents.length}
            </span>
          ) : completedCount === orderedAgents.length && orderedAgents.length > 0 ? (
            <span className="rounded-full border border-[#9CD0CB] bg-[#E6F4F3] px-2.5 py-0.5 font-semibold text-[#006B68]">
              Hoàn tất {orderedAgents.length}/{orderedAgents.length} bước
            </span>
          ) : (
            <span className="text-slate-500 font-medium">
              Nhấp mục Ghi chú trên từng ô để sửa diễn giải
            </span>
          )}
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
            return (
              <button
                key={art.fileName}
                type="button"
                onClick={() => openArtifactViewer(art.fileName)}
                className="flex items-center gap-1 rounded-full border border-amber-400 bg-[#FFC62F] px-2.5 py-0.5 font-mono text-[10.5px] font-extrabold text-[#004D4A] shadow-sm transition hover:brightness-95 active:scale-95"
                title={`Mở ${art.fileName} (tạo bởi ${art.agentName})`}
              >
                {isImg ? (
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

      {/* React Flow Canvas */}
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

      {/* Team Mission Note Bar Pinned Below DAG Pipeline */}
      <div className="flex shrink-0 items-center gap-2 border-t border-[#D2E6E4] bg-white px-3.5 py-2">
        <div className="flex shrink-0 items-center gap-1.5 rounded-md bg-[#E6F4F3] px-2 py-1 text-[10.5px] font-bold text-[#005B58]">
          <ClipboardList className="h-3.5 w-3.5 text-[#006B68]" />
          <span>Ghi chú nhiệm vụ Team:</span>
        </div>
        <input
          type="text"
          value={teamNote}
          onChange={(e) => setTeamNote(e.target.value)}
          placeholder="Nhập ghi chú nhiệm vụ chung của cả đội hình (VD: phạm vi chi nhánh, SLA, tiêu chuẩn bảo mật)..."
          className="flex-1 rounded-lg border border-[#CCE3E1] bg-[#F8FCFC] px-2.5 py-1 text-xs font-medium text-[#0F2F2E] outline-none transition focus:border-[#006B68] focus:bg-white"
        />
      </div>
    </div>
  );
};
