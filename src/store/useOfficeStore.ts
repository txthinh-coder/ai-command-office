import { create } from 'zustand';
import {
  AgentId,
  AgentState,
  AIModel,
  ExecutionMode,
  GeneratedArtifact,
  LogEntry,
  OfficeStateSnapshot,
  OfficeTheme,
  ProjectTemplate,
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
    model: 'Gemini 4 Hydrogen',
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
    model: 'Local Ollama - Qwen2.5',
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

const STORAGE_KEY_API = 'bidv_ai_office_gemini_key';
const STORAGE_KEY_OLLAMA = 'bidv_ai_office_ollama_url';
const STORAGE_KEY_MODE = 'bidv_ai_office_exec_mode';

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
  officeTheme: OfficeTheme;
  showBadges: boolean;
  cameraResetToken: number;
  selectedProjectId: string;
  selectedAgentId: AgentId;
  taskInput: string;
  agents: AgentState[];
  workflow: WorkflowState;
  logs: LogEntry[];

  // Live API & Artifact state
  executionMode: ExecutionMode;
  geminiApiKey: string;
  ollamaUrl: string;
  hasEnvGeminiKey: boolean;
  isApiModalOpen: boolean;
  generatedArtifacts: Record<string, GeneratedArtifact>;
  viewingArtifactFile: string | null;

  setViewMode: (mode: ViewMode) => void;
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
  setApiSettings: (geminiApiKey: string, ollamaUrl: string) => void;
  setApiModalOpen: (open: boolean) => void;
  checkServerConfig: () => Promise<void>;
  openArtifactViewer: (fileName: string) => void;
  closeArtifactViewer: () => void;

  applyOfficeStateSnapshot: (snapshot: OfficeStateSnapshot) => void;
  exportOfficeStateSnapshot: () => OfficeStateSnapshot;
}

export const useOfficeStore = create<OfficeStore>((set, get) => ({
  viewMode: 'split',
  officeTheme: 'light',
  showBadges: true,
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
  ollamaUrl: safeGetStorage(STORAGE_KEY_OLLAMA, 'http://localhost:11434'),
  hasEnvGeminiKey: false,
  isApiModalOpen: false,
  generatedArtifacts: {},
  viewingArtifactFile: null,

  setViewMode: (viewMode) => set({ viewMode }),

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

  setApiSettings: (geminiApiKey, ollamaUrl) => {
    const cleanKey = geminiApiKey.trim();
    const cleanOllama = ollamaUrl.trim() || 'http://localhost:11434';
    safeSetStorage(STORAGE_KEY_API, cleanKey);
    safeSetStorage(STORAGE_KEY_OLLAMA, cleanOllama);
    set((s) => ({
      geminiApiKey: cleanKey,
      ollamaUrl: cleanOllama,
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'success',
          message: cleanKey
            ? 'Đã lưu cấu hình Gemini API Key & địa chỉ Ollama cục bộ trên trình duyệt.'
            : 'Đã cập nhật cấu hình API (sẽ dùng GEMINI_API_KEY từ file .env nếu có).',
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
        ollamaUrl?: string;
      };
      set((s) => ({
        hasEnvGeminiKey: Boolean(data.hasEnvGeminiKey),
        ollamaUrl: s.ollamaUrl || data.ollamaUrl || 'http://localhost:11434',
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

    // ================= LIVE AI EXECUTION MODE =================
    if (state.executionMode === 'live') {
      const hasAnyGeminiAgent = orderedAgents.some(
        (a) => !a.model.toLowerCase().includes('ollama')
      );
      if (hasAnyGeminiAgent && !state.geminiApiKey.trim() && !state.hasEnvGeminiKey) {
        set((s) => ({
          isApiModalOpen: true,
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              level: 'warn',
              message:
                'Chế độ AI Thật cần GEMINI_API_KEY (từ file .env hoặc nhập tại ô Cấu hình API). Đã mở hộp thoại cấu hình.',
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
                ollamaUrl: latestState.ollamaUrl || undefined,
              }),
            });

            const data = (await res.json()) as {
              content?: string;
              resolvedModel?: string;
              error?: string;
            };

            if (!res.ok || data.error) {
              throw new Error(data.error || `HTTP ${res.status}`);
            }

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
