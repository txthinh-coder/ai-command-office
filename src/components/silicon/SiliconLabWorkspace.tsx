import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderSearch,
  Layers,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';
import {
  PERIODIC_ELEMENT_GROUPS,
  PERIODIC_SUBAGENTS,
  PeriodicAgentEntry,
} from '../../data/periodicAgents';
import { PixelSprite } from './PixelSprite';

type SiliconSubTab = 'graph' | 'warehouse';

interface AstRegion {
  name: string;
  color: string;
  nodeCount: number;
  fileCount: number;
}

interface AstNode {
  id: string;
  label: string;
  kind: 'file' | 'symbol';
  region: string;
  relPath: string;
  lines?: number;
  bytes?: number;
  parentId?: string;
}

interface AstWire {
  from: string;
  to: string;
  kind: 'contains' | 'import';
}

interface AstScanResponse {
  ok: boolean;
  rootPath: string;
  projectName: string;
  regions: AstRegion[];
  nodes: AstNode[];
  wires: AstWire[];
  stats: {
    totalFiles: number;
    totalSymbols: number;
    totalNodes: number;
    totalWires: number;
    cycles: number;
    totalBytes: number;
    estimatedRawTokens: number;
    compactGraphTokens: number;
    savedPct: number;
  };
  graphContextSummary: string;
  error?: string;
}

const REGION_PALETTE: Record<
  string,
  { stroke: string; fill: string; node: string; text: string; badge: string }
> = {
  blue: {
    stroke: '#38BDF8',
    fill: 'rgba(14, 165, 233, 0.08)',
    node: '#38BDF8',
    text: '#BAE6FD',
    badge: '#0EA5E9',
  },
  orange: {
    stroke: '#FB923C',
    fill: 'rgba(249, 115, 22, 0.08)',
    node: '#FB923C',
    text: '#FED7AA',
    badge: '#F97316',
  },
  emerald: {
    stroke: '#34D399',
    fill: 'rgba(16, 185, 129, 0.08)',
    node: '#34D399',
    text: '#A7F3D0',
    badge: '#10B981',
  },
  purple: {
    stroke: '#C084FC',
    fill: 'rgba(168, 85, 247, 0.08)',
    node: '#C084FC',
    text: '#E9D5FF',
    badge: '#A855F7',
  },
  cyan: {
    stroke: '#22D3EE',
    fill: 'rgba(6, 182, 212, 0.08)',
    node: '#22D3EE',
    text: '#CFFAFE',
    badge: '#06B6D4',
  },
  amber: {
    stroke: '#FACC15',
    fill: 'rgba(234, 179, 8, 0.08)',
    node: '#FACC15',
    text: '#FEF08A',
    badge: '#EAB308',
  },
};

function getRegionStyle(colorKey: string) {
  return REGION_PALETTE[colorKey] || REGION_PALETTE.blue;
}

interface PositionedNode extends AstNode {
  x: number;
  y: number;
  colorKey: string;
}

interface RegionBox {
  name: string;
  colorKey: string;
  x: number;
  y: number;
  w: number;
  h: number;
  nodeCount: number;
}

