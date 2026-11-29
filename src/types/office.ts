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

export type OfficeDisplayMode = '3d' | '2d';

export type ExecutionMode = 'demo' | 'live';

export type SidebarTab = 'control' | 'chat';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
  isLive?: boolean;
}

export type ProviderGroup = 'gemini' | 'gpt_open' | 'ollama';

export interface TokenUsageInfo {
  provider: string;
  providerGroup: ProviderGroup;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  rateLimit?: {
    remainingRequests?: number;
    limitRequests?: number;
    remainingTokens?: number;
    limitTokens?: number;
    resetRequests?: string;
    resetTokens?: string;
  };
}

export interface UsageRecord {
  id: string;
  timestamp: number;
  providerGroup: ProviderGroup;
  provider: string;
  model: string;
  agentName?: string;
  source: 'workflow' | 'chat' | 'test';
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface QuotaLimits {
  geminiFiveHourReq: number;
  geminiWeeklyReq: number;
  gptOpenFiveHourReq: number;
  gptOpenWeeklyReq: number;
}

export type AIModel =
  | 'OpenRouter Free (Auto)'
  | 'Groq Free - GPT-OSS 120B'
  | 'Groq Free - GPT-OSS 20B'
  | 'Gemini 3.5 Flash-Lite (Free)'
  | 'Gemini 4 Hydrogen (Free)'
  | 'Gemini 4 Argon'
  | 'Gemini 4 Neon'
  | 'Gemini 4 Carbon'
  | 'Local Ollama - Qwen2.5';

export const AI_MODELS: AIModel[] = [
  'OpenRouter Free (Auto)',
  'Groq Free - GPT-OSS 120B',
  'Groq Free - GPT-OSS 20B',
  'Gemini 3.5 Flash-Lite (Free)',
  'Gemini 4 Hydrogen (Free)',
  'Gemini 4 Argon',
  'Gemini 4 Neon',
  'Gemini 4 Carbon',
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
