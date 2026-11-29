import React from 'react';
import { Beer, Box, Eye, EyeOff, Grid2X2, Users } from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import { AgentId, ZoneType } from '../../types/office';

interface Spot2D {
  leftPct: number;
  topPct: number;
}

const DESK_SPOTS_2D: Record<AgentId, Spot2D> = {
  'arch-lead': { leftPct: 12, topPct: 31 },
  'netops-lead': { leftPct: 31, topPct: 31 },
  'ansible-dev': { leftPct: 50, topPct: 31 },
  'sec-auditor': { leftPct: 12, topPct: 73 },
  'verifier-qa': { leftPct: 31, topPct: 73 },
  'log-hunter': { leftPct: 50, topPct: 73 },
};

const LOUNGE_SPOTS_2D: Record<AgentId, Spot2D> = {
  'arch-lead': { leftPct: 68, topPct: 28 },
  'netops-lead': { leftPct: 79, topPct: 28 },
  'ansible-dev': { leftPct: 90, topPct: 28 },
  'sec-auditor': { leftPct: 69, topPct: 44 },
  'verifier-qa': { leftPct: 80, topPct: 44 },
  'log-hunter': { leftPct: 90, topPct: 44 },
};

const MEETING_SPOTS_2D: Record<AgentId, Spot2D> = {
  'arch-lead': { leftPct: 70, topPct: 69 },
  'netops-lead': { leftPct: 80, topPct: 69 },
  'ansible-dev': { leftPct: 90, topPct: 69 },
  'sec-auditor': { leftPct: 70, topPct: 86 },
  'verifier-qa': { leftPct: 80, topPct: 86 },
  'log-hunter': { leftPct: 90, topPct: 86 },
};

function getSpot2D(agentId: AgentId, zone: ZoneType): Spot2D {
  if (zone === 'desk') return DESK_SPOTS_2D[agentId];
  if (zone === 'meeting') return MEETING_SPOTS_2D[agentId];
  return LOUNGE_SPOTS_2D[agentId];
}

const CUBICLE_ORDER: AgentId[] = [
  'arch-lead',
  'netops-lead',
  'ansible-dev',
  'sec-auditor',
  'verifier-qa',
  'log-hunter',
];

/**
 * Cute 2D vector avatar matching the BIDV Smart Banking AI Robot mascot
 */
const BidvRobotAvatar2D: React.FC<{
  isWorking: boolean;
  isChilling: boolean;
}> = ({ isWorking, isChilling }) => (
  <div className="relative flex items-center justify-center">
    <svg viewBox="0 0 56 56" className="h-11 w-11 drop-shadow-md">
      {/* Side yellow/teal ear pods */}
      <rect x="3" y="19" width="7" height="14" rx="3.5" fill="#FFC62F" />
      <rect x="46" y="19" width="7" height="14" rx="3.5" fill="#FFC62F" />
      <rect x="4" y="21" width="4" height="10" rx="2" fill="#009E97" />
      <rect x="48" y="21" width="4" height="10" rx="2" fill="#009E97" />

      {/* Glossy white rounded helmet */}
      <ellipse
        cx="28"
        cy="24"
        rx="20"
        ry="18"
        fill="#FFFFFF"
        stroke="#006B68"
        strokeWidth="1.8"
      />
      {/* Golden forehead crown */}
      <path
        d="M 16 14 Q 28 7 40 14 Q 28 19 16 14 Z"
        fill="#FFC62F"
      />
      {/* Dark emerald face visor */}
      <rect
        x="13"
        y="17"
        width="30"
        height="18"
        rx="9"
        fill="#004A47"
        stroke={isWorking ? '#FFC62F' : '#2DD4BF'}
        strokeWidth="1.6"
      />
      {/* Glowing cyan-white eyes */}
      <ellipse
        cx="22"
        cy="25"
        rx="3.2"
        ry="4.3"
        fill={isWorking ? '#FFE082' : '#B5FFFF'}
      />
      <ellipse
        cx="34"
        cy="25"
        rx="3.2"
        ry="4.3"
        fill={isWorking ? '#FFE082' : '#B5FFFF'}
      />
      {/* Happy smile */}
      <path
        d="M 24.5 30.2 Q 28 33.4 31.5 30.2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* White torso + BIDV emerald tie */}
      <rect
        x="18"
        y="40"
        width="20"
        height="13"
        rx="6"
        fill="#FFFFFF"
        stroke="#006B68"
        strokeWidth="1.5"
      />
      <polygon points="28,41 31.5,48 28,53 24.5,48" fill="#006B68" />
      <circle cx="28" cy="48" r="1.9" fill="#FFC62F" />
    </svg>

    {/* Mini foamy beer mug icon when chilling in Beer Lounge */}
    {isChilling && (
      <span
        className="absolute -right-1.5 bottom-0 text-sm drop-shadow"
        title="Đang uống bia giải lao"
      >
        🍺
      </span>
    )}
  </div>
);

