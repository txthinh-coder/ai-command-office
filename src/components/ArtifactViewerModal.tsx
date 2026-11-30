import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FastForward,
  FileCode2,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';
import { extractRunnableHtml } from '../utils/attachments';

export const ArtifactViewerModal: React.FC = () => {
  const viewingFile = useOfficeStore((s) => s.viewingArtifactFile);
  const generatedArtifacts = useOfficeStore((s) => s.generatedArtifacts);
  const agents = useOfficeStore((s) => s.agents);
  const isWorkflowRunning = useOfficeStore((s) => s.workflow.isRunning);
  const lastCompletedProject = useOfficeStore((s) => s.lastCompletedProject);
  const closeArtifactViewer = useOfficeStore((s) => s.closeArtifactViewer);
  const updateArtifactContent = useOfficeStore((s) => s.updateArtifactContent);
  const runWorkflowFromStep = useOfficeStore((s) => s.runWorkflowFromStep);

  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftContent, setDraftContent] = useState('');
  const [viewTab, setViewTab] = useState<'code' | 'preview'>('code');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const artifact = viewingFile ? generatedArtifacts[viewingFile] : undefined;

  const runnableHtml = useMemo(() => {
    if (!artifact) return null;
    return extractRunnableHtml(
      artifact.fileName,
      isEditing ? draftContent : artifact.content
    );
  }, [artifact, isEditing, draftContent]);

  useEffect(() => {
    if (artifact) {
      setDraftContent(artifact.content);
      setIsEditing(false);
      setJustSaved(false);
      const html = extractRunnableHtml(artifact.fileName, artifact.content);
      setViewTab(html ? 'preview' : 'code');
    }
  }, [viewingFile]);

  if (!viewingFile || !artifact) return null;

  const orderedAgents = [...agents].sort((a, b) => a.stepOrder - b.stepOrder);
  const agentIdx = orderedAgents.findIndex((a) => a.id === artifact.agentId);
  const hasNextStep = agentIdx >= 0 && agentIdx + 1 < orderedAgents.length;
  const nextAgent = hasNextStep ? orderedAgents[agentIdx + 1] : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        isEditing ? draftContent : artifact.content
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleSaveEdit = () => {
    updateArtifactContent(artifact.fileName, draftContent);
    setIsEditing(false);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2200);
  };

  const handleDownloadText = () => {
    const contentToSave = isEditing ? draftContent : artifact.content;
    const isHtml = Boolean(runnableHtml);
    const blob = new Blob([isHtml ? runnableHtml! : contentToSave], {
      type: isHtml ? 'text/html;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadImage = () => {
    if (!artifact.imageDataUrl) return;
    const ext = artifact.mimeType?.includes('jpeg')
      ? 'jpg'
      : artifact.mimeType?.includes('webp')
      ? 'webp'
      : 'png';
    const baseName = artifact.fileName.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = artifact.imageDataUrl;
    a.download = `${baseName}.${ext}`;
    a.click();
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#042423]/65 backdrop-blur-sm ${
        isFullscreen ? 'p-1' : 'p-4'
      }`}
      onClick={closeArtifactViewer}
    >
      <div
        className={`flex flex-col overflow-hidden border border-[#B8D8D5] bg-white shadow-2xl transition-all ${
          isFullscreen
            ? 'h-[98vh] w-[99vw] rounded-xl'
            : 'max-h-[88vh] w-full max-w-5xl rounded-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D2E6E4] bg-gradient-to-r from-[#005B58] to-[#007470] px-5 py-3 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            {artifact.imageDataUrl ? (
              <ImageIcon className="h-4.5 w-4.5 shrink-0 text-[#FFC62F]" />
            ) : (
              <FileCode2 className="h-4.5 w-4.5 shrink-0 text-[#FFC62F]" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="truncate font-mono text-sm font-bold">
                  {artifact.fileName}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    artifact.isLive
                      ? 'bg-[#FFC62F] text-[#004D4A]'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  {artifact.isLive ? 'AI THẬT' : 'MÔ PHỎNG'}
                </span>
                {justSaved && (
                  <span className="rounded-full bg-emerald-400/25 px-2 py-0.5 text-[10px] font-bold text-emerald-100">
                    ✓ Đã lưu bản chỉnh sửa
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-teal-100">
                <Sparkles className="h-3 w-3 text-[#FFC62F]" />
                <span>
                  Tạo bởi {artifact.agentName} • {artifact.model} •{' '}
                  {artifact.createdAt}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Switch between Code and Live HTML5/Game Preview */}
            {runnableHtml && !artifact.imageDataUrl && (
              <div className="flex rounded-lg bg-[#004845] p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setViewTab('preview')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                    viewTab === 'preview'
                      ? 'bg-[#FFC62F] text-[#004D4A]'
                      : 'text-teal-100 hover:text-white'
                  }`}
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>Chạy thử HTML/Game</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewTab('code')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                    viewTab === 'code'
                      ? 'bg-white text-[#005B58]'
                      : 'text-teal-100 hover:text-white'
                  }`}
                >
                  <Code2 className="h-3 w-3" />
                  <span>Mã nguồn</span>
                </button>
              </div>
            )}

            {runnableHtml &&
              lastCompletedProject?.mainUrl &&
              lastCompletedProject.mainFile === artifact.fileName && (
                <a
                  href={lastCompletedProject.mainUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-lg border border-white/30 bg-white/10 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-white/20"
                  title="Mở trang web/game trên Tab trình duyệt mới"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tab mới</span>
                </a>
              )}

            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="rounded-lg p-1.5 text-teal-100 transition hover:bg-white/15 hover:text-white"
              title={isFullscreen ? 'Thu nhỏ cửa sổ' : 'Phóng toàn màn hình'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={closeArtifactViewer}
              className="rounded-lg p-1 text-teal-100 transition hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Body: Image / Live HTML Preview / Editable Code */}
        <div className="flex-1 overflow-auto bg-[#F5FAFA] p-4">
          {artifact.imageDataUrl && (
            <div className="mb-3 flex flex-col items-center justify-center rounded-xl border border-[#D4E7E5] bg-white p-4">
              <img
                src={artifact.imageDataUrl}
                alt={artifact.fileName}
                className="max-h-[54vh] max-w-full rounded-lg border border-[#DCEEEB] object-contain shadow-md"
              />
            </div>
          )}
          {artifact.videoUrl && (
            <div className="mb-3 flex flex-col items-center justify-center gap-2 rounded-xl border border-[#D4E7E5] bg-white p-4">
              <video
                controls
                src={artifact.videoUrl}
                className="max-h-[54vh] w-full max-w-2xl rounded-lg border border-[#DCEEEB] bg-black shadow-md"
              />
              <a
                href={artifact.videoUrl}
                download={`${artifact.agentName.toLowerCase()}_omni_video.mp4`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#006B68] px-3 py-1.5 text-xs font-bold text-[#FFC62F] shadow-sm hover:bg-[#005552]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải video kết quả (.mp4)</span>
              </a>
            </div>
          )}

          {runnableHtml && viewTab === 'preview' && !isEditing ? (
            <div className="overflow-hidden rounded-xl border-2 border-[#006B68]/40 bg-white shadow-inner">
              <div className="flex items-center justify-between border-b border-[#DCEEEB] bg-[#F2F9F8] px-3 py-1.5 text-[10.5px] font-semibold text-[#005B58]">
                <span>
                  🎮 Sandbox Live Preview (HTML5 / CSS / JS chạy trực tiếp)
                </span>
                <span className="text-[10px] text-slate-500">
                  Mẹo: Bấm "Sửa nội dung" để chỉnh code rồi xem lại ngay
                </span>
              </div>
              <iframe
                title={`Preview ${artifact.fileName}`}
                sandbox="allow-scripts allow-forms"
                srcDoc={runnableHtml}
                className={`w-full bg-white ${
                  isFullscreen ? 'h-[78vh]' : 'h-[58vh]'
                }`}
              />
            </div>
          ) : isEditing ? (
            <div className="flex flex-col gap-2">
              <div className="text-[11px] font-semibold text-[#006B68]">
                ✏️ Chỉnh sửa trực tiếp nội dung tệp — sau khi bấm "Lưu thay đổi", các
                bước chạy tiếp theo sẽ sử dụng đúng phiên bản bạn vừa sửa (không tốn
                token chạy lại bước này):
              </div>
              <textarea
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                rows={18}
                className="w-full rounded-xl border-2 border-[#006B68] bg-white p-3.5 font-mono text-xs leading-relaxed text-[#0F2F2E] outline-none"
              />
            </div>
          ) : (
            <pre className="whitespace-pre-wrap break-words rounded-xl border border-[#D4E7E5] bg-white p-4 font-mono text-xs leading-relaxed text-[#0F2F2E]">
              {artifact.content}
            </pre>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#D2E6E4] bg-white px-5 py-3">
          <div className="flex items-center gap-2">
            {!artifact.imageDataUrl &&
              (isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Lưu thay đổi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftContent(artifact.content);
                      setIsEditing(false);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDraftContent(artifact.content);
                    setIsEditing(true);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-[#006B68] bg-[#E6F4F3] px-3 py-1.5 text-xs font-bold text-[#005B58] transition hover:bg-[#006B68] hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Sửa nội dung</span>
                </button>
              ))}

            {hasNextStep && nextAgent && !isEditing && (
              <button
                type="button"
                disabled={isWorkflowRunning}
                onClick={() => {
                  closeArtifactViewer();
                  runWorkflowFromStep(agentIdx + 1);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50"
                title={`Giữ nguyên kết quả hiện tại và chạy tiếp từ ${nextAgent.name}`}
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Chạy tiếp từ {nextAgent.name}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {artifact.imageDataUrl && (
              <button
                type="button"
                onClick={handleDownloadImage}
                className="flex items-center gap-1.5 rounded-lg bg-[#FFC62F] px-3.5 py-1.5 text-xs font-bold text-[#004D4A] shadow-sm transition hover:brightness-95"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tải ảnh (.png)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 rounded-lg border border-[#CCE3E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#006B68] transition hover:bg-[#E6F4F3]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Sao chép</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadText}
              className="flex items-center gap-1.5 rounded-lg bg-[#006B68] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#005653]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải tệp về</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
