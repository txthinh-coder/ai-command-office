import { create } from 'zustand';
import {
  AgentId,
  AgentState,
  AIModel,
  ChatMessage,
  ExecutionMode,
  GeneratedArtifact,
  LogEntry,
  OfficeDisplayMode,
  OfficeStateSnapshot,
  OfficeTheme,
  ProjectTemplate,
  QuotaLimits,
  SidebarTab,
  TokenUsageInfo,
  UsageRecord,
  ViewMode,
  WorkflowState,
  ZoneType,
} from '../types/office';

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'infra-auto',
    name: 'Infra Automation & Audit Suite',
    description: 'Kiểm tra cấu hình hệ thống, chuẩn hóa mạng và xuất playbook tự động hóa.',
    defaultPrompt: 'Kiểm tra cấu hình hệ thống và xuất script tự động hóa',
  },
  {
    id: 'zero-trust',
    name: 'Zero-Trust Cloud Hardening',
    description: 'Rà soát tường lửa, phân quyền IAM và triển khai chính sách bảo mật đa tầng.',
    defaultPrompt: 'Rà soát chính sách Zero-Trust, vá lỗ hổng cấu hình và xuất báo cáo kiểm toán',
  },
  {
    id: 'k8s-dr',
    name: 'Kubernetes DR & Failover Pipeline',
    description: 'Thiết kế phương án dự phòng cụm K8s, tự động hóa khôi phục và kiểm thử tải.',
    defaultPrompt: 'Lập kế hoạch Disaster Recovery cho cụm Kubernetes và kiểm thử failover',
  },
  {
    id: 'soc-triage',
    name: 'SOC Incident Triage & Remediation',
    description: 'Phân tích nhật ký bất thường, cô lập nút mạng và xác minh trạng thái sạch.',
    defaultPrompt: 'Truy vết bất thường trong log hệ thống và tạo kịch bản tự động cô lập dịch vụ',
  },
];

const INITIAL_AGENTS: AgentState[] = [
  {
    id: 'arch-lead',
    stepOrder: 1,
    name: 'Arch-Lead',
    role: 'Kiến trúc sư trưởng',
    note: 'Tiếp nhận yêu cầu, phân tích giải pháp tổng thể và xuất bản đặc tả kỹ thuật (spec.md).',
    accentColor: '#006B68',
    shirtColor: '#006B68',
    model: 'Gemini 4 Neon',
    status: 'idle',
    zone: 'lounge',
    currentTask: null,
    outputFile: 'spec.md',
    lastArtifact: null,
    actionSummary: 'Phân tích yêu cầu & thiết kế bản đặc tả kiến trúc hệ thống',
  },
  {
    id: 'netops-lead',
    stepOrder: 2,
    name: 'NetOps-Lead',
    role: 'Điều phối hạ tầng',
    note: 'Kiểm tra sơ đồ mạng, VLAN, tường lửa và chuẩn hóa cấu hình máy chủ (net_topology.yaml).',
    accentColor: '#00827E',
    shirtColor: '#006B68',
    model: 'Gemini 4 Carbon',
    status: 'idle',
    zone: 'lounge',
    currentTask: null,
    outputFile: 'net_topology.yaml',
    lastArtifact: null,
    actionSummary: 'Rà soát topology mạng, VLAN, định tuyến và cấu hình node',
  },
  {
    id: 'ansible-dev',
    stepOrder: 3,
    name: 'Ansible-Dev',
    role: 'Lập trình tự động',
    note: 'Viết mã kịch bản tự động hóa triển khai cấu hình hàng loạt an toàn (deploy_playbook.yml).',
    accentColor: '#0D9488',
    shirtColor: '#006B68',
    model: 'Gemini 4 Argon',
    status: 'idle',
    zone: 'lounge',
    currentTask: null,
    outputFile: 'deploy_playbook.yml',
    lastArtifact: null,
    actionSummary: 'Biên soạn playbook Ansible & script triển khai idempotent',
  },
  {
    id: 'sec-auditor',
    stepOrder: 4,
    name: 'Sec-Auditor',
    role: 'Kiểm toán bảo mật',
    note: 'Đánh giá tuân thủ tiêu chuẩn an toàn thông tin, quét lỗ hổng và xuất audit_report.json.',
    accentColor: '#D99B00',
    shirtColor: '#006B68',
    model: 'Gemini 4 Carbon',
    status: 'idle',
    zone: 'lounge',
    currentTask: null,
    outputFile: 'audit_report.json',
    lastArtifact: null,
    actionSummary: 'Quét cấu hình tuân thủ CIS Benchmark & kiểm tra lỗ hổng bảo mật',
  },
  {
    id: 'verifier-qa',
    stepOrder: 5,
    name: 'Verifier-QA',
    role: 'Kiểm thử chất lượng',
    note: 'Chạy kiểm thử giả lập (dry-run), đối chiếu kết quả đầu ra và xác nhận đạt chuẩn QA.',
    accentColor: '#007A76',
    shirtColor: '#006B68',
    model: 'Gemini 3.5 Flash-Lite (Free)',
    status: 'idle',
    zone: 'lounge',
    currentTask: null,
    outputFile: 'qa_verification.xml',
    lastArtifact: null,
    actionSummary: 'Chạy bộ kiểm thử dry-run & xác minh đầu ra trên môi trường staging',
  },
  {
    id: 'log-hunter',
    stepOrder: 6,
    name: 'Log-Hunter',
    role: 'Phân tích nhật ký',
    note: 'Thu thập nhật ký vận hành, phát hiện cảnh báo bất thường và tổng hợp báo cáo bàn giao.',
    accentColor: '#005C59',
    shirtColor: '#006B68',
    model: 'OpenRouter Free (Auto)',
    status: 'idle',
    zone: 'lounge',
    currentTask: null,
    outputFile: 'telemetry_digest.log',
    lastArtifact: null,
    actionSummary: 'Tổng hợp telemetry, kiểm tra cảnh báo & đóng gói báo cáo vận hành',
  },
];

function nowTimeString(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function nowFullTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function appendLogToServer(
  enabled: boolean,
  category: 'CHAT' | 'TASK' | 'WORK' | 'SYSTEM',
  actor: string | undefined,
  message: string
) {
  if (!enabled) return;
  void fetch('/api/logs/append', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category,
      actor,
      message,
      timestamp: nowFullTimestamp(),
    }),
  }).catch(() => {
    // Ignore when static preview is running without Vite middleware
  });
}

let logCounter = 1;
function makeLog(partial: Omit<LogEntry, 'id' | 'timestamp'>): LogEntry {
  logCounter += 1;
  return {
    id: `log-${Date.now()}-${logCounter}`,
    timestamp: nowTimeString(),
    ...partial,
  };
}

