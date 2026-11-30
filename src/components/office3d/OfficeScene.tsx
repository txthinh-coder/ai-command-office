import React, { Component, ErrorInfo, ReactNode, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  Beer,
  Box,
  Camera,
  Compass,
  Eye,
  EyeOff,
  Grid2X2,
  Users,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { OfficeEnvironment } from './OfficeEnvironment';
import { AgentCharacter } from './AgentCharacter';

type CameraPreset = 'perspective' | 'overview';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  // Wide interior architectural perspective inspired by modern BIDV branch lobby photos
  perspective: {
    pos: new THREE.Vector3(-1.4, 5.2, 15.6),
    target: new THREE.Vector3(0.2, 1.25, -1.6),
  },
  // Elevated 3/4 bird's-eye overview to supervise all 3 zones clearly
  overview: {
    pos: new THREE.Vector3(14.8, 13.8, 16.2),
    target: new THREE.Vector3(0, 0.2, 0),
  },
};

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

const CameraController: React.FC<{
  preset: CameraPreset;
  resetToken: number;
}> = ({ preset, resetToken }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const isAnimating = useRef(false);

  useEffect(() => {
    if (resetToken > 0) {
      isAnimating.current = true;
    }
  }, [resetToken, preset]);

  useFrame((_, rawDelta) => {
    if (!isAnimating.current || !controlsRef.current) return;
    const goal = CAMERA_PRESETS[preset];
    const delta = Math.min(rawDelta, 0.05);
    const t = 1 - Math.exp(-delta * 6.0);

    camera.position.lerp(goal.pos, t);
    controlsRef.current.target.lerp(goal.target, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(goal.pos) < 0.08 &&
      controlsRef.current.target.distanceTo(goal.target) < 0.06
    ) {
      isAnimating.current = false;
    }
  });

  const initialTarget = CAMERA_PRESETS.perspective.target;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={5.5}
      maxDistance={38}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2.04}
      target={[initialTarget.x, initialTarget.y, initialTarget.z]}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
};