function computeGraphLayout(data: AstScanResponse | null): {
  nodes: PositionedNode[];
  boxes: RegionBox[];
} {
  if (!data || data.regions.length === 0) {
    return { nodes: [], boxes: [] };
  }

  const cols =
    data.regions.length <= 2
      ? data.regions.length
      : data.regions.length <= 6
      ? 3
      : 4;
  const cellW = 420;
  const cellH = 330;
  const padX = 56;
  const padY = 56;

  const positioned: PositionedNode[] = [];
  const boxes: RegionBox[] = [];

  data.regions.forEach((region, rIdx) => {
    const col = rIdx % cols;
    const row = Math.floor(rIdx / cols);
    const boxX = padX + col * (cellW + 34);
    const boxY = padY + row * (cellH + 34);

    boxes.push({
      name: region.name,
      colorKey: region.color,
      x: boxX,
      y: boxY,
      w: cellW,
      h: cellH,
      nodeCount: region.nodeCount,
    });

    const files = data.nodes.filter(
      (n) => n.region === region.name && n.kind === 'file'
    );
    const symbols = data.nodes.filter(
      (n) => n.region === region.name && n.kind === 'symbol'
    );

    const cx = boxX + cellW / 2;
    const cy = boxY + cellH / 2 + 8;

    if (files.length === 1) {
      const f = files[0];
      positioned.push({ ...f, x: cx, y: cy, colorKey: region.color });
      const syms = symbols.filter((s) => s.parentId === f.id);
      syms.forEach((sym, sIdx) => {
        const angle =
          (sIdx / Math.max(1, syms.length)) * Math.PI * 2 - Math.PI / 2;
        positioned.push({
          ...sym,
          x: cx + Math.cos(angle) * Math.min(132, cellW * 0.34),
          y: cy + Math.sin(angle) * Math.min(104, cellH * 0.32),
          colorKey: region.color,
        });
      });
    } else {
      const fCols = Math.min(3, Math.max(1, Math.ceil(Math.sqrt(files.length))));
      const fRows = Math.max(1, Math.ceil(files.length / fCols));
      const stepX = (cellW - 76) / Math.max(1, fCols);
      const stepY = (cellH - 86) / Math.max(1, fRows);

      files.forEach((f, fIdx) => {
        const fc = fIdx % fCols;
        const fr = Math.floor(fIdx / fCols);
        const fx = boxX + 42 + stepX * (fc + 0.5);
        const fy = boxY + 54 + stepY * (fr + 0.5);
        positioned.push({ ...f, x: fx, y: fy, colorKey: region.color });

        const syms = symbols.filter((s) => s.parentId === f.id);
        syms.forEach((sym, sIdx) => {
          const angle =
            (sIdx / Math.max(1, syms.length)) * Math.PI * 2 - Math.PI / 4;
          const r = files.length > 5 ? 40 : 54;
          positioned.push({
            ...sym,
            x: Math.max(boxX + 24, Math.min(boxX + cellW - 24, fx + Math.cos(angle) * r)),
            y: Math.max(boxY + 34, Math.min(boxY + cellH - 22, fy + Math.sin(angle) * (r * 0.72))),
            colorKey: region.color,
          });
        });
      });
    }
  });

  return { nodes: positioned, boxes };
}

