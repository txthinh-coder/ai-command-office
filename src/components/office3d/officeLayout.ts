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
}

export const CUBICLE_PLACEMENTS: CubiclePlacement[] = [
  {
    agentId: 'arch-lead',
    label: '01',
    deskPos: [-7.0, 0, -2.7],
    seatSpot: { position: [-7.0, 0, -1.78], rotationY: Math.PI },
  },
  {
    agentId: 'netops-lead',
    label: '02',
    deskPos: [-3.2, 0, -2.7],
    seatSpot: { position: [-3.2, 0, -1.78], rotationY: Math.PI },
  },
  {
    agentId: 'ansible-dev',
    label: '03',
    deskPos: [0.6, 0, -2.7],
    seatSpot: { position: [0.6, 0, -1.78], rotationY: Math.PI },
  },
  {
    agentId: 'sec-auditor',
    label: '04',
    deskPos: [-7.0, 0, 2.5],
    seatSpot: { position: [-7.0, 0, 3.42], rotationY: Math.PI },
  },
  {
    agentId: 'verifier-qa',
    label: '05',
    deskPos: [-3.2, 0, 2.5],
    seatSpot: { position: [-3.2, 0, 3.42], rotationY: Math.PI },
  },
  {
    agentId: 'log-hunter',
    label: '06',
    deskPos: [0.6, 0, 2.5],
    seatSpot: { position: [0.6, 0, 3.42], rotationY: Math.PI },
  },
];

export const LOUNGE_SPOTS: Record<AgentId, SpotTransform> = {
  'arch-lead': { position: [4.75, 0, -2.35], rotationY: Math.PI * 0.45 },
  'netops-lead': { position: [6.85, 0, -2.15], rotationY: -Math.PI * 0.45 },
  'ansible-dev': { position: [7.35, 0, -0.35], rotationY: Math.PI * 0.35 },
  'sec-auditor': { position: [9.55, 0, -0.55], rotationY: -Math.PI * 0.5 },
  'verifier-qa': { position: [5.45, 0, -4.45], rotationY: Math.PI },
  'log-hunter': { position: [9.25, 0, -3.25], rotationY: -Math.PI * 0.5 },
};

export const MEETING_SPOTS: Record<AgentId, SpotTransform> = {
  'arch-lead': { position: [5.55, 0, 2.75], rotationY: 0 },
  'netops-lead': { position: [7.0, 0, 2.75], rotationY: 0 },
  'ansible-dev': { position: [8.45, 0, 2.75], rotationY: 0 },
  'sec-auditor': { position: [5.55, 0, 5.15], rotationY: Math.PI },
  'verifier-qa': { position: [7.0, 0, 5.15], rotationY: Math.PI },
  'log-hunter': { position: [8.45, 0, 5.15], rotationY: Math.PI },
};

export function getAgentTargetSpot(agentId: AgentId, zone: ZoneType): SpotTransform {
  if (zone === 'desk') {
    const cub = CUBICLE_PLACEMENTS.find((c) => c.agentId === agentId);
    if (cub) return cub.seatSpot;
  }
  if (zone === 'meeting') {
    return MEETING_SPOTS[agentId];
  }
  return LOUNGE_SPOTS[agentId];
}