export const OfficeScene: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const officeTheme = useOfficeStore((s) => s.officeTheme);
  const uiLayoutMode = useOfficeStore((s) => s.uiLayoutMode);
  const showBadges = useOfficeStore((s) => s.showBadges);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);
  const cameraResetToken = useOfficeStore((s) => s.cameraResetToken);
  const isMobile = uiLayoutMode === 'mobile';

  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const toggleBadges = useOfficeStore((s) => s.toggleBadges);
  const triggerCameraReset = useOfficeStore((s) => s.triggerCameraReset);
  const sendIdleAgentsToLounge = useOfficeStore((s) => s.sendIdleAgentsToLounge);
  const gatherAllToDesks = useOfficeStore((s) => s.gatherAllToDesks);
  const setOfficeDisplayMode = useOfficeStore((s) => s.setOfficeDisplayMode);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('perspective');
  const [localMoveToken, setLocalMoveToken] = useState(0);

  const switchCameraPreset = (next: CameraPreset) => {
    setCameraPreset(next);
    setLocalMoveToken((n) => n + 1);
    triggerCameraReset();
  };

  const isDark = officeTheme === 'dark';
  const atDeskCount = agents.filter((a) => a.zone === 'desk').length;
  const inLoungeCount = agents.filter((a) => a.zone === 'lounge').length;
  const inMeetingCount = agents.filter((a) => a.zone === 'meeting').length;

  const initPos = CAMERA_PRESETS.perspective.pos;

  return (
    <div
      className={`relative h-full w-full overflow-hidden transition-colors duration-300 ${
        isDark
          ? 'bg-gradient-to-b from-[#0A1718] via-[#102021] to-[#081314]'
          : 'bg-gradient-to-b from-[#DFE6E6] via-[#ECEFED] to-[#D8DFDF]'
      }`}
    >
      {/* Top-Left Live Status HUD + 3D/2D Mode Switcher */}
      <div
        className={`absolute z-20 flex flex-wrap items-center gap-1.5 ${
          isMobile ? 'left-2 right-2 top-2 justify-between' : 'left-3 top-3 gap-2'
        }`}
      >
        <div
          className={`pointer-events-none flex items-center rounded-lg border border-[#B8D8D5] bg-white/92 text-[#0F2F2E] shadow-sm backdrop-blur-md ${
            isMobile ? 'gap-2 px-2 py-1 text-[10.5px]' : 'gap-2.5 px-3 py-1.5 text-xs'
          }`}
        >
          <span className="font-bold text-[#006B68]">
            {isMobile ? 'Lobby 3D' : 'BIDV Smart Lobby 3D'}
          </span>
          <span className="h-3.5 w-px bg-[#CFE4E2]" />
          <span className="flex items-center gap-1 font-semibold text-[#005C59]">
            <span className="h-2 w-2 rounded-full bg-[#00A39B]" />
            <span>
              {atDeskCount}/{agents.length}
              {isMobile ? ' Làm việc' : ' Nô lệ cho tư bản'}
            </span>
          </span>
          <span className="flex items-center gap-1 font-semibold text-[#005C59]">
            <span className="h-2 w-2 rounded-full bg-[#00A39B]" />
            <span>
              {inLoungeCount}
              {isMobile ? ' 🍺' : ' Phòng nghỉ uống bia'}
            </span>
          </span>
          {inMeetingCount > 0 && (
            <span className="flex items-center gap-1 font-medium text-teal-700">
              <span className="h-2 w-2 rounded-full bg-[#00A39B]" />
              <span>{inMeetingCount} Họp</span>
            </span>
          )}
        </div>

        {/* 3D / 2D Switcher Pill */}
        <div className="flex items-center rounded-lg border border-[#B8D8D5] bg-white/95 p-0.5 text-[11px] shadow-sm shrink-0">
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

      {/* 3D Architectural Perspective Canvas */}
      <CanvasErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{
            fov: 42,
            position: [initPos.x, initPos.y, initPos.z],
            near: 0.2,
            far: 160,
          }}
        >
          <color attach="background" args={[isDark ? '#0B1718' : '#E3E8E8']} />
          <fog attach="fog" args={[isDark ? '#0B1718' : '#E3E8E8', 28, 65]} />

          {/* Warm Architectural Interior Lighting (Recessed LED + Lobby Downlights) */}
          <ambientLight intensity={isDark ? 0.55 : 0.92} color="#FFFBF5" />
          <hemisphereLight
            args={[
              isDark ? '#7CE7D7' : '#FFFDF8',
              isDark ? '#182424' : '#B8B0A6',
              isDark ? 0.5 : 0.72,
            ]}
          />
          <directionalLight
            position={[10, 18, 12]}
            intensity={isDark ? 1.15 : 1.32}
            color="#FFF8EC"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-16}
            shadow-camera-right={16}
            shadow-camera-top={16}
            shadow-camera-bottom={-16}
            shadow-bias={-0.0005}
          />
          {/* Cool Emerald Cove Bounce Light (inspired by BIDV green LED ceiling strip) */}
          <pointLight
            position={[-3.5, 4.1, -1.0]}
            intensity={isDark ? 8 : 5}
            distance={18}
            color="#A7F3D0"
          />
          {/* Warm Downlight over Modular Sofa & Lobby */}
          <pointLight
            position={[-2.4, 4.0, 5.2]}
            intensity={isDark ? 7 : 6}
            distance={16}
            color="#FEF3C7"
          />
          {/* Accent Light over Lounge & Meeting */}
          <pointLight
            position={[7.2, 4.0, 0.5]}
            intensity={isDark ? 6 : 5}
            distance={18}
            color="#FFF7ED"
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

          <CameraController
            preset={cameraPreset}
            resetToken={cameraResetToken + localMoveToken}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Floating Bottom Toolbar */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex max-w-[calc(100%-16px)] -translate-x-1/2 flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-[#B8D8D5] bg-white/95 px-1.5 py-1 shadow-lg backdrop-blur-md whitespace-nowrap">
        <button
          type="button"
          onClick={() => switchCameraPreset('perspective')}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
            cameraPreset === 'perspective'
              ? 'bg-[#006B68] text-white shadow-xs'
              : 'text-[#0F2F2E] hover:bg-[#E6F4F3] hover:text-[#006B68]'
          }`}
          title="Góc nhìn phối cảnh sảnh giao dịch BIDV hiện đại"
        >
          <Camera className="h-3.5 w-3.5" />
          <span>{isMobile ? 'Sảnh' : 'Phối cảnh Sảnh'}</span>
        </button>

        <button
          type="button"
          onClick={() => switchCameraPreset('overview')}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
            cameraPreset === 'overview'
              ? 'bg-[#006B68] text-white shadow-xs'
              : 'text-[#0F2F2E] hover:bg-[#E6F4F3] hover:text-[#006B68]'
          }`}
          title="Đưa góc nhìn lên cao bao quát toàn bộ 3 khu vực"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>Toàn cảnh</span>
        </button>

        <span className="h-3.5 w-px shrink-0 bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={toggleBadges}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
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
          <span>{isMobile ? 'Tên' : showBadges ? 'Ẩn bảng tên' : 'Hiện bảng tên'}</span>
        </button>

        <span className="h-3.5 w-px shrink-0 bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={sendIdleAgentsToLounge}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-amber-50 hover:text-amber-700"
          title="Mời các Agent đang rảnh ra khu Phòng Uống Bia giải lao"
        >
          <Beer className="h-3.5 w-3.5 text-amber-500" />
          <span>{isMobile ? 'Bia' : 'Ra Phòng Bia'}</span>
        </button>

        <span className="h-3.5 w-px shrink-0 bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={gatherAllToDesks}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
          title="Tập hợp toàn bộ nhân sự về vị trí bàn làm việc"
        >
          <Users className="h-3.5 w-3.5 text-[#006B68]" />
          <span>Về Bàn</span>
        </button>
      </div>
    </div>
  );
};
