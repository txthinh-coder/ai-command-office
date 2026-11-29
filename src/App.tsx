import React, { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { OfficeScene } from './components/office3d/OfficeScene';
import { Office2DView } from './components/office2d/Office2DView';
import { WorkflowEditor } from './components/workflow/WorkflowEditor';
import { ControlSidebar } from './components/sidebar/ControlSidebar';
import { AgentChatTab } from './components/sidebar/AgentChatTab';
import { ApiConfigModal } from './components/ApiConfigModal';
import { ArtifactViewerModal } from './components/ArtifactViewerModal';
import { SettingsUsageModal } from './components/SettingsUsageModal';
import { PacketTracerTab } from './components/tools/PacketTracerTab';
import { OfficeDocsTab } from './components/tools/OfficeDocsTab';
import { SiliconLabWorkspace } from './components/silicon/SiliconLabWorkspace';
import { ResizeHandle } from './components/ResizeHandle';
import { useOfficeStore } from './store/useOfficeStore';

const DEFAULT_OFFICE_PCT = 58;
const DEFAULT_CONTROL_WIDTH = 340;
const DEFAULT_CHAT_WIDTH = 340;

export const App: React.FC = () => {
  const viewMode = useOfficeStore((s) => s.viewMode);
  const officeDisplayMode = useOfficeStore((s) => s.officeDisplayMode);
  const isChatPanelOpen = useOfficeStore((s) => s.isChatPanelOpen);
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

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F4F8F8] text-[#0F2F2E]">
      {/* Top Header (BIDV Emerald Green) */}
      <Header />

      {/* Full-Width 3-Column Resizable Workspace:
          [Left: 3D Office ↕ DAG] ↔ [Control Panel] ↔ [Parallel Employee Chat] */}
      <main className="flex flex-1 w-full min-h-0 overflow-hidden">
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

      {/* Modals */}
      <ApiConfigModal />
      <ArtifactViewerModal />
      <SettingsUsageModal />
    </div>
  );
};

export default App;
