export type AgentId =
  | 'arch-lead'
  | 'netops-lead'
  | 'ansible-dev'
  | 'sec-auditor'
  | 'verifier-qa'
  | 'log-hunter';

export type AgentStatus = 'idle' | 'working';

export type ZoneType = 'desk' | 'lounge' | 'meeting';

export type ViewMode = 'office' | 'split' | 'workflow';

export type OfficeTheme = 'dark' | 'light';

export type ExecutionMode = 'demo' | 'live';

export type AIModel =
  | 'Gemini 4 Neon'
  | 'Gemini 4 Carbon'
  | 'Gemini 4 Argon'
  | 'Gemini 4 Hydrogen'
  | 'Local Ollama - Qwen2.5';

export const AI_MODELS: AIModel[] = [
  'Gemini 4 Neon',
  'Gemini 4 Carbon',
  'Gemini 4 Argon',
  'Gemini 4 Hydrogen',
  'Local Ollama - Qwen2.5',
];

export interface AgentState {
  id: AgentId;
  stepOrder: number;
  name: string;
  role: string;
  note: string;
  accentColor: string;
  shirtColor: string;
  model: AIModel;
  status: AgentStatus;
  zone: ZoneType;
  currentTask: string | null;
  outputFile: string;
  lastArtifact: string | null;
  actionSummary: string;
}

export interface GeneratedArtifact {
  fileName: string;
  agentId: AgentId;
  agentName: string;
  model: string;
  content: string;
  createdAt: string;
  isLive: boolean;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  agentId?: AgentId;
  agentName?: string;
  level: 'info' | 'start' | 'success' | 'artifact' | 'warn';
  message: string;
  artifact?: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  defaultPrompt: string;
}

export interface WorkflowState {
  isRunning: boolean;
  activeStepIndex: number;
  completedAgents: AgentId[];
  activeEdgeId: string | null;
  activePrompt: string | null;
}

/**
 * Serializable snapshot shape compatible with external APIs or `office_state.json`
 */
export interface OfficeStateSnapshot {
  projectId: string;
  agents: Array<{
    id: AgentId;
    model: AIModel;
    note?: string;
    status: AgentStatus;
    zone: ZoneType;
    currentTask: string | null;
    lastArtifact: string | null;
  }>;
  workflow: WorkflowState;
}
