import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Cpu,
  KeyRound,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { ZoneType } from '../../types/office';

const ZONE_BADGE: Record<ZoneType, string> = {
  desk: 'Tại bàn làm việc',
  meeting: 'Trong phòng họp',
  lounge: '🍺 Tại phòng bia',
};

const QUICK_PROMPTS = [
  'Tóm tắt nhiệm vụ chính của bạn giúp mình',
  'Kiểm tra nhanh rủi ro và đề xuất giải pháp',
  'Tệp kết quả bạn phụ trách gồm những gì?',
  'Mời bạn vào phòng họp trao đổi nhanh nhé',
];

export const AgentChatTab: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const chatMessages = useOfficeStore((s) => s.chatMessages);
  const chatLoadingAgentId = useOfficeStore((s) => s.chatLoadingAgentId);
  const executionMode = useOfficeStore((s) => s.executionMode);

  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const sendChatMessage = useOfficeStore((s) => s.sendChatMessage);
  const clearAgentChat = useOfficeStore((s) => s.clearAgentChat);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setChatPanelOpen = useOfficeStore((s) => s.setChatPanelOpen);

  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const activeAgent =
    agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const messages = chatMessages[activeAgent.id] ?? [];
  const isTyping = chatLoadingAgentId === activeAgent.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping, activeAgent.id]);

  const handleSend = (textToSend?: string) => {
    const content = (textToSend ?? draft).trim();
    if (!content || isTyping) return;
    if (!textToSend) setDraft('');
    void sendChatMessage(activeAgent.id, content);
  };

  return (
    <div className="flex h-full w-full flex-col min-h-0 bg-[#F7FBFB]">
      {/* Parallel Chat Panel Top Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#CFE4E2] bg-[#F2F8F7] px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
          <MessageSquareText className="h-3.5 w-3.5" />
          <span>Chat Nhân viên AI</span>
          <span className="rounded-full bg-[#006B68] px-1.5 py-0.2 text-[9.5px] font-bold text-[#FFC62F]">
            6 Robot
          </span>
        </div>
        <button
          type="button"
          onClick={() => setChatPanelOpen(false)}
          className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-[#006B68]"
          title="Thu gọn khung Chat (có thể mở lại trên Header)"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 1. Agent Channel Selector Chips */}
      <div className="border-b border-[#D4E7E5] bg-white p-2.5">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#006B68]">
            Chọn Chuyên viên AI để trò chuyện
          </span>
          <button
            type="button"
            onClick={() => setApiModalOpen(true)}
            className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold transition ${
              executionMode === 'live'
                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-[#B8D8D5] bg-[#F2F9F8] text-[#006B68] hover:bg-[#E6F4F3]'
            }`}
            title="Chuyển chế độ Demo / AI Thật"
          >
            {executionMode === 'live' ? (
              <>
                <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                <span>AI Thật</span>
              </>
            ) : (
              <>
                <KeyRound className="h-2.5 w-2.5" />
                <span>Demo</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {agents.map((agent) => {
            const active = agent.id === activeAgent.id;
            const isWorking = agent.status === 'working';
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => selectAgent(agent.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left transition ${
                  active
                    ? 'border-[#006B68] bg-[#006B68] text-white shadow-sm'
                    : 'border-[#DCEEEB] bg-[#F7FBFB] text-[#0F2F2E] hover:border-[#006B68]/60 hover:bg-[#E6F4F3]'
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isWorking
                      ? 'animate-pulse bg-amber-400'
                      : active
                      ? 'bg-[#FFC62F]'
                      : 'bg-[#00A39B]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-bold leading-tight">
                    {agent.name}
                  </div>
                  <div
                    className={`truncate text-[9.5px] ${
                      active ? 'text-teal-100' : 'text-slate-500'
                    }`}
                  >
                    {agent.role}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Agent Context Strip */}
        <div className="mt-2 flex items-center justify-between rounded-lg border border-[#DCEEEB] bg-[#F2F9F8] px-2.5 py-1.5 text-[10.5px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <Cpu className="h-3.5 w-3.5 shrink-0 text-[#006B68]" />
            <span className="truncate font-mono font-semibold text-[#00524F]">
              {activeAgent.model}
            </span>
            <span className="text-slate-400">•</span>
            <span className="truncate text-slate-600">
              {ZONE_BADGE[activeAgent.zone]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => clearAgentChat(activeAgent.id)}
            className="shrink-0 rounded p-1 text-slate-400 transition hover:bg-white hover:text-[#006B68]"
            title="Làm mới hội thoại này"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* 2. Chat Messages Thread */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-0">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3 py-2 text-xs leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
                  isUser
                    ? 'rounded-br-sm bg-[#006B68] text-white'
                    : 'rounded-bl-sm border border-[#D2E6E4] bg-white text-[#0F2F2E]'
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-[#006B68]">
                    <Bot className="h-3 w-3 shrink-0" />
                    <span>{activeAgent.name}</span>
                    {msg.model && (
                      <span className="rounded bg-[#E6F4F3] px-1.5 py-0.2 font-mono text-[9px] font-medium text-[#005B58]">
                        {msg.model}
                      </span>
                    )}
                  </div>
                )}
                <div>{msg.content}</div>
              </div>
              <span className="mt-0.5 px-1 text-[9.5px] text-slate-400">
                {msg.timestamp}
              </span>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-2 rounded-xl border border-[#D2E6E4] bg-white px-3 py-2 text-xs text-[#006B68] w-fit shadow-sm">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span className="font-medium">
              {activeAgent.name} đang soạn phản hồi...
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* 3. Quick Prompt Chips + Input Box */}
      <div className="border-t border-[#D2E6E4] bg-white p-2.5">
        <div className="mb-2 flex flex-wrap gap-1">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isTyping}
              onClick={() => handleSend(q)}
              className="rounded-full border border-[#CCE3E1] bg-[#F4FAFA] px-2 py-0.5 text-[10px] font-medium text-[#005B58] transition hover:border-[#006B68] hover:bg-[#E6F4F3] disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="flex items-end gap-1.5">
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={`Nhắn tin cho ${activeAgent.name}... (Enter để gửi)`}
            className="flex-1 resize-none rounded-xl border border-[#BED9D6] bg-[#F8FCFC] px-2.5 py-2 text-xs leading-snug text-[#0F2F2E] placeholder-slate-400 outline-none transition focus:border-[#006B68] focus:bg-white focus:ring-2 focus:ring-[#006B68]/15"
          />
          <button
            type="button"
            disabled={!draft.trim() || isTyping}
            onClick={() => handleSend()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#006B68] text-white shadow-sm transition hover:bg-[#005653] disabled:cursor-not-allowed disabled:bg-[#BBD8D5]"
            title="Gửi tin nhắn"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