function buildDemoArtifactContent(agent: AgentState, prompt: string): string {
  switch (agent.id) {
    case 'arch-lead':
      return `# Đặc tả Kiến trúc Hệ thống (spec.md)\n\n- **Yêu cầu:** ${prompt}\n- **Phụ trách:** ${agent.name} (${agent.model})\n\n## 1. Mục tiêu\n- Chuẩn hóa kiểm tra cấu hình đa nút, đảm bảo tính nhất quán và khả năng rollback.\n- Tách biệt lớp mạng quản trị (MGMT) và lớp dịch vụ (APP/DB).\n\n## 2. Thành phần triển khai\n1. Inventory động & kiểm tra trạng thái kết nối SSH/TLS.\n2. Playbook cấu hình idempotent + kiểm định CIS Level 1.\n3. Thu thập telemetry tập trung sau triển khai.`;
    case 'netops-lead':
      return `# Sơ đồ & Chính sách Hạ tầng Mạng (net_topology.yaml)\nproject_prompt: "${prompt}"\nzones:\n  - name: mgmt_vlan_10\n    cidr: 10.20.10.0/24\n    allowed_ports: [22, 443, 9100]\n  - name: app_vlan_20\n    cidr: 10.20.20.0/24\n    load_balancer: haproxy-active-standby\nhealth_checks:\n  latency_threshold_ms: 15\n  tls_min_version: "1.3"`;
    case 'ansible-dev':
      return `---\n# Playbook tự động hóa triển khai (deploy_playbook.yml)\n- name: "${prompt}"\n  hosts: production_nodes\n  become: true\n  tasks:\n    - name: Kiểm tra cấu hình hệ thống & dịch vụ lõi\n      ansible.builtin.service_facts:\n    - name: Áp dụng tham số sysctl tối ưu và bảo mật\n      ansible.posix.sysctl:\n        name: net.ipv4.tcp_syncookies\n        value: "1"\n        state: present\n    - name: Xác nhận trạng thái dịch vụ sau cập nhật\n      ansible.builtin.command: systemctl is-system-running\n      changed_when: false`;
    case 'sec-auditor':
      return JSON.stringify(
        {
          report: 'BIDV TTCNTT Security Compliance Audit',
          prompt,
          auditor: agent.name,
          model: agent.model,
          benchmark: 'CIS Linux Server v2.0',
          summary: { passed: 42, warnings: 1, critical: 0 },
          status: 'APPROVED_FOR_STAGING',
        },
        null,
        2
      );
    case 'verifier-qa':
      return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="AI-Command-Office-QA" tests="4" failures="0" errors="0">\n  <testcase classname="InfraCheck" name="VerifyInventoryReachability" time="0.42" />\n  <testcase classname="AnsibleDryRun" name="CheckModeIdempotency" time="1.15" />\n  <testcase classname="SecurityGate" name="ZeroCriticalFindings" time="0.38" />\n  <testcase classname="RollbackTest" name="SnapshotRestoreValidation" time="0.89" />\n</testsuite>`;
    case 'log-hunter':
      return `[${nowTimeString()}] INFO  Log-Hunter (${agent.model}) khởi chạy tổng hợp telemetry\n[${nowTimeString()}] INFO  Yêu cầu: ${prompt}\n[${nowTimeString()}] PASS  0 cảnh báo lỗi mức CRITICAL trên 6/6 bước DAG\n[${nowTimeString()}] PASS  Tất cả 6 tệp đầu ra hợp lệ và sẵn sàng bàn giao vận hành.`;
  }
}

function makeInitialChatHistories(): Record<AgentId, ChatMessage[]> {
  const ts = nowTimeString();
  const makeWelcome = (agent: AgentState): ChatMessage[] => [
    {
      id: `welcome-${agent.id}`,
      role: 'assistant',
      timestamp: ts,
      model: agent.model,
      content: `Chào sếp! Mình là ${agent.name} (${agent.role}).\nNhiệm vụ của mình: ${agent.note}\nBạn cần mình hỗ trợ hay kiểm tra nội dung gì cứ nhắn trực tiếp nhé!`,
    },
  ];

  return {
    'arch-lead': makeWelcome(INITIAL_AGENTS[0]),
    'netops-lead': makeWelcome(INITIAL_AGENTS[1]),
    'ansible-dev': makeWelcome(INITIAL_AGENTS[2]),
    'sec-auditor': makeWelcome(INITIAL_AGENTS[3]),
    'verifier-qa': makeWelcome(INITIAL_AGENTS[4]),
    'log-hunter': makeWelcome(INITIAL_AGENTS[5]),
  };
}

function buildDemoChatReply(
  agent: AgentState,
  userMessage: string,
  latestArtifact?: GeneratedArtifact
): string {
  const lower = userMessage.toLowerCase();
  if (lower.includes('bia') || lower.includes('giải lao') || lower.includes('uống')) {
    return `🍺 Đã rõ sếp ơi! ${agent.name} đang nâng ly bia tươi giải lao ở góc Chill Pub đây. Khi nào sếp bấm chạy quy trình hoặc gọi về bàn là mình chạy vào xử lý ngay!`;
  }
  if (lower.includes('họp') || lower.includes('phòng họp')) {
    return `👍 Mình đã di chuyển sang Phòng Họp sẵn sàng báo cáo phần "${agent.role}" rồi ạ!`;
  }
  if (lower.includes('file') || lower.includes('kết quả') || lower.includes('xuất')) {
    if (latestArtifact) {
      return `📄 Mình vừa xuất tệp **${latestArtifact.fileName}** lúc ${latestArtifact.createdAt}. Bạn có thể bấm trực tiếp vào thẻ \`${latestArtifact.fileName}\` trên sơ đồ DAG để xem toàn bộ nội dung hoặc tải về nhé!`;
    }
    return `📄 Đầu ra chuẩn của bước ${agent.stepOrder} là tệp \`${agent.outputFile}\`. Hiện mình chưa chạy phiên mới — bạn bấm "Giao Việc & Chạy Quy Trình" hoặc chuyển sang chế độ AI Thật để mình tạo nội dung chi tiết nhé!`;
  }

  return `[${agent.name} • ${agent.role}]\nMình đã ghi nhận yêu cầu: "${userMessage}".\n\nTheo phạm vi công việc (${agent.note}), mình đề xuất:\n1. Rà soát nhanh hiện trạng đầu vào và tiêu chuẩn kỹ thuật BIDV.\n2. Chuẩn hóa tham số cho tệp đầu ra \`${agent.outputFile}\`.\n3. Phối hợp bàn giao sang bước tiếp theo trong luồng DAG.\n\n(Mẹo: Bật chế độ "AI Thật" ở thanh Header để mình trả lời trực tiếp bằng ${agent.model} nhé!)`;
}

