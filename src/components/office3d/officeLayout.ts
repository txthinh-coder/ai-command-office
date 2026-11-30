import { AgentId, ZoneType } from '../../types/office';

export interface SpotTransform {
  position: [number, number, number];
  rotationY: number;
}

export interface CubiclePlacement {
  agentId: AgentId;
  label: string;
  deskPos: [number, number, number];
  seatSpot: SpotTransform;
  scale: number;
}

const LOUNGE_SLOTS: SpotTransform[] = [
  { position: [4.75, 0, -2.35], rotationY: Math.PI * 0.45 },
  { position: [6.85, 0, -2.15], rotationY: -Math.PI * 0.45 },
  { position: [7.35, 0, -0.35], rotationY: Math.PI * 0.35 },
  { position: [9.55, 0, -0.55], rotationY: -Math.PI * 0.5 },
  { position: [5.45, 0, -4.45], rotationY: Math.PI },
  { position: [9.25, 0, -3.25], rotationY: -Math.PI * 0.5 },
  { position: [6.85, 0, -4.45], rotationY: Math.PI },
  { position: [8.25, 0, -4.45], rotationY: Math.PI },
  { position: [4.85, 0, -0.55], rotationY: Math.PI * 0.3 },
  { position: [6.0, 0, -0.85], rotationY: -Math.PI * 0.25 },
  { position: [8.6, 0, -2.35], rotationY: Math.PI * 0.7 },
  { position: [5.75, 0, -3.35], rotationY: Math.PI * 0.85 },
];

const MEETING_SLOTS: SpotTransform[] = [
  { position: [5.55, 0, 2.75], rotationY: 0 },
  { position: [7.0, 0, 2.75], rotationY: 0 },
  { position: [8.45, 0, 2.75], rotationY: 0 },
  { position: [5.55, 0, 5.15], rotationY: Math.PI },
  { position: [7.0, 0, 5.15], rotationY: Math.PI },
  { position: [8.45, 0, 5.15], rotationY: Math.PI },
  { position: [4.55, 0, 3.55], rotationY: Math.PI / 2 },
  { position: [4.55, 0, 4.4], rotationY: Math.PI / 2 },
  { position: [9.45, 0, 3.55], rotationY: -Math.PI / 2 },
  { position: [9.45, 0, 4.4], rotationY: -Math.PI / 2 },
  { position: [6.25, 0, 5.95], rotationY: Math.PI },
  { position: [7.75, 0, 5.95], rotationY: Math.PI },
];

export function buildCubiclePlacements(
  agentIds: AgentId[]
): CubiclePlacement[] {
  const count = Math.max(1, agentIds.length);
  const cols = count <= 6 ? 3 : count <= 9 ? 3 : 4;
  const rows = Math.ceil(count / cols);

  const xMin = cols === 4 ? -8.4 : -7.0;
  const xMax = cols === 4 ? 0.9 : 0.4;
  const zMin = rows <= 2 ? -3.6 : -4.4;
  const zMax = rows <= 2 ? 1.2 : 1.8;
  const scale = cols === 4 ? 0.8 : rows >= 3 ? 0.86 : 0.96;

  return agentIds.map((agentId, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = xMin + (col / (cols - 1)) * (xMax - xMin);
    const z =
      rows === 1 ? -0.1 : zMin + (row / (rows - 1)) * (zMax - zMin);

    return {
      agentId,
      label: String(index + 1).padStart(2, '0'),
      deskPos: [x, 0, z],
      seatSpot: {
        position: [x, 0, z + 0.92 * scale],
        rotationY: Math.PI,
      },
      scale,
    };
  });
}

export function getAgentTargetSpot(
  agentIndex: number,
  totalAgents: number,
  zone: ZoneType
): SpotTransform {
  const safeIndex = Math.max(0, agentIndex);
  if (zone === 'desk') {
    const dummyIds = Array.from({ length: Math.max(1, totalAgents) }, (_, i) =>
      String(i)
    );
    const placements = buildCubiclePlacements(dummyIds);
    return placements[safeIndex]?.seatSpot ?? placements[0].seatSpot;
  }
  if (zone === 'meeting') {
    return MEETING_SLOTS[safeIndex % MEETING_SLOTS.length];
  }
  return LOUNGE_SLOTS[safeIndex % LOUNGE_SLOTS.length];
}
