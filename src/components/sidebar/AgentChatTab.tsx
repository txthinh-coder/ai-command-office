import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Cpu,
  Download,
  FileText,
  KeyRound,
  Loader2,
  MessageSquareText,
  Paperclip,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { AttachmentItem, ZoneType } from '../../types/office';
import { formatFileSize, readFilesToAttachments } from '../../utils/attachments';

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

interface AgentChatTabProps {
  mobileMode?: boolean;
}

export const AgentChatTab: React.FC<AgentChatTabProps> = ({
  mobileMode = false,
}) => {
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
  const openAgentLogFile = useOfficeStore((s) => s.openAgentLogFile);

  const [draft, setDraft] = useState('');
  const [pendingFiles, setPendingFiles] = useState<AttachmentItem[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeAgent =
    agents.find((a) => a.id === selectedAgentId) ?? agents[0];
  const messages = chatMessages[activeAgent.id] ?? [];
  const isTyping = chatLoadingAgentId === activeAgent.id;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isTyping, activeAgent.id]);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setAttachError(null);
    const { items, errors } = await readFilesToAttachments(e.target.files);
    if (items.length > 0) {
      setPendingFiles((prev) => [...prev, ...items].slice(0, 5));
    }
    if (errors.length > 0) setAttachError(errors.join(' '));
    e.target.value = '';
  };

  const handleSend = (textToSend?: string) => {
    const content = (textToSend ?? draft).trim();
    const filesToSend = textToSend ? [] : pendingFiles;
    if ((!content && filesToSend.length === 0) || isTyping) return;
    if (!textToSend) {
      setDraft('');
      setPendingFiles([]);
      setAttachError(null);
    }
    void sendChatMessage(activeAgent.id, content, filesToSend);
  };

  return (
    <div className="flex h-full w-full flex-col min-h-0 bg-[#F7FBFB]">
      {/* Parallel Chat Panel Top Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#CFE4E2] bg-[#F2F8F7] px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
          <MessageSquareText className="h-3.5 w-3.5" />
          <span>Chat Nhân viên AI</span>
          <span className="rounded-full bg-[#006B68] px-1.5 py-0.2 text-[9.5px] font-bold text-[#FFC62F]">
            {agents.length} Robot
          </span>
        </div>
        {!mobileMode && (
          <button
            type="button"
            onClick={() => setChatPanelOpen(false)}
            className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-[#006B68]"
            title="Thu gọn khung Chat (có thể mở lại trên Header)"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 1. Agent Channel Selector Chips */}
      <div className={`border-b border-[#D4E7E5] bg-white ${mobileMode ? 'px-2.5 py-2' : 'p-2.5'}`}>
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

        <div
          className={
            mobileMode
              ? 'flex items-center gap-1.5 overflow-x-auto pb-1'
              : 'grid grid-cols-2 gap-1.5'
          }
        >
          {agents.map((agent) => {
            const active = agent.id === activeAgent.id;
            const isWorking = agent.status === 'working';
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => selectAgent(agent.id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left transition ${
                  mobileMode ? 'shrink-0' : ''
                } ${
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
                  {!mobileMode && (
                    <div
                      className={`truncate text-[9.5px] ${
                        active ? 'text-teal-100' : 'text-slate-500'
                      }`}
                    >
                      {agent.role}
                    </div>
                  )}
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
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void openAgentLogFile(activeAgent.id)}
              className="flex items-center gap-1 rounded border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-[#006B68] transition hover:bg-[#006B68] hover:text-white"
              title={`Mở file log riêng của ${activeAgent.name}`}
            >
              <FileText className="h-2.5 w-2.5" />
              <span>Log</span>
            </button>
            <button
              type="button"
              onClick={() => clearAgentChat(activeAgent.id)}
              className="rounded p-1 text-slate-400 transition hover:bg-white hover:text-[#006B68]"
              title="Làm mới hội thoại này"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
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
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap gap-1.5">
                    {msg.attachments.map((att) =>
                      att.kind === 'image' && att.dataUrl ? (
                        <img
                          key={att.id}
                          src={att.dataUrl}
                          alt={att.name}
                          className="max-h-28 max-w-[160px] rounded-lg border border-white/30 object-cover shadow-xs"
                        />
                      ) : (
                        <span
                          key={att.id}
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                            isUser
                              ? 'bg-white/15 text-white'
                              : 'bg-[#E6F4F3] text-[#005B58]'
                          }`}
                        >
                          <FileText className="h-3 w-3" />
                          <span className="max-w-[120px] truncate">
                            {att.name}
                          </span>
                        </span>
                      )
                    )}
                  </div>
                )}
                <div>{msg.content}</div>
                {msg.imageDataUrl && (
                  <div className="mt-2 space-y-1.5">
                    <img
                      src={msg.imageDataUrl}
                      alt="AI generated"
                      className="max-h-60 w-full rounded-xl border border-[#DCEEEB] object-contain bg-[#F7FBFB]"
                    />
                    <a
                      href={msg.imageDataUrl}
                      download={`${activeAgent.name.toLowerCase()}_image.png`}
                      className="inline-flex items-center gap-1 rounded-md bg-[#006B68] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#005653]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Tải ảnh về</span>
                    </a>
                  </div>
                )}
                {msg.videoUrl && (
                  <div className="mt-2 space-y-1.5">
                    <video
                      controls
                      src={msg.videoUrl}
                      className="max-h-64 w-full rounded-xl border border-[#DCEEEB] bg-black"
                    />
                    <a
                      href={msg.videoUrl}
                      download={`${activeAgent.name.toLowerCase()}_omni_video.mp4`}
                      className="inline-flex items-center gap-1 rounded-md bg-[#006B68] px-2.5 py-1 text-[10px] font-bold text-[#FFC62F] hover:bg-[#005653]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Tải video .mp4</span>
                    </a>
                  </div>
                )}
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

        {attachError && (
          <div className="mb-1.5 text-[10px] font-medium text-rose-600">
            ⚠️ {attachError}
          </div>
        )}

        {pendingFiles.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {pendingFiles.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-1 rounded-lg border border-[#B8D8D5] bg-[#F4FAFA] px-1.5 py-1 text-[10px] text-[#0F2F2E]"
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
                <span className="max-w-[96px] truncate font-medium">
                  {att.name}
                </span>
                <span className="text-[9px] text-slate-400">
                  {formatFileSize(att.size)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPendingFiles((prev) =>
                      prev.filter((p) => p.id !== att.id)
                    )
                  }
                  className="rounded p-0.5 text-slate-400 hover:text-rose-600"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.pdf,.txt,.md,.json,.yaml,.yml,.csv,.log,.html,.htm,.css,.js,.ts,.tsx,.py,.sql,.xml,.sh,.bat,.ps1"
            onChange={handleFilePick}
            className="hidden"
          />
          <button
            type="button"
            disabled={isTyping}
            onClick={() => fileInputRef.current?.click()}
            className="flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-[#BED9D6] bg-[#F8FCFC] text-[#006B68] transition hover:border-[#006B68] hover:bg-[#E6F4F3] disabled:opacity-50"
            title="Đính kèm ảnh (PNG/JPG), Video (.mp4 cho Omni 1.2 Flash), PDF, mã nguồn hoặc file log"
          >
            <Paperclip className="h-4 w-4" />
          </button>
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
            placeholder={`Nhắn tin hoặc đính kèm file cho ${activeAgent.name}...`}
            className="flex-1 resize-none rounded-xl border border-[#BED9D6] bg-[#F8FCFC] px-2.5 py-2 text-xs leading-snug text-[#0F2F2E] placeholder-slate-400 outline-none transition focus:border-[#006B68] focus:bg-white focus:ring-2 focus:ring-[#006B68]/15"
          />
          <button
            type="button"
            disabled={(!draft.trim() && pendingFiles.length === 0) || isTyping}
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
