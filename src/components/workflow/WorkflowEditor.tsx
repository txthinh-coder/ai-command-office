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
import { GitBranch, Sparkles } from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { AgentFlowNode, AgentNode } from './AgentNode';

const nodeTypes = {
  agentNode: AgentNode,
};

export const WorkflowEditor: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const workflow = useOfficeStore((s) => s.workflow);
  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const setAgentNote = useOfficeStore((s) => s.setAgentNote);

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
            6 Nhiệm vụ • Có ghi chú diễn giải
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[11px]">
          {workflow.isRunning ? (
            <span className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
              <Sparkles className="h-3 w-3 animate-pulse text-amber-500" />
              Đang thực thi bước {Math.max(1, workflow.activeStepIndex + 1)}/6
            </span>
          ) : completedCount === 6 ? (
            <span className="rounded-full border border-[#9CD0CB] bg-[#E6F4F3] px-2.5 py-0.5 font-semibold text-[#006B68]">
              Hoàn tất 6/6 bước
            </span>
          ) : (
            <span className="text-slate-500 font-medium">
              Nhấp mục Ghi chú trên từng ô để sửa diễn giải
            </span>
          )}
        </div>
      </div>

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
    </div>
  );
};
