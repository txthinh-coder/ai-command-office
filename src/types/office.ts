export type AgentId = string;

export type AgentStatus = 'idle' | 'working';

export type ZoneType = 'desk' | 'lounge' | 'meeting';

export type ViewMode =
  | 'office'
  | 'split'
  | 'workflow'
  | 'packet-tracer'
  | 'office-docs'
  | 'silicon-lab';

export type OfficeTheme = 'dark' | 'light';

export type OfficeDisplayMode = '3d' | '2d';

export type UiLayoutMode = 'desktop' | 'mobile';

export type MobileTab =
  | 'office'
  | 'control'
  | 'chat'
  | 'workflow'
  | 'log'
  | 'packet-tracer'
  | 'office-docs'
  | 'silicon-lab';

export type ExecutionMode = 'demo' | 'live';

export type ContextMode = 'compact' | 'full';

export type SidebarTab = 'control' | 'agents';

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'text' | 'pdf' | 'video';
  textContent?: string;
  dataUrl?: string;
  base64?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
  isLive?: boolean;
  attachments?: AttachmentItem[];
  imageDataUrl?: string;
  videoUrl?: string;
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
  maxFiveHourTokens: number;
  autoStopOnLimit: boolean;
}

export type AIModel =
  | 'OpenRouter Free (Auto)'
  | 'Groq Free - GPT-OSS 120B'
  | 'Groq Free - GPT-OSS 20B'
  | 'Cloudflare Workers AI - GLM-4.7-Flash (Free)'
  | 'Cloudflare Workers AI - Gemma 4 26B (Free)'
  | 'NVIDIA NIM Free - Llama 3.3 70B'
  | 'Gemini 3.5 Flash-Lite (Free)'
  | 'Gemini 4 Hydrogen (Free)'
  | 'Gemini 4 Argon'
  | 'Gemini 4 Neon'
  | 'Gemini 4 Carbon'
  | 'Gemini Nano Banana 2.1 (Tạo Ảnh)'
  | 'Gemini 3.1 Flash-Lite Image (Tạo Ảnh Nhanh)'
  | 'Gemini Omni 1.2 Flash (Video / Hoạt họa)'
  | 'Local Ollama - Qwen2.5';

export const AI_MODELS: AIModel[] = [
  'OpenRouter Free (Auto)',
  'Groq Free - GPT-OSS 120B',
  'Groq Free - GPT-OSS 20B',
  'Cloudflare Workers AI - GLM-4.7-Flash (Free)',
  'Cloudflare Workers AI - Gemma 4 26B (Free)',
  'NVIDIA NIM Free - Llama 3.3 70B',
  'Gemini 3.5 Flash-Lite (Free)',
  'Gemini 4 Hydrogen (Free)',
  'Gemini 4 Argon',
  'Gemini 4 Neon',
  'Gemini 4 Carbon',
  'Gemini Nano Banana 2.1 (Tạo Ảnh)',
  'Gemini 3.1 Flash-Lite Image (Tạo Ảnh Nhanh)',
  'Gemini Omni 1.2 Flash (Video / Hoạt họa)',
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
  locked?: boolean;
}

export interface GeneratedArtifact {
  fileName: string;
  agentId: AgentId;
  agentName: string;
  model: string;
  content: string;
  imageDataUrl?: string;
  videoUrl?: string;
  mimeType?: string;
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
  logFilePath?: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  defaultPrompt: string;
}

export type TeamPresetId =
  | 'netops-topology'
  | 'it-report'
  | 'pdq-deploy'
  | 'web-studio'
  | 'game-studio'
  | 'media-studio'
  | 'infra-auto';

export interface CompletedProjectInfo {
  projectTitle: string;
  projectDir: string;
  fullPath?: string;
  mainFile: string;
  mainUrl?: string;
  isWebDemo: boolean;
  savedFiles: string[];
  completedAt: string;
  prompt: string;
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
