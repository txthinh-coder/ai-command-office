import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, Sparkles, X } from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';

export const ArtifactViewerModal: React.FC = () => {
  const viewingFile = useOfficeStore((s) => s.viewingArtifactFile);
  const generatedArtifacts = useOfficeStore((s) => s.generatedArtifacts);
  const closeArtifactViewer = useOfficeStore((s) => s.closeArtifactViewer);
  const [copied, setCopied] = useState(false);

  if (!viewingFile) return null;
  const artifact = generatedArtifacts[viewingFile];
  if (!artifact) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownload = () => {
    const blob = new Blob([artifact.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = artifact.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#042423]/55 p-4 backdrop-blur-sm"
      onClick={closeArtifactViewer}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#B8D8D5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D2E6E4] bg-gradient-to-r from-[#005B58] to-[#007470] px-5 py-3 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileCode2 className="h-4.5 w-4.5 shrink-0 text-[#FFC62F]" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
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
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-teal-100">
                <Sparkles className="h-3 w-3 text-[#FFC62F]" />
                <span>
                  Tạo bởi {artifact.agentName} • {artifact.model} • {artifact.createdAt}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={closeArtifactViewer}
            className="rounded-lg p-1 text-teal-100 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Code / Content Body */}
        <div className="flex-1 overflow-auto bg-[#F5FAFA] p-4">
          <pre className="whitespace-pre-wrap break-words rounded-xl border border-[#D4E7E5] bg-white p-4 font-mono text-xs leading-relaxed text-[#0F2F2E]">
            {artifact.content}
          </pre>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-[#D2E6E4] bg-white px-5 py-3">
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
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg bg-[#006B68] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#005653]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tải tệp về</span>
          </button>
        </div>
      </div>
    </div>
  );
};
