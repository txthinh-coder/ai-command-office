import React, { Component, ErrorInfo, ReactNode, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Beer, Box, Compass, Eye, EyeOff, Grid2X2, Users } from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { OfficeEnvironment } from './OfficeEnvironment';
import { AgentCharacter } from './AgentCharacter';

const DEFAULT_CAM_POS = new THREE.Vector3(22, 20, 22);
const DEFAULT_TARGET = new THREE.Vector3(0, -0.6, 0.2);
const DEFAULT_ZOOM = 29;

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Office Scene Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#F2F8F7] p-6 text-center text-[#0F2F2E]">
          <p className="text-sm font-semibold text-[#006B68]">
            Không thể khởi tạo khung cảnh 3D WebGL
          </p>
          <p className="mt-1 text-xs text-slate-600">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const CameraController: React.FC<{ resetToken: number }> = ({ resetToken }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const isResetting = useRef(false);

  useEffect(() => {
    if (resetToken > 0) {
      isResetting.current = true;
    }
  }, [resetToken]);

  useFrame((_, rawDelta) => {
    if (!isResetting.current || !controlsRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = 1 - Math.exp(-delta * 6.5);

    camera.position.lerp(DEFAULT_CAM_POS, t);
    controlsRef.current.target.lerp(DEFAULT_TARGET, t);

    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = THREE.MathUtils.lerp(camera.zoom, DEFAULT_ZOOM, t);
      camera.updateProjectionMatrix();
    }

    controlsRef.current.update();

    if (
      camera.position.distanceTo(DEFAULT_CAM_POS) < 0.08 &&
      controlsRef.current.target.distanceTo(DEFAULT_TARGET) < 0.05
    ) {
      isResetting.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minZoom={18}
      maxZoom={80}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI / 2.25}
      target={[DEFAULT_TARGET.x, DEFAULT_TARGET.y, DEFAULT_TARGET.z]}
      onStart={() => {
        isResetting.current = false;
      }}
    />
  );
};

export const OfficeScene: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const officeTheme = useOfficeStore((s) => s.officeTheme);
  const showBadges = useOfficeStore((s) => s.showBadges);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const cameraResetToken = useOfficeStore((s) => s.cameraResetToken);

  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const toggleBadges = useOfficeStore((s) => s.toggleBadges);
  const triggerCameraReset = useOfficeStore((s) => s.triggerCameraReset);
  const sendIdleAgentsToLounge = useOfficeStore((s) => s.sendIdleAgentsToLounge);
  const gatherAllToDesks = useOfficeStore((s) => s.gatherAllToDesks);
  const setOfficeDisplayMode = useOfficeStore((s) => s.setOfficeDisplayMode);

  const isDark = officeTheme === 'dark';
  const atDeskCount = agents.filter((a) => a.zone === 'desk').length;
  const inLoungeCount = agents.filter((a) => a.zone === 'lounge').length;
  const inMeetingCount = agents.filter((a) => a.zone === 'meeting').length;

  return (
    <div
      className={`relative h-full w-full overflow-hidden transition-colors duration-300 ${
        isDark
          ? 'bg-gradient-to-b from-[#071818] via-[#0B2221] to-[#081A1A]'
          : 'bg-gradient-to-b from-[#E6F4F3] via-[#F2F9F8] to-[#E1F0EE]'
      }`}
    >
      {/* Top-Left Live Status HUD + 3D/2D Mode Switcher */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
        <div className="pointer-events-none flex items-center gap-2.5 rounded-lg border border-[#B8D8D5] bg-white/92 px-3 py-1.5 text-xs text-[#0F2F2E] shadow-sm backdrop-blur-md">
          <span className="font-bold text-[#006B68]">BIDV 3D Isometric Office</span>
          <span className="h-3.5 w-px bg-[#CFE4E2]" />
          <span className="flex items-center gap-1.5 font-semibold text-[#005C59]">
            <span className="h-2 w-2 rounded-full bg-[#00A39B]" />
            <span>
              {atDeskCount}/{agents.length} Nô lệ cho tư bản
            </span>
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-[#B45309]">
            <span className="h-2 w-2 rounded-full bg-[#FFC62F] ring-1 ring-amber-400" />
            <span>{inLoungeCount} Phòng nghỉ uống bia</span>
          </span>
          {inMeetingCount > 0 && (
            <span className="flex items-center gap-1.5 font-medium text-teal-700">
              <span className="h-2 w-2 rounded-full bg-[#00A39B]" />
              <span>{inMeetingCount} Phòng họp</span>
            </span>
          )}
        </div>

        {/* 3D / 2D Switcher Pill */}
        <div className="flex items-center rounded-lg border border-[#B8D8D5] bg-white/95 p-0.5 text-[11px] shadow-sm">
          <button
            type="button"
            onClick={() => setOfficeDisplayMode('3d')}
            className="flex items-center gap-1 rounded-md bg-[#006B68] px-2 py-1 font-bold text-white shadow-sm"
          >
            <Box className="h-3 w-3" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => setOfficeDisplayMode('2d')}
            className="flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-slate-600 transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
            title="Chuyển sang mô hình 2D siêu nhẹ"
          >
            <Grid2X2 className="h-3 w-3" />
            <span>2D</span>
          </button>
        </div>
      </div>

      {/* 3D Orthographic Isometric Canvas */}
      <CanvasErrorBoundary>
        <Canvas
          orthographic
          shadows
          dpr={[1, 2]}
          camera={{
            position: [DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.y, DEFAULT_CAM_POS.z],
            zoom: DEFAULT_ZOOM,
            near: -50,
            far: 140,
          }}
        >
          <color attach="background" args={[isDark ? '#081B1B' : '#EAF5F4']} />

          {/* Clean Bright Architectural Isometric Lighting */}
          <ambientLight intensity={isDark ? 0.65 : 1.08} />
          <hemisphereLight
            args={[
              isDark ? '#5EEAD4' : '#FFFFFF',
              isDark ? '#0F2A29' : '#B9D7D4',
              isDark ? 0.5 : 0.72,
            ]}
          />
          <directionalLight
            position={[14, 24, 16]}
            intensity={isDark ? 1.2 : 1.38}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-15}
            shadow-camera-right={15}
            shadow-camera-top={15}
            shadow-camera-bottom={-15}
            shadow-bias={-0.0005}
          />
          <directionalLight
            position={[-14, 12, -10]}
            intensity={isDark ? 0.45 : 0.4}
            color={isDark ? '#2DD4BF' : '#FEF3C7'}
          />

          <OfficeEnvironment
            theme={officeTheme}
            agents={agents}
            showZoneLabels={showBadges}
          />

          {agents.map((agent, index) => (
            <AgentCharacter
              key={agent.id}
              agent={agent}
              agentIndex={index}
              totalAgents={agents.length}
              isSelected={agent.id === selectedAgentId}
              showBadges={showBadges}
              onSelect={() => selectAgent(agent.id)}
            />
          ))}

          <CameraController resetToken={cameraResetToken} />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Floating Bottom Toolbar (Crisp White & BIDV Emerald) */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 flex-nowrap items-center gap-1 rounded-xl border border-[#B8D8D5] bg-white/95 px-1.5 py-1 shadow-lg backdrop-blur-md whitespace-nowrap">
        <button
          type="button"
          onClick={triggerCameraReset}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
          title="Đưa góc nhìn về toàn cảnh Isometric"
        >
          <Compass className="h-3.5 w-3.5 text-[#006B68]" />
          <span>Toàn cảnh Isometric</span>
        </button>

        <span className="h-3.5 w-px bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={toggleBadges}
          className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
            showBadges
              ? 'bg-[#E6F4F3] text-[#006B68]'
              : 'text-slate-600 hover:bg-[#E6F4F3] hover:text-[#006B68]'
          }`}
          title="Ẩn hoặc hiện bảng tên nổi của các Agent"
        >
          {showBadges ? (
            <Eye className="h-3.5 w-3.5 text-[#006B68]" />
          ) : (
            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
          )}
          <span>{showBadges ? 'Ẩn bảng tên' : 'Hiện bảng tên'}</span>
        </button>

        <span className="h-3.5 w-px bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={sendIdleAgentsToLounge}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-amber-50 hover:text-amber-700"
          title="Mời các Agent đang rảnh ra khu Phòng Uống Bia giải lao"
        >
          <Beer className="h-3.5 w-3.5 text-amber-500" />
          <span>Ra Phòng Bia (Khi Rảnh)</span>
        </button>

        <span className="h-3.5 w-px bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={gatherAllToDesks}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
          title="Tập hợp toàn bộ nhân sự về vị trí bàn làm việc"
        >
          <Users className="h-3.5 w-3.5 text-[#006B68]" />
          <span>Tập hợp về Bàn</span>
        </button>
      </div>
    </div>
  );
};
