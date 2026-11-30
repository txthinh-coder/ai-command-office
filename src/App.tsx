import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  GitBranch,
  MessageSquareText,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import { Header } from './components/Header';
import { OfficeScene } from './components/office3d/OfficeScene';
import { Office2DView } from './components/office2d/Office2DView';
import { WorkflowEditor } from './components/workflow/WorkflowEditor';
import { ControlSidebar } from './components/sidebar/ControlSidebar';
import { AgentChatTab } from './components/sidebar/AgentChatTab';
import { ApiConfigModal } from './components/ApiConfigModal';
import { ArtifactViewerModal } from './components/ArtifactViewerModal';
import { SettingsUsageModal } from './components/SettingsUsageModal';
import { HelpGuideModal } from './components/HelpGuideModal';
import { PacketTracerTab } from './components/tools/PacketTracerTab';
import { OfficeDocsTab } from './components/tools/OfficeDocsTab';
import { SiliconLabWorkspace } from './components/silicon/SiliconLabWorkspace';
import { ResizeHandle } from './components/ResizeHandle';
import { useOfficeStore } from './store/useOfficeStore';
import { MobileTab } from './types/office';

const DEFAULT_OFFICE_PCT = 58;
const DEFAULT_CONTROL_WIDTH = 340;
const DEFAULT_CHAT_WIDTH = 340;

const MOBILE_PRIMARY_TABS: Array<{
  id: MobileTab;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'office', label: 'Sảnh', icon: <Box className="h-4 w-4" /> },
  {
    id: 'control',
    label: 'Điều phối',
    icon: <SlidersHorizontal className="h-4 w-4" />,
  },
  {
    id: 'chat',
    label: 'Chat AI',
    icon: <MessageSquareText className="h-4 w-4" />,
  },
  {
    id: 'workflow',
    label: 'Quy trình',
    icon: <GitBranch className="h-4 w-4" />,
  },
  { id: 'log', label: 'Log', icon: <Terminal className="h-4 w-4" /> },
];

