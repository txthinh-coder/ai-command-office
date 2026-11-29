import React, { useEffect } from 'react';
import { Header } from './components/Header';
import { OfficeScene } from './components/office3d/OfficeScene';
import { WorkflowEditor } from './components/workflow/WorkflowEditor';
import { ControlSidebar } from './components/sidebar/ControlSidebar';
import { ApiConfigModal } from './components/ApiConfigModal';
import { ArtifactViewerModal } from './components/ArtifactViewerModal';
import { useOfficeStore } from './store/useOfficeStore';

export const App: React.FC = () => {
  const viewMode = useOfficeStore((s) => s.viewMode);
  const checkServerConfig = useOfficeStore((s) => s.checkServerConfig);

  useEffect(() => {
    void checkServerConfig();
  }, [checkServerConfig]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F4F8F8] text-[#0F2F2E]">
      {/* Top Header (BIDV Emerald Green) */}
      <Header />

      {/* Main 2-Column Body: 70% Left Workspace + 30% Right Control Sidebar */}
      <main className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Main Area (70%) */}
        <section className="flex h-full w-[70%] min-w-0 flex-col">
          {viewMode === 'office' && (
            <div className="h-full w-full min-h-0">
              <OfficeScene />
            </div>
          )}

          {viewMode === 'split' && (
            <>
              <div className="h-[58%] w-full min-h-0 border-b border-[#CFE4E2]">
                <OfficeScene />
              </div>
              <div className="h-[42%] w-full min-h-0">
                <WorkflowEditor />
              </div>
            </>
          )}

          {viewMode === 'workflow' && (
            <div className="h-full w-full min-h-0">
              <WorkflowEditor />
            </div>
          )}
        </section>

        {/* Right Control Sidebar (30%) */}
        <section className="h-full w-[30%] min-w-[310px] max-w-[460px]">
          <ControlSidebar />
        </section>
      </main>

      {/* Modals */}
      <ApiConfigModal />
      <ArtifactViewerModal />
    </div>
  );
};

export default App;
