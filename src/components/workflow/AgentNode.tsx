import React, { useState } from 'react';
import { Handle, Node, NodeProps, Position } from '@xyflow/react';
import {
  Check,
  CheckCircle2,
  Cpu,
  FileCode2,
  Loader2,
  NotebookPen,
  Pencil,
} from 'lucide-react';
import { AgentState } from '../../types/office';
import { useOfficeStore } from '../../store/useOfficeStore';

export interface AgentNodeData extends Record<string, unknown> {
  agent: AgentState;
  isSelected: boolean;
  isCompleted: boolean;
  onSelect: () => void;
  onChangeNote: (note: string) => void;
}

export type AgentFlowNode = Node<AgentNodeData, 'agentNode'>;

export const AgentNode: React.FC<NodeProps<AgentFlowNode>> = ({ data }) => {
  const { agent, isSelected, isCompleted, onSelect, onChangeNote } = data;
  const openArtifactViewer = useOfficeStore((s) => s.openArtifactViewer);
  const isWorking = agent.status === 'working';
  const [isEditingNote, setIsEditingNote] = useState(false);

  return (
    <div
      onClick={onSelect}
      className={`group relative w-[248px] cursor-pointer rounded-xl border bg-white p-3 shadow-sm transition-all duration-200 ${
        isWorking
          ? 'border-amber-500 ring-2 ring-amber-400/40 shadow-[0_6px_22px_rgba(245,158,11,0.22)]'
          : isCompleted
          ? 'border-[#006B68] ring-1 ring-[#006B68]/20'
          : isSelected
          ? 'border-[#006B68] ring-2 ring-[#006B68]/25'
          : 'border-[#CCE3E1] hover:border-[#006B68]/70 hover:shadow-md'
      }`}
    >
      {/* Top BIDV Accent Bar */}
      <div
        className="absolute inset-x-3 top-0 h-1 rounded-b-full"
        style={{ backgroundColor: isWorking ? '#F59E0B' : '#006B68' }}
      />

      {/* Incoming Handle */}
      {agent.stepOrder > 1 && (
        <Handle
          type="target"
          position={Position.Left}
          className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#006B68]"
        />
      )}

      {/* Header Row */}
      <div className="mt-0.5 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[11px] font-bold text-white shadow-sm"
            style={{ backgroundColor: isWorking ? '#F59E0B' : '#006B68' }}
          >
            {agent.stepOrder}
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-bold text-[#0F2F2E]">
              {agent.name}
            </div>
            <div className="truncate text-[10px] text-slate-500">
              {agent.role}
            </div>
          </div>
        </div>

        {/* Status Indicator */}
        {isWorking ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-500" />
        ) : isCompleted ? (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#006B68]" />
        ) : (
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#00A39B]" />
        )}
      </div>

      {/* Model Chip */}
      <div className="mt-2 flex items-center gap-1.5 rounded-md border border-[#DCEEEB] bg-[#F2F9F8] px-2 py-1 text-[10px] text-[#00524F]">
        <Cpu className="h-3 w-3 shrink-0 text-[#006B68]" />
        <span className="truncate font-mono font-medium">{agent.model}</span>
      </div>

      {/* Vietnamese Explanatory Note Box (Editable Inline) */}
      <div
        className="nodrag nopan mt-2 rounded-lg border border-[#D8ECEA] bg-[#FAFDFD] p-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wide text-[#006B68]">
            <NotebookPen className="h-3 w-3" />
            Ghi chú nhiệm vụ
          </span>
          <button
            type="button"
            onClick={() => setIsEditingNote((v) => !v)}
            className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[9.5px] font-semibold text-[#006B68] transition hover:bg-[#E6F4F3]"
            title={isEditingNote ? 'Lưu ghi chú' : 'Chỉnh sửa ghi chú'}
          >
            {isEditingNote ? (
              <>
                <Check className="h-2.5 w-2.5" />
                <span>Xong</span>
              </>
            ) : (
              <>
                <Pencil className="h-2.5 w-2.5" />
                <span>Sửa</span>
              </>
            )}
          </button>
        </div>

        {isEditingNote ? (
          <textarea
            rows={2}
            value={agent.note}
            onChange={(e) => onChangeNote(e.target.value)}
            onBlur={() => setIsEditingNote(false)}
            autoFocus
            placeholder="Nhập diễn giải nhiệm vụ bằng tiếng Việt..."
            className="w-full resize-none rounded border border-[#006B68]/50 bg-white px-1.5 py-1 text-[10.5px] leading-snug text-[#0F2F2E] outline-none focus:border-[#006B68]"
          />
        ) : (
          <p
            onClick={() => setIsEditingNote(true)}
            className="line-clamp-3 cursor-text text-[10.5px] leading-snug text-slate-600 hover:text-[#0F2F2E]"
            title="Nhấp để sửa ghi chú tiếng Việt"
          >
            {agent.note || 'Nhấp để thêm ghi chú diễn giải nhiệm vụ...'}
          </p>
        )}
      </div>

      {/* Status / Output Footer */}
      <div className="mt-2 flex items-center justify-between text-[10px]">
        <span
          className={`font-semibold ${
            isWorking
              ? 'text-amber-600'
              : isCompleted
              ? 'text-[#006B68]'
              : 'text-slate-500'
          }`}
        >
          {isWorking ? 'Đang xử lý...' : isCompleted ? 'Hoàn thành' : 'Chờ tác vụ'}
        </span>
        {agent.lastArtifact ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openArtifactViewer(agent.lastArtifact!);
            }}
            className="nodrag flex items-center gap-1 rounded border border-[#9CD0CB] bg-[#E6F4F3] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#006B68] transition hover:bg-[#006B68] hover:text-white"
            title="Nhấp để xem & tải nội dung tệp"
          >
            <FileCode2 className="h-2.5 w-2.5" />
            {agent.lastArtifact}
          </button>
        ) : (
          <span className="font-mono text-[9.5px] text-slate-400">
            {agent.outputFile}
          </span>
        )}
      </div>

      {/* Outgoing Handle */}
      {agent.stepOrder < 6 && (
        <Handle
          type="source"
          position={Position.Right}
          className="!h-2.5 !w-2.5 !border-2 !border-white !bg-[#006B68]"
        />
      )}
    </div>
  );
};