export const App: React.FC = () => {
  const viewMode = useOfficeStore((s) => s.viewMode);
  const uiLayoutMode = useOfficeStore((s) => s.uiLayoutMode);
  const mobileTab = useOfficeStore((s) => s.mobileTab);
  const officeDisplayMode = useOfficeStore((s) => s.officeDisplayMode);
  const isChatPanelOpen = useOfficeStore((s) => s.isChatPanelOpen);
  const isWorkflowRunning = useOfficeStore((s) => s.workflow.isRunning);
  const artifactCount = useOfficeStore(
    (s) => Object.keys(s.generatedArtifacts).length
  );
  const setMobileTab = useOfficeStore((s) => s.setMobileTab);
  const checkServerConfig = useOfficeStore((s) => s.checkServerConfig);

  // Full-width resizable panel dimensions (no wasted space on wide monitors!)
  const [officeHeightPct, setOfficeHeightPct] = useState(DEFAULT_OFFICE_PCT);
  const [controlWidth, setControlWidth] = useState(DEFAULT_CONTROL_WIDTH);
  const [chatWidth, setChatWidth] = useState(DEFAULT_CHAT_WIDTH);

  const leftColumnRef = useRef<HTMLElement>(null);

  useEffect(() => {
    void checkServerConfig();
  }, [checkServerConfig]);

  const handleOfficeVerticalResize = (dy: number) => {
    const colHeight = leftColumnRef.current?.clientHeight || window.innerHeight - 56;
    if (colHeight <= 0) return;
    const deltaPct = (dy / colHeight) * 100;
    setOfficeHeightPct((prev) => Math.max(22, Math.min(82, prev + deltaPct)));
  };

  const handleControlHorizontalResize = (dx: number) => {
    setControlWidth((prev) => Math.max(260, Math.min(540, prev - dx)));
  };

  const handleChatHorizontalResize = (dx: number) => {
    setChatWidth((prev) => Math.max(260, Math.min(540, prev - dx)));
  };

  const isMobileToolTab =
    mobileTab === 'packet-tracer' ||
    mobileTab === 'office-docs' ||
    mobileTab === 'silicon-lab';

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#F4F8F8] text-[#0F2F2E]">
      {/* Top Header (BIDV Emerald Green — auto adapts to Mobile / Desktop mode) */}
      <Header />

      {uiLayoutMode === 'mobile' ? (
        <>
          {/* Dedicated Mobile Full-Screen Tab Workspace */}
          <main className="flex flex-1 w-full min-h-0 flex-col overflow-hidden">
            {isMobileToolTab && (
              <div className="flex shrink-0 items-center justify-between border-b border-[#CFE4E2] bg-[#EBF7F6] px-3 py-1.5">
                <button
                  type="button"
                  onClick={() => setMobileTab('office')}
                  className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-[#006B68] shadow-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Quay lại Sảnh</span>
                </button>
                <span className="text-[11px] font-extrabold text-[#004D4A]">
                  {mobileTab === 'packet-tracer'
                    ? 'Packet Tracer'
                    : mobileTab === 'office-docs'
                    ? 'Excel / Word'
                    : 'Silicon Lab'}
                </span>
              </div>
            )}

            <div className="flex-1 w-full min-h-0 overflow-hidden">
              {mobileTab === 'office' &&
                (officeDisplayMode === '2d' ? <Office2DView /> : <OfficeScene />)}
              {mobileTab === 'control' && (
                <ControlSidebar mobileSection="control" />
              )}
              {mobileTab === 'chat' && <AgentChatTab mobileMode />}
              {mobileTab === 'workflow' && <WorkflowEditor />}
              {mobileTab === 'log' && <ControlSidebar mobileSection="log" />}
              {mobileTab === 'packet-tracer' && <PacketTracerTab />}
              {mobileTab === 'office-docs' && <OfficeDocsTab />}
              {mobileTab === 'silicon-lab' && <SiliconLabWorkspace />}
            </div>
          </main>

          {/* Touch-Friendly Mobile Bottom Tab Bar */}
          <nav
            aria-label="Điều hướng điện thoại"
            className="z-30 grid shrink-0 grid-cols-5 border-t border-[#CBE2DF] bg-white/98 px-1 pt-1 shadow-[0_-4px_14px_rgba(0,75,72,0.08)]"
            style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
          >
            {MOBILE_PRIMARY_TABS.map((tab) => {
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileTab(tab.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] transition ${
                    active
                      ? 'bg-[#E6F4F3] font-extrabold text-[#006B68]'
                      : 'font-semibold text-slate-500 active:bg-slate-100'
                  }`}
                >
                  <div className="relative">
                    {tab.icon}
                    {tab.id === 'workflow' && isWorkflowRunning && (
                      <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                    )}
                    {tab.id === 'log' && artifactCount > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#FFC62F] px-1 text-[8.5px] font-black text-[#004D4A]">
                        {artifactCount}
                      </span>
                    )}
                  </div>
                  <span className="leading-none">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </>
      ) : (
        /* Full-Width 3-Column Resizable Desktop Workspace:
            [Left: 3D Office ↕ DAG] ↔ [Control Panel] ↔ [Parallel Employee Chat] */
        <main className="flex flex-1 w-full min-h-0 overflow-x-auto overflow-y-hidden">
          {/* Column 1: Main 3D Office + DAG Workflow (flex-1 fills 100% remaining space) */}
          <section
            ref={leftColumnRef}
            className="flex h-full flex-1 min-w-[320px] flex-col overflow-hidden"
          >
            {viewMode === 'office' && (
              <div className="h-full w-full min-h-0">
                {officeDisplayMode === '2d' ? <Office2DView /> : <OfficeScene />}
              </div>
            )}

            {viewMode === 'split' && (
              <>
                <div
                  style={{ height: `${officeHeightPct}%` }}
                  className="w-full min-h-0 shrink-0"
                >
                  {officeDisplayMode === '2d' ? <Office2DView /> : <OfficeScene />}
                </div>

                <ResizeHandle
                  direction="vertical"
                  onDrag={handleOfficeVerticalResize}
                  onReset={() => setOfficeHeightPct(DEFAULT_OFFICE_PCT)}
                  title="Kéo lên/xuống để chỉnh tỉ lệ giữa 3D Office và Sơ đồ quy trình (nhấp đúp để đặt lại)"
                />

                <div className="flex-1 w-full min-h-0">
                  <WorkflowEditor />
                </div>
              </>
            )}

            {viewMode === 'workflow' && (
              <div className="h-full w-full min-h-0">
                <WorkflowEditor />
              </div>
            )}

            {viewMode === 'packet-tracer' && (
              <div className="h-full w-full min-h-0">
                <PacketTracerTab />
              </div>
            )}

            {viewMode === 'office-docs' && (
              <div className="h-full w-full min-h-0">
                <OfficeDocsTab />
              </div>
            )}

            {viewMode === 'silicon-lab' && (
              <div className="h-full w-full min-h-0">
                <SiliconLabWorkspace />
              </div>
            )}
          </section>

          {/* Splitter 1: Workspace ↔ Control Panel */}
          <ResizeHandle
            direction="horizontal"
            onDrag={handleControlHorizontalResize}
            onReset={() => setControlWidth(DEFAULT_CONTROL_WIDTH)}
            title="Kéo trái/phải để chỉnh độ rộng Bảng Điều Phối (nhấp đúp để đặt lại)"
          />

          {/* Column 2: Control Sidebar */}
          <section
            style={{ width: `${controlWidth}px` }}
            className="h-full shrink-0 overflow-hidden"
          >
            <ControlSidebar />
          </section>

          {/* Splitter 2 + Column 3: Parallel Employee AI Chat Panel */}
          {isChatPanelOpen && (
            <>
              <ResizeHandle
                direction="horizontal"
                onDrag={handleChatHorizontalResize}
                onReset={() => setChatWidth(DEFAULT_CHAT_WIDTH)}
                title="Kéo trái/phải để chỉnh độ rộng Khung Chat Nhân Viên (nhấp đúp để đặt lại)"
              />

              <section
                style={{ width: `${chatWidth}px` }}
                className="h-full shrink-0 overflow-hidden"
              >
                <AgentChatTab />
              </section>
            </>
          )}
        </main>
      )}

      {/* Modals */}
      <ApiConfigModal />
      <ArtifactViewerModal />
      <SettingsUsageModal />
      <HelpGuideModal />
    </div>
  );
};

export default App;
