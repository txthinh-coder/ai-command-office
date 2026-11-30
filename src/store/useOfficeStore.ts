import { create } from 'zustand';
import {
  AgentId,
  AgentState,
  AIModel,
  AttachmentItem,
  ChatMessage,
  CompletedProjectInfo,
  ContextMode,
  ExecutionMode,
  GeneratedArtifact,
  LogEntry,
  MobileTab,
  OfficeDisplayMode,
  OfficeStateSnapshot,
  OfficeTheme,
  ProjectTemplate,
  QuotaLimits,
  SidebarTab,
  TeamPresetId,
  TokenUsageInfo,
  UiLayoutMode,
  UsageRecord,
  ViewMode,
  WorkflowState,
  ZoneType,
} from '../types/office';
import {
  pickOptimalModelForBlueprint,
  TEAM_PRESETS,
} from '../data/teamPresets';
import {
  buildBranchReportHtml,
  buildNetworkTopologyHtml,
  buildPdqDeployHtml,
} from '../data/demoHtmlTemplates';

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

function sanitizeAgentLogKey(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'agent'
  );
}

function appendLogToServer(
  enabled: boolean,
  category: 'CHAT' | 'TASK' | 'WORK' | 'SYSTEM',
  actor: string | undefined,
  message: string,
  agentKey?: string
) {
  if (!enabled) return;
  void fetch('/api/logs/append', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category,
      actor,
      agentKey,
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
  const lowerFile = agent.outputFile.toLowerCase();
  if (lowerFile.includes('network_topology') || lowerFile.includes('topology_map')) {
    return buildNetworkTopologyHtml(prompt);
  }
  if (lowerFile.includes('branch_it_report') || lowerFile.includes('it_report')) {
    return buildBranchReportHtml(prompt);
  }
  if (lowerFile.includes('pdq_deploy') || lowerFile.includes('pdq_plan')) {
    return buildPdqDeployHtml(prompt);
  }
  if (/\.html?$/i.test(agent.outputFile)) {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>BIDV Robot Catcher — ${agent.name}</title>
  <style>
    body { margin:0; font-family: system-ui, sans-serif; background:#004d4a; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; }
    h2 { margin:0 0 8px; color:#ffc62f; font-size:18px; }
    p { margin:0 0 12px; font-size:12px; opacity:0.85; }
    canvas { background:#022c2b; border:2px solid #ffc62f; border-radius:12px; cursor:pointer; }
    .hud { margin-top:10px; font-weight:700; font-size:14px; color:#5eead4; }
  </style>
</head>
<body>
  <h2>🤖 BIDV AI Mini-Game (${agent.name})</h2>
  <p>Yêu cầu: ${prompt.replace(/</g, '&lt;')}</p>
  <canvas id="c" width="420" height="240"></canvas>
  <div class="hud" id="hud">Điểm: 0 — Nhấp vào đồng xu vàng đang di chuyển!</div>
  <script>
    const c = document.getElementById('c'), ctx = c.getContext('2d');
    let score = 0, x = 210, y = 120, vx = 2.6, vy = 2.1, r = 22;
    c.addEventListener('click', (e) => {
      const rect = c.getBoundingClientRect();
      const dx = (e.clientX - rect.left) - x, dy = (e.clientY - rect.top) - y;
      if (Math.hypot(dx, dy) <= r + 6) {
        score += 10; vx *= 1.06; vy *= 1.06;
        x = 30 + Math.random() * (c.width - 60);
        y = 30 + Math.random() * (c.height - 60);
        document.getElementById('hud').textContent = 'Điểm: ' + score + ' ⭐ Quá đỉnh!';
      }
    });
    function loop() {
      ctx.clearRect(0, 0, c.width, c.height);
      x += vx; y += vy;
      if (x < r || x > c.width - r) vx *= -1;
      if (y < r || y > c.height - r) vy *= -1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffc62f'; ctx.fill();
      ctx.fillStyle = '#004d4a'; ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BIDV', x, y);
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`;
  }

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
      return `[${nowTimeString()}] INFO  Log-Hunter (${agent.model}) khởi chạy tổng hợp telemetry\n[${nowTimeString()}] INFO  Yêu cầu: ${prompt}\n[${nowTimeString()}] PASS  0 cảnh báo lỗi mức CRITICAL trên toàn bộ quy trình DAG\n[${nowTimeString()}] PASS  Tất cả tệp đầu ra hợp lệ và sẵn sàng bàn giao vận hành.`;
    default:
      return `# Kết quả xử lý: ${agent.outputFile}\n\n- **Robot phụ trách:** ${agent.name} (${agent.role})\n- **Model AI:** ${agent.model}\n- **Yêu cầu:** ${prompt}\n- **Nhiệm vụ:** ${agent.note}\n\n## Tóm tắt kết quả\n- Đã hoàn thành phân tích bước ${agent.stepOrder} và bàn giao sang bước tiếp theo trong luồng DAG.`;
  }
}

function makeInitialChatHistories(agents: AgentState[]): Record<AgentId, ChatMessage[]> {
  const ts = nowTimeString();
  const map: Record<AgentId, ChatMessage[]> = {};
  agents.forEach((agent) => {
    map[agent.id] = [
      {
        id: `welcome-${agent.id}`,
        role: 'assistant',
        timestamp: ts,
        model: agent.model,
        content: `Chào sếp! Mình là ${agent.name} (${agent.role}).\nNhiệm vụ của mình: ${agent.note}\nBạn cần mình hỗ trợ hay kiểm tra nội dung gì cứ nhắn trực tiếp nhé!`,
      },
    ];
  });
  return map;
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
const STORAGE_KEY_NVIDIA = 'bidv_ai_office_nvidia_key';
const STORAGE_KEY_MISTRAL = 'bidv_ai_office_mistral_key';
const STORAGE_KEY_CF_ACCOUNT = 'bidv_ai_office_cf_account';
const STORAGE_KEY_CF_TOKEN = 'bidv_ai_office_cf_token';
const STORAGE_KEY_OLLAMA = 'bidv_ai_office_ollama_url';
const STORAGE_KEY_OLLAMA_MODEL = 'bidv_ai_office_ollama_model';
const STORAGE_KEY_MODE = 'bidv_ai_office_exec_mode';
const STORAGE_KEY_USAGE = 'bidv_ai_office_usage_records_v1';
const STORAGE_KEY_QUOTA = 'bidv_ai_office_quota_limits_v1';
const STORAGE_KEY_DISPLAY_MODE = 'bidv_ai_office_display_mode';
const STORAGE_KEY_LAYOUT_MODE = 'bidv_ai_office_layout_mode_v1';
const STORAGE_KEY_AUTO_LOG = 'bidv_ai_office_auto_save_logs';

function detectInitialLayoutMode(): UiLayoutMode {
  const saved = safeGetStorage(STORAGE_KEY_LAYOUT_MODE, '');
  if (saved === 'mobile' || saved === 'desktop') return saved;
  if (typeof window !== 'undefined') {
    const isNarrow = window.innerWidth < 900;
    const isTouchPhone =
      Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
      Math.min(window.innerWidth, window.innerHeight) < 640;
    if (isNarrow || isTouchPhone) return 'mobile';
  }
  return 'desktop';
}
const STORAGE_KEY_AGENTS = 'bidv_ai_office_custom_agents_v1';
const STORAGE_KEY_CONTEXT_MODE = 'bidv_ai_office_context_mode';
const STORAGE_KEY_TEAM_NOTE = 'bidv_ai_office_team_note';

function safeLoadAgents(): AgentState[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_AGENTS);
    if (!raw) return INITIAL_AGENTS;
    const parsed = JSON.parse(raw) as AgentState[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_AGENTS;
    return parsed.map((a, idx) => ({
      ...a,
      stepOrder: idx + 1,
      status: 'idle',
      currentTask: null,
      locked: Boolean(a.locked),
    }));
  } catch {
    return INITIAL_AGENTS;
  }
}

function persistAgents(agents: AgentState[]) {
  safeSetStorage(
    STORAGE_KEY_AGENTS,
    JSON.stringify(
      agents.map((a) => ({
        ...a,
        status: 'idle',
        currentTask: null,
      }))
    )
  );
}

const BOOT_AGENTS = safeLoadAgents();

const DEFAULT_QUOTA_LIMITS: QuotaLimits = {
  geminiFiveHourReq: 150,
  geminiWeeklyReq: 1000,
  gptOpenFiveHourReq: 150,
  gptOpenWeeklyReq: 1000,
  maxFiveHourTokens: 500_000,
  autoStopOnLimit: true,
};

export interface TokenBudgetEvaluation {
  fiveHourCloudTokens: number;
  maxFiveHourTokens: number;
  tokenUsagePct: number;
  fiveHourGeminiReq: number;
  fiveHourOpenReq: number;
  reqUsagePct: number;
  peakPct: number;
  level: 'safe' | 'warn' | 'critical' | 'blocked';
  reason: string | null;
}

export function evaluateTokenBudget(
  records: UsageRecord[],
  limits: QuotaLimits,
  now = Date.now()
): TokenBudgetEvaluation {
  const FIVE_H = 5 * 60 * 60 * 1000;
  const recentCloud = records.filter(
    (r) => r.providerGroup !== 'ollama' && now - r.timestamp <= FIVE_H
  );
  const fiveHourCloudTokens = recentCloud.reduce((s, r) => s + r.totalTokens, 0);
  const maxTok = Math.max(10_000, limits.maxFiveHourTokens || 500_000);
  const tokenUsagePct = Math.round((fiveHourCloudTokens / maxTok) * 100);

  const fiveHourGeminiReq = recentCloud.filter(
    (r) => r.providerGroup === 'gemini'
  ).length;
  const fiveHourOpenReq = recentCloud.filter(
    (r) => r.providerGroup !== 'gemini'
  ).length;

  const gemPct =
    limits.geminiFiveHourReq > 0
      ? Math.round((fiveHourGeminiReq / limits.geminiFiveHourReq) * 100)
      : 0;
  const openPct =
    limits.gptOpenFiveHourReq > 0
      ? Math.round((fiveHourOpenReq / limits.gptOpenFiveHourReq) * 100)
      : 0;
  const reqUsagePct = Math.max(gemPct, openPct);
  const peakPct = Math.max(tokenUsagePct, reqUsagePct);

  let level: TokenBudgetEvaluation['level'] = 'safe';
  let reason: string | null = null;

  if (peakPct >= 100 && limits.autoStopOnLimit) {
    level = 'blocked';
    reason =
      tokenUsagePct >= 100
        ? `Đã đạt 100% giới hạn Max Token (${fiveHourCloudTokens.toLocaleString('vi-VN')}/${maxTok.toLocaleString('vi-VN')} tokens/5h).`
        : `Đã đạt 100% giới hạn Request chu kỳ 5h (${Math.max(fiveHourGeminiReq, fiveHourOpenReq)} req).`;
  } else if (peakPct >= 90) {
    level = 'critical';
    reason = `Cảnh báo ĐỎ (${peakPct}% hạn mức 5h): Sắp chạm trần Token/Request!`;
  } else if (peakPct >= 75) {
    level = 'warn';
    reason = `Cảnh báo VÀNG (${peakPct}% hạn mức 5h): Nên cân nhắc chuyển Local Ollama (0đ).`;
  }

  return {
    fiveHourCloudTokens,
    maxFiveHourTokens: maxTok,
    tokenUsagePct,
    fiveHourGeminiReq,
    fiveHourOpenReq,
    reqUsagePct,
    peakPct,
    level,
    reason,
  };
}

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
    nvidiaApiKey: string;
    hasEnvNvidiaKey: boolean;
    mistralApiKey: string;
    hasEnvMistralKey: boolean;
    cloudflareAccountId: string;
    cloudflareApiToken: string;
    hasEnvCloudflareKey: boolean;
  }
): boolean {
  const lower = modelLabel.toLowerCase();
  if (lower.includes('ollama')) return true;
  if (lower.includes('cloudflare')) {
    return (
      (Boolean(state.cloudflareAccountId.trim()) &&
        Boolean(state.cloudflareApiToken.trim())) ||
      state.hasEnvCloudflareKey
    );
  }
  if (lower.includes('nvidia')) {
    return Boolean(state.nvidiaApiKey.trim()) || state.hasEnvNvidiaKey;
  }
  if (lower.includes('mistral')) {
    return Boolean(state.mistralApiKey.trim()) || state.hasEnvMistralKey;
  }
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
  uiLayoutMode: UiLayoutMode;
  mobileTab: MobileTab;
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
  nvidiaApiKey: string;
  mistralApiKey: string;
  cloudflareAccountId: string;
  cloudflareApiToken: string;
  ollamaUrl: string;
  ollamaModel: string;
  hasEnvGeminiKey: boolean;
  hasEnvGithubToken: boolean;
  hasEnvGroqKey: boolean;
  hasEnvOpenRouterKey: boolean;
  hasEnvNvidiaKey: boolean;
  hasEnvMistralKey: boolean;
  hasEnvCloudflareKey: boolean;
  isApiModalOpen: boolean;
  generatedArtifacts: Record<string, GeneratedArtifact>;
  viewingArtifactFile: string | null;

  // Token-saving Checkpoint, Context Mode & Multimodal Attachments
  contextMode: ContextMode;
  taskAttachments: AttachmentItem[];
  activePresetId: TeamPresetId;
  teamNote: string;
  isAutoPlanning: boolean;
  lastCompletedProject: CompletedProjectInfo | null;

  // Parallel Chat & Layout Panel visibility
  isChatPanelOpen: boolean;
  sidebarTab: SidebarTab;
  chatMessages: Record<AgentId, ChatMessage[]>;
  chatLoadingAgentId: AgentId | null;

  // Settings & Token Usage Quota state
  isSettingsModalOpen: boolean;
  isHelpModalOpen: boolean;
  usageRecords: UsageRecord[];
  quotaLimits: QuotaLimits;
  latestProviderRateLimits: Record<string, NonNullable<TokenUsageInfo['rateLimit']>>;

  setViewMode: (mode: ViewMode) => void;
  setUiLayoutMode: (mode: UiLayoutMode) => void;
  setMobileTab: (tab: MobileTab) => void;
  setOfficeDisplayMode: (mode: OfficeDisplayMode) => void;
  setContextMode: (mode: ContextMode) => void;
  setTeamNote: (note: string) => void;
  addTaskAttachments: (items: AttachmentItem[]) => void;
  removeTaskAttachment: (id: string) => void;
  clearTaskAttachments: () => void;
  toggleAgentLock: (id: AgentId) => void;
  updateArtifactContent: (fileName: string, newContent: string) => void;
  applyHybridTokenSaverPreset: () => void;
  applyTeamPreset: (presetId: TeamPresetId, count?: 1 | 2 | 3 | 4 | 6) => void;
  autoPlanTeam: (desiredCount?: 'auto' | 1 | 2 | 3 | 4 | 6) => Promise<void>;
  saveCompletedProjectToDisk: (projectTitle: string, promptText: string) => Promise<void>;
  openCompletedProjectFolder: () => Promise<void>;
  openCompletedProjectDemoOs: () => Promise<void>;
  dismissCompletedBanner: () => void;
  runSingleAgent: (agentId: AgentId) => void;
  runWorkflowFromStep: (startIndex: number) => void;
  toggleAutoSaveLogs: () => void;
  exportLogsToFolder: () => Promise<void>;
  openLogsFolder: () => Promise<void>;
  openLogFile: (filePath: string) => Promise<void>;
  openAgentLogFile: (agentId: AgentId) => Promise<void>;
  updateAgentProfile: (
    id: AgentId,
    updates: Partial<Pick<AgentState, 'name' | 'role' | 'note' | 'outputFile'>>
  ) => void;
  addAgent: (input: {
    name: string;
    role: string;
    note: string;
    model: AIModel;
    outputFile: string;
  }) => void;
  removeAgent: (id: AgentId) => void;
  resetDefaultAgents: () => void;
  deployPeriodicAgents: (
    entries: Array<{
      id: string;
      name: string;
      role: string;
      mission: string;
      defaultModel: AIModel;
      artifactFile: string;
      accentColor: string;
    }>
  ) => void;
  setChatPanelOpen: (open: boolean) => void;
  toggleChatPanel: () => void;
  setSettingsModalOpen: (open: boolean) => void;
  setHelpModalOpen: (open: boolean) => void;
  recordTokenUsage: (
    usage: TokenUsageInfo | undefined,
    meta: { agentName?: string; source: 'workflow' | 'chat' | 'test' }
  ) => void;
  setQuotaLimits: (limits: QuotaLimits) => void;
  resetUsageStats: () => void;
  setSidebarTab: (tab: SidebarTab) => void;
  sendChatMessage: (
    agentId: AgentId,
    text: string,
    attachments?: AttachmentItem[]
  ) => Promise<void>;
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
    geminiApiKey?: string;
    githubToken?: string;
    groqApiKey?: string;
    openRouterApiKey?: string;
    nvidiaApiKey?: string;
    mistralApiKey?: string;
    cloudflareAccountId?: string;
    cloudflareApiToken?: string;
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
  uiLayoutMode: detectInitialLayoutMode(),
  mobileTab: 'office',
  officeDisplayMode:
    safeGetStorage(STORAGE_KEY_DISPLAY_MODE, '3d') === '2d' ? '2d' : '3d',
  officeTheme: 'light',
  showBadges: true,
  autoSaveLogs: safeGetStorage(STORAGE_KEY_AUTO_LOG, 'on') !== 'off',
  isSavingLog: false,
  lastSavedLogPath: null,
  cameraResetToken: 0,
  selectedProjectId: PROJECT_TEMPLATES[0].id,
  selectedAgentId: BOOT_AGENTS[0]?.id ?? 'arch-lead',
  taskInput: PROJECT_TEMPLATES[0].defaultPrompt,
  agents: BOOT_AGENTS,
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
  nvidiaApiKey: safeGetStorage(STORAGE_KEY_NVIDIA, ''),
  mistralApiKey: safeGetStorage(STORAGE_KEY_MISTRAL, ''),
  cloudflareAccountId: safeGetStorage(STORAGE_KEY_CF_ACCOUNT, ''),
  cloudflareApiToken: safeGetStorage(STORAGE_KEY_CF_TOKEN, ''),
  ollamaUrl: safeGetStorage(STORAGE_KEY_OLLAMA, 'http://localhost:11434'),
  ollamaModel: safeGetStorage(STORAGE_KEY_OLLAMA_MODEL, 'qwen2.5'),
  hasEnvGeminiKey: false,
  hasEnvGithubToken: false,
  hasEnvGroqKey: false,
  hasEnvOpenRouterKey: false,
  hasEnvNvidiaKey: false,
  hasEnvMistralKey: false,
  hasEnvCloudflareKey: false,
  isApiModalOpen: false,
  generatedArtifacts: {},
  viewingArtifactFile: null,

  contextMode:
    safeGetStorage(STORAGE_KEY_CONTEXT_MODE, 'compact') === 'full'
      ? 'full'
      : 'compact',
  taskAttachments: [],
  activePresetId: 'infra-auto',
  teamNote: safeGetStorage(
    STORAGE_KEY_TEAM_NOTE,
    'Nhiệm vụ chung của Team: Phối hợp xử lý yêu cầu chi nhánh BIDV theo chuẩn chỉ đọc, đối chiếu nguồn dữ liệu & xuất tệp hoàn chỉnh ở bước cuối.'
  ),
  isAutoPlanning: false,
  lastCompletedProject: null,

  isChatPanelOpen: true,
  sidebarTab: 'control',
  chatMessages: makeInitialChatHistories(BOOT_AGENTS),
  chatLoadingAgentId: null,

  isSettingsModalOpen: false,
  isHelpModalOpen: false,
  usageRecords: safeLoadUsageRecords(),
  quotaLimits: safeLoadQuotaLimits(),
  latestProviderRateLimits: {},

  setViewMode: (viewMode) => set({ viewMode }),

  setUiLayoutMode: (uiLayoutMode) => {
    safeSetStorage(STORAGE_KEY_LAYOUT_MODE, uiLayoutMode);
    set({ uiLayoutMode });
  },

  setMobileTab: (mobileTab) => set({ mobileTab }),

  setOfficeDisplayMode: (officeDisplayMode) => {
    safeSetStorage(STORAGE_KEY_DISPLAY_MODE, officeDisplayMode);
    set({ officeDisplayMode });
  },

  deployPeriodicAgents: (entries) => {
    const sliced = entries.slice(0, 12);
    if (sliced.length === 0) return;
    const deployed: AgentState[] = sliced.map((entry, idx) => ({
      id: `${entry.id}-${Date.now()}-${idx + 1}`,
      stepOrder: idx + 1,
      name: entry.name,
      role: entry.role,
      note: entry.mission,
      accentColor: entry.accentColor || '#006B68',
      shirtColor: '#006B68',
      model: entry.defaultModel,
      status: 'idle',
      zone: 'lounge',
      currentTask: null,
      outputFile: entry.artifactFile,
      lastArtifact: null,
      actionSummary: entry.mission,
      locked: false,
    }));
    persistAgents(deployed);
    set((curr) => ({
      agents: deployed,
      selectedAgentId: deployed[0]?.id ?? curr.selectedAgentId,
      generatedArtifacts: {},
      lastCompletedProject: null,
      workflow: {
        isRunning: false,
        activeStepIndex: -1,
        completedAgents: [],
        activeEdgeId: null,
        activePrompt: null,
      },
      chatMessages: makeInitialChatHistories(deployed),
      logs: [
        ...curr.logs.slice(-60),
        makeLog({
          level: 'success',
          message: `⚛️ [Kho Periodic Subagent] Đã nạp ${deployed.length} Robot mới: ${deployed
            .map((a) => `${a.name} (${a.outputFile})`)
            .join(' → ')}`,
        }),
      ],
    }));
  },

  setContextMode: (contextMode) => {
    safeSetStorage(STORAGE_KEY_CONTEXT_MODE, contextMode);
    set((s) => ({
      contextMode,
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'info',
          message:
            contextMode === 'compact'
              ? 'Đã bật chế độ Ngữ cảnh Gọn (chỉ truyền bước liền trước — tiết kiệm 60-70% Input Token).'
              : 'Đã bật chế độ Ngữ cảnh Đầy đủ (truyền toàn bộ kết quả các bước trước).',
        }),
      ],
    }));
  },

  setTeamNote: (teamNote) => {
    safeSetStorage(STORAGE_KEY_TEAM_NOTE, teamNote);
    set({ teamNote });
  },

  addTaskAttachments: (items) =>
    set((s) => ({
      taskAttachments: [...s.taskAttachments, ...items].slice(0, 6),
    })),

  removeTaskAttachment: (id) =>
    set((s) => ({
      taskAttachments: s.taskAttachments.filter((a) => a.id !== id),
    })),

  clearTaskAttachments: () => set({ taskAttachments: [] }),

  toggleAgentLock: (id) =>
    set((s) => {
      const target = s.agents.find((a) => a.id === id);
      if (!target) return s;
      const nextLocked = !target.locked;
      const nextAgents = s.agents.map((a) =>
        a.id === id ? { ...a, locked: nextLocked } : a
      );
      persistAgents(nextAgents);
      return {
        agents: nextAgents,
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: id,
            agentName: target.name,
            level: 'info',
            message: nextLocked
              ? `🔒 Đã KHÓA Node ${target.name} — các lần chạy sau sẽ bỏ qua (0 token) và giữ nguyên kết quả cũ.`
              : `🔓 Đã MỞ KHÓA Node ${target.name} — sẵn sàng chạy lại khi cần.`,
          }),
        ],
      };
    }),

  updateArtifactContent: (fileName, newContent) =>
    set((s) => {
      const existing = s.generatedArtifacts[fileName];
      if (!existing) return s;
      const updated: GeneratedArtifact = {
        ...existing,
        content: newContent,
        createdAt: `${nowTimeString()} (đã sửa)`,
      };
      appendLogToServer(
        s.autoSaveLogs,
        'WORK',
        `User chỉnh sửa -> ${existing.agentName}`,
        `Cập nhật thủ công tệp ${fileName} (${newContent.length} ký tự)`,
        existing.agentName
      );
      return {
        generatedArtifacts: {
          ...s.generatedArtifacts,
          [fileName]: updated,
        },
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: existing.agentId,
            agentName: existing.agentName,
            level: 'success',
            message: `✓ Đã lưu chỉnh sửa thủ công cho tệp (các bước sau sẽ dùng bản này)`,
            artifact: fileName,
          }),
        ],
      };
    }),

  applyHybridTokenSaverPreset: () =>
    set((s) => {
      const hasGemini = Boolean(s.geminiApiKey.trim()) || s.hasEnvGeminiKey;
      const hasGroq = Boolean(s.groqApiKey.trim()) || s.hasEnvGroqKey;
      const hasOpenRouter =
        Boolean(s.openRouterApiKey.trim()) || s.hasEnvOpenRouterKey;

      const leadModel: AIModel = hasGemini
        ? 'Gemini 4 Neon'
        : hasGroq
        ? 'Groq Free - GPT-OSS 120B'
        : hasOpenRouter
        ? 'OpenRouter Free (Auto)'
        : 'Local Ollama - Qwen2.5';

      const lightPool: AIModel[] = [];
      if (hasGemini) lightPool.push('Gemini 3.5 Flash-Lite (Free)');
      if (hasGroq) lightPool.push('Groq Free - GPT-OSS 20B');
      if (hasOpenRouter) lightPool.push('OpenRouter Free (Auto)');
      if (lightPool.length === 0) lightPool.push('Local Ollama - Qwen2.5');

      const ordered = [...s.agents].sort((a, b) => a.stepOrder - b.stepOrder);
      const modelById: Record<string, AIModel> = {};
      ordered.forEach((a, idx) => {
        // Keep image generation models intact if user explicitly selected one
        if (a.model.includes('Tạo Ảnh')) {
          modelById[a.id] = a.model;
        } else if (idx === 0) {
          modelById[a.id] = leadModel;
        } else {
          modelById[a.id] = lightPool[(idx - 1) % lightPool.length];
        }
      });

      const nextAgents = s.agents.map((a) => ({
        ...a,
        model: modelById[a.id] ?? a.model,
      }));
      persistAgents(nextAgents);
      safeSetStorage(STORAGE_KEY_CONTEXT_MODE, 'compact');

      return {
        agents: nextAgents,
        contextMode: 'compact',
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'success',
            message: `⚡ Đã áp dụng cấu hình Tiết kiệm Token (Hybrid): Bước 1 dùng ${leadModel}, các bước sau xoay vòng model nhẹ/Free (${lightPool.join(' / ')}) + Ngữ cảnh Gọn!`,
          }),
        ],
      };
    }),

  applyTeamPreset: (presetId, explicitCount) =>
    set((s) => {
      const preset = TEAM_PRESETS.find((p) => p.id === presetId) ?? TEAM_PRESETS[0];
      const targetCount = explicitCount ?? preset.defaultCount;
      const blueprints = preset.buildTeam(targetCount);

      const avail = {
        hasGemini: Boolean(s.geminiApiKey.trim()) || s.hasEnvGeminiKey,
        hasGroq: Boolean(s.groqApiKey.trim()) || s.hasEnvGroqKey,
        hasOpenRouter:
          Boolean(s.openRouterApiKey.trim()) || s.hasEnvOpenRouterKey,
      };

      const nextAgents: AgentState[] = blueprints.map((bp, idx) => ({
        id: `${preset.id}-${bp.id}-${idx + 1}`,
        stepOrder: idx + 1,
        name: bp.name,
        role: bp.role,
        note: bp.note,
        accentColor: idx === blueprints.length - 1 ? '#D99B00' : '#006B68',
        shirtColor: '#006B68',
        model: pickOptimalModelForBlueprint(bp, idx, avail),
        status: 'idle',
        zone: 'lounge',
        currentTask: null,
        outputFile: bp.outputFile,
        lastArtifact: null,
        actionSummary: bp.note,
        locked: false,
      }));

      persistAgents(nextAgents);

      // Preserve user's custom prompt if they already typed something non-default
      const defaultPrompts = new Set([
        ...PROJECT_TEMPLATES.map((t) => t.defaultPrompt),
        ...TEAM_PRESETS.map((p) => p.defaultPrompt),
        '',
      ]);
      const shouldUpdatePrompt = defaultPrompts.has(s.taskInput.trim());

      const nextTeamNote = `${preset.name} (${nextAgents.length} Robot): ${preset.description}`;
      safeSetStorage(STORAGE_KEY_TEAM_NOTE, nextTeamNote);

      return {
        activePresetId: preset.id,
        teamNote: nextTeamNote,
        agents: nextAgents,
        selectedAgentId: nextAgents[0]?.id ?? s.selectedAgentId,
        taskInput: shouldUpdatePrompt ? preset.defaultPrompt : s.taskInput,
        generatedArtifacts: {},
        lastCompletedProject: null,
        workflow: {
          isRunning: false,
          activeStepIndex: -1,
          completedAgents: [],
          activeEdgeId: null,
          activePrompt: null,
        },
        chatMessages: makeInitialChatHistories(nextAgents),
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'success',
            message: `🎯 Đã chuyển sang đội hình "${preset.name}" (${nextAgents.length} Robot — đích cuối: ${
              nextAgents[nextAgents.length - 1]?.outputFile
            }). Bạn bấm Giao Việc để chạy ngay!`,
          }),
        ],
      };
    }),

  autoPlanTeam: async (desiredCount = 'auto') => {
    const s = get();
    if (s.isAutoPlanning || s.workflow.isRunning) return;
    const prompt = s.taskInput.trim();
    if (!prompt) {
      set((curr) => ({
        logs: [
          ...curr.logs.slice(-60),
          makeLog({
            level: 'warn',
            message: 'Hãy nhập yêu cầu dự án vào Khung Giao Việc trước khi bấm AI Tự chia việc.',
          }),
        ],
      }));
      return;
    }

    const avail = {
      hasGemini: Boolean(s.geminiApiKey.trim()) || s.hasEnvGeminiKey,
      hasGroq: Boolean(s.groqApiKey.trim()) || s.hasEnvGroqKey,
      hasOpenRouter:
        Boolean(s.openRouterApiKey.trim()) || s.hasEnvOpenRouterKey,
    };

    // In Demo mode (or when no cloud key is available), smart heuristic planner
    if (s.executionMode !== 'live') {
      const lower = prompt.toLowerCase();
      const guessedPreset: TeamPresetId =
        lower.includes('pdq') || lower.includes('deploy') || lower.includes('gói cài')
          ? 'pdq-deploy'
          : lower.includes('switch') ||
            lower.includes('router') ||
            lower.includes('mac') ||
            lower.includes('port') ||
            lower.includes('sơ đồ mạng') ||
            lower.includes('topology')
          ? 'netops-topology'
          : lower.includes('báo cáo') ||
            lower.includes('report') ||
            lower.includes('thống kê') ||
            lower.includes('kiểm kê') ||
            lower.includes('phần mềm') ||
            lower.includes('kênh truyền')
          ? 'it-report'
          : lower.includes('game') || lower.includes('trò chơi') || lower.includes('rắn')
          ? 'game-studio'
          : lower.includes('web') ||
            lower.includes('trang') ||
            lower.includes('giao diện') ||
            lower.includes('dashboard') ||
            lower.includes('landing') ||
            s.taskAttachments.some((a) => a.kind === 'image')
          ? 'web-studio'
          : lower.includes('video') ||
            lower.includes('kịch bản') ||
            lower.includes('ảnh') ||
            lower.includes('poster')
          ? 'media-studio'
          : 'infra-auto';

      const pickedCount: 1 | 2 | 3 | 4 | 6 =
        desiredCount === 'auto'
          ? guessedPreset === 'media-studio'
            ? 3
            : 2
          : desiredCount;
      get().applyTeamPreset(guessedPreset, pickedCount);
      return;
    }

    const plannerModel: AIModel = avail.hasGemini
      ? 'Gemini 3.5 Flash-Lite (Free)'
      : avail.hasGroq
      ? 'Groq Free - GPT-OSS 120B'
      : avail.hasOpenRouter
      ? 'OpenRouter Free (Auto)'
      : Boolean(s.nvidiaApiKey.trim()) || s.hasEnvNvidiaKey
      ? 'NVIDIA NIM Free - Llama 3.3 70B'
      : 'Local Ollama - Qwen2.5';

    // Token Safety Guard check before cloud auto-plan
    if (!plannerModel.toLowerCase().includes('ollama')) {
      const budget = evaluateTokenBudget(s.usageRecords, s.quotaLimits);
      if (budget.level === 'blocked') {
        set((curr) => ({
          isSettingsModalOpen: true,
          logs: [
            ...curr.logs.slice(-60),
            makeLog({
              level: 'warn',
              message: `🛑 [TOKEN GUARD] Đã TỰ NGỪNG thao tác AI Tự chia việc: ${budget.reason} Hãy chuyển sang Local Ollama (0đ) / Demo hoặc nâng ngưỡng trong Settings.`,
            }),
          ],
        }));
        return;
      }
    }

    set({ isAutoPlanning: true });

    try {
      const res = await fetch('/api/auto-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          desiredCount,
          modelLabel: plannerModel,
          attachments: s.taskAttachments.map((att) => ({
            name: att.name,
            mimeType: att.mimeType,
            kind: att.kind,
            textContent: att.textContent,
            base64: att.base64,
            dataUrl: att.dataUrl,
          })),
          apiKey: s.geminiApiKey || undefined,
          groqApiKey: s.groqApiKey || undefined,
          openRouterApiKey: s.openRouterApiKey || undefined,
          nvidiaApiKey: s.nvidiaApiKey || undefined,
          mistralApiKey: s.mistralApiKey || undefined,
          cloudflareAccountId: s.cloudflareAccountId || undefined,
          cloudflareApiToken: s.cloudflareApiToken || undefined,
          ollamaUrl: s.ollamaUrl || undefined,
          ollamaModel: s.ollamaModel || undefined,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        projectName?: string;
        reason?: string;
        agents?: Array<{
          name: string;
          role: string;
          note: string;
          outputFile: string;
        }>;
        usage?: TokenUsageInfo;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.agents || data.agents.length === 0) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      get().recordTokenUsage(data.usage, {
        agentName: 'AI-AutoPlanner',
        source: 'workflow',
      });

      const plannedAgents: AgentState[] = data.agents.map((a, idx) => {
        const isLast = idx === data.agents!.length - 1;
        const isHtml = /\.html?$/i.test(a.outputFile);
        const isImg = /\.(png|jpg|jpeg|webp)$/i.test(a.outputFile);
        const isVid = /\.(mp4|webm|mov)$/i.test(a.outputFile);
        const bp = {
          id: `auto-${idx + 1}`,
          name: a.name,
          role: a.role,
          note: a.note,
          outputFile: a.outputFile,
          preferHeavyModel: idx === 0 || isLast || isHtml,
          isImageModel: isImg,
          isVideoModel: isVid,
        };
        return {
          id: `auto-${Date.now()}-${idx + 1}`,
          stepOrder: idx + 1,
          name: a.name,
          role: a.role,
          note: a.note,
          accentColor: isLast ? '#D99B00' : '#006B68',
          shirtColor: '#006B68',
          model: pickOptimalModelForBlueprint(bp, idx, avail),
          status: 'idle',
          zone: 'lounge',
          currentTask: null,
          outputFile: a.outputFile,
          lastArtifact: null,
          actionSummary: a.note,
          locked: false,
        };
      });

      persistAgents(plannedAgents);

      set((curr) => ({
        isAutoPlanning: false,
        agents: plannedAgents,
        selectedAgentId: plannedAgents[0]?.id ?? curr.selectedAgentId,
        generatedArtifacts: {},
        lastCompletedProject: null,
        workflow: {
          isRunning: false,
          activeStepIndex: -1,
          completedAgents: [],
          activeEdgeId: null,
          activePrompt: null,
        },
        chatMessages: makeInitialChatHistories(plannedAgents),
        logs: [
          ...curr.logs.slice(-60),
          makeLog({
            level: 'success',
            message: `✨ [AI Tự chia việc] "${data.projectName}" → tối ưu còn ${plannedAgents.length} Robot (${plannedAgents
              .map((a) => `${a.name}→${a.outputFile}`)
              .join(' → ')}). ${data.reason || ''}`,
          }),
        ],
      }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      set((curr) => ({
        isAutoPlanning: false,
        logs: [
          ...curr.logs.slice(-60),
          makeLog({
            level: 'warn',
            message: `Không thể AI Tự chia việc (${msg}). Bạn có thể bấm chọn Đội hình 1 chạm (Web / Game / Media) ngay bên trên!`,
          }),
        ],
      }));
    }
  },

  saveCompletedProjectToDisk: async (projectTitle, promptText) => {
    const s = get();
    const artifacts = Object.values(s.generatedArtifacts);
    if (artifacts.length === 0) return;

    try {
      const res = await fetch('/api/projects/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectTitle,
          prompt: promptText,
          artifacts: artifacts.map((a) => ({
            fileName: a.fileName,
            agentName: a.agentName,
            content: a.content,
            imageDataUrl: a.imageDataUrl,
            videoUrl: a.videoUrl,
            mimeType: a.mimeType,
          })),
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        projectDir?: string;
        fullPath?: string;
        mainFile?: string;
        mainUrl?: string;
        isWebDemo?: boolean;
        savedFiles?: string[];
      };

      if (!res.ok || !data.ok || !data.projectDir || !data.mainFile) return;

      const info: CompletedProjectInfo = {
        projectTitle,
        projectDir: data.projectDir,
        fullPath: data.fullPath,
        mainFile: data.mainFile,
        mainUrl: data.mainUrl,
        isWebDemo: Boolean(data.isWebDemo),
        savedFiles: data.savedFiles ?? artifacts.map((a) => a.fileName),
        completedAt: nowTimeString(),
        prompt: promptText,
      };

      set((curr) => ({
        lastCompletedProject: info,
        logs: [
          ...curr.logs.slice(-60),
          makeLog({
            level: 'success',
            message: `🎉 FINISH! Đã đóng gói toàn bộ dự án vào ${info.projectDir} (Tệp chính: ${info.mainFile}). Bấm nút màu vàng để mở thư mục hoặc khởi động Demo!`,
          }),
        ],
      }));
    } catch {
      // Fallback when static preview runs without backend middleware
      const htmlArt = artifacts.find((a) => /\.html?$/i.test(a.fileName));
      const mainArt = htmlArt ?? artifacts[artifacts.length - 1];
      set({
        lastCompletedProject: {
          projectTitle,
          projectDir: 'projects/',
          mainFile: mainArt.fileName,
          isWebDemo: /\.html?$/i.test(mainArt.fileName),
          savedFiles: artifacts.map((a) => a.fileName),
          completedAt: nowTimeString(),
          prompt: promptText,
        },
      });
    }
  },

  openCompletedProjectFolder: async () => {
    const proj = get().lastCompletedProject;
    try {
      await fetch('/api/projects/open-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectDir: proj?.projectDir || '' }),
      });
    } catch {
      // ignore
    }
  },

  openCompletedProjectDemoOs: async () => {
    const proj = get().lastCompletedProject;
    if (!proj) return;
    try {
      await fetch('/api/projects/open-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectDir: proj.projectDir,
          fileName: proj.mainFile,
        }),
      });
    } catch {
      // ignore
    }
  },

  dismissCompletedBanner: () => set({ lastCompletedProject: null }),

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
            message: `✓ Đã lưu toàn bộ nhật ký (${data.lineCount ?? lines.length} dòng) vào`,
            logFilePath: data.file ?? 'logs/',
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

  openLogsFolder: async () => {
    try {
      const res = await fetch('/api/logs/open-folder', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      set((s) => ({
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'warn',
            message: `Không thể mở thư mục logs/: ${msg}`,
          }),
        ],
      }));
    }
  },

  openLogFile: async (filePath) => {
    try {
      const res = await fetch('/api/logs/open-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file: filePath }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      set((s) => ({
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'warn',
            message: `Không thể mở file ${filePath}: ${msg}`,
          }),
        ],
      }));
    }
  },

  openAgentLogFile: async (agentId) => {
    const agent = get().agents.find((a) => a.id === agentId);
    if (!agent) return;
    const slug = sanitizeAgentLogKey(agent.name);
    await get().openLogFile(`logs/agents/${slug}.log`);
  },

  updateAgentProfile: (id, updates) =>
    set((s) => {
      const nextAgents = s.agents.map((a) => {
        if (a.id !== id) return a;
        const nextOutputFile =
          updates.outputFile !== undefined ? updates.outputFile.trim() || a.outputFile : a.outputFile;
        let nextModel = a.model;
        if (updates.outputFile !== undefined) {
          if (/\.(mp4|webm|mov)$/i.test(nextOutputFile)) {
            nextModel = 'Gemini Omni 1.2 Flash (Video / Hoạt họa)';
          } else if (/\.(png|jpg|jpeg|webp)$/i.test(nextOutputFile)) {
            if (
              !nextModel.includes('Tạo Ảnh') &&
              !nextModel.includes('Image')
            ) {
              nextModel = 'Gemini Nano Banana 2.1 (Tạo Ảnh)';
            }
          } else if (
            nextModel.includes('Video / Hoạt họa') ||
            nextModel.includes('Tạo Ảnh')
          ) {
            nextModel = 'Gemini 4 Neon';
          }
        }
        return {
          ...a,
          name: updates.name !== undefined ? updates.name : a.name,
          role: updates.role !== undefined ? updates.role : a.role,
          note: updates.note !== undefined ? updates.note : a.note,
          outputFile: nextOutputFile,
          model: nextModel,
          actionSummary: updates.note !== undefined ? updates.note : a.actionSummary,
        };
      });
      persistAgents(nextAgents);
      return { agents: nextAgents };
    }),

  addAgent: (input) =>
    set((s) => {
      if (s.agents.length >= 12) {
        return {
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              level: 'warn',
              message: 'Văn phòng hiện hỗ trợ tối đa 12 Robot AI cùng lúc.',
            }),
          ],
        };
      }
      const cleanName = input.name.trim() || `AI-Robot-${s.agents.length + 1}`;
      const cleanRole = input.role.trim() || 'Chuyên viên AI tùy chỉnh';
      const cleanNote =
        input.note.trim() || 'Thực thi tác vụ chuyên môn theo luồng DAG.';
      const cleanFile =
        input.outputFile.trim() ||
        `${sanitizeAgentLogKey(cleanName).toLowerCase()}_output.md`;
      const newId = `agent-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

      const newAgent: AgentState = {
        id: newId,
        stepOrder: s.agents.length + 1,
        name: cleanName,
        role: cleanRole,
        note: cleanNote,
        accentColor: '#006B68',
        shirtColor: '#006B68',
        model: input.model,
        status: 'idle',
        zone: 'lounge',
        currentTask: null,
        outputFile: cleanFile,
        lastArtifact: null,
        actionSummary: cleanNote,
      };

      const nextAgents = [...s.agents, newAgent];
      persistAgents(nextAgents);
      appendLogToServer(
        s.autoSaveLogs,
        'SYSTEM',
        cleanName,
        `Thêm mới Robot AI "${cleanName}" (${cleanRole} | ${input.model})`,
        cleanName
      );

      return {
        agents: nextAgents,
        selectedAgentId: newId,
        chatMessages: {
          ...s.chatMessages,
          [newId]: [
            {
              id: `welcome-${newId}`,
              role: 'assistant',
              timestamp: nowTimeString(),
              model: newAgent.model,
              content: `Chào sếp! Mình là ${cleanName} (${cleanRole}) vừa gia nhập đội ngũ BIDV AI.\nNhiệm vụ của mình: ${cleanNote}`,
            },
          ],
        },
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: newId,
            agentName: cleanName,
            level: 'success',
            message: `Đã thêm mới Robot AI "${cleanName}" (${cleanRole}) vào văn phòng (tổng ${nextAgents.length} Robot).`,
          }),
        ],
      };
    }),

  removeAgent: (id) =>
    set((s) => {
      if (s.agents.length <= 1) {
        return {
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              level: 'warn',
              message: 'Cần giữ lại ít nhất 1 Robot AI trong văn phòng.',
            }),
          ],
        };
      }
      const target = s.agents.find((a) => a.id === id);
      const nextAgents = s.agents
        .filter((a) => a.id !== id)
        .map((a, idx) => ({ ...a, stepOrder: idx + 1 }));
      persistAgents(nextAgents);

      const nextChats = { ...s.chatMessages };
      delete nextChats[id];

      return {
        agents: nextAgents,
        selectedAgentId:
          s.selectedAgentId === id ? nextAgents[0].id : s.selectedAgentId,
        chatMessages: nextChats,
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'info',
            message: `Đã xóa Robot AI "${target?.name ?? id}" (còn ${nextAgents.length} Robot).`,
          }),
        ],
      };
    }),

  resetDefaultAgents: () =>
    set(() => {
      persistAgents(INITIAL_AGENTS);
      return {
        agents: INITIAL_AGENTS,
        selectedAgentId: INITIAL_AGENTS[0].id,
        chatMessages: makeInitialChatHistories(INITIAL_AGENTS),
        logs: [
          makeLog({
            level: 'info',
            message: 'Đã khôi phục đội ngũ 6 Robot AI BIDV mặc định.',
          }),
        ],
      };
    }),

  setChatPanelOpen: (isChatPanelOpen) => set({ isChatPanelOpen }),

  toggleChatPanel: () => set((s) => ({ isChatPanelOpen: !s.isChatPanelOpen })),

  setSettingsModalOpen: (isSettingsModalOpen) => set({ isSettingsModalOpen }),
  setHelpModalOpen: (isHelpModalOpen) => set({ isHelpModalOpen }),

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

  sendChatMessage: async (agentId, rawText, attachments = []) => {
    const text = rawText.trim();
    if (!text && attachments.length === 0) return;
    const effectiveText =
      text ||
      `Hãy phân tích ${attachments.length} tệp/hình ảnh đính kèm: ${attachments
        .map((a) => a.name)
        .join(', ')}`;

    const state = get();
    const agent = state.agents.find((a) => a.id === agentId);
    if (!agent || state.chatLoadingAgentId === agentId) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: effectiveText,
      timestamp: nowTimeString(),
      attachments: attachments.length > 0 ? attachments : undefined,
    };

    // Quick natural-language movement cue in 3D office
    const lower = effectiveText.toLowerCase();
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
          message: `Chat tới ${agent.name}${
            attachments.length > 0 ? ` (+${attachments.length} tệp)` : ''
          }: "${effectiveText.slice(0, 65)}${effectiveText.length > 65 ? '...' : ''}"`,
        }),
      ],
    }));

    appendLogToServer(
      get().autoSaveLogs,
      'CHAT',
      `User -> ${agent.name}`,
      `${effectiveText}${
        attachments.length > 0
          ? ` [Đính kèm: ${attachments.map((a) => a.name).join(', ')}]`
          : ''
      }`,
      agent.name
    );

    const latestArtifact = state.generatedArtifacts[agent.outputFile] ?? null;

    // LIVE AI CHAT MODE
    if (state.executionMode === 'live') {
      if (!agent.model.toLowerCase().includes('ollama')) {
        const budget = evaluateTokenBudget(state.usageRecords, state.quotaLimits);
        if (budget.level === 'blocked') {
          set((s) => ({
            chatLoadingAgentId: null,
            isSettingsModalOpen: true,
            chatMessages: {
              ...s.chatMessages,
              [agentId]: [
                ...(s.chatMessages[agentId] ?? []),
                {
                  id: `msg-guard-${Date.now()}`,
                  role: 'assistant',
                  timestamp: nowTimeString(),
                  content: `🛑 [TOKEN GUARD — TỰ NGỪNG AN TOÀN]\n${budget.reason}\nHệ thống đã tự động khóa gọi Cloud API để tránh phát sinh chi phí. Bạn có thể chuyển Robot sang Local Ollama (0đ) hoặc nâng hạn mức trong Settings.`,
                },
              ],
            },
          }));
          return;
        }
      }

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
            attachments: attachments.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              kind: a.kind,
              textContent: a.textContent,
              base64: a.base64,
              dataUrl: a.dataUrl,
            })),
            apiKey: state.geminiApiKey || undefined,
            githubToken: state.githubToken || undefined,
            groqApiKey: state.groqApiKey || undefined,
            openRouterApiKey: state.openRouterApiKey || undefined,
            nvidiaApiKey: state.nvidiaApiKey || undefined,
            mistralApiKey: state.mistralApiKey || undefined,
            cloudflareAccountId: state.cloudflareAccountId || undefined,
            cloudflareApiToken: state.cloudflareApiToken || undefined,
            ollamaUrl: state.ollamaUrl || undefined,
            ollamaModel: state.ollamaModel || undefined,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          imageDataUrl?: string;
          videoUrl?: string;
          mimeType?: string;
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
          imageDataUrl: data.imageDataUrl,
          videoUrl: data.videoUrl,
          timestamp: nowTimeString(),
          model: `${agent.model}${data.resolvedModel ? ` (${data.resolvedModel})` : ''}`,
          isLive: true,
        };

        appendLogToServer(
          get().autoSaveLogs,
          'CHAT',
          `${agent.name} (${assistantMsg.model ?? agent.model})`,
          assistantMsg.content,
          agent.name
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
      const attNote =
        attachments.length > 0
          ? `\n📎 Đã nhận ${attachments.length} tệp đính kèm: ${attachments
              .map((a) => a.name)
              .join(', ')}.`
          : '';
      const replyText =
        buildDemoChatReply(
          freshAgent,
          effectiveText,
          current.generatedArtifacts[freshAgent.outputFile]
        ) + attNote;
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
        replyText,
        freshAgent.name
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
      const nextAgents = s.agents.map((a) => (a.id === id ? { ...a, model } : a));
      persistAgents(nextAgents);
      return {
        agents: nextAgents,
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
    set((s) => {
      const nextAgents = s.agents.map((a) => (a.id === id ? { ...a, note } : a));
      persistAgents(nextAgents);
      return { agents: nextAgents };
    }),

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
    nvidiaApiKey,
    mistralApiKey,
    cloudflareAccountId,
    cloudflareApiToken,
    ollamaUrl,
    ollamaModel,
  }) => {
    const cleanGemini =
      geminiApiKey !== undefined ? geminiApiKey.trim() : undefined;
    const cleanGithub =
      githubToken !== undefined ? githubToken.trim() : undefined;
    const cleanGroq = groqApiKey !== undefined ? groqApiKey.trim() : undefined;
    const cleanOpenRouter =
      openRouterApiKey !== undefined ? openRouterApiKey.trim() : undefined;
    const cleanNvidia =
      nvidiaApiKey !== undefined ? nvidiaApiKey.trim() : undefined;
    const cleanMistral =
      mistralApiKey !== undefined ? mistralApiKey.trim() : undefined;
    const cleanCfAcc =
      cloudflareAccountId !== undefined
        ? cloudflareAccountId.trim()
        : undefined;
    const cleanCfTok =
      cloudflareApiToken !== undefined ? cloudflareApiToken.trim() : undefined;
    const cleanOllama = ollamaUrl.trim() || 'http://localhost:11434';
    const cleanOllamaModel = ollamaModel.trim() || 'qwen2.5';

    if (cleanGemini !== undefined) safeSetStorage(STORAGE_KEY_API, cleanGemini);
    if (cleanGithub !== undefined) safeSetStorage(STORAGE_KEY_GITHUB, cleanGithub);
    if (cleanGroq !== undefined) safeSetStorage(STORAGE_KEY_GROQ, cleanGroq);
    if (cleanOpenRouter !== undefined)
      safeSetStorage(STORAGE_KEY_OPENROUTER, cleanOpenRouter);
    if (cleanNvidia !== undefined) safeSetStorage(STORAGE_KEY_NVIDIA, cleanNvidia);
    if (cleanMistral !== undefined)
      safeSetStorage(STORAGE_KEY_MISTRAL, cleanMistral);
    if (cleanCfAcc !== undefined)
      safeSetStorage(STORAGE_KEY_CF_ACCOUNT, cleanCfAcc);
    if (cleanCfTok !== undefined)
      safeSetStorage(STORAGE_KEY_CF_TOKEN, cleanCfTok);
    safeSetStorage(STORAGE_KEY_OLLAMA, cleanOllama);
    safeSetStorage(STORAGE_KEY_OLLAMA_MODEL, cleanOllamaModel);

    let savedToDotEnv = false;
    try {
      const payload: Record<string, string> = {
        ollamaUrl: cleanOllama,
        ollamaModel: cleanOllamaModel,
      };
      if (cleanGemini !== undefined) payload.geminiApiKey = cleanGemini;
      if (cleanGithub !== undefined) payload.githubToken = cleanGithub;
      if (cleanGroq !== undefined) payload.groqApiKey = cleanGroq;
      if (cleanOpenRouter !== undefined)
        payload.openRouterApiKey = cleanOpenRouter;
      if (cleanNvidia !== undefined) payload.nvidiaApiKey = cleanNvidia;
      if (cleanMistral !== undefined) payload.mistralApiKey = cleanMistral;
      if (cleanCfAcc !== undefined) payload.cloudflareAccountId = cleanCfAcc;
      if (cleanCfTok !== undefined) payload.cloudflareApiToken = cleanCfTok;

      const res = await fetch('/api/save-env', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          saved?: boolean;
          hasEnvGeminiKey?: boolean;
          hasEnvGithubToken?: boolean;
          hasEnvGroqKey?: boolean;
          hasEnvOpenRouterKey?: boolean;
          hasEnvNvidiaKey?: boolean;
          hasEnvMistralKey?: boolean;
          hasEnvCloudflareKey?: boolean;
        };
        savedToDotEnv = Boolean(data.saved);
        set({
          hasEnvGeminiKey: Boolean(data.hasEnvGeminiKey),
          hasEnvGithubToken: Boolean(data.hasEnvGithubToken),
          hasEnvGroqKey: Boolean(data.hasEnvGroqKey),
          hasEnvOpenRouterKey: Boolean(data.hasEnvOpenRouterKey),
          hasEnvNvidiaKey: Boolean(data.hasEnvNvidiaKey),
          hasEnvMistralKey: Boolean(data.hasEnvMistralKey),
          hasEnvCloudflareKey: Boolean(data.hasEnvCloudflareKey),
        });
      }
    } catch {
      // Ignore when dev server proxy isn't running
    }

    set((s) => ({
      geminiApiKey: cleanGemini !== undefined ? cleanGemini : s.geminiApiKey,
      githubToken: cleanGithub !== undefined ? cleanGithub : s.githubToken,
      groqApiKey: cleanGroq !== undefined ? cleanGroq : s.groqApiKey,
      openRouterApiKey:
        cleanOpenRouter !== undefined ? cleanOpenRouter : s.openRouterApiKey,
      nvidiaApiKey: cleanNvidia !== undefined ? cleanNvidia : s.nvidiaApiKey,
      mistralApiKey: cleanMistral !== undefined ? cleanMistral : s.mistralApiKey,
      cloudflareAccountId:
        cleanCfAcc !== undefined ? cleanCfAcc : s.cloudflareAccountId,
      cloudflareApiToken:
        cleanCfTok !== undefined ? cleanCfTok : s.cloudflareApiToken,
      ollamaUrl: cleanOllama,
      ollamaModel: cleanOllamaModel,
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          level: 'success',
          message: savedToDotEnv
            ? 'Đã lưu cấu hình API (kèm Cloudflare Workers AI / NVIDIA / Mistral / Gemini / Groq / OpenRouter / Ollama) vào .env!'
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
        hasEnvNvidiaKey?: boolean;
        hasEnvMistralKey?: boolean;
        hasEnvCloudflareKey?: boolean;
        cloudflareAccountId?: string;
        ollamaUrl?: string;
        ollamaModel?: string;
      };
      set((s) => ({
        hasEnvGeminiKey: Boolean(data.hasEnvGeminiKey),
        hasEnvGithubToken: Boolean(data.hasEnvGithubToken),
        hasEnvGroqKey: Boolean(data.hasEnvGroqKey),
        hasEnvOpenRouterKey: Boolean(data.hasEnvOpenRouterKey),
        hasEnvNvidiaKey: Boolean(data.hasEnvNvidiaKey),
        hasEnvMistralKey: Boolean(data.hasEnvMistralKey),
        hasEnvCloudflareKey: Boolean(data.hasEnvCloudflareKey),
        cloudflareAccountId: s.cloudflareAccountId || data.cloudflareAccountId || '',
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
    get().runWorkflowFromStep(0);
  },

  runSingleAgent: (agentId) => {
    const state = get();
    if (state.workflow.isRunning) return;

    const orderedAgents = [...state.agents].sort((a, b) => a.stepOrder - b.stepOrder);
    const index = orderedAgents.findIndex((a) => a.id === agentId);
    if (index < 0) return;

    const targetAgent = orderedAgents[index];
    const totalSteps = orderedAgents.length;
    const promptText =
      state.taskInput.trim() || 'Kiểm tra cấu hình hệ thống và xuất script tự động hóa';

    clearAllTimers();

    // Gather prior outputs according to contextMode (always full for .html final builders)
    const buildPriorOutputs = (currState: OfficeStore) => {
      const priorAgents = orderedAgents.slice(0, index);
      const isTargetHtml = /\.html?$/i.test(targetAgent.outputFile);
      const list: Array<{ agentName: string; fileName: string; content: string }> = [];
      for (const pa of priorAgents) {
        const art = currState.generatedArtifacts[pa.outputFile];
        if (art) {
          list.push({
            agentName: pa.name,
            fileName: art.fileName,
            content: isTargetHtml
              ? art.content.slice(0, 3500)
              : currState.contextMode === 'compact'
              ? art.content.slice(0, 900)
              : art.content.slice(0, 1800),
          });
        }
      }
      return isTargetHtml || currState.contextMode === 'full'
        ? list
        : list.slice(-1);
    };

    appendLogToServer(
      state.autoSaveLogs,
      'TASK',
      `Chạy riêng bước ${index + 1}/${totalSteps} (${targetAgent.name})`,
      promptText,
      targetAgent.name
    );

    if (state.executionMode === 'live') {
      if (!targetAgent.model.toLowerCase().includes('ollama')) {
        const budget = evaluateTokenBudget(state.usageRecords, state.quotaLimits);
        if (budget.level === 'blocked') {
          set((s) => ({
            isSettingsModalOpen: true,
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                agentId: targetAgent.id,
                agentName: targetAgent.name,
                level: 'warn',
                message: `🛑 [TOKEN GUARD] Đã TỰ NGỪNG chạy ${targetAgent.name} để chống phát sinh chi phí: ${budget.reason}`,
              }),
            ],
          }));
          return;
        }
      }

      if (!hasRequiredKeyForModel(targetAgent.model, state)) {
        set((s) => ({
          isApiModalOpen: true,
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              agentId: targetAgent.id,
              agentName: targetAgent.name,
              level: 'warn',
              message: `Agent ${targetAgent.name} đang chọn "${targetAgent.model}" nhưng chưa có API Key tương ứng.`,
            }),
          ],
        }));
        return;
      }

      const controller = new AbortController();
      activeAbortController = controller;
      const prevAgent = index > 0 ? orderedAgents[index - 1] : null;
      const incomingEdgeId = prevAgent ? `edge-${prevAgent.id}-${targetAgent.id}` : null;

      set((s) => ({
        selectedAgentId: targetAgent.id,
        agents: s.agents.map((a) =>
          a.id === targetAgent.id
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
          isRunning: true,
          activeStepIndex: index,
          activeEdgeId: incomingEdgeId,
          activePrompt: promptText,
        },
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: targetAgent.id,
            agentName: targetAgent.name,
            level: 'start',
            message: `▶ [CHẠY RIÊNG Bước ${index + 1}/${totalSteps}] ${targetAgent.name} đang gọi ${targetAgent.model} (giữ nguyên các bước khác — tiết kiệm token)...`,
          }),
        ],
      }));

      void (async () => {
        try {
          const latestState = get();
          const freshAgent =
            latestState.agents.find((a) => a.id === targetAgent.id) ?? targetAgent;
          const res = await fetch('/api/agent-run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              agentId: freshAgent.id,
              agentName: freshAgent.name,
              agentRole: freshAgent.role,
              agentNote: freshAgent.note,
              modelLabel: freshAgent.model,
              outputFile: freshAgent.outputFile,
              projectPrompt: promptText,
              previousOutputs: buildPriorOutputs(latestState),
              attachments: latestState.taskAttachments.map((att) => ({
                name: att.name,
                mimeType: att.mimeType,
                kind: att.kind,
                textContent: att.textContent,
                base64: att.base64,
                dataUrl: att.dataUrl,
              })),
              apiKey: latestState.geminiApiKey || undefined,
              githubToken: latestState.githubToken || undefined,
              groqApiKey: latestState.groqApiKey || undefined,
              openRouterApiKey: latestState.openRouterApiKey || undefined,
              nvidiaApiKey: latestState.nvidiaApiKey || undefined,
              mistralApiKey: latestState.mistralApiKey || undefined,
              cloudflareAccountId: latestState.cloudflareAccountId || undefined,
              cloudflareApiToken: latestState.cloudflareApiToken || undefined,
              ollamaUrl: latestState.ollamaUrl || undefined,
              ollamaModel: latestState.ollamaModel || undefined,
            }),
          });

          const data = (await res.json()) as {
            content?: string;
            imageDataUrl?: string;
            videoUrl?: string;
            mimeType?: string;
            resolvedModel?: string;
            usage?: TokenUsageInfo;
            error?: string;
          };

          if (!res.ok || data.error) {
            throw new Error(data.error || `HTTP ${res.status}`);
          }

          get().recordTokenUsage(data.usage, {
            agentName: freshAgent.name,
            source: 'workflow',
          });

          const outputContent = data.content || '# Không có dữ liệu trả về.';
          const artifactObj: GeneratedArtifact = {
            fileName: freshAgent.outputFile,
            agentId: freshAgent.id,
            agentName: freshAgent.name,
            model: `${freshAgent.model}${data.resolvedModel ? ` (${data.resolvedModel})` : ''}`,
            content: outputContent,
            imageDataUrl: data.imageDataUrl,
            videoUrl: data.videoUrl,
            mimeType: data.mimeType,
            createdAt: nowTimeString(),
            isLive: true,
          };

          appendLogToServer(
            get().autoSaveLogs,
            'WORK',
            `${freshAgent.name} (${artifactObj.model})`,
            `Chạy riêng hoàn thành bước ${index + 1}/${totalSteps} -> ${freshAgent.outputFile}: ${outputContent.slice(0, 260)}`,
            freshAgent.name
          );

          set((s) => ({
            agents: s.agents.map((a) =>
              a.id === freshAgent.id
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
              [freshAgent.outputFile]: artifactObj,
            },
            workflow: {
              ...s.workflow,
              isRunning: false,
              activeStepIndex: -1,
              activeEdgeId: null,
              completedAgents: Array.from(
                new Set([...s.workflow.completedAgents, freshAgent.id])
              ),
            },
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                agentId: freshAgent.id,
                agentName: freshAgent.name,
                level: 'artifact',
                message: `✓ ${freshAgent.name} hoàn tất chạy riêng (nhấp để xem/sửa)`,
                artifact: freshAgent.outputFile,
              }),
            ],
          }));

          const activePreset = TEAM_PRESETS.find(
            (p) => p.id === get().activePresetId
          );
          void get().saveCompletedProjectToDisk(
            activePreset?.shortLabel || freshAgent.name,
            promptText
          );
        } catch (err: unknown) {
          if (controller.signal.aborted) return;
          const errMsg = err instanceof Error ? err.message : String(err);
          set((s) => ({
            agents: s.agents.map((a) =>
              a.id === targetAgent.id
                ? { ...a, status: 'idle', zone: 'lounge', currentTask: null }
                : a
            ),
            workflow: {
              ...s.workflow,
              isRunning: false,
              activeStepIndex: -1,
              activeEdgeId: null,
            },
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                agentId: targetAgent.id,
                agentName: targetAgent.name,
                level: 'warn',
                message: `Lỗi chạy riêng ${targetAgent.name}: ${errMsg}`,
              }),
            ],
          }));
        }
      })();
      return;
    }

    // DEMO SINGLE-AGENT EXECUTION
    set((s) => ({
      selectedAgentId: targetAgent.id,
      agents: s.agents.map((a) =>
        a.id === targetAgent.id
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
        isRunning: true,
        activeStepIndex: index,
        activePrompt: promptText,
      },
      logs: [
        ...s.logs.slice(-60),
        makeLog({
          agentId: targetAgent.id,
          agentName: targetAgent.name,
          level: 'start',
          message: `▶ [DEMO - CHẠY RIÊNG Bước ${index + 1}/${totalSteps}] ${targetAgent.name} về bàn xử lý...`,
        }),
      ],
    }));

    const doneTimer = window.setTimeout(() => {
      const freshAgent =
        get().agents.find((a) => a.id === targetAgent.id) ?? targetAgent;
      const artifactObj: GeneratedArtifact = {
        fileName: freshAgent.outputFile,
        agentId: freshAgent.id,
        agentName: freshAgent.name,
        model: `${freshAgent.model} (Demo)`,
        content: buildDemoArtifactContent(freshAgent, promptText),
        createdAt: nowTimeString(),
        isLive: false,
      };
      appendLogToServer(
        get().autoSaveLogs,
        'WORK',
        `${freshAgent.name} (Demo)`,
        `Chạy riêng bước ${index + 1}/${totalSteps} xuất ${freshAgent.outputFile}`,
        freshAgent.name
      );
      set((s) => ({
        agents: s.agents.map((a) =>
          a.id === freshAgent.id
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
          [freshAgent.outputFile]: artifactObj,
        },
        workflow: {
          ...s.workflow,
          isRunning: false,
          activeStepIndex: -1,
          activeEdgeId: null,
          completedAgents: Array.from(
            new Set([...s.workflow.completedAgents, freshAgent.id])
          ),
        },
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            agentId: freshAgent.id,
            agentName: freshAgent.name,
            level: 'artifact',
            message: `✓ ${freshAgent.name} hoàn tất chạy riêng (nhấp để xem)`,
            artifact: freshAgent.outputFile,
          }),
        ],
      }));
      const activePreset = TEAM_PRESETS.find(
        (p) => p.id === get().activePresetId
      );
      void get().saveCompletedProjectToDisk(
        activePreset?.shortLabel || freshAgent.name,
        promptText
      );
    }, 1500);
    activeTimers.push(doneTimer);
  },

  runWorkflowFromStep: (rawStartIndex) => {
    const state = get();
    if (state.workflow.isRunning) return;

    const orderedAgents = [...state.agents].sort((a, b) => a.stepOrder - b.stepOrder);
    const totalSteps = orderedAgents.length;
    const startIndex = Math.max(0, Math.min(rawStartIndex, totalSteps - 1));

    clearAllTimers();
    const promptText =
      state.taskInput.trim() || 'Kiểm tra cấu hình hệ thống và xuất script tự động hóa';

    const targetAgentsToRun = orderedAgents
      .slice(startIndex)
      .filter((a) => !a.locked);

    if (targetAgentsToRun.length === 0) {
      set((s) => ({
        logs: [
          ...s.logs.slice(-60),
          makeLog({
            level: 'warn',
            message:
              'Tất cả các bước từ vị trí này trở đi đều đang bị Khóa (🔒). Hãy mở khóa ít nhất 1 Node hoặc bấm ▶ Chạy riêng trên từng Node.',
          }),
        ],
      }));
      return;
    }

    appendLogToServer(
      state.autoSaveLogs,
      'TASK',
      state.executionMode === 'live' ? 'Giao việc (AI Thật)' : 'Giao việc (Demo)',
      `${startIndex > 0 ? `[Chạy tiếp từ bước ${startIndex + 1}/${totalSteps}] ` : ''}${promptText}`
    );

    const preservedIds = new Set<string>([
      ...orderedAgents.slice(0, startIndex).map((a) => a.id),
      ...orderedAgents.filter((a) => a.locked).map((a) => a.id),
    ]);

    // ================= LIVE AI EXECUTION MODE =================
    if (state.executionMode === 'live') {
      const hasCloudStep = targetAgentsToRun.some(
        (a) => !a.model.toLowerCase().includes('ollama')
      );
      if (hasCloudStep) {
        const budget = evaluateTokenBudget(state.usageRecords, state.quotaLimits);
        if (budget.level === 'blocked') {
          set((s) => ({
            isSettingsModalOpen: true,
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                level: 'warn',
                message: `🛑 [TOKEN GUARD] Đã TỰ NGỪNG quy trình để bảo vệ tài khoản ngân hàng: ${budget.reason} Hãy chuyển sang Local Ollama (0đ) / Demo hoặc chỉnh hạn mức trong Settings.`,
              }),
            ],
          }));
          return;
        }
      }

      const missingAgent = targetAgentsToRun.find(
        (a) => !hasRequiredKeyForModel(a.model, state)
      );
      if (missingAgent) {
        set((s) => ({
          isApiModalOpen: true,
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              level: 'warn',
              message: `Agent ${missingAgent.name} đang chọn "${missingAgent.model}" nhưng chưa có API Key tương ứng. Hãy nhập key miễn phí trong Cấu hình API (hoặc chuyển sang model đã có key / chế độ Demo).`,
            }),
          ],
        }));
        return;
      }

      const controller = new AbortController();
      activeAbortController = controller;

      set((s) => {
        const keptArtifacts: Record<string, GeneratedArtifact> = {};
        s.agents.forEach((a) => {
          if (preservedIds.has(a.id) && s.generatedArtifacts[a.outputFile]) {
            keptArtifacts[a.outputFile] = s.generatedArtifacts[a.outputFile];
          }
        });
        const keptCompleted = s.workflow.completedAgents.filter((id) =>
          preservedIds.has(id)
        );
        return {
          agents: s.agents.map((a) => ({
            ...a,
            status: 'idle',
            zone: 'lounge',
            currentTask: null,
            lastArtifact: preservedIds.has(a.id) ? a.lastArtifact : null,
          })),
          generatedArtifacts: keptArtifacts,
          workflow: {
            isRunning: true,
            activeStepIndex: -1,
            completedAgents: keptCompleted,
            activeEdgeId: null,
            activePrompt: promptText,
          },
          logs: [
            ...s.logs.slice(-50),
            makeLog({
              level: 'start',
              message:
                startIndex > 0
                  ? `⏩ [LIVE AI] Chạy tiếp từ bước ${startIndex + 1}/${totalSteps} (giữ nguyên bước 1–${startIndex}, ngữ cảnh ${
                      s.contextMode === 'compact' ? 'Gọn' : 'Đầy đủ'
                    }): "${promptText}"`
                  : `[LIVE AI] Bắt đầu quy trình ${totalSteps} bước (ngữ cảnh ${
                      s.contextMode === 'compact' ? 'Gọn' : 'Đầy đủ'
                    }): "${promptText}"`,
            }),
          ],
        };
      });

      void (async () => {
        const allCollectedOutputs: Array<{
          agentName: string;
          fileName: string;
          content: string;
        }> = [];

        // Seed existing outputs from steps 0..startIndex-1
        const bootArtifacts = get().generatedArtifacts;
        for (let i = 0; i < startIndex; i += 1) {
          const prevA = orderedAgents[i];
          const art = bootArtifacts[prevA.outputFile];
          if (art) {
            allCollectedOutputs.push({
              agentName: prevA.name,
              fileName: art.fileName,
              content: art.content,
            });
          }
        }

        for (let index = startIndex; index < totalSteps; index += 1) {
          if (controller.signal.aborted) return;
          const latestState = get();
          const agent =
            latestState.agents.find((a) => a.id === orderedAgents[index].id) ??
            orderedAgents[index];

          // Skip locked agent (0 tokens!) and reuse its saved output if present
          if (agent.locked) {
            const existingArt = latestState.generatedArtifacts[agent.outputFile];
            if (existingArt) {
              allCollectedOutputs.push({
                agentName: agent.name,
                fileName: existingArt.fileName,
                content: existingArt.content,
              });
            }
            set((s) => ({
              workflow: {
                ...s.workflow,
                completedAgents: Array.from(
                  new Set([...s.workflow.completedAgents, agent.id])
                ),
              },
              logs: [
                ...s.logs.slice(-60),
                makeLog({
                  agentId: agent.id,
                  agentName: agent.name,
                  level: 'info',
                  message: `🔒 Bỏ qua bước ${index + 1}/${totalSteps} (${agent.name} đang Khóa — 0 token, giữ nguyên kết quả cũ).`,
                }),
              ],
            }));
            continue;
          }

          // Live mid-workflow Token Safety Guard check before each cloud step
          if (!agent.model.toLowerCase().includes('ollama')) {
            const liveBudget = evaluateTokenBudget(
              latestState.usageRecords,
              latestState.quotaLimits
            );
            if (liveBudget.level === 'blocked') {
              set((s) => ({
                isSettingsModalOpen: true,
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
                    message: `🛑 [TOKEN GUARD] Tự động NGỪNG tại bước ${index + 1}/${totalSteps} (${agent.name}) vì đã chạm trần hạn mức: ${liveBudget.reason}`,
                  }),
                ],
              }));
              return;
            }
          }

          const prevAgent = index > 0 ? orderedAgents[index - 1] : null;
          const incomingEdgeId = prevAgent ? `edge-${prevAgent.id}-${agent.id}` : null;

          // Build context respecting contextMode (always pass rich prior context so downstream robots stay accurate!)
          const isHtmlStep = /\.html?$/i.test(agent.outputFile);
          const contextForCall = isHtmlStep
            ? allCollectedOutputs.map((o) => ({
                ...o,
                content: o.content.slice(0, 3500),
              }))
            : latestState.contextMode === 'compact'
            ? allCollectedOutputs.slice(-1).map((o) => ({
                ...o,
                content: o.content.slice(0, 900),
              }))
            : allCollectedOutputs.map((o) => ({
                ...o,
                content: o.content.slice(0, 1800),
              }));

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
                message: `[Bước ${index + 1}/${totalSteps}] ${agent.name} đang gọi ${agent.model} xử lý thật...`,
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
                previousOutputs: contextForCall,
                attachments: latestState.taskAttachments.map((att) => ({
                  name: att.name,
                  mimeType: att.mimeType,
                  kind: att.kind,
                  textContent: att.textContent,
                  base64: att.base64,
                  dataUrl: att.dataUrl,
                })),
                apiKey: latestState.geminiApiKey || undefined,
                githubToken: latestState.githubToken || undefined,
                groqApiKey: latestState.groqApiKey || undefined,
                openRouterApiKey: latestState.openRouterApiKey || undefined,
                nvidiaApiKey: latestState.nvidiaApiKey || undefined,
                mistralApiKey: latestState.mistralApiKey || undefined,
                cloudflareAccountId: latestState.cloudflareAccountId || undefined,
                cloudflareApiToken: latestState.cloudflareApiToken || undefined,
                ollamaUrl: latestState.ollamaUrl || undefined,
                ollamaModel: latestState.ollamaModel || undefined,
              }),
            });

            const data = (await res.json()) as {
              content?: string;
              imageDataUrl?: string;
              videoUrl?: string;
              mimeType?: string;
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
            allCollectedOutputs.push({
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
              imageDataUrl: data.imageDataUrl,
              videoUrl: data.videoUrl,
              mimeType: data.mimeType,
              createdAt: nowTimeString(),
              isLive: true,
            };

            appendLogToServer(
              get().autoSaveLogs,
              'WORK',
              `${agent.name} (${artifactObj.model})`,
              `Hoàn thành bước ${index + 1}/${totalSteps} -> xuất tệp ${agent.outputFile}: ${outputContent.slice(0, 260)}`,
              agent.name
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
                completedAgents: Array.from(
                  new Set([...s.workflow.completedAgents, agent.id])
                ),
                activeEdgeId: outgoingEdgeId,
              },
              logs: [
                ...s.logs.slice(-60),
                makeLog({
                  agentId: agent.id,
                  agentName: agent.name,
                  level: 'artifact',
                  message: `${agent.name} đã tạo tệp thật (nhấp để xem/sửa)`,
                  artifact: agent.outputFile,
                }),
                makeLog({
                  agentId: agent.id,
                  agentName: agent.name,
                  level: 'success',
                  message: `Hoàn thành bước ${index + 1}/${totalSteps} (${agent.name}) → ra Phòng uống bia giải lao.${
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
                message: `✓ [LIVE AI] Hoàn tất quy trình (${totalSteps}/${totalSteps} bước)! Nhấp vào nút FINISH bên dưới để mở thư mục dự án hoặc khởi động Demo.`,
              }),
            ],
          }));
          const activePreset = TEAM_PRESETS.find(
            (p) => p.id === get().activePresetId
          );
          void get().saveCompletedProjectToDisk(
            activePreset?.shortLabel || 'ai_project',
            promptText
          );
        }
      })();

      return;
    }

    // ================= DEMO SIMULATION MODE =================
    set((s) => {
      const keptArtifacts: Record<string, GeneratedArtifact> = {};
      s.agents.forEach((a) => {
        if (preservedIds.has(a.id) && s.generatedArtifacts[a.outputFile]) {
          keptArtifacts[a.outputFile] = s.generatedArtifacts[a.outputFile];
        }
      });
      const keptCompleted = s.workflow.completedAgents.filter((id) =>
        preservedIds.has(id)
      );
      return {
        agents: s.agents.map((a) => ({
          ...a,
          status: 'idle',
          zone: 'lounge',
          currentTask: null,
          lastArtifact: preservedIds.has(a.id) ? a.lastArtifact : null,
        })),
        generatedArtifacts: keptArtifacts,
        workflow: {
          isRunning: true,
          activeStepIndex: -1,
          completedAgents: keptCompleted,
          activeEdgeId: null,
          activePrompt: promptText,
        },
        logs: [
          ...s.logs.slice(-50),
          makeLog({
            level: 'start',
            message:
              startIndex > 0
                ? `⏩ [DEMO] Chạy tiếp từ bước ${startIndex + 1}/${totalSteps}: "${promptText}"`
                : `[DEMO] Bắt đầu mô phỏng quy trình DAG (${totalSteps} bước): "${promptText}"`,
          }),
        ],
      };
    });

    const STEP_WORK_MS = 2200;
    const HANDOFF_MS = 400;
    let cursorMs = 200;

    orderedAgents.slice(startIndex).forEach((agent, offset) => {
      const index = startIndex + offset;
      if (agent.locked) {
        const skipTimer = window.setTimeout(() => {
          set((s) => ({
            workflow: {
              ...s.workflow,
              completedAgents: Array.from(
                new Set([...s.workflow.completedAgents, agent.id])
              ),
            },
            logs: [
              ...s.logs.slice(-60),
              makeLog({
                agentId: agent.id,
                agentName: agent.name,
                level: 'info',
                message: `🔒 Bỏ qua bước ${index + 1}/${totalSteps} (${agent.name} đang Khóa).`,
              }),
            ],
          }));
        }, cursorMs);
        activeTimers.push(skipTimer);
        cursorMs += 260;
        return;
      }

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
              message: `[Bước ${index + 1}/${totalSteps}] ${agent.name} (${latestAgent.model}) rời Phòng bia về bàn làm việc...`,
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
          `Bước ${index + 1}/${totalSteps} xuất tệp ${agent.outputFile} — ${latestAgent.note}`,
          agent.name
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
              message: `${agent.name} đã xuất tệp kết quả (nhấp để xem/sửa)`,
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
            completedAgents: Array.from(
              new Set([...s.workflow.completedAgents, agent.id])
            ),
            activeEdgeId: outgoingEdgeId,
          },
          logs: [
            ...s.logs.slice(-60),
            makeLog({
              agentId: agent.id,
              agentName: agent.name,
              level: 'success',
              message: `Hoàn thành bước ${index + 1}/${totalSteps} (${agent.name}) → ra Phòng uống bia giải lao.${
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
            message: `✓ Toàn bộ quy trình ${totalSteps} bước hoàn tất! Nhấp nút FINISH màu vàng để mở thư mục dự án hoặc khởi động Demo ngay.`,
          }),
        ],
      }));
      const activePreset = TEAM_PRESETS.find(
        (p) => p.id === get().activePresetId
      );
      void get().saveCompletedProjectToDisk(
        activePreset?.shortLabel || 'demo_project',
        promptText
      );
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