export const Office2DView: React.FC = () => {
  const agents = useOfficeStore((s) => s.agents);
  const officeTheme = useOfficeStore((s) => s.officeTheme);
  const showBadges = useOfficeStore((s) => s.showBadges);
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId);

  const selectAgent = useOfficeStore((s) => s.selectAgent);
  const toggleBadges = useOfficeStore((s) => s.toggleBadges);
  const sendIdleAgentsToLounge = useOfficeStore((s) => s.sendIdleAgentsToLounge);
  const gatherAllToDesks = useOfficeStore((s) => s.gatherAllToDesks);
  const setOfficeDisplayMode = useOfficeStore((s) => s.setOfficeDisplayMode);

  const isDark = officeTheme === 'dark';
  const workingCount = agents.filter((a) => a.status === 'working').length;
  const idleCount = agents.length - workingCount;

  return (
    <div
      className={`relative flex h-full w-full flex-col overflow-hidden p-3 pb-14 pt-12 transition-colors ${
        isDark
          ? 'bg-[#081A1A] text-teal-50'
          : 'bg-gradient-to-br from-[#EAF5F4] via-[#F4FAF9] to-[#E2F1EF] text-[#0F2F2E]'
      }`}
    >
      {/* Top-Left HUD + 3D/2D Mode Toggle */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2.5 rounded-lg border border-[#B8D8D5] bg-white/95 px-3 py-1.5 text-xs text-[#0F2F2E] shadow-sm backdrop-blur-md">
          <span className="font-bold text-[#006B68]">BIDV 2D Office Floorplan</span>
          <span className="h-3.5 w-px bg-[#CFE4E2]" />
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span>{workingCount} Đang làm việc</span>
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2 w-2 rounded-full bg-[#00A39B]" />
            <span>{idleCount} Giải lao uống bia</span>
          </span>
        </div>

        {/* 3D / 2D Switcher Pill */}
        <div className="flex items-center rounded-lg border border-[#B8D8D5] bg-white/95 p-0.5 text-[11px] shadow-sm">
          <button
            type="button"
            onClick={() => setOfficeDisplayMode('3d')}
            className="flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-slate-600 transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
          >
            <Box className="h-3 w-3" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => setOfficeDisplayMode('2d')}
            className="flex items-center gap-1 rounded-md bg-[#006B68] px-2 py-1 font-bold text-white shadow-sm"
          >
            <Grid2X2 className="h-3 w-3" />
            <span>2D</span>
          </button>
        </div>
      </div>

      {/* Main 2D Architectural Floorplan Container */}
      <div
        className={`relative mx-auto flex h-full w-full max-w-[1040px] flex-1 overflow-hidden rounded-2xl border-2 shadow-inner ${
          isDark
            ? 'border-[#1B4946] bg-[#0D2524]'
            : 'border-[#B8D8D5] bg-white'
        }`}
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(rgba(45,212,191,0.12) 1px, transparent 1px)'
            : 'radial-gradient(rgba(0,107,104,0.12) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* LEFT 60%: KHU BÀN LÀM VIỆC (6 CUBICLES) */}
        <div className="flex h-full w-[60%] flex-col border-r-2 border-dashed border-[#006B68]/45 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded-full border border-[#B8D8D5] bg-[#E6F4F3] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005B58]">
              Khu Bàn Làm Việc (6 Cubicles)
            </span>
            <span className="text-[10px] text-slate-400">
              Màn hình sáng BIDV khi Robot ngồi vào bàn
            </span>
          </div>

          <div className="grid flex-1 grid-cols-3 grid-rows-2 gap-2.5">
            {CUBICLE_ORDER.map((agentId, idx) => {
              const agent = agents.find((a) => a.id === agentId);
              const isAtDesk = agent?.zone === 'desk';
              const isWorking = agent?.status === 'working';
              return (
                <div
                  key={agentId}
                  onClick={() => selectAgent(agentId)}
                  className={`relative flex cursor-pointer flex-col items-center justify-between rounded-xl border-2 p-2 transition-all ${
                    isWorking
                      ? 'border-amber-400 bg-amber-50/50 shadow-md'
                      : isAtDesk
                      ? 'border-[#006B68] bg-[#EBF7F6]'
                      : isDark
                      ? 'border-[#1F4A47] bg-[#112E2D]'
                      : 'border-[#D5E7E5] bg-[#F7FBFB]'
                  }`}
                >
                  {/* Cubicle Header + Status LED Lamp */}
                  <div className="flex w-full items-center justify-between text-[10px]">
                    <span className="font-bold text-[#006B68]">
                      0{idx + 1} • {agent?.name}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        isWorking
                          ? 'animate-ping bg-amber-500'
                          : isAtDesk
                          ? 'bg-[#00A39B] shadow-[0_0_6px_#00A39B]'
                          : 'bg-slate-400/50'
                      }`}
                      title={
                        isWorking
                          ? 'Đèn bàn: Đang xử lý'
                          : isAtDesk
                          ? 'Đèn bàn: Đang bật'
                          : 'Đèn bàn: Tắt'
                      }
                    />
                  </div>

                  {/* Desk + Monitor Screen (BIDV Wallpaper when Robot is at desk, Pure Black when away) */}
                  <div className="my-1 flex w-full flex-col items-center">
                    <div
                      className={`relative h-14 w-full max-w-[116px] overflow-hidden rounded-md border-2 transition-all duration-300 ${
                        isAtDesk
                          ? 'border-[#006B68] shadow-[0_0_12px_rgba(0,138,133,0.45)]'
                          : 'border-slate-700 bg-[#05070A]'
                      }`}
                    >
                      {isAtDesk ? (
                        <img
                          src="/bidv-screen.jpg"
                          alt="BIDV Screen Active"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#05070A]">
                          <span className="text-[8px] font-mono tracking-widest text-slate-700">
                            OFF
                          </span>
                        </div>
                      )}
                    </div>
                    {/* Monitor Stand & Keyboard Bar */}
                    <div className="h-1 w-5 bg-slate-500" />
                    <div className="mt-0.5 h-1.5 w-14 rounded-sm bg-slate-400/60" />
                  </div>

                  {/* Empty Seat Indicator */}
                  <div className="h-6 w-full" />
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT 40%: BEER LOUNGE (TOP) + MEETING ROOM (BOTTOM) */}
        <div className="flex h-full w-[40%] flex-col">
          {/* TOP 54%: PHÒNG UỐNG BIA GIẢI LAO */}
          <div
            className={`relative flex h-[54%] flex-col justify-between border-b-2 border-dashed border-[#006B68]/40 p-3 ${
              isDark ? 'bg-[#211A14]/70' : 'bg-[#F8EFE2]/80'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-amber-400/80 bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 shadow-sm">
                🍺 Phòng Uống Bia Giải Lao
              </span>
              <span className="rounded bg-[#006B68] px-1.5 py-0.5 text-[9px] font-bold text-[#FFC62F]">
                BIDV CHILL PUB
              </span>
            </div>

            {/* Draft Beer Bar Counter + Barrels + Fridge Illustration */}
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-gradient-to-r from-[#8B5A2B] via-[#A66E38] to-[#8B5A2B] px-3 py-1.5 text-[10px] font-bold text-amber-100 shadow-sm">
              <span>🛢️ Thùng Bia</span>
              <span className="rounded-full bg-[#004D4A] px-2 py-0.5 text-[#FFC62F]">
                🍺 Quầy Rót Bia 3 Vòi 🍺
              </span>
              <span>🧊 Tủ Bia</span>
            </div>

            {/* Pub Tables Area */}
            <div className="mt-2 flex flex-1 items-center justify-around">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-400/70 bg-white/90 text-base shadow-sm">
                🍺
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-amber-400/70 bg-white/90 text-base shadow-sm">
                🍻
              </div>
            </div>
          </div>

          {/* BOTTOM 46%: PHÒNG HỌP (MEETING) */}
          <div
            className={`relative flex flex-1 flex-col justify-between p-3 ${
              isDark ? 'bg-[#0C2A29]/80' : 'bg-[#E5F4F2]/85'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-[#B8D8D5] bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#005B58] shadow-sm">
                Phòng Họp (Meeting)
              </span>
              <span className="rounded bg-white px-2 py-0.5 text-[9.5px] font-bold text-[#006B68] border border-[#CBE2DF]">
                BIDV Board
              </span>
            </div>

            {/* Conference Table */}
            <div className="my-auto flex items-center justify-center">
              <div className="flex h-16 w-[78%] items-center justify-center rounded-2xl border-2 border-[#006B68]/50 bg-white/95 shadow-sm">
                <div className="h-1.5 w-2/3 rounded-full bg-[#006B68]/80" />
              </div>
            </div>
          </div>
        </div>

        {/* ========= 6 SMOOTHLY ANIMATED 2D BIDV AI ROBOTS OVERLAY ========= */}
        {agents.map((agent) => {
          const spot = getSpot2D(agent.id, agent.zone);
          const isSelected = agent.id === selectedAgentId;
          const isWorking = agent.status === 'working';
          const isChilling = !isWorking && agent.zone === 'lounge';

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => selectAgent(agent.id)}
              style={{
                left: `${spot.leftPct}%`,
                top: `${spot.topPct}%`,
              }}
              className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center transition-all duration-700 ease-in-out ${
                isSelected ? 'scale-110 z-20' : 'hover:scale-105'
              }`}
              title={`${agent.name} — ${agent.role}`}
            >
              {/* Floating Nameplate */}
              {showBadges && (
                <div
                  className={`mb-0.5 flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-sm whitespace-nowrap ${
                    isWorking
                      ? 'border-amber-400 bg-white text-[#004D4A] ring-2 ring-amber-400/40'
                      : isSelected
                      ? 'border-[#006B68] bg-[#006B68] text-white'
                      : 'border-[#B8D8D5] bg-white/95 text-[#0F2F2E]'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isWorking
                        ? 'animate-ping bg-orange-500'
                        : isSelected
                        ? 'bg-[#FFC62F]'
                        : 'bg-[#00A39B]'
                    }`}
                  />
                  <span>{agent.name}</span>
                </div>
              )}

              {/* BIDV AI Robot 2D Avatar */}
              <div
                className={`rounded-full p-0.5 transition ${
                  isWorking
                    ? 'ring-2 ring-amber-400 bg-amber-200/30'
                    : isSelected
                    ? 'ring-2 ring-[#006B68] bg-[#006B68]/10'
                    : ''
                }`}
              >
                <BidvRobotAvatar2D
                  isWorking={isWorking}
                  isChilling={isChilling}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Floating Bottom Toolbar */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex -translate-x-1/2 flex-nowrap items-center gap-1 rounded-xl border border-[#B8D8D5] bg-white/95 px-1.5 py-1 shadow-lg backdrop-blur-md whitespace-nowrap">
        <button
          type="button"
          onClick={() => setOfficeDisplayMode('3d')}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
          title="Chuyển sang mô hình 3D Isometric"
        >
          <Box className="h-3.5 w-3.5 text-[#006B68]" />
          <span>Chuyển sang 3D</span>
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
        >
          <Beer className="h-3.5 w-3.5 text-amber-500" />
          <span>Ra Phòng Bia (Khi Rảnh)</span>
        </button>

        <span className="h-3.5 w-px bg-[#D3E5E3]" />

        <button
          type="button"
          onClick={gatherAllToDesks}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#0F2F2E] transition hover:bg-[#E6F4F3] hover:text-[#006B68]"
        >
          <Users className="h-3.5 w-3.5 text-[#006B68]" />
          <span>Tập hợp về Bàn</span>
        </button>
      </div>
    </div>
  );
};