export const SiliconLabWorkspace: React.FC = () => {
  const setTaskInput = useOfficeStore((s) => s.setTaskInput);
  const deployPeriodicAgents = useOfficeStore((s) => s.deployPeriodicAgents);

  const [activeSubTab, setActiveSubTab] = useState<SiliconSubTab>('graph');
  const [dirPathInput, setDirPathInput] = useState('');
  const [astData, setAstData] = useState<AstScanResponse | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const [nodeFilter, setNodeFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'file' | 'symbol'>('all');
  const [showZones, setShowZones] = useState(true);
  const [curvedWires, setCurvedWires] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [selectedNode, setSelectedNode] = useState<PositionedNode | null>(null);
  const [zoom, setZoom] = useState(0.92);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const draggingRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [enabledSubagentIds, setEnabledSubagentIds] = useState<string[]>(() =>
    PERIODIC_SUBAGENTS.filter((a) => a.defaultEnabled).map((a) => a.id)
  );

  const scanAst = useCallback(
    async (customPath?: string) => {
      setIsScanning(true);
      setScanError(null);
      try {
        const res = await fetch('/api/scan-ast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dirPath: (customPath ?? dirPathInput).trim() || undefined,
          }),
        });
        const json = (await res.json()) as AstScanResponse;
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        setAstData(json);
        if (!dirPathInput.trim()) {
          setDirPathInput(json.rootPath);
        }
        setSelectedNode(null);
        setPan({ x: 0, y: 0 });
        setZoom(0.92);
      } catch (err) {
        setScanError(err instanceof Error ? err.message : String(err));
      } finally {
        setIsScanning(false);
      }
    },
    [dirPathInput]
  );

  useEffect(() => {
    void scanAst('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const layout = useMemo(() => computeGraphLayout(astData), [astData]);

  const filteredNodes = useMemo(() => {
    const q = nodeFilter.trim().toLowerCase();
    return layout.nodes.filter((n) => {
      if (typeFilter !== 'all' && n.kind !== typeFilter) return false;
      if (
        q &&
        !n.label.toLowerCase().includes(q) &&
        !n.relPath.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [layout.nodes, nodeFilter, typeFilter]);

  const nodePosById = useMemo(() => {
    const map = new Map<string, PositionedNode>();
    layout.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [layout.nodes]);

  const visibleNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const visibleWires = useMemo(() => {
    if (!astData) return [];
    return astData.wires.filter(
      (w) => visibleNodeIds.has(w.from) && visibleNodeIds.has(w.to)
    );
  }, [astData, visibleNodeIds]);

  const handleToggleSubagent = (id: string) => {
    setEnabledSubagentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeploySelectedSquad = () => {
    const chosen = PERIODIC_SUBAGENTS.filter((a) =>
      enabledSubagentIds.includes(a.id)
    ).slice(0, 12);
    if (chosen.length === 0) return;
    deployPeriodicAgents(chosen);
    setToastMsg(
      `✓ Đã nạp ${chosen.length} Subagent vào Đội hình AI (Sảnh 3D/2D, Quy trình DAG & Chat)!`
    );
    window.setTimeout(() => setToastMsg(null), 4000);
  };

  const handleInjectAstContext = (node?: PositionedNode | null) => {
    if (!astData) return;
    const focusSnippet = node
      ? `\n\n[TRỌNG TÂM NODE ĐÃ CHỌN]\n- Loại: ${node.kind}\n- Tên: ${node.label}\n- Đường dẫn: ${node.relPath}\n- Vùng: ${node.region}`
      : '';
    const promptText = `Hãy phân tích kiến trúc dự án sau bằng bản đồ AST rút gọn (0-Token, tiết kiệm ${astData.stats.savedPct}% token) và đề xuất cải tiến cụ thể:\n\n${astData.graphContextSummary}${focusSnippet}`;
    setTaskInput(promptText);
    setToastMsg(
      `✓ Đã gửi bản đồ AST (${astData.stats.compactGraphTokens} tokens thay vì ~${astData.stats.estimatedRawTokens.toLocaleString()} tokens — tiết kiệm ${astData.stats.savedPct}%) vào ô Nhiệm vụ!`
    );
    window.setTimeout(() => setToastMsg(null), 4500);
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#0B0E14] font-mono text-slate-200 select-none">
      {/* Top SI · SILICON Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#10141D] px-3 py-1.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded border border-sky-400/70 bg-sky-950/80 text-xs font-extrabold text-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.35)]">
            Si
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold tracking-wider text-white">
                SI · SILICON LAB
              </span>
              <span className="rounded border border-sky-500/40 bg-sky-950/70 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-300">
                CODE GRAPH &amp; SUBAGENTS
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              {astData
                ? `${astData.projectName} • ${astData.stats.totalFiles} files • ${astData.stats.totalSymbols} symbols`
                : 'Đang quét AST cục bộ (0 Token)...'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="flex items-center gap-1 rounded border border-emerald-500/60 bg-emerald-950/60 px-2 py-0.5 font-bold text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            LIVE (0 TOKEN)
          </span>
          <span className="rounded border border-cyan-500/50 bg-cyan-950/60 px-2 py-0.5 font-bold text-cyan-300">
            LIVE AST
          </span>
          <span className="rounded border border-amber-500/60 bg-amber-950/50 px-2 py-0.5 font-bold text-amber-300">
            COMMUNITIES {astData?.regions.length ?? 0}
          </span>
          {astData && (
            <span className="rounded border border-emerald-400/70 bg-emerald-900/50 px-2 py-0.5 font-extrabold text-emerald-200">
              ⚡ {astData.stats.savedPct}% saved
            </span>
          )}
        </div>
      </div>

      {/* Sub-Navigation & Folder Loader */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0D1119] px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSubTab('graph')}
            className={`rounded px-2.5 py-1 text-[11px] font-bold tracking-wide transition ${
              activeSubTab === 'graph'
                ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.45)]'
                : 'border border-slate-700/80 bg-[#141926] text-slate-300 hover:border-sky-500/60 hover:text-white'
            }`}
          >
            GRAPH (LIVE AST 0 TOKEN)
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('warehouse')}
            className={`rounded px-2.5 py-1 text-[11px] font-bold tracking-wide transition ${
              activeSubTab === 'warehouse'
                ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.45)]'
                : 'border border-slate-700/80 bg-[#141926] text-slate-300 hover:border-emerald-500/60 hover:text-white'
            }`}
          >
            KHO {PERIODIC_SUBAGENTS.length} SUBAGENT ({enabledSubagentIds.length} BẬT)
          </button>
        </div>

        <div className="flex flex-1 min-w-[260px] max-w-[480px] items-center gap-1.5">
          <div className="relative flex-1">
            <FolderSearch className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={dirPathInput}
              onChange={(e) => setDirPathInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void scanAst(dirPathInput);
              }}
              placeholder="Nhập đường dẫn thư mục dự án để quét AST (0 Token)..."
              className="w-full rounded border border-slate-700 bg-[#080B10] py-1 pl-7 pr-2 text-[11px] text-sky-200 placeholder-slate-500 outline-none focus:border-sky-400"
            />
          </div>
          <button
            type="button"
            onClick={() => void scanAst(dirPathInput)}
            disabled={isScanning}
            className="flex items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isScanning ? 'animate-spin' : ''}`} />
            LOAD
          </button>
        </div>

        <div className="hidden xl:flex items-center gap-2.5 text-[10.5px] text-slate-400">
          <span>
            <strong className="text-sky-300">{astData?.stats.totalNodes ?? 0}</strong> nodes
          </span>
          <span>
            <strong className="text-amber-300">{astData?.stats.totalWires ?? 0}</strong> wires
          </span>
          <span>
            <strong className="text-rose-400">{astData?.stats.cycles ?? 0}</strong> cycles
          </span>
        </div>
      </div>

      {(toastMsg || scanError) && (
        <div
          className={`flex items-center justify-between border-b px-3 py-1.5 text-[11px] font-semibold ${
            scanError
              ? 'border-rose-500/40 bg-rose-950/60 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
          }`}
        >
          <span>{scanError || toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setScanError(null);
              setToastMsg(null);
            }}
            className="text-xs opacity-75 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* ==================== TAB 1: LIVE AST CODE GRAPH ==================== */}
      {activeSubTab === 'graph' ? (
        <div className="relative flex flex-1 flex-col overflow-hidden bg-[#080B10]">
          <div className="z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0D1119]/95 px-3 py-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={nodeFilter}
                  onChange={(e) => setNodeFilter(e.target.value)}
                  placeholder="Filter node / symbol..."
                  className="w-44 rounded border border-slate-700 bg-[#080B10] py-0.5 pl-6 pr-2 text-[11px] text-slate-200 outline-none focus:border-sky-400"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value as 'all' | 'file' | 'symbol')
                }
                className="rounded border border-slate-700 bg-[#080B10] px-2 py-0.5 text-[11px] text-slate-200 outline-none"
              >
                <option value="all">All types</option>
                <option value="file">Files only</option>
                <option value="symbol">Functions / Symbols</option>
              </select>
              <button
                type="button"
                onClick={() => setShowZones((v) => !v)}
                className={`rounded border px-2 py-0.5 font-bold ${
                  showZones
                    ? 'border-emerald-500/80 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                ZONES
              </button>
              <button
                type="button"
                onClick={() => setCurvedWires((v) => !v)}
                className={`rounded border px-2 py-0.5 font-bold ${
                  curvedWires
                    ? 'border-emerald-500/80 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                CURVED
              </button>
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className={`rounded border px-2 py-0.5 font-bold ${
                  showLabels
                    ? 'border-emerald-500/80 bg-emerald-950/60 text-emerald-300'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                LABELS
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(0.92);
                  setPan({ x: 0, y: 0 });
                }}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-bold text-slate-300 hover:border-sky-400 hover:text-white"
              >
                FIT
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleInjectAstContext(selectedNode)}
              disabled={!astData}
              className="flex items-center gap-1.5 rounded border border-emerald-400/70 bg-emerald-500/20 px-2.5 py-0.5 font-bold text-emerald-200 transition hover:bg-emerald-500 hover:text-slate-950 disabled:opacity-40"
            >
              <Send className="h-3 w-3" />
              Gửi AST 0-Token vào Prompt AI
            </button>
          </div>

          <div
            className="relative flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
            style={{
              backgroundColor: '#080B10',
              backgroundImage:
                'linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
            onWheel={(e) => {
              e.preventDefault();
              setZoom((z) =>
                Math.max(0.42, Math.min(1.85, z - e.deltaY * 0.0008))
              );
            }}
            onMouseDown={(e) => {
              draggingRef.current = {
                startX: e.clientX,
                startY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              };
            }}
            onMouseMove={(e) => {
              if (!draggingRef.current) return;
              setPan({
                x: draggingRef.current.origX + (e.clientX - draggingRef.current.startX),
                y: draggingRef.current.origY + (e.clientY - draggingRef.current.startY),
              });
            }}
            onMouseUp={() => {
              draggingRef.current = null;
            }}
            onMouseLeave={() => {
              draggingRef.current = null;
            }}
          >
            <svg className="h-full w-full">
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {showZones &&
                  layout.boxes.map((box) => {
                    const st = getRegionStyle(box.colorKey);
                    return (
                      <g key={box.name}>
                        <rect
                          x={box.x}
                          y={box.y}
                          width={box.w}
                          height={box.h}
                          fill={st.fill}
                          stroke={st.stroke}
                          strokeOpacity={0.35}
                          strokeWidth={1.2}
                          strokeDasharray="4 4"
                          rx={4}
                        />
                        <path
                          d={`M ${box.x} ${box.y + 16} L ${box.x} ${box.y} L ${box.x + 16} ${box.y}`}
                          fill="none"
                          stroke={st.stroke}
                          strokeWidth={2}
                        />
                        <path
                          d={`M ${box.x + box.w - 16} ${box.y} L ${box.x + box.w} ${box.y} L ${box.x + box.w} ${box.y + 16}`}
                          fill="none"
                          stroke={st.stroke}
                          strokeWidth={2}
                        />
                        <path
                          d={`M ${box.x} ${box.y + box.h - 16} L ${box.x} ${box.y + box.h} L ${box.x + 16} ${box.y + box.h}`}
                          fill="none"
                          stroke={st.stroke}
                          strokeWidth={2}
                        />
                        <path
                          d={`M ${box.x + box.w - 16} ${box.y + box.h} L ${box.x + box.w} ${box.y + box.h} L ${box.x + box.w} ${box.y + box.h - 16}`}
                          fill="none"
                          stroke={st.stroke}
                          strokeWidth={2}
                        />
                        <rect
                          x={box.x + 10}
                          y={box.y - 11}
                          width={Math.min(box.w - 20, box.name.length * 7.6 + 44)}
                          height={20}
                          fill="#0D121B"
                          stroke={st.stroke}
                          strokeOpacity={0.7}
                          rx={3}
                        />
                        <text
                          x={box.x + 18}
                          y={box.y + 3}
                          fill={st.text}
                          fontSize={11}
                          fontWeight={700}
                        >
                          {box.name} ({box.nodeCount})
                        </text>
                      </g>
                    );
                  })}

                {visibleWires.map((wire, idx) => {
                  const a = nodePosById.get(wire.from);
                  const b = nodePosById.get(wire.to);
                  if (!a || !b) return null;
                  const st = getRegionStyle(a.colorKey);
                  const mx = (a.x + b.x) / 2;
                  const my = (a.y + b.y) / 2 - (curvedWires ? 24 : 0);
                  const d = curvedWires
                    ? `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`
                    : `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
                  const isImport = wire.kind === 'import';
                  return (
                    <path
                      key={`${wire.from}-${wire.to}-${idx}`}
                      d={d}
                      fill="none"
                      stroke={isImport ? '#FACC15' : st.stroke}
                      strokeOpacity={isImport ? 0.55 : 0.48}
                      strokeWidth={isImport ? 1.5 : 1.15}
                      strokeDasharray={isImport ? '5 4' : undefined}
                    />
                  );
                })}

                {filteredNodes.map((node) => {
                  const st = getRegionStyle(node.colorKey);
                  const isSelected = selectedNode?.id === node.id;
                  const isFile = node.kind === 'file';
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNode(node);
                      }}
                    >
                      {isFile ? (
                        <>
                          <rect
                            x={-11}
                            y={-11}
                            width={22}
                            height={22}
                            fill="#0A101B"
                            stroke={isSelected ? '#FACC15' : st.node}
                            strokeWidth={isSelected ? 2.5 : 1.8}
                            rx={3}
                          />
                          <rect
                            x={-6}
                            y={-6}
                            width={12}
                            height={12}
                            fill={st.node}
                            rx={1.5}
                          />
                        </>
                      ) : (
                        <polygon
                          points="0,-6.5 6.5,0 0,6.5 -6.5,0"
                          fill={isSelected ? '#FACC15' : st.node}
                          stroke="#080B10"
                          strokeWidth={1.2}
                        />
                      )}

                      {showLabels && (
                        <g transform={`translate(${isFile ? 15 : 10}, 4)`}>
                          <rect
                            x={-3}
                            y={-11}
                            width={Math.min(180, node.label.length * 6.5 + 10)}
                            height={15}
                            fill="#0B111C"
                            fillOpacity={0.9}
                            stroke={isSelected ? '#FACC15' : st.stroke}
                            strokeOpacity={isSelected ? 0.95 : 0.45}
                            rx={2}
                          />
                          <text
                            x={2}
                            y={0}
                            fill={isFile ? '#FFFFFF' : st.text}
                            fontSize={isFile ? 10.5 : 9.5}
                            fontWeight={isFile ? 700 : 500}
                          >
                            {node.label.length > 26
                              ? `${node.label.slice(0, 25)}…`
                              : node.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {selectedNode && (
              <div className="absolute left-3 top-3 z-20 w-72 rounded-lg border border-sky-500/60 bg-[#0D1320]/95 p-3 text-[11px] shadow-xl backdrop-blur-md">
                <div className="flex items-center justify-between">
                  <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-sky-300">
                    {selectedNode.kind === 'file' ? 'FILE NODE' : 'SYMBOL NODE'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedNode(null)}
                    className="text-slate-400 hover:text-white"
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-1.5 font-bold text-white break-all">
                  {selectedNode.label}
                </div>
                <div className="mt-1 text-[10px] text-slate-400 break-all">
                  {selectedNode.relPath}
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-slate-300">
                  <span>Vùng: {selectedNode.region}</span>
                  {selectedNode.lines ? <span>• {selectedNode.lines} dòng</span> : null}
                  {selectedNode.bytes ? (
                    <span>• {(selectedNode.bytes / 1024).toFixed(1)} KB</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => handleInjectAstContext(selectedNode)}
                  className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded bg-emerald-500 px-2 py-1 text-[10.5px] font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <Zap className="h-3 w-3" />
                  Gửi ngữ cảnh Node này cho AI
                </button>
              </div>
            )}

            {astData && astData.regions.length > 0 && (
              <div className="absolute bottom-3 right-3 z-10 w-52 rounded border border-slate-700/80 bg-[#0B101A]/92 p-2.5 text-[10.5px] shadow-lg backdrop-blur-sm">
                <div className="mb-1.5 border-b border-slate-800 pb-1 text-[10px] font-bold tracking-wider text-slate-400">
                  WIRE REGIONS
                </div>
                <div className="max-h-36 space-y-1 overflow-y-auto">
                  {astData.regions.map((r) => {
                    const st = getRegionStyle(r.color);
                    return (
                      <div
                        key={r.name}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="flex items-center gap-1.5 truncate text-slate-300">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: st.badge }}
                          />
                          <span className="truncate">{r.name}</span>
                        </span>
                        <span className="text-slate-400">{r.nodeCount}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="absolute bottom-3 left-3 z-10 rounded border border-slate-800 bg-[#0B101A]/90 px-2.5 py-1 text-[10px] text-slate-400">
              Showing {filteredNodes.length}/{layout.nodes.length} nodes •{' '}
              {layout.boxes.length} regions • {showZones ? 'Zones' : 'No Zones'} •{' '}
              {curvedWires ? 'Bezier' : 'Straight'} • Zoom {Math.round(zoom * 100)}%
            </div>
          </div>
        </div>
      ) : (
        /* ==================== TAB 2: KHO SUBAGENT (BẢNG TUẦN HOÀN) ==================== */
        <div className="flex flex-1 min-h-0 overflow-hidden bg-[#0A0E16]">
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0E131E] px-3 py-2 text-[11px]">
              <div className="flex items-center gap-2 text-slate-300">
                <Layers className="h-4 w-4 text-sky-400" />
                <span>
                  Nhấp vào từng chuyên viên để <strong>Bật / Tắt</strong> — đã chọn{' '}
                  <strong className="text-emerald-300">
                    {enabledSubagentIds.length}/{PERIODIC_SUBAGENTS.length}
                  </strong>{' '}
                  agent (nạp tối đa 12 robot vào đội hình).
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setEnabledSubagentIds(
                      PERIODIC_SUBAGENTS.filter((a) => a.defaultEnabled).map((a) => a.id)
                    )
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10.5px] font-semibold text-slate-300 hover:border-sky-400 hover:text-white"
                >
                  Mặc định
                </button>
                <button
                  type="button"
                  onClick={handleDeploySelectedSquad}
                  disabled={enabledSubagentIds.length === 0}
                  className="flex items-center gap-1.5 rounded bg-gradient-to-r from-emerald-500 to-sky-500 px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.4)] transition hover:brightness-110 disabled:opacity-40"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  Nạp {Math.min(12, enabledSubagentIds.length)} Agent vào Đội Hình
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
                {PERIODIC_ELEMENT_GROUPS.map((group) => {
                  const groupAgents = PERIODIC_SUBAGENTS.filter(
                    (a) => a.elementSymbol === group.symbol
                  );
                  const activeInGroup = groupAgents.filter((a) =>
                    enabledSubagentIds.includes(a.id)
                  ).length;

                  return (
                    <div
                      key={group.symbol}
                      className="flex flex-col rounded-lg border bg-[#0E131F]/95 p-3 shadow-md"
                      style={{ borderColor: `${group.borderHex}66` }}
                    >
                      <div className="mb-2.5 flex items-center justify-between border-b border-slate-800 pb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-7 w-7 items-center justify-center rounded border text-xs font-extrabold"
                            style={{
                              borderColor: group.borderHex,
                              backgroundColor: group.badgeBgHex,
                              color: group.textHex,
                            }}
                          >
                            {group.symbol}
                          </span>
                          <div>
                            <div
                              className="text-xs font-extrabold"
                              style={{ color: group.textHex }}
                            >
                              {group.title}
                            </div>
                            <div className="text-[9.5px] text-slate-400">
                              {group.subtitle}
                            </div>
                          </div>
                        </div>
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                          {activeInGroup}/{groupAgents.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {groupAgents.map((entry: PeriodicAgentEntry) => {
                          const isEnabled = enabledSubagentIds.includes(entry.id);
                          return (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => handleToggleSubagent(entry.id)}
                              title={`${entry.name} (${entry.role})\nModel: ${entry.defaultModel}\nTệp: ${entry.artifactFile}\n${entry.mission}`}
                              className={`group relative flex flex-col items-center rounded-lg border p-2 text-center transition ${
                                isEnabled
                                  ? 'border-sky-400/80 bg-sky-950/40 shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                                  : 'border-slate-800 bg-[#0A0E17] opacity-60 hover:opacity-100 hover:border-slate-600'
                              }`}
                            >
                              <span
                                className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${
                                  isEnabled
                                    ? 'bg-emerald-400 shadow-[0_0_6px_#34D399]'
                                    : 'bg-slate-600'
                                }`}
                              />
                              <PixelSprite
                                hairColor={entry.hairColor}
                                suitColor={entry.suitColor}
                                visorColor={entry.visorColor}
                                accentColor={entry.accentColor}
                                size={36}
                                isActive={isEnabled}
                              />
                              <span className="mt-1.5 max-w-full truncate text-[10px] font-bold text-slate-100">
                                {entry.shortName}
                              </span>
                              <span className="max-w-full truncate text-[8.5px] text-slate-400">
                                {entry.role}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="hidden xl:flex w-44 shrink-0 flex-col items-center justify-between border-l border-sky-500/30 bg-gradient-to-b from-[#0A192F] via-[#0B1220] to-[#091526] p-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-sky-400/60 bg-sky-950/70 shadow-[0_0_18px_rgba(56,189,248,0.35)]">
              <Sparkles className="h-6 w-6 text-sky-300" />
            </div>
            <div>
              <div className="text-xs font-extrabold tracking-[0.2em] text-white">
                BIDV
              </div>
              <div className="mt-0.5 text-xs font-extrabold tracking-[0.18em] text-sky-300">
                SILICON LAB
              </div>
              <div className="mt-2 text-[9.5px] tracking-[0.16em] text-slate-400">
                PERIODIC AGENTS
              </div>
            </div>
            <div className="w-full space-y-1.5 border-t border-slate-800 pt-3 text-left text-[9.5px] text-sky-300/90">
              <div>• ZERO TOKEN AST</div>
              <div>• NETOPS &amp; PDQ</div>
              <div>• AUTO REPORT</div>
              <div>• SMART SQUAD</div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
