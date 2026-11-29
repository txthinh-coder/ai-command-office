import React, { useState } from 'react';
import {
  Bot,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { AI_MODELS, AIModel } from '../../types/office';

export const AgentManagerTab: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const workflowRunning = useOfficeStore((s) => s.workflow.isRunning);

  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const updateAgentProfile = useOfficeStore((s) => s.updateAgentProfile);
  const setAgentModel = useOfficeStore((s) => s.setAgentModel);
  const addAgent = useOfficeStore((s) => s.addAgent);
  const removeAgent = useOfficeStore((s) => s.removeAgent);
  const resetDefaultAgents = useOfficeStore((s) => s.resetDefaultAgents);
  const openAgentLogFile = useOfficeStore((s) => s.openAgentLogFile);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newFile, setNewFile] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newModel, setNewModel] = useState<AIModel>('OpenRouter Free (Auto)');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addAgent({
      name: newName,
      role: newRole || 'Chuyên viên AI mở rộng',
      note: newNote || 'Thực hiện nhiệm vụ phân tích và báo cáo tự động.',
      model: newModel,
      outputFile: newFile,
    });
    setNewName('');
    setNewRole('');
    setNewFile('');
    setNewNote('');
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-3 space-y-3 min-h-0 bg-[#F7FBFB]">
      {/* Add New Robot AI Card */}
      <form
        onSubmit={handleAdd}
        className="rounded-xl border border-[#C5E0DD] bg-white p-2.5 shadow-sm space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#006B68]">
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm Nhân viên Robot AI ({agents.length}/12)</span>
          </span>
          <button
            type="button"
            disabled={workflowRunning}
            onClick={resetDefaultAgents}
            className="flex items-center gap-1 rounded-md border border-[#CCE3E1] bg-[#F4FAFA] px-2 py-0.5 text-[10px] font-semibold text-[#005B58] transition hover:bg-[#E6F4F3] disabled:opacity-50"
            title="Khôi phục danh sách 6 Robot AI mặc định"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            <span>Mặc định (6)</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Tên Robot (VD: DBA-Guard)"
            className="rounded-lg border border-[#BED9D6] bg-[#FAFDFD] px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] outline-none focus:border-[#006B68] focus:bg-white"
          />
          <input
            type="text"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            placeholder="Chức năng (VD: Quản trị CSDL)"
            className="rounded-lg border border-[#BED9D6] bg-[#FAFDFD] px-2 py-1 text-[11px] text-[#0F2F2E] outline-none focus:border-[#006B68] focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={newModel}
            onChange={(e) => setNewModel(e.target.value as AIModel)}
            className="rounded-lg border border-[#BED9D6] bg-white px-2 py-1 text-[10.5px] text-[#00524F] outline-none focus:border-[#006B68]"
          >
            {AI_MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newFile}
            onChange={(e) => setNewFile(e.target.value)}
            placeholder="File output (VD: db_check.md)"
            className="rounded-lg border border-[#BED9D6] bg-[#FAFDFD] px-2 py-1 font-mono text-[10.5px] text-[#0F2F2E] outline-none focus:border-[#006B68] focus:bg-white"
          />
        </div>

        <div className="flex gap-1.5">
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Mô tả nhiệm vụ tiếng Việt..."
            className="flex-1 rounded-lg border border-[#BED9D6] bg-[#FAFDFD] px-2 py-1 text-[11px] text-[#0F2F2E] outline-none focus:border-[#006B68] focus:bg-white"
          />
          <button
            type="submit"
            disabled={!newName.trim() || agents.length >= 12 || workflowRunning}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-[#006B68] px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-[#005653] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm</span>
          </button>
        </div>
      </form>

      {/* Editable Robot List */}
      <div className="space-y-2">
        <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
          Chỉnh sửa tên, chức năng &amp; mở log riêng từng Robot
        </div>

        {agents.map((agent) => {
          const isSelected = agent.id === selectedAgentId;
          return (
            <div
              key={agent.id}
              onClick={() => selectAgent(agent.id)}
              className={`rounded-xl border p-2.5 transition space-y-1.5 ${
                isSelected
                  ? 'border-[#006B68] bg-[#EBF7F6]'
                  : 'border-[#D4E7E5] bg-white hover:border-[#9AC6C2]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#006B68] text-[10px] font-bold text-[#FFC62F]">
                    {agent.stepOrder}
                  </span>
                  <Bot className="h-3.5 w-3.5 shrink-0 text-[#006B68]" />
                  <span className="truncate text-[11px] font-bold text-[#0F2F2E]">
                    {agent.name}
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void openAgentLogFile(agent.id);
                    }}
                    className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] transition hover:bg-[#006B68] hover:text-white"
                    title={`Mở file log riêng (task & chat) của ${agent.name} trong thư mục logs/agents/`}
                  >
                    <FileText className="h-3 w-3" />
                    <span>Log riêng</span>
                  </button>

                  <button
                    type="button"
                    disabled={agents.length <= 1 || workflowRunning}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeAgent(agent.id);
                    }}
                    className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    title="Xóa Robot AI này"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Editable Name & Role */}
              <div className="grid grid-cols-2 gap-1.5" onClick={(e) => e.stopPropagation()}>
                <div>
                  <label className="block text-[9.5px] font-semibold text-slate-500">
                    Tên Robot
                  </label>
                  <input
                    type="text"
                    value={agent.name}
                    onChange={(e) =>
                      updateAgentProfile(agent.id, { name: e.target.value })
                    }
                    className="w-full rounded-md border border-[#C6DFDC] bg-white px-2 py-1 text-[11px] font-bold text-[#0F2F2E] outline-none focus:border-[#006B68]"
                  />
                </div>
                <div>
                  <label className="block text-[9.5px] font-semibold text-slate-500">
                    Nhiệm vụ / Chức năng
                  </label>
                  <input
                    type="text"
                    value={agent.role}
                    onChange={(e) =>
                      updateAgentProfile(agent.id, { role: e.target.value })
                    }
                    className="w-full rounded-md border border-[#C6DFDC] bg-white px-2 py-1 text-[11px] text-[#0F2F2E] outline-none focus:border-[#006B68]"
                  />
                </div>
              </div>

              {/* Editable Model & Output File */}
              <div className="grid grid-cols-2 gap-1.5" onClick={(e) => e.stopPropagation()}>
                <select
                  value={agent.model}
                  onChange={(e) =>
                    setAgentModel(agent.id, e.target.value as AIModel)
                  }
                  className="rounded-md border border-[#C6DFDC] bg-white px-1.5 py-1 text-[10px] font-medium text-[#00524F] outline-none focus:border-[#006B68]"
                >
                  {AI_MODELS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={agent.outputFile}
                  onChange={(e) =>
                    updateAgentProfile(agent.id, { outputFile: e.target.value })
                  }
                  placeholder="Tên file output..."
                  className="rounded-md border border-[#C6DFDC] bg-white px-2 py-1 font-mono text-[10px] text-[#0F2F2E] outline-none focus:border-[#006B68]"
                />
              </div>

              {/* Editable Vietnamese Note */}
              <div onClick={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={agent.note}
                  onChange={(e) =>
                    updateAgentProfile(agent.id, { note: e.target.value })
                  }
                  placeholder="Ghi chú diễn giải nhiệm vụ tiếng Việt..."
                  className="w-full rounded-md border border-[#DCEEEB] bg-white px-2 py-1 text-[10.5px] text-slate-700 outline-none focus:border-[#006B68]"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