const STORAGE_KEY_API = 'bidv_ai_office_gemini_key';
const STORAGE_KEY_GITHUB = 'bidv_ai_office_github_token';
const STORAGE_KEY_GROQ = 'bidv_ai_office_groq_key';
const STORAGE_KEY_OPENROUTER = 'bidv_ai_office_openrouter_key';
const STORAGE_KEY_OLLAMA = 'bidv_ai_office_ollama_url';
const STORAGE_KEY_OLLAMA_MODEL = 'bidv_ai_office_ollama_model';
const STORAGE_KEY_MODE = 'bidv_ai_office_exec_mode';
const STORAGE_KEY_USAGE = 'bidv_ai_office_usage_records_v1';
const STORAGE_KEY_QUOTA = 'bidv_ai_office_quota_limits_v1';
const STORAGE_KEY_DISPLAY_MODE = 'bidv_ai_office_display_mode';
const STORAGE_KEY_AUTO_LOG = 'bidv_ai_office_auto_save_logs';

const DEFAULT_QUOTA_LIMITS: QuotaLimits = {
  geminiFiveHourReq: 150,
  geminiWeeklyReq: 1000,
  gptOpenFiveHourReq: 150,
  gptOpenWeeklyReq: 1000,
};

function safeLoadUsageRecords(): UsageRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_USAGE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UsageRecord[];
    if (!Array.isArray(parsed)) return [];
    // Retain last 14 days
    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    return parsed.filter((r) => r && typeof r.timestamp === 'number' && r.timestamp >= cutoff);
  } catch {
    return [];
  }
}

function safeLoadQuotaLimits(): QuotaLimits {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_QUOTA);
    if (!raw) return DEFAULT_QUOTA_LIMITS;
    return { ...DEFAULT_QUOTA_LIMITS, ...(JSON.parse(raw) as Partial<QuotaLimits>) };
  } catch {
    return DEFAULT_QUOTA_LIMITS;
  }
}

function hasRequiredKeyForModel(
  modelLabel: string,
  state: {
    geminiApiKey: string;
    hasEnvGeminiKey: boolean;
    githubToken: string;
    hasEnvGithubToken: boolean;
    groqApiKey: string;
    hasEnvGroqKey: boolean;
    openRouterApiKey: string;
    hasEnvOpenRouterKey: boolean;
  }
): boolean {
  const lower = modelLabel.toLowerCase();
  if (lower.includes('ollama')) return true;
  if (lower.includes('github models')) {
    return Boolean(state.githubToken.trim()) || state.hasEnvGithubToken;
  }
  if (lower.includes('groq')) {
    return Boolean(state.groqApiKey.trim()) || state.hasEnvGroqKey;
  }
  if (lower.includes('openrouter')) {
    return Boolean(state.openRouterApiKey.trim()) || state.hasEnvOpenRouterKey;
  }
  return Boolean(state.geminiApiKey.trim()) || state.hasEnvGeminiKey;
}

function safeGetStorage(key: string, fallback = ''): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function safeSetStorage(key: string, value: string) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

let activeTimers: number[] = [];
let activeAbortController: AbortController | null = null;

function clearAllTimers() {
  activeTimers.forEach((t) => window.clearTimeout(t));
  activeTimers = [];
  if (activeAbortController) {
    activeAbortController.abort();
    activeAbortController = null;
  }
}

const ZONE_LABELS: Record<ZoneType, string> = {
  desk: 'Bàn làm việc',
  meeting: 'Phòng họp',
  lounge: 'Phòng uống bia',
};

interface OfficeStore {
  viewMode: ViewMode;
  officeDisplayMode: OfficeDisplayMode;
  officeTheme: OfficeTheme;
  showBadges: boolean;
  cameraResetToken: number;
  selectedProjectId: string;
  selectedAgentId: AgentId;
  taskInput: string;
  agents: AgentState[];
  workflow: WorkflowState;
  logs: LogEntry[];

  // Auto-save & manual export logs to logs/ directory
  autoSaveLogs: boolean;
  isSavingLog: boolean;
  lastSavedLogPath: string | null;

  // Live API & Artifact state
  executionMode: ExecutionMode;
  geminiApiKey: string;
  githubToken: string;
  groqApiKey: string;
  openRouterApiKey: string;
  ollamaUrl: string;
  ollamaModel: string;
  hasEnvGeminiKey: boolean;
  hasEnvGithubToken: boolean;
  hasEnvGroqKey: boolean;
  hasEnvOpenRouterKey: boolean;
  isApiModalOpen: boolean;
  generatedArtifacts: Record<string, GeneratedArtifact>;
  viewingArtifactFile: string | null;

  // Parallel Chat & Layout Panel visibility
  isChatPanelOpen: boolean;
  sidebarTab: SidebarTab;
  chatMessages: Record<AgentId, ChatMessage[]>;
  chatLoadingAgentId: AgentId | null;

  // Settings & Token Usage Quota state
  isSettingsModalOpen: boolean;
  usageRecords: UsageRecord[];
  quotaLimits: QuotaLimits;
  latestProviderRateLimits: Record<string, NonNullable<TokenUsageInfo['rateLimit']>>;

  setViewMode: (mode: ViewMode) => void;
  setOfficeDisplayMode: (mode: OfficeDisplayMode) => void;
  toggleAutoSaveLogs: () => void;
  exportLogsToFolder: () => Promise<void>;
  setChatPanelOpen: (open: boolean) => void;
  toggleChatPanel: () => void;
  setSettingsModalOpen: (open: boolean) => void;
  recordTokenUsage: (
    usage: TokenUsageInfo | undefined,
    meta: { agentName?: string; source: 'workflow' | 'chat' | 'test' }
  ) => void;
  setQuotaLimits: (limits: QuotaLimits) => void;
  resetUsageStats: () => void;
  setSidebarTab: (tab: SidebarTab) => void;
  sendChatMessage: (agentId: AgentId, text: string) => Promise<void>;
  clearAgentChat: (agentId: AgentId) => void;
  toggleOfficeTheme: () => void;
  toggleBadges: () => void;
  triggerCameraReset: () => void;
  selectAgent: (id: AgentId) => void;
  setProject: (projectId: string) => void;
  setTaskInput: (value: string) => void;
  setAgentModel: (id: AgentId, model: AIModel) => void;
  setAgentNote: (id: AgentId, note: string) => void;
  moveAgentToZone: (id: AgentId, zone: ZoneType) => void;
  sendIdleAgentsToLounge: () => void;
  gatherAllToDesks: () => void;
  startWorkflow: () => void;
  stopWorkflow: () => void;
  clearLogs: () => void;

  setExecutionMode: (mode: ExecutionMode) => void;
  setApiSettings: (settings: {
    geminiApiKey: string;
    githubToken: string;
    groqApiKey: string;
    openRouterApiKey: string;
    ollamaUrl: string;
    ollamaModel: string;
  }) => Promise<void>;
  setApiModalOpen: (open: boolean) => void;
  checkServerConfig: () => Promise<void>;
  openArtifactViewer: (fileName: string) => void;
  closeArtifactViewer: () => void;

  applyOfficeStateSnapshot: (snapshot: OfficeStateSnapshot) => void;
  exportOfficeStateSnapshot: () => OfficeStateSnapshot;
}

export const useOfficeStore = create<OfficeStore>((set, get) => ({
  viewMode: 'split',
  officeDisplayMode:
    safeGetStorage(STORAGE_KEY_DISPLAY_MODE, '3d') === '2d' ? '2d' : '3d',
  officeTheme: 'light',
  showBadges: true,
  autoSaveLogs: safeGetStorage(STORAGE_KEY_AUTO_LOG, 'on') !== 'off',
  isSavingLog: false,
  lastSavedLogPath: null,
  cameraResetToken: 0,
  selectedProjectId: PROJECT_TEMPLATES[0].id,
  selectedAgentId: 'arch-lead',
  taskInput: PROJECT_TEMPLATES[0].defaultPrompt,
  agents: INITIAL_AGENTS,
  workflow: {
    isRunning: false,
    activeStepIndex: -1,
    completedAgents: [],
    activeEdgeId: null,
    activePrompt: null,
  },
  logs: [
    makeLog({
      level: 'info',
      message:
        'Hệ thống AI Command Office (BIDV) đã khởi tạo — 6 Chuyên viên AI đang giải lao tại Phòng uống bia.',
    }),
    makeLog({
      level: 'info',
      message:
        'Hỗ trợ cả chế độ Mô phỏng (Demo) và AI Thật (Gemini 4 API + Local Ollama). Bấm "Cấu hình API" để thiết lập.',
    }),
  ],

  executionMode:
    safeGetStorage(STORAGE_KEY_MODE, 'demo') === 'live' ? 'live' : 'demo',
  geminiApiKey: safeGetStorage(STORAGE_KEY_API, ''),
  githubToken: safeGetStorage(STORAGE_KEY_GITHUB, ''),
  groqApiKey: safeGetStorage(STORAGE_KEY_GROQ, ''),
  openRouterApiKey: safeGetStorage(STORAGE_KEY_OPENROUTER, ''),
  ollamaUrl: safeGetStorage(STORAGE_KEY_OLLAMA, 'http://localhost:11434'),
  ollamaModel: safeGetStorage(STORAGE_KEY_OLLAMA_MODEL, 'qwen2.5'),
  hasEnvGeminiKey: false,
  hasEnvGithubToken: false,
  hasEnvGroqKey: false,
  hasEnvOpenRouterKey: false,
  isApiModalOpen: false,
  generatedArtifacts: {},
  viewingArtifactFile: null,

  isChatPanelOpen: true,
  sidebarTab: 'control',
  chatMessages: makeInitialChatHistories(),
  chatLoadingAgentId: null,

  isSettingsModalOpen: false,
  usageRecords: safeLoadUsageRecords(),
  quotaLimits: safeLoadQuotaLimits(),
  latestProviderRateLimits: {},

  setViewMode: (viewMode) => set({ viewMode }),

  setOfficeDisplayMode: (officeDisplayMode) => {
    safeSetStorage(STORAGE_KEY_DISPLAY_MODE, officeDisplayMode);
    set({ officeDisplayMode });
  },

  toggleAutoSaveLogs: () =>
    set((s) => {
      const next = !s.autoSaveLogs;
      safeSetStorage(STORAGE_KEY_AUTO_LOG, next ? 'on' : 'off');
      return {
        autoSaveLogs: next,
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'info',
            message: next
              ? 'Đã BẬT tự động lưu nhật ký chat, giao việc và làm việc vào thư mục logs/.'
              : 'Đã TẮT tự động lưu nhật ký vào thư mục logs/.',
          }),
        ],
      };
    }),

  exportLogsToFolder: async () => {
    const s = get();
    if (s.isSavingLog) return;
    set({ isSavingLog: true });

    const todayPrefix = nowFullTimestamp().slice(0, 10);
    const lines: string[] = [];

    lines.push(`[${nowFullTimestamp()}] --- 1. NHAT KY GIAO VIEC & HOAT DONG 6 CHUYEN VIEN AI ---`);
    s.logs.forEach((l) => {
      const actor = l.agentName ? ` [${l.agentName}]` : '';
      const art = l.artifact ? ` [FILE: ${l.artifact}]` : '';
      lines.push(
        `[${todayPrefix} ${l.timestamp}] [${l.level.toUpperCase()}]${actor} ${l.message}${art}`
      );
    });

    lines.push('');
    lines.push(`[${nowFullTimestamp()}] --- 2. LICH SU CHAT VOI 6 CHUYEN VIEN AI ---`);
    s.agents.forEach((agent) => {
      const msgs = s.chatMessages[agent.id] ?? [];
      if (msgs.length === 0) return;
      lines.push(`[${nowFullTimestamp()}] === Kenh Chat: ${agent.name} (${agent.role} | ${agent.model}) ===`);
      msgs.forEach((m) => {
        const sender = m.role === 'user' ? 'Nguoi dung' : agent.name;
        const cleanBody = m.content.replace(/\r?\n/g, ' | ');
        lines.push(`[${todayPrefix} ${m.timestamp}] [CHAT] [${sender}] ${cleanBody}`);
      });
    });

    const artifacts = Object.values(s.generatedArtifacts);
    if (artifacts.length > 0) {
      lines.push('');
      lines.push(`[${nowFullTimestamp()}] --- 3. DANH SACH TEP KET QUA DA TAO ---`);
      artifacts.forEach((a) => {
        lines.push(
          `[${todayPrefix} ${a.createdAt}] [ARTIFACT] [${a.agentName} | ${a.model}] ${a.fileName} (${a.content.length} ky tu)`
        );
      });
    }

    try {
      const res = await fetch('/api/logs/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        file?: string;
        lineCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      set((curr) => ({
        isSavingLog: false,
        lastSavedLogPath: data.file ?? 'logs/',
        logs: [
          ...curr.logs.slice(-60),
          makeLog({
            level: 'success',
            message: `✓ Đã lưu toàn bộ nhật ký (${data.lineCount ?? lines.length} dòng) vào ${data.file}`,
          }),
        ],
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      set((curr) => ({
        isSavingLog: false,
        logs: [
          ...curr.logs.slice(-60),
          makeLog({
            level: 'warn',
            message: `Không thể lưu log vào thư mục logs/: ${msg}`,
          }),
        ],
      }));
    }
  },

  setChatPanelOpen: (isChatPanelOpen) => set({ isChatPanelOpen }),

  toggleChatPanel: () => set((s) => ({ isChatPanelOpen: !s.isChatPanelOpen })),

  setSettingsModalOpen: (isSettingsModalOpen) => set({ isSettingsModalOpen }),

  recordTokenUsage: (usage, meta) => {
    if (!usage) return;
    const entry: UsageRecord = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      providerGroup: usage.providerGroup,
      provider: usage.provider,
      model: usage.model,
      agentName: meta.agentName,
      source: meta.source,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.totalTokens,
    };
    set((s) => {
      const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
      const updated = [
        ...s.usageRecords.filter((r) => r.timestamp >= cutoff),
        entry,
      ].slice(-1500);
      safeSetStorage(STORAGE_KEY_USAGE, JSON.stringify(updated));
      return {
        usageRecords: updated,
        latestProviderRateLimits: usage.rateLimit
          ? {
              ...s.latestProviderRateLimits,
              [usage.provider]: usage.rateLimit,
            }
          : s.latestProviderRateLimits,
      };
    });
  },

  setQuotaLimits: (quotaLimits) => {
    safeSetStorage(STORAGE_KEY_QUOTA, JSON.stringify(quotaLimits));
    set({ quotaLimits });
  },

  resetUsageStats: () => {
    safeSetStorage(STORAGE_KEY_USAGE, '');
    set({ usageRecords: [], latestProviderRateLimits: {} });
  },

  setSidebarTab: (sidebarTab) => set({ sidebarTab }),

  clearAgentChat: (agentId) =>
    set((s) => {
      const agent = s.agents.find((a) => a.id === agentId) ?? INITIAL_AGENTS[0];
      return {
        chatMessages: {
          ...s.chatMessages,
          [agentId]: [
            {
              id: `welcome-reset-${Date.now()}`,
              role: 'assistant',
              timestamp: nowTimeString(),
              model: agent.model,
              content: `Đã làm mới khung chat! Mình là ${agent.name} (${agent.role}) — bạn cần trao đổi nội dung gì tiếp theo?`,
            },
          ],
        },
      };
    }),

  sendChatMessage: async (agentId, rawText) => {
    const text = rawText.trim();
    if (!text) return;

    const state = get();
    const agent = state.agents.find((a) => a.id === agentId);
    if (!agent || state.chatLoadingAgentId === agentId) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: nowTimeString(),
    };

    // Quick natural-language movement cue in 3D office
    const lower = text.toLowerCase();
    const zoneHint: ZoneType | null = lower.includes('phòng họp')
      ? 'meeting'
      : lower.includes('uống bia') || lower.includes('giải lao')
      ? 'lounge'
      : lower.includes('về bàn') || lower.includes('bàn làm việc')
      ? 'desk'
      : null;

    set((s) => ({
      selectedAgentId: agentId,
      chatLoadingAgentId: agentId,
      agents: zoneHint
        ? s.agents.map((a) => (a.id === agentId ? { ...a, zone: zoneHint } : a))
        : s.agents,
      chatMessages: {
        ...s.chatMessages,
        [agentId]: [...(s.chatMessages[agentId] ?? []), userMsg],
      },
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          agentId,
          agentName: agent.name,
          level: 'info',
          message: `Chat tới ${agent.name}: "${text.slice(0, 65)}${text.length > 65 ? '...' : ''}"`,
        }),
      ],
    }));

    appendLogToServer(
      get().autoSaveLogs,
      'CHAT',
      `User -> ${agent.name}`,
      text
    );

    const latestArtifact = state.generatedArtifacts[agent.outputFile] ?? null;

    // LIVE AI CHAT MODE
    if (state.executionMode === 'live') {
      if (!hasRequiredKeyForModel(agent.model, state)) {
        set((s) => ({
          chatLoadingAgentId: null,
          isApiModalOpen: true,
          chatMessages: {
            ...s.chatMessages,
            [agentId]: [
              ...(s.chatMessages[agentId] ?? []),
              {
                id: `msg-err-${Date.now()}`,
                role: 'assistant',
                timestamp: nowTimeString(),
                content: `⚠️ Model "${agent.model}" cần API Key tương ứng ở chế độ AI Thật. Bạn nhập key trong hộp thoại vừa mở (hoặc chọn model Free khác / chế độ Demo) để chat ngay nhé!`,
              },
            ],
          },
        }));
        return;
      }

      try {
        const updatedHistory = [...(get().chatMessages[agentId] ?? [])].map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch('/api/agent-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            agentId: agent.id,
            agentName: agent.name,
            agentRole: agent.role,
            agentNote: agent.note,
            modelLabel: agent.model,
            messages: updatedHistory,
            projectPrompt: state.taskInput,
            latestArtifact: latestArtifact
              ? { fileName: latestArtifact.fileName, content: latestArtifact.content }
              : null,
            apiKey: state.geminiApiKey || undefined,
            githubToken: state.githubToken || undefined,
            groqApiKey: state.groqApiKey || undefined,
            openRouterApiKey: state.openRouterApiKey || undefined,
            ollamaUrl: state.ollamaUrl || undefined,
            ollamaModel: state.ollamaModel || undefined,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          resolvedModel?: string;
          usage?: TokenUsageInfo;
          error?: string;
        };

        if (!res.ok || data.error) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }

        get().recordTokenUsage(data.usage, {
          agentName: agent.name,
          source: 'chat',
        });

        const assistantMsg: ChatMessage = {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'Mình đã tiếp nhận yêu cầu của bạn.',
          timestamp: nowTimeString(),
          model: `${agent.model}${data.resolvedModel ? ` (${data.resolvedModel})` : ''}`,
          isLive: true,
        };

        appendLogToServer(
          get().autoSaveLogs,
          'CHAT',
          `${agent.name} (${assistantMsg.model ?? agent.model})`,
          assistantMsg.content
        );

        set((s) => ({
          chatLoadingAgentId: null,
          chatMessages: {
            ...s.chatMessages,
            [agentId]: [...(s.chatMessages[agentId] ?? []), assistantMsg],
          },
        }));
        return;
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        set((s) => ({
          chatLoadingAgentId: null,
          chatMessages: {
            ...s.chatMessages,
            [agentId]: [
              ...(s.chatMessages[agentId] ?? []),
              {
                id: `msg-a-err-${Date.now()}`,
                role: 'assistant',
                timestamp: nowTimeString(),
                content: `⚠️ Không thể kết nối AI thật (${errMsg}). Bạn có thể kiểm tra lại Cấu hình API hoặc chuyển sang chế độ Demo.`,
              },
            ],
          },
        }));
        return;
      }
    }

    // DEMO CHAT MODE (smooth 650ms simulated reply)
    window.setTimeout(() => {
      const current = get();
      const freshAgent = current.agents.find((a) => a.id === agentId) ?? agent;
      const replyText = buildDemoChatReply(
        freshAgent,
        text,
        current.generatedArtifacts[freshAgent.outputFile]
      );
      const assistantMsg: ChatMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: replyText,
        timestamp: nowTimeString(),
        model: `${freshAgent.model} (Demo)`,
        isLive: false,
      };
      appendLogToServer(
        get().autoSaveLogs,
        'CHAT',
        `${freshAgent.name} (Demo)`,
        replyText
      );
      set((s) => ({
        chatLoadingAgentId: null,
        chatMessages: {
          ...s.chatMessages,
          [agentId]: [...(s.chatMessages[agentId] ?? []), assistantMsg],
        },
      }));
    }, 650);
  },

  toggleOfficeTheme: () =>
    set((s) => ({ officeTheme: s.officeTheme === 'dark' ? 'light' : 'dark' })),

  toggleBadges: () => set((s) => ({ showBadges: !s.showBadges })),

  triggerCameraReset: () =>
    set((s) => ({ cameraResetToken: s.cameraResetToken + 1 })),

  selectAgent: (selectedAgentId) => set({ selectedAgentId }),

  setProject: (projectId) => {
    const project = PROJECT_TEMPLATES.find((p) => p.id === projectId);
    set((s) => ({
      selectedProjectId: projectId,
      taskInput: project ? project.defaultPrompt : s.taskInput,
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'info',
          message: `Đã chuyển ngữ cảnh dự án sang "${project?.name ?? projectId}".`,
        }),
      ],
    }));
  },

  setTaskInput: (taskInput) => set({ taskInput }),

  setAgentModel: (id, model) =>
    set((s) => {
      const target = s.agents.find((a) => a.id === id);
      return {
        agents: s.agents.map((a) => (a.id === id ? { ...a, model } : a)),
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: id,
            agentName: target?.name,
            level: 'info',
            message: `Cập nhật model cho ${target?.name ?? id} → ${model}`,
          }),
        ],
      };
    }),

  setAgentNote: (id, note) =>
    set((s) => ({
      agents: s.agents.map((a) => (a.id === id ? { ...a, note } : a)),
    })),

  moveAgentToZone: (id, zone) =>
    set((s) => {
      const target = s.agents.find((a) => a.id === id);
      if (!target) return s;
      return {
        agents: s.agents.map((a) => (a.id === id ? { ...a, zone } : a)),
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: id,
            agentName: target.name,
            level: 'info',
            message: `Điều hướng thủ công ${target.name} tới ${ZONE_LABELS[zone]}.`,
          }),
        ],
      };
    }),

  sendIdleAgentsToLounge: () =>
    set((s) => ({
      agents: s.agents.map((a) =>
        a.status === 'idle' ? { ...a, zone: 'lounge' } : a
      ),
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'info',
          message: 'Đã mời toàn bộ nhân sự đang rảnh ra Phòng uống bia giải lao!',
        }),
      ],
    })),

  gatherAllToDesks: () =>
    set((s) => ({
      agents: s.agents.map((a) => ({ ...a, zone: 'desk' })),
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'info',
          message: 'Tập hợp toàn bộ 6 Chuyên viên AI về vị trí Bàn làm việc (Cubicles).',
        }),
      ],
    })),

  clearLogs: () =>
    set({
      logs: [
        makeLog({
          level: 'info',
          message: 'Đã làm sạch nhật ký hoạt động.',
        }),
      ],
    }),

  setExecutionMode: (executionMode) => {
    safeSetStorage(STORAGE_KEY_MODE, executionMode);
    set((s) => ({
      executionMode,
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'info',
          message:
            executionMode === 'live'
              ? 'Đã chuyển sang chế độ AI THẬT (Live Gemini 4 API / Local Ollama).'
              : 'Đã chuyển sang chế độ MÔ PHỎNG (Demo nhanh).',
        }),
      ],
    }));
  },

  setApiSettings: async ({
    geminiApiKey,
    githubToken,
    groqApiKey,
    openRouterApiKey,
    ollamaUrl,
    ollamaModel,
  }) => {
    const cleanGemini = geminiApiKey.trim();
    const cleanGithub = githubToken.trim();
    const cleanGroq = groqApiKey.trim();
    const cleanOpenRouter = openRouterApiKey.trim();
    const cleanOllama = ollamaUrl.trim() || 'http://localhost:11434';
    const cleanOllamaModel = ollamaModel.trim() || 'qwen2.5';
    safeSetStorage(STORAGE_KEY_API, cleanGemini);
    safeSetStorage(STORAGE_KEY_GITHUB, cleanGithub);
    safeSetStorage(STORAGE_KEY_GROQ, cleanGroq);
    safeSetStorage(STORAGE_KEY_OPENROUTER, cleanOpenRouter);
    safeSetStorage(STORAGE_KEY_OLLAMA, cleanOllama);
    safeSetStorage(STORAGE_KEY_OLLAMA_MODEL, cleanOllamaModel);

    let savedToDotEnv = false;
    try {
      const res = await fetch('/api/save-env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: cleanGemini,
          githubToken: cleanGithub,
          groqApiKey: cleanGroq,
          openRouterApiKey: cleanOpenRouter,
          ollamaUrl: cleanOllama,
          ollamaModel: cleanOllamaModel,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          saved?: boolean;
          hasEnvGeminiKey?: boolean;
          hasEnvGithubToken?: boolean;
          hasEnvGroqKey?: boolean;
          hasEnvOpenRouterKey?: boolean;
        };
        savedToDotEnv = Boolean(data.saved);
        set({
          hasEnvGeminiKey: Boolean(data.hasEnvGeminiKey),
          hasEnvGithubToken: Boolean(data.hasEnvGithubToken),
          hasEnvGroqKey: Boolean(data.hasEnvGroqKey),
          hasEnvOpenRouterKey: Boolean(data.hasEnvOpenRouterKey),
        });
      }
    } catch {
      // Ignore when dev server proxy isn't running
    }

    set((s) => ({
      geminiApiKey: cleanGemini,
      githubToken: cleanGithub,
      groqApiKey: cleanGroq,
      openRouterApiKey: cleanOpenRouter,
      ollamaUrl: cleanOllama,
      ollamaModel: cleanOllamaModel,
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'success',
          message: savedToDotEnv
            ? 'Đã lưu cấu hình API & Local Ollama vào trình duyệt và tự động ghi vào file .env!'
            : 'Đã lưu cấu hình API & Local Ollama vào bộ nhớ cục bộ của trình duyệt.',
        }),
      ],
    }));
  },

  setApiModalOpen: (isApiModalOpen) => set({ isApiModalOpen }),

  checkServerConfig: async () => {
    try {
      const res = await fetch('/api/config-status');
      if (!res.ok) return;
      const data = (await res.json()) as {
        hasEnvGeminiKey?: boolean;
        hasEnvGithubToken?: boolean;
        hasEnvGroqKey?: boolean;
        hasEnvOpenRouterKey?: boolean;
        ollamaUrl?: string;
        ollamaModel?: string;
      };
      set((s) => ({
        hasEnvGeminiKey: Boolean(data.hasEnvGeminiKey),
        hasEnvGithubToken: Boolean(data.hasEnvGithubToken),
        hasEnvGroqKey: Boolean(data.hasEnvGroqKey),
        hasEnvOpenRouterKey: Boolean(data.hasEnvOpenRouterKey),
        ollamaUrl: s.ollamaUrl || data.ollamaUrl || 'http://localhost:11434',
        ollamaModel: s.ollamaModel || data.ollamaModel || 'qwen2.5',
      }));
    } catch {
      // Dev server middleware unavailable (e.g., static preview)
    }
  },

  openArtifactViewer: (fileName) => set({ viewingArtifactFile: fileName }),

  closeArtifactViewer: () => set({ viewingArtifactFile: null }),

  stopWorkflow: () => {
    clearAllTimers();
    set((s) => ({
      agents: s.agents.map((a) => ({
        ...a,
        status: 'idle',
        zone: 'lounge',
        currentTask: null,
      })),
      workflow: {
        ...s.workflow,
        isRunning: false,
        activeStepIndex: -1,
        activeEdgeId: null,
      },
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'warn',
          message: 'Quy trình đã được dừng thủ công. Các chuyên viên trở lại Phòng uống bia.',
        }),
      ],
    }));
  },

  startWorkflow: () => {
    const state = get();
    if (state.workflow.isRunning) return;

    clearAllTimers();
    const promptText =
      state.taskInput.trim() || 'Kiểm tra cấu hình hệ thống và xuất script tự động hóa';
    const orderedAgents = [...state.agents].sort((a, b) => a.stepOrder - b.stepOrder);

    appendLogToServer(
      state.autoSaveLogs,
      'TASK',
      state.executionMode === 'live' ? 'Giao việc (AI Thật)' : 'Giao việc (Demo)',
      promptText
    );

    // ================= LIVE AI EXECUTION MODE =================
    if (state.executionMode === 'live') {
      const missingAgent = orderedAgents.find(
        (a) => !hasRequiredKeyForModel(a.model, state)
      );
      if (missingAgent) {
        set((s) => ({
          isApiModalOpen: true,
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              level: 'warn',
              message: `Agent ${missingAgent.name} đang chọn "${missingAgent.model}" nhưng chưa có API Key tương ứng. Hãy nhập key miễn phí trong Cấu hình API (hoặc chuyển tất cả Agent sang model đã có key / chế độ Demo).`,
            }),
          ],
        }));
        return;
      }

      const controller = new AbortController();
      activeAbortController = controller;

      set((s) => ({
        agents: s.agents.map((a) => ({
          ...a,
          status: 'idle',
          zone: 'lounge',
          currentTask: null,
          lastArtifact: null,
        })),
        generatedArtifacts: {},
        workflow: {
          isRunning: true,
          activeStepIndex: -1,
          completedAgents: [],
          activeEdgeId: null,
          activePrompt: promptText,
        },
        logs: [
          ...s.logs.slice(-50),
          makeLog({
            level: 'start',
            message: `[LIVE AI] Bắt đầu quy trình 6 bước thật: "${promptText}"`,
          }),
        ],
      }));

      void (async () => {
        const previousOutputs: Array<{
          agentName: string;
          fileName: string;
          content: string;
        }> = [];

        for (let index = 0; index < orderedAgents.length; index += 1) {
          if (controller.signal.aborted) return;
          const latestState = get();
          const agent =
            latestState.agents.find((a) => a.id === orderedAgents[index].id) ??
            orderedAgents[index];
          const prevAgent = index > 0 ? orderedAgents[index - 1] : null;
          const incomingEdgeId = prevAgent ? `edge-${prevAgent.id}-${agent.id}` : null;

          // Move agent to desk & activate node
          set((s) => ({
            selectedAgentId: agent.id,
            agents: s.agents.map((a) =>
              a.id === agent.id
                ? {
                    ...a,
                    status: 'working',
                    zone: 'desk',
                    currentTask: a.note || a.actionSummary,
                  }
                : a
            ),
            workflow: {
              ...s.workflow,
              activeStepIndex: index,
              activeEdgeId: incomingEdgeId,
            },
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                agentId: agent.id,
                agentName: agent.name,
                level: 'start',
                message: `[Bước ${index + 1}/6] ${agent.name} đang gọi ${agent.model} xử lý thật...`,
              }),
            ],
          }));

          try {
            const res = await fetch('/api/agent-run', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                agentId: agent.id,
                agentName: agent.name,
                agentRole: agent.role,
                agentNote: agent.note,
                modelLabel: agent.model,
                outputFile: agent.outputFile,
                projectPrompt: promptText,
                previousOutputs,
                apiKey: latestState.geminiApiKey || undefined,
                githubToken: latestState.githubToken || undefined,
                groqApiKey: latestState.groqApiKey || undefined,
                openRouterApiKey: latestState.openRouterApiKey || undefined,
                ollamaUrl: latestState.ollamaUrl || undefined,
                ollamaModel: latestState.ollamaModel || undefined,
              }),
            });

            const data = (await res.json()) as {
              content?: string;
              resolvedModel?: string;
              usage?: TokenUsageInfo;
              error?: string;
            };

            if (!res.ok || data.error) {
              throw new Error(data.error || `HTTP ${res.status}`);
            }

            get().recordTokenUsage(data.usage, {
              agentName: agent.name,
              source: 'workflow',
            });

            const outputContent = data.content || '# Không có dữ liệu trả về.';
            previousOutputs.push({
              agentName: agent.name,
              fileName: agent.outputFile,
              content: outputContent,
            });

            const nextAgent = orderedAgents[index + 1];
            const outgoingEdgeId = nextAgent
              ? `edge-${agent.id}-${nextAgent.id}`
              : null;

            const artifactObj: GeneratedArtifact = {
              fileName: agent.outputFile,
              agentId: agent.id,
              agentName: agent.name,
              model: `${agent.model}${data.resolvedModel ? ` (${data.resolvedModel})` : ''}`,
              content: outputContent,
              createdAt: nowTimeString(),
              isLive: true,
            };

            appendLogToServer(
              get().autoSaveLogs,
              'WORK',
              `${agent.name} (${artifactObj.model})`,
              `Hoàn thành bước ${index + 1}/6 -> xuất tệp ${agent.outputFile}: ${outputContent.slice(0, 260)}`
            );

            set((s) => ({
              agents: s.agents.map((a) =>
                a.id === agent.id
                  ? {
                      ...a,
                      status: 'idle',
                      zone: 'lounge',
                      currentTask: null,
                      lastArtifact: a.outputFile,
                    }
                  : a
              ),
              generatedArtifacts: {
                ...s.generatedArtifacts,
                [agent.outputFile]: artifactObj,
              },
              workflow: {
                ...s.workflow,
                completedAgents: [...s.workflow.completedAgents, agent.id],
                activeEdgeId: outgoingEdgeId,
              },
              logs: [
                ...s.logs.slice(-60),
                makeLog({
                  agentId: agent.id,
                  agentName: agent.name,
                  level: 'artifact',
                  message: `${agent.name} đã tạo tệp thật (nhấp để xem)`,
                  artifact: agent.outputFile,
                }),
                makeLog({
                  agentId: agent.id,
                  agentName: agent.name,
                  level: 'success',
                  message: `Hoàn thành bước ${index + 1}/6 (${agent.name}) → ra Phòng uống bia giải lao.${
                    nextAgent ? ` Chuyển tiếp cho ${nextAgent.name}.` : ''
                  }`,
                }),
              ],
            }));
          } catch (err: unknown) {
            if (controller.signal.aborted) return;
            const errMsg = err instanceof Error ? err.message : String(err);
            set((s) => ({
              agents: s.agents.map((a) => ({
                ...a,
                status: 'idle',
                zone: 'lounge',
                currentTask: null,
              })),
              workflow: {
                ...s.workflow,
                isRunning: false,
                activeStepIndex: -1,
                activeEdgeId: null,
              },
              logs: [
                ...s.logs.slice(-60),
                makeLog({
                  agentId: agent.id,
                  agentName: agent.name,
                  level: 'warn',
                  message: `Lỗi tại bước ${index + 1} (${agent.name}): ${errMsg}`,
                }),
              ],
            }));
            return;
          }
        }

        if (!controller.signal.aborted) {
          set((s) => ({
            workflow: {
              ...s.workflow,
              isRunning: false,
              activeStepIndex: -1,
              activeEdgeId: null,
            },
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                level: 'success',
                message:
                  '✓ [LIVE AI] Hoàn tất 6/6 bước! Nhấp vào tên file trên sơ đồ DAG hoặc nhật ký để xem/tải kết quả thật.',
              }),
            ],
          }));
        }
      })();

      return;
    }

    // ================= DEMO SIMULATION MODE =================
    set((s) => ({
      agents: s.agents.map((a) => ({
        ...a,
        status: 'idle',
        zone: 'lounge',
        currentTask: null,
        lastArtifact: null,
      })),
      generatedArtifacts: {},
      workflow: {
        isRunning: true,
        activeStepIndex: -1,
        completedAgents: [],
        activeEdgeId: null,
        activePrompt: promptText,
      },
      logs: [
        ...s.logs.slice(-50),
        makeLog({
          level: 'start',
          message: `[DEMO] Bắt đầu mô phỏng quy trình DAG: "${promptText}"`,
        }),
      ],
    }));

    const STEP_WORK_MS = 2300;
    const HANDOFF_MS = 420;
    let cursorMs = 200;

    orderedAgents.forEach((agent, index) => {
      const prevAgent = index > 0 ? orderedAgents[index - 1] : null;
      const incomingEdgeId = prevAgent ? `edge-${prevAgent.id}-${agent.id}` : null;

      const startTimer = window.setTimeout(() => {
        const latestAgent = get().agents.find((a) => a.id === agent.id) ?? agent;
        set((s) => ({
          selectedAgentId: agent.id,
          agents: s.agents.map((a) =>
            a.id === agent.id
              ? {
                  ...a,
                  status: 'working',
                  zone: 'desk',
                  currentTask: a.note || a.actionSummary,
                }
              : a
          ),
          workflow: {
            ...s.workflow,
            activeStepIndex: index,
            activeEdgeId: incomingEdgeId,
          },
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              agentId: agent.id,
              agentName: agent.name,
              level: 'start',
              message: `[Bước ${index + 1}/6] ${agent.name} (${latestAgent.model}) rời Phòng bia về bàn làm việc...`,
            }),
          ],
        }));
      }, cursorMs);
      activeTimers.push(startTimer);

      const artifactTimer = window.setTimeout(() => {
        const latestAgent = get().agents.find((a) => a.id === agent.id) ?? agent;
        const artifactObj: GeneratedArtifact = {
          fileName: agent.outputFile,
          agentId: agent.id,
          agentName: agent.name,
          model: `${latestAgent.model} (Demo)`,
          content: buildDemoArtifactContent(latestAgent, promptText),
          createdAt: nowTimeString(),
          isLive: false,
        };
        appendLogToServer(
          get().autoSaveLogs,
          'WORK',
          `${agent.name} (Demo)`,
          `Bước ${index + 1}/6 xuất tệp ${agent.outputFile} — ${latestAgent.note}`
        );
        set((s) => ({
          agents: s.agents.map((a) =>
            a.id === agent.id ? { ...a, lastArtifact: a.outputFile } : a
          ),
          generatedArtifacts: {
            ...s.generatedArtifacts,
            [agent.outputFile]: artifactObj,
          },
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              agentId: agent.id,
              agentName: agent.name,
              level: 'artifact',
              message: `${agent.name} đã xuất tệp kết quả (nhấp để xem)`,
              artifact: agent.outputFile,
            }),
          ],
        }));
      }, cursorMs + Math.round(STEP_WORK_MS * 0.68));
      activeTimers.push(artifactTimer);

      const endTimer = window.setTimeout(() => {
        const nextAgent = orderedAgents[index + 1];
        const outgoingEdgeId = nextAgent ? `edge-${agent.id}-${nextAgent.id}` : null;

        set((s) => ({
          agents: s.agents.map((a) =>
            a.id === agent.id
              ? {
                  ...a,
                  status: 'idle',
                  zone: 'lounge',
                  currentTask: null,
                }
              : a
          ),
          workflow: {
            ...s.workflow,
            completedAgents: [...s.workflow.completedAgents, agent.id],
            activeEdgeId: outgoingEdgeId,
          },
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              agentId: agent.id,
              agentName: agent.name,
              level: 'success',
              message: `Hoàn thành bước ${index + 1}/6 (${agent.name}) → ra Phòng uống bia giải lao.${
                nextAgent ? ` Bàn giao sang ${nextAgent.name}.` : ''
              }`,
            }),
          ],
        }));
      }, cursorMs + STEP_WORK_MS);
      activeTimers.push(endTimer);

      cursorMs += STEP_WORK_MS + HANDOFF_MS;
    });

    const finishTimer = window.setTimeout(() => {
      set((s) => ({
        workflow: {
          ...s.workflow,
          isRunning: false,
          activeStepIndex: -1,
          activeEdgeId: null,
        },
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'success',
            message:
              '✓ Toàn bộ quy trình 6 bước hoàn tất! Nhấp vào tên tệp để xem nội dung hoặc tải về.',
          }),
        ],
      }));
    }, cursorMs + 150);
    activeTimers.push(finishTimer);
  },

  applyOfficeStateSnapshot: (snapshot) =>
    set((s) => ({
      selectedProjectId: snapshot.projectId,
      workflow: snapshot.workflow,
      agents: s.agents.map((agent) => {
        const incoming = snapshot.agents.find((a) => a.id === agent.id);
        return incoming ? { ...agent, ...incoming } : agent;
      }),
    })),

  exportOfficeStateSnapshot: () => {
    const s = get();
    return {
      projectId: s.selectedProjectId,
      agents: s.agents.map((a) => ({
        id: a.id,
        model: a.model,
        note: a.note,
        status: a.status,
        zone: a.zone,
        currentTask: a.currentTask,
        lastArtifact: a.lastArtifact,
      })),
      workflow: s.workflow,
    };
  },
}));
