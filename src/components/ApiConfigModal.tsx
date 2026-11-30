import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Cloud,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  PlugZap,
  Server,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useOfficeStore } from '../store/useOfficeStore';
import { AIModel, TokenUsageInfo } from '../types/office';
import {
  addDaysIsoDate,
  ApiKeyExpiryMap,
  evaluateKeyExpiry,
  ExpiryProviderId,
  loadApiKeyExpiries,
  saveApiKeyExpiries,
  summarizeApiKeyExpiries,
} from '../utils/apiKeyExpiry';

type ProviderKey =
  | 'openrouter'
  | 'groq'
  | 'gemini'
  | 'cloudflare'
  | 'nvidia'
  | 'ollama';

interface TestResult {
  status: 'idle' | 'testing' | 'ok' | 'error';
  message?: string;
}

interface KeyBundle {
  openRouterApiKey?: string;
  groqApiKey?: string;
  geminiApiKey?: string;
  nvidiaApiKey?: string;
  mistralApiKey?: string;
  cloudflareAccountId?: string;
  cloudflareApiToken?: string;
  ollamaUrl?: string;
  ollamaModel?: string;
  apiKeyExpiries?: ApiKeyExpiryMap;
}

function parseKeyFileContent(raw: string): KeyBundle {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    return {
      openRouterApiKey: String(
        obj.openRouterApiKey ?? obj.OPENROUTER_API_KEY ?? ''
      ).trim(),
      groqApiKey: String(obj.groqApiKey ?? obj.GROQ_API_KEY ?? '').trim(),
      geminiApiKey: String(obj.geminiApiKey ?? obj.GEMINI_API_KEY ?? '').trim(),
      nvidiaApiKey: String(obj.nvidiaApiKey ?? obj.NVIDIA_API_KEY ?? '').trim(),
      mistralApiKey: String(
        obj.mistralApiKey ?? obj.MISTRAL_API_KEY ?? ''
      ).trim(),
      cloudflareAccountId: String(
        obj.cloudflareAccountId ?? obj.CLOUDFLARE_ACCOUNT_ID ?? ''
      ).trim(),
      cloudflareApiToken: String(
        obj.cloudflareApiToken ?? obj.CLOUDFLARE_API_TOKEN ?? ''
      ).trim(),
      ollamaUrl: String(obj.ollamaUrl ?? obj.OLLAMA_BASE_URL ?? '').trim(),
      ollamaModel: String(obj.ollamaModel ?? obj.OLLAMA_MODEL ?? '').trim(),
      apiKeyExpiries:
        obj.apiKeyExpiries && typeof obj.apiKeyExpiries === 'object'
          ? (obj.apiKeyExpiries as ApiKeyExpiryMap)
          : undefined,
    };
  }
  const out: KeyBundle = {};
  trimmed.split(/\r?\n/).forEach((line) => {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) return;
    const eq = clean.indexOf('=');
    if (eq < 0) return;
    const k = clean.slice(0, eq).trim().toUpperCase();
    const v = clean
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (k === 'OPENROUTER_API_KEY') out.openRouterApiKey = v;
    if (k === 'GROQ_API_KEY') out.groqApiKey = v;
    if (k === 'GEMINI_API_KEY') out.geminiApiKey = v;
    if (k === 'NVIDIA_API_KEY') out.nvidiaApiKey = v;
    if (k === 'MISTRAL_API_KEY') out.mistralApiKey = v;
    if (k === 'CLOUDFLARE_ACCOUNT_ID') out.cloudflareAccountId = v;
    if (k === 'CLOUDFLARE_API_TOKEN') out.cloudflareApiToken = v;
    if (k === 'OLLAMA_BASE_URL') out.ollamaUrl = v;
    if (k === 'OLLAMA_MODEL') out.ollamaModel = v;
  });
  return out;
}

export const ApiConfigModal: React.FC = () => {
  const isOpen = useOfficeStore((s) => s.isApiModalOpen);
  const executionMode = useOfficeStore((s) => s.executionMode);
  const geminiApiKey = useOfficeStore((s) => s.geminiApiKey);
  const groqApiKey = useOfficeStore((s) => s.groqApiKey);
  const openRouterApiKey = useOfficeStore((s) => s.openRouterApiKey);
  const nvidiaApiKey = useOfficeStore((s) => s.nvidiaApiKey);
  const cloudflareAccountId = useOfficeStore((s) => s.cloudflareAccountId);
  const cloudflareApiToken = useOfficeStore((s) => s.cloudflareApiToken);
  const ollamaUrl = useOfficeStore((s) => s.ollamaUrl);
  const ollamaModel = useOfficeStore((s) => s.ollamaModel);

  const hasEnvGeminiKey = useOfficeStore((s) => s.hasEnvGeminiKey);
  const hasEnvGroqKey = useOfficeStore((s) => s.hasEnvGroqKey);
  const hasEnvOpenRouterKey = useOfficeStore((s) => s.hasEnvOpenRouterKey);
  const hasEnvNvidiaKey = useOfficeStore((s) => s.hasEnvNvidiaKey);
  const hasEnvCloudflareKey = useOfficeStore((s) => s.hasEnvCloudflareKey);

  const agents = useOfficeStore((s) => s.agents);
  const usageRecords = useOfficeStore((s) => s.usageRecords);
  const setApiModalOpen = useOfficeStore((s) => s.setApiModalOpen);
  const setExecutionMode = useOfficeStore((s) => s.setExecutionMode);
  const setApiSettings = useOfficeStore((s) => s.setApiSettings);
  const setAgentModel = useOfficeStore((s) => s.setAgentModel);
  const applyHybridTokenSaverPreset = useOfficeStore(
    (s) => s.applyHybridTokenSaverPreset
  );
  const recordTokenUsage = useOfficeStore((s) => s.recordTokenUsage);

  const [modalTab, setModalTab] = useState<'keys' | 'dashboard'>('keys');
  const [rankMetric, setRankMetric] = useState<'requests' | 'tokens'>('requests');

  const [geminiDraft, setGeminiDraft] = useState(geminiApiKey);
  const [groqDraft, setGroqDraft] = useState(groqApiKey);
  const [openRouterDraft, setOpenRouterDraft] = useState(openRouterApiKey);
  const [nvidiaDraft, setNvidiaDraft] = useState(nvidiaApiKey);
  const [cfAccountDraft, setCfAccountDraft] = useState(cloudflareAccountId);
  const [cfTokenDraft, setCfTokenDraft] = useState(cloudflareApiToken);
  const [ollamaDraft, setOllamaDraft] = useState(ollamaUrl);
  const [ollamaModelDraft, setOllamaModelDraft] = useState(ollamaModel);
  const [showSecrets, setShowSecrets] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinPromptAction, setPinPromptAction] = useState<
    null | 'reveal' | 'export-json' | 'export-env'
  >(null);
  const [revealPinInput, setRevealPinInput] = useState('');
  const [revealPinError, setRevealPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [verifiedRevealPin, setVerifiedRevealPin] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [ioNotice, setIoNotice] = useState<string | null>(null);
  const [expiries, setExpiries] = useState<ApiKeyExpiryMap>(() =>
    loadApiKeyExpiries()
  );

  const updateExpiry = (provider: ExpiryProviderId, isoDate: string) => {
    setExpiries((prev) => {
      const next = { ...prev, [provider]: isoDate };
      saveApiKeyExpiries(next);
      return next;
    });
  };

  const expirySummary = useMemo(
    () => summarizeApiKeyExpiries(expiries),
    [expiries]
  );
  const [importTarget, setImportTarget] = useState<'all' | ProviderKey>('all');
  const importFileRef = useRef<HTMLInputElement>(null);

  const [testResults, setTestResults] = useState<Record<ProviderKey, TestResult>>({
    openrouter: { status: 'idle' },
    groq: { status: 'idle' },
    gemini: { status: 'idle' },
    cloudflare: { status: 'idle' },
    nvidia: { status: 'idle' },
    ollama: { status: 'idle' },
  });

  useEffect(() => {
    if (isOpen) {
      setGeminiDraft(geminiApiKey);
      setGroqDraft(groqApiKey);
      setOpenRouterDraft(openRouterApiKey);
      setNvidiaDraft(nvidiaApiKey);
      setCfAccountDraft(cloudflareAccountId);
      setCfTokenDraft(cloudflareApiToken);
      setOllamaDraft(ollamaUrl);
      setOllamaModelDraft(ollamaModel);
      setIoNotice(null);
      setShowSecrets(false);
      setPinPromptAction(null);
      setRevealPinInput('');
      setRevealPinError(null);
      setVerifyingPin(false);
      setVerifiedRevealPin('');
      fetch('/api/auth/status')
        .then((r) => r.json())
        .then((d: { pinEnabled?: boolean }) =>
          setPinEnabled(Boolean(d.pinEnabled))
        )
        .catch(() => setPinEnabled(false));
      setTestResults({
        openrouter: { status: 'idle' },
        groq: { status: 'idle' },
        gemini: { status: 'idle' },
        cloudflare: { status: 'idle' },
        nvidia: { status: 'idle' },
        ollama: { status: 'idle' },
      });
    }
  }, [
    isOpen,
    geminiApiKey,
    groqApiKey,
    openRouterApiKey,
    nvidiaApiKey,
    cloudflareAccountId,
    cloudflareApiToken,
    ollamaUrl,
    ollamaModel,
  ]);

  // Code Arena-style Model Usage Leaderboard Analytics
  const leaderboard = useMemo(() => {
    const map = new Map<
      string,
      {
        model: string;
        provider: string;
        requests: number;
        inputTokens: number;
        outputTokens: number;
        totalTokens: number;
      }
    >();
    usageRecords.forEach((r) => {
      const key = `${r.provider}::${r.model}`;
      const existing = map.get(key) ?? {
        model: r.model,
        provider: r.provider,
        requests: 0,
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      };
      existing.requests += 1;
      existing.inputTokens += r.inputTokens;
      existing.outputTokens += r.outputTokens;
      existing.totalTokens += r.totalTokens;
      map.set(key, existing);
    });
    const list = Array.from(map.values()).sort((a, b) =>
      rankMetric === 'requests'
        ? b.requests - a.requests || b.totalTokens - a.totalTokens
        : b.totalTokens - a.totalTokens
    );
    const maxVal =
      list.length > 0
        ? Math.max(
            1,
            ...list.map((x) =>
              rankMetric === 'requests' ? x.requests : x.totalTokens
            )
          )
        : 1;
    const totalReqs = list.reduce((s, x) => s + x.requests, 0);
    const totalTokens = list.reduce((s, x) => s + x.totalTokens, 0);
    return { list, maxVal, totalReqs, totalTokens };
  }, [usageRecords, rankMetric]);

  if (!isOpen) return null;

  const applyModelToAllAgents = (model: AIModel) => {
    agents.forEach((a) => setAgentModel(a.id, model));
  };

  const performExportWithPin = async (
    format: 'json' | 'env',
    exactPin: string
  ) => {
    let serverKeys: KeyBundle = {};
    try {
      const res = await fetch('/api/export-env-keys', {
        headers: { 'X-Reveal-Pin': exactPin },
      });
      if (res.ok) {
        serverKeys = (await res.json()) as KeyBundle;
      } else {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setIoNotice(`🔒 ${errJson.error || 'Không đủ quyền xuất khóa.'}`);
        return;
      }
    } catch {
      setIoNotice('⚠️ Không thể kết nối backend để xuất khóa.');
      return;
    }
    const merged: KeyBundle = {
      openRouterApiKey: openRouterDraft.trim() || serverKeys.openRouterApiKey || '',
      groqApiKey: groqDraft.trim() || serverKeys.groqApiKey || '',
      geminiApiKey: geminiDraft.trim() || serverKeys.geminiApiKey || '',
      nvidiaApiKey: nvidiaDraft.trim() || serverKeys.nvidiaApiKey || '',
      cloudflareAccountId:
        cfAccountDraft.trim() || serverKeys.cloudflareAccountId || '',
      cloudflareApiToken:
        cfTokenDraft.trim() || serverKeys.cloudflareApiToken || '',
      ollamaUrl: ollamaDraft.trim() || serverKeys.ollamaUrl || 'http://localhost:11434',
      ollamaModel: ollamaModelDraft.trim() || serverKeys.ollamaModel || 'qwen2.5',
      apiKeyExpiries: expiries,
    };

    const content =
      format === 'json'
        ? JSON.stringify(merged, null, 2)
        : [
            '# BIDV AI Command Office API Keys Backup (KHONG chia se cong khai)',
            `OPENROUTER_API_KEY=${merged.openRouterApiKey}`,
            `GROQ_API_KEY=${merged.groqApiKey}`,
            `GEMINI_API_KEY=${merged.geminiApiKey}`,
            `CLOUDFLARE_ACCOUNT_ID=${merged.cloudflareAccountId}`,
            `CLOUDFLARE_API_TOKEN=${merged.cloudflareApiToken}`,
            `NVIDIA_API_KEY=${merged.nvidiaApiKey}`,
            `OLLAMA_BASE_URL=${merged.ollamaUrl}`,
            `OLLAMA_MODEL=${merged.ollamaModel}`,
            '',
          ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      format === 'json' ? 'bidv_ai_api_keys.json' : 'bidv_ai_api_keys.env';
    a.click();
    URL.revokeObjectURL(url);
    setIoNotice(
      `✓ Đã xuất toàn bộ API Key ra tệp ${
        format === 'json' ? 'bidv_ai_api_keys.json' : 'bidv_ai_api_keys.env'
      }.`
    );
  };

  const handleExportKeys = async (format: 'json' | 'env') => {
    if (!pinEnabled) {
      setIoNotice(
        '🔒 Chưa thiết lập APP_ACCESS_PIN trong file .env trên máy chủ! Hãy cấu hình APP_ACCESS_PIN trực tiếp trong .env để mở khóa xuất key.'
      );
      return;
    }
    if (verifiedRevealPin) {
      await performExportWithPin(format, verifiedRevealPin);
      return;
    }
    setRevealPinInput('');
    setRevealPinError(null);
    setPinPromptAction(format === 'json' ? 'export-json' : 'export-env');
  };

  const handleRequestToggleSecrets = () => {
    if (showSecrets) {
      setShowSecrets(false);
      setVerifiedRevealPin('');
      return;
    }
    setRevealPinInput('');
    setRevealPinError(null);
    setPinPromptAction('reveal');
  };

  const handleVerifyRevealPin = async () => {
    const clean = revealPinInput.trim();
    if (!clean) {
      setRevealPinError('Vui lòng nhập mã APP_ACCESS_PIN.');
      return;
    }
    setVerifyingPin(true);
    setRevealPinError(null);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: clean }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        pinEnabled?: boolean;
        error?: string;
      };
      if (data.pinEnabled !== undefined) {
        setPinEnabled(Boolean(data.pinEnabled));
      }
      if (!res.ok || !data.ok) {
        setRevealPinError(data.error || 'Sai mã PIN truy cập!');
        return;
      }

      const pending = pinPromptAction;
      if (pending === 'reveal') {
        // Fetch server .env keys so revealing works even from mobile / fresh browsers
        try {
          const keysRes = await fetch('/api/export-env-keys', {
            headers: { 'X-Reveal-Pin': clean },
          });
          if (keysRes.ok) {
            const serverKeys = (await keysRes.json()) as KeyBundle;
            if (!openRouterDraft.trim() && serverKeys.openRouterApiKey) {
              setOpenRouterDraft(serverKeys.openRouterApiKey);
            }
            if (!groqDraft.trim() && serverKeys.groqApiKey) {
              setGroqDraft(serverKeys.groqApiKey);
            }
            if (!geminiDraft.trim() && serverKeys.geminiApiKey) {
              setGeminiDraft(serverKeys.geminiApiKey);
            }
            if (!nvidiaDraft.trim() && serverKeys.nvidiaApiKey) {
              setNvidiaDraft(serverKeys.nvidiaApiKey);
            }
            if (!cfAccountDraft.trim() && serverKeys.cloudflareAccountId) {
              setCfAccountDraft(serverKeys.cloudflareAccountId);
            }
            if (!cfTokenDraft.trim() && serverKeys.cloudflareApiToken) {
              setCfTokenDraft(serverKeys.cloudflareApiToken);
            }
            if (serverKeys.ollamaUrl) setOllamaDraft(serverKeys.ollamaUrl);
            if (serverKeys.ollamaModel) setOllamaModelDraft(serverKeys.ollamaModel);
          }
        } catch {
          // fallback to locally held drafts
        }
        setVerifiedRevealPin(clean);
        setShowSecrets(true);
        setPinPromptAction(null);
        setRevealPinInput('');
        setRevealPinError(null);
      } else if (pending === 'export-json' || pending === 'export-env') {
        setVerifiedRevealPin(clean);
        setPinPromptAction(null);
        setRevealPinInput('');
        setRevealPinError(null);
        await performExportWithPin(
          pending === 'export-json' ? 'json' : 'env',
          clean
        );
      }
    } catch {
      setRevealPinError('Không kết nối được máy chủ để xác thực mã PIN.');
    } finally {
      setVerifyingPin(false);
    }
  };

  const triggerImportFor = (target: 'all' | ProviderKey) => {
    setImportTarget(target);
    importFileRef.current?.click();
  };

  const handleImportFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const trimmed = raw.trim();
      let parsed: KeyBundle = {};

      if (
        importTarget !== 'all' &&
        !trimmed.startsWith('{') &&
        !trimmed.includes('=')
      ) {
        const singleVal = trimmed.split(/\r?\n/)[0]?.trim() ?? '';
        if (importTarget === 'openrouter') parsed.openRouterApiKey = singleVal;
        if (importTarget === 'groq') parsed.groqApiKey = singleVal;
        if (importTarget === 'gemini') parsed.geminiApiKey = singleVal;
        if (importTarget === 'nvidia') parsed.nvidiaApiKey = singleVal;
        if (importTarget === 'cloudflare') parsed.cloudflareApiToken = singleVal;
      } else {
        parsed = parseKeyFileContent(raw);
      }

      const loadedNames: string[] = [];
      if (
        (importTarget === 'all' || importTarget === 'openrouter') &&
        parsed.openRouterApiKey
      ) {
        setOpenRouterDraft(parsed.openRouterApiKey);
        loadedNames.push('OpenRouter');
      }
      if (
        (importTarget === 'all' || importTarget === 'groq') &&
        parsed.groqApiKey
      ) {
        setGroqDraft(parsed.groqApiKey);
        loadedNames.push('Groq');
      }
      if (
        (importTarget === 'all' || importTarget === 'gemini') &&
        parsed.geminiApiKey
      ) {
        setGeminiDraft(parsed.geminiApiKey);
        loadedNames.push('Gemini');
      }
      if (importTarget === 'all' || importTarget === 'cloudflare') {
        if (parsed.cloudflareAccountId) {
          setCfAccountDraft(parsed.cloudflareAccountId);
          loadedNames.push('Cloudflare Account');
        }
        if (parsed.cloudflareApiToken) {
          setCfTokenDraft(parsed.cloudflareApiToken);
          loadedNames.push('Cloudflare Token');
        }
      }
      if (
        (importTarget === 'all' || importTarget === 'nvidia') &&
        parsed.nvidiaApiKey
      ) {
        setNvidiaDraft(parsed.nvidiaApiKey);
        loadedNames.push('NVIDIA NIM');
      }
      if (importTarget === 'all' || importTarget === 'ollama') {
        if (parsed.ollamaUrl) {
          setOllamaDraft(parsed.ollamaUrl);
          loadedNames.push('Ollama URL');
        }
        if (parsed.ollamaModel) setOllamaModelDraft(parsed.ollamaModel);
      }

      if (importTarget === 'all' && parsed.apiKeyExpiries) {
        const mergedExp = { ...expiries, ...parsed.apiKeyExpiries };
        setExpiries(mergedExp);
        saveApiKeyExpiries(mergedExp);
      }

      if (loadedNames.length === 0) {
        setIoNotice(`⚠️ Không tìm thấy key phù hợp trong tệp "${file.name}".`);
      } else {
        setIoNotice(
          `✓ Đã nạp từ "${file.name}": ${loadedNames.join(', ')}. Bấm "Lưu cấu hình (.env)" để kích hoạt!`
        );
      }
    } catch (err: unknown) {
      setIoNotice(
        `⚠️ Lỗi đọc tệp: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  const handleTestProvider = async (provider: ProviderKey) => {
    setTestResults((prev) => ({
      ...prev,
      [provider]: { status: 'testing' },
    }));

    try {
      const res = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          apiKey: geminiDraft.trim() || undefined,
          groqApiKey: groqDraft.trim() || undefined,
          openRouterApiKey: openRouterDraft.trim() || undefined,
          nvidiaApiKey: nvidiaDraft.trim() || undefined,
          cloudflareAccountId: cfAccountDraft.trim() || undefined,
          cloudflareApiToken: cfTokenDraft.trim() || undefined,
          ollamaUrl: ollamaDraft.trim() || undefined,
          ollamaModel: ollamaModelDraft.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        resolvedModel?: string;
        sample?: string;
        usage?: TokenUsageInfo;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setTestResults((prev) => ({
          ...prev,
          [provider]: {
            status: 'error',
            message: data.error || `Lỗi HTTP ${res.status}`,
          },
        }));
      } else {
        recordTokenUsage(data.usage, { source: 'test' });
        setTestResults((prev) => ({
          ...prev,
          [provider]: {
            status: 'ok',
            message: `Kết nối OK (${data.resolvedModel}): "${data.sample || 'Sẵn sàng'}"`,
          },
        }));
      }
    } catch (err: unknown) {
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          status: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'Không gọi được backend /api/test-connection (hãy khởi động lại start-dashboard.bat)',
        },
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await setApiSettings({
      geminiApiKey:
        !showSecrets && !geminiDraft.trim() && hasEnvGeminiKey
          ? undefined
          : geminiDraft,
      githubToken: undefined,
      groqApiKey:
        !showSecrets && !groqDraft.trim() && hasEnvGroqKey
          ? undefined
          : groqDraft,
      openRouterApiKey:
        !showSecrets && !openRouterDraft.trim() && hasEnvOpenRouterKey
          ? undefined
          : openRouterDraft,
      nvidiaApiKey:
        !showSecrets && !nvidiaDraft.trim() && hasEnvNvidiaKey
          ? undefined
          : nvidiaDraft,
      mistralApiKey: undefined,
      cloudflareAccountId:
        !showSecrets && !cfAccountDraft.trim() && hasEnvCloudflareKey
          ? undefined
          : cfAccountDraft,
      cloudflareApiToken:
        !showSecrets && !cfTokenDraft.trim() && hasEnvCloudflareKey
          ? undefined
          : cfTokenDraft,
      ollamaUrl: ollamaDraft,
      ollamaModel: ollamaModelDraft,
    });
    const anyKey =
      Boolean(geminiDraft.trim()) ||
      Boolean(groqDraft.trim()) ||
      Boolean(openRouterDraft.trim()) ||
      Boolean(nvidiaDraft.trim()) ||
      (Boolean(cfAccountDraft.trim()) && Boolean(cfTokenDraft.trim())) ||
      hasEnvGeminiKey ||
      hasEnvGroqKey ||
      hasEnvOpenRouterKey ||
      hasEnvNvidiaKey ||
      hasEnvCloudflareKey;
    if (anyKey) setExecutionMode('live');
    setIsSaving(false);
    setApiModalOpen(false);
  };

  const renderTestStatus = (provider: ProviderKey) => {
    const r = testResults[provider];
    if (r.status === 'idle') return null;
    if (r.status === 'testing') {
      return (
        <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] font-medium text-[#006B68]">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Đang kiểm tra kết nối...</span>
        </div>
      );
    }
    if (r.status === 'ok') {
      return (
        <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10.5px] font-medium text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{r.message}</span>
        </div>
      );
    }
    return (
      <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10.5px] font-medium text-rose-700 break-words">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
        <span>{r.message}</span>
      </div>
    );
  };

  const renderExpiryControl = (provider: ExpiryProviderId) => {
    const val = expiries[provider] || '';
    const ev = evaluateKeyExpiry(val);
    const badgeClass =
      ev.status === 'expired'
        ? 'border-rose-300 bg-rose-100 text-rose-800 font-bold'
        : ev.status === 'warning'
        ? 'border-amber-300 bg-amber-100 text-amber-900 font-bold'
        : ev.status === 'ok'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 font-semibold'
        : 'border-slate-200 bg-white text-slate-500';

    return (
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-dashed border-[#CBE2DF] bg-white/80 px-2 py-1 text-[10px]">
        <div className="flex items-center gap-1.5">
          <CalendarClock className="h-3 w-3 shrink-0 text-[#006B68]" />
          <span className="font-semibold text-slate-600">Hạn Key:</span>
          <span className={`rounded-full border px-2 py-0.2 ${badgeClass}`}>
            {ev.label}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <input
            type="date"
            value={val}
            onChange={(e) => updateExpiry(provider, e.target.value)}
            title="Chọn ngày hết hạn của API Key để hệ thống nhắc nhở"
            className="rounded border border-[#BED9D6] bg-white px-1.5 py-0.5 text-[10px] text-slate-700 outline-none focus:border-[#006B68]"
          />
          <button
            type="button"
            onClick={() => updateExpiry(provider, addDaysIsoDate(30))}
            className="rounded border border-[#D4E7E5] bg-[#F4FAFA] px-1.5 py-0.5 font-semibold text-[#005B58] hover:bg-[#006B68] hover:text-white"
          >
            +30d
          </button>
          <button
            type="button"
            onClick={() => updateExpiry(provider, addDaysIsoDate(90))}
            className="rounded border border-[#D4E7E5] bg-[#F4FAFA] px-1.5 py-0.5 font-semibold text-[#005B58] hover:bg-[#006B68] hover:text-white"
          >
            +90d
          </button>
          <button
            type="button"
            onClick={() => updateExpiry(provider, addDaysIsoDate(180))}
            className="rounded border border-[#D4E7E5] bg-[#F4FAFA] px-1.5 py-0.5 font-semibold text-[#005B58] hover:bg-[#006B68] hover:text-white"
          >
            +180d
          </button>
          {val && (
            <button
              type="button"
              onClick={() => updateExpiry(provider, '')}
              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
              title="Xóa ngày hết hạn (Vô thời hạn)"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#042423]/55 p-2 sm:p-4 backdrop-blur-sm"
      onClick={() => setApiModalOpen(false)}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#B8D8D5] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#D2E6E4] bg-gradient-to-r from-[#005B58] to-[#007470] px-3.5 sm:px-5 py-2.5 sm:py-3 text-white">
          <div className="flex items-center gap-2 min-w-0">
            <KeyRound className="h-4 w-4 shrink-0 text-[#FFC62F]" />
            <h2 className="truncate text-xs sm:text-sm font-bold">
              Cấu hình API Key (6 Nguồn Miễn Phí) &amp; Dashboard Model AI
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setApiModalOpen(false)}
            className="rounded-lg p-1 text-teal-100 transition hover:bg-white/15 hover:text-white shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Tabs: API Keys Config ↔ Model Usage Arena Dashboard */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#DCEEEB] bg-[#F4FAFA] px-3.5 sm:px-5 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setModalTab('keys')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                modalTab === 'keys'
                  ? 'bg-[#006B68] text-white shadow-sm'
                  : 'text-[#005B58] hover:bg-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Cấu hình API Key</span>
            </button>
            <button
              type="button"
              onClick={() => setModalTab('dashboard')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                modalTab === 'dashboard'
                  ? 'bg-[#006B68] text-white shadow-sm'
                  : 'text-[#005B58] hover:bg-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Dashboard Xếp hạng Model</span>
              {leaderboard.totalReqs > 0 && (
                <span className="rounded-full bg-[#FFC62F] px-1.5 text-[9.5px] font-black text-[#004D4A]">
                  {leaderboard.list.length}
                </span>
              )}
            </button>
          </div>

          {modalTab === 'dashboard' && (
            <div className="flex items-center gap-1 rounded-lg border border-[#CCE3E1] bg-white p-0.5 text-[10.5px]">
              <button
                type="button"
                onClick={() => setRankMetric('requests')}
                className={`rounded px-2 py-0.5 font-bold ${
                  rankMetric === 'requests'
                    ? 'bg-[#006B68] text-white'
                    : 'text-slate-600'
                }`}
              >
                Theo Requests
              </button>
              <button
                type="button"
                onClick={() => setRankMetric('tokens')}
                className={`rounded px-2 py-0.5 font-bold ${
                  rankMetric === 'tokens'
                    ? 'bg-[#006B68] text-white'
                    : 'text-slate-600'
                }`}
              >
                Theo Tổng Token
              </button>
            </div>
          )}
        </div>

        <input
          ref={importFileRef}
          type="file"
          accept=".json,.env,.txt"
          onChange={handleImportFileChange}
          className="hidden"
        />

        {/* TAB 2: CODE ARENA-STYLE MODEL USAGE DASHBOARD */}
        {modalTab === 'dashboard' ? (
          <div className="flex-1 overflow-y-auto p-5 text-[#0F2F2E] space-y-4">
            {/* Top 3 Arena Highlight Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  🏆 Model dùng nhiều nhất
                </div>
                <div className="mt-1 truncate font-mono text-sm font-black text-[#006B68]">
                  {leaderboard.list[0]?.model || 'Chưa có dữ liệu'}
                </div>
                <div className="mt-0.5 text-[10.5px] text-slate-500">
                  {leaderboard.list[0]
                    ? `${leaderboard.list[0].requests} lượt gọi • ${leaderboard.list[0].totalTokens.toLocaleString('vi-VN')} tokens`
                    : 'Hãy chạy AI Thật hoặc Test kết nối'}
                </div>
              </div>
              <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  ⚡ Tổng lượt gọi Model
                </div>
                <div className="mt-1 text-xl font-black text-[#0F2F2E] tabular-nums">
                  {leaderboard.totalReqs.toLocaleString('vi-VN')}
                </div>
                <div className="mt-0.5 text-[10.5px] text-slate-500">
                  Trên {leaderboard.list.length} model AI khác nhau
                </div>
              </div>
              <div className="rounded-xl border border-[#D4E7E5] bg-[#E6F4F3] p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#005B58]">
                  📊 Tổng Token hệ thống
                </div>
                <div className="mt-1 text-xl font-black text-[#006B68] tabular-nums">
                  {leaderboard.totalTokens.toLocaleString('vi-VN')}
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#005B58]">
                  Tự động lưu 14 ngày gần nhất
                </div>
              </div>
            </div>

            {leaderboard.list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#BED9D6] bg-[#F7FBFB] p-8 text-center text-xs text-slate-500">
                Chưa có lượt gọi model AI thật nào. Khi bạn gọi AI (Test, Chat, Giao việc), biểu đồ cột xếp hạng model giống Code Arena sẽ tự hiển thị tại đây!
              </div>
            ) : (
              <>
                {/* Vertical Green Bar Chart (Code Arena Style!) */}
                <div className="rounded-xl border border-[#D4E7E5] bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F2F2E]">
                      Biểu đồ Model AI được sử dụng nhiều nhất ({rankMetric === 'requests' ? 'Số Request' : 'Tổng Token'})
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Top {Math.min(10, leaderboard.list.length)} Model
                    </span>
                  </div>
                  <div className="flex h-44 items-end gap-3 border-b border-slate-200 px-2 pb-1">
                    {leaderboard.list.slice(0, 10).map((item, idx) => {
                      const val =
                        rankMetric === 'requests'
                          ? item.requests
                          : item.totalTokens;
                      const heightPct = Math.max(
                        10,
                        Math.round((val / leaderboard.maxVal) * 100)
                      );
                      return (
                        <div
                          key={`${item.provider}-${item.model}`}
                          className="flex flex-1 flex-col items-center justify-end h-full min-w-[44px]"
                          title={`${item.model} (${item.provider}): ${item.requests} req | ${item.totalTokens.toLocaleString('vi-VN')} tokens`}
                        >
                          <span className="mb-1 text-[10px] font-bold text-[#0F2F2E] tabular-nums">
                            {val.toLocaleString('vi-VN')}
                          </span>
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[44px] rounded-t-md transition-all ${
                              idx === 0
                                ? 'bg-emerald-500 shadow-sm'
                                : idx === 1
                                ? 'bg-emerald-400'
                                : 'bg-[#22C55E]/85'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-1.5 flex gap-3 px-2">
                    {leaderboard.list.slice(0, 10).map((item) => (
                      <div
                        key={`lbl-${item.provider}-${item.model}`}
                        className="flex-1 min-w-[44px] text-center"
                      >
                        <div className="truncate font-mono text-[9.5px] font-bold text-[#0F2F2E]">
                          {item.model}
                        </div>
                        <div className="truncate text-[8.5px] text-slate-400">
                          {item.provider}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ranked Leaderboard Table */}
                <div className="overflow-hidden rounded-xl border border-[#CCE3E1] bg-white">
                  <table className="w-full text-left text-[11px]">
                    <thead className="border-b border-[#DCEEEB] bg-[#F2F9F8] text-[10px] font-bold uppercase text-[#005B58]">
                      <tr>
                        <th className="w-10 px-3 py-2 text-center">#</th>
                        <th className="px-3 py-2">Model Ranking</th>
                        <th className="px-3 py-2">Mức độ sử dụng</th>
                        <th className="px-3 py-2 text-right">Requests</th>
                        <th className="px-3 py-2 text-right">Tổng Token</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF4F3]">
                      {leaderboard.list.map((row, idx) => {
                        const val =
                          rankMetric === 'requests'
                            ? row.requests
                            : row.totalTokens;
                        const pct = Math.max(
                          4,
                          Math.round((val / leaderboard.maxVal) * 100)
                        );
                        return (
                          <tr
                            key={`rank-${row.provider}-${row.model}`}
                            className="hover:bg-[#F7FBFB]"
                          >
                            <td className="px-3 py-2 text-center">
                              <span
                                className={`inline-flex h-5 w-5 items-center justify-center rounded font-black text-[10px] ${
                                  idx === 0
                                    ? 'bg-[#FFC62F] text-[#004D4A]'
                                    : idx === 1
                                    ? 'bg-slate-200 text-slate-700'
                                    : idx === 2
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'text-slate-500'
                                }`}
                              >
                                {idx === 0 ? (
                                  <Trophy className="h-3 w-3" />
                                ) : (
                                  idx + 1
                                )}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-mono font-bold text-[#0F2F2E]">
                                {row.model}
                              </div>
                              <div className="text-[9.5px] text-slate-500">
                                {row.provider}
                              </div>
                            </td>
                            <td className="px-3 py-2 w-44">
                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  style={{ width: `${pct}%` }}
                                  className="h-full rounded-full bg-emerald-500"
                                />
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right font-bold tabular-nums">
                              {row.requests.toLocaleString('vi-VN')}
                            </td>
                            <td className="px-3 py-2 text-right font-bold text-[#006B68] tabular-nums">
                              {row.totalTokens.toLocaleString('vi-VN')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        ) : (
          /* TAB 1: API KEYS CONFIG + CLOUDFLARE WORKERS AI + IMPORT/EXPORT */
          <form
            onSubmit={handleSave}
            className="flex flex-1 flex-col overflow-hidden text-[#0F2F2E]"
          >
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {/* API Key Expiry Alert Banner (Yellow Warning / Red Expired) */}
              {expirySummary.worst !== 'ok' && (
                <div
                  className={`rounded-xl border-2 px-3 py-2 text-[11px] ${
                    expirySummary.worst === 'expired'
                      ? 'border-rose-400 bg-rose-50 text-rose-900'
                      : 'border-amber-400 bg-amber-50 text-amber-900'
                  }`}
                >
                  <div className="font-bold">
                    {expirySummary.worst === 'expired'
                      ? '🚨 CẢNH BÁO: Có API Key ĐÃ HẾT HẠN cần thay mới!'
                      : '⚠️ NHẮC NHỞ: Có API Key sắp hết hạn (≤ 7 ngày)!'}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {[...expirySummary.expired, ...expirySummary.warning].map((item) => (
                      <span
                        key={item.id}
                        className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold shadow-xs"
                      >
                        <strong>{item.name}:</strong> {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Mode Switch */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExecutionMode('demo')}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    executionMode === 'demo'
                      ? 'border-[#006B68] bg-[#E6F4F3] ring-2 ring-[#006B68]/20'
                      : 'border-[#D2E6E4] bg-white hover:border-[#006B68]/60'
                  }`}
                >
                  <div className="text-xs font-bold text-[#005B58]">
                    Mô phỏng nhanh (Demo — 0đ)
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-600">
                    Không cần API Key, tự chạy giao diện tương tác mẫu.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setExecutionMode('live')}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    executionMode === 'live'
                      ? 'border-[#006B68] bg-[#E6F4F3] ring-2 ring-[#006B68]/20'
                      : 'border-[#D2E6E4] bg-white hover:border-[#006B68]/60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#005B58]">
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    <span>AI Thật (Live API)</span>
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-slate-600">
                    6 nguồn Free: Cloudflare Workers AI, OpenRouter, Groq, Gemini, NVIDIA NIM &amp; Ollama.
                  </div>
                </button>
              </div>

              {/* Import / Export All API Keys Bar */}
              <div className="rounded-xl border border-amber-300 bg-amber-50/75 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-amber-900">
                    💾 Import / Export File API Key (Nạp toàn bộ hoặc từng mục):
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerImportFor('all')}
                      className="flex items-center gap-1 rounded-md bg-[#006B68] px-2.5 py-1 text-[10.5px] font-bold text-white shadow-xs transition hover:bg-[#005552]"
                    >
                      <Upload className="h-3 w-3" />
                      <span>Import All (.json/.env)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportKeys('json')}
                      className="flex items-center gap-1 rounded-md border border-[#006B68] bg-white px-2 py-1 text-[10.5px] font-bold text-[#006B68] transition hover:bg-[#E6F4F3]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Export .json</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportKeys('env')}
                      className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-1 text-[10.5px] font-bold text-slate-700 transition hover:bg-[#E6F4F3]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Export .env</span>
                    </button>
                  </div>
                </div>
                {ioNotice && (
                  <div className="mt-1.5 text-[10.5px] font-semibold text-[#005B58]">
                    {ioNotice}
                  </div>
                )}
              </div>

              {/* Quick Assign All Agents + Reveal Key Button (opens PIN Access Login popup) */}
              <div className="rounded-xl border border-[#DCEEEB] bg-[#F2F9F8] px-3 py-2">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[10.5px] font-bold text-[#006B68]">
                    Gán nhanh 1 model Free cho toàn bộ đội hình:
                  </span>
                  <button
                    type="button"
                    onClick={handleRequestToggleSecrets}
                    className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[10.5px] font-bold transition ${
                      showSecrets
                        ? 'border-[#006B68] bg-[#006B68] text-[#FFC62F] hover:bg-[#005552]'
                        : 'border-[#B8D8D5] bg-white text-[#005B58] hover:bg-[#006B68] hover:text-white'
                    }`}
                    title="Nhập mã APP_ACCESS_PIN (cấu hình trong .env máy chủ) để xem API Key"
                  >
                    {showSecrets ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Ẩn key</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Hiện key</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={applyHybridTokenSaverPreset}
                    className="rounded-full border border-amber-400 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 transition hover:bg-amber-400 hover:text-[#004D4A]"
                  >
                    ⚡ Phối hợp Hybrid
                  </button>
                  {(
                    [
                      'Cloudflare Workers AI - GLM-4.7-Flash (Free)',
                      'Cloudflare Workers AI - Gemma 4 26B (Free)',
                      'OpenRouter Free (Auto)',
                      'Groq Free - GPT-OSS 120B',
                      'NVIDIA NIM Free - Llama 3.3 70B',
                      'Gemini 3.5 Flash-Lite (Free)',
                      'Local Ollama - Qwen2.5',
                    ] as AIModel[]
                  ).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => applyModelToAllAgents(m)}
                      className="rounded-full border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#005B58] transition hover:bg-[#006B68] hover:text-white"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* 1. Cloudflare Workers AI (NEW — 10,000 Neurons Free/day!) */}
              <div className="rounded-xl border-2 border-orange-300 bg-orange-50/45 p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-orange-900">
                    <Cloud className="h-3.5 w-3.5 text-orange-600" />
                    <span>
                      1. Cloudflare Workers AI — 10.000 Neurons Free/ngày (GLM-4.7-Flash &amp; Gemma 4 26B)
                    </span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerImportFor('cloudflare')}
                      className="flex items-center gap-0.5 rounded-md border border-orange-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-orange-100"
                    >
                      <Upload className="h-2.5 w-2.5" />
                      <span>Nạp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestProvider('cloudflare')}
                      className="flex items-center gap-1 rounded-md border border-orange-300 bg-white px-2 py-0.5 text-[10px] font-bold text-orange-800 hover:bg-orange-100"
                    >
                      <PlugZap className="h-3 w-3" />
                      <span>Test</span>
                    </button>
                    <a
                      href="https://dash.cloudflare.com/?to=/:account/ai/workers-ai"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-orange-800 hover:underline"
                    >
                      <span>Lấy Token</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {hasEnvCloudflareKey && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Đã lưu CLOUDFLARE_ACCOUNT_ID &amp; CLOUDFLARE_API_TOKEN trong .env</span>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={cfAccountDraft}
                    onChange={(e) => setCfAccountDraft(e.target.value)}
                    placeholder="Account ID (32 ký tự hex)"
                    className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-orange-500"
                  />
                  <input
                    type={showSecrets ? 'text' : 'password'}
                    value={cfTokenDraft}
                    onChange={(e) => setCfTokenDraft(e.target.value)}
                    placeholder={
                      hasEnvCloudflareKey && !cfTokenDraft
                        ? '•••••••••••• (đã lưu .env — bấm "Hiện key")'
                        : 'Workers AI API Token...'
                    }
                    className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-orange-500"
                  />
                </div>
                <p className="mt-1 text-[9.5px] text-slate-500">
                  Chuẩn OpenAI-compatible (dùng chung được với Hermes). Endpoint: <code>.../accounts/&lt;ID&gt;/ai/v1/chat/completions</code>
                </p>
                {renderExpiryControl('cloudflare')}
                {renderTestStatus('cloudflare')}
              </div>

              {/* 2. OpenRouter Free */}
              <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#006B68]">
                    2. OpenRouter Free API Key — Router :free tự động
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerImportFor('openrouter')}
                      className="flex items-center gap-0.5 rounded-md border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-[#E6F4F3]"
                    >
                      <Upload className="h-2.5 w-2.5" />
                      <span>Nạp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestProvider('openrouter')}
                      className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                    >
                      <PlugZap className="h-3 w-3" />
                      <span>Test</span>
                    </button>
                    <a
                      href="https://openrouter.ai/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                    >
                      <span>Lấy Key</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {hasEnvOpenRouterKey && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Đã lưu OPENROUTER_API_KEY trong .env</span>
                  </div>
                )}
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={openRouterDraft}
                  onChange={(e) => setOpenRouterDraft(e.target.value)}
                  placeholder={
                    hasEnvOpenRouterKey && !openRouterDraft
                      ? '•••••••••••• (đã lưu .env — bấm "Hiện key")'
                      : 'sk-or-v1-...'
                  }
                  className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                />
                {renderExpiryControl('openrouter')}
                {renderTestStatus('openrouter')}
              </div>

              {/* 3. Groq Free */}
              <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#006B68]">
                    3. Groq Free API Key — Siêu nhanh (Không cần thẻ)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerImportFor('groq')}
                      className="flex items-center gap-0.5 rounded-md border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-[#E6F4F3]"
                    >
                      <Upload className="h-2.5 w-2.5" />
                      <span>Nạp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestProvider('groq')}
                      className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                    >
                      <PlugZap className="h-3 w-3" />
                      <span>Test</span>
                    </button>
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                    >
                      <span>Lấy Key</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {hasEnvGroqKey && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Đã lưu GROQ_API_KEY trong .env</span>
                  </div>
                )}
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={groqDraft}
                  onChange={(e) => setGroqDraft(e.target.value)}
                  placeholder={
                    hasEnvGroqKey && !groqDraft
                      ? '•••••••••••• (đã lưu .env — bấm "Hiện key")'
                      : 'gsk_...'
                  }
                  className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                />
                {renderExpiryControl('groq')}
                {renderTestStatus('groq')}
              </div>

              {/* 4. Google Gemini */}
              <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#006B68]">
                    4. Google Gemini API Key (Flash-Lite, Gemini 4 &amp; Tạo Ảnh)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerImportFor('gemini')}
                      className="flex items-center gap-0.5 rounded-md border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-[#E6F4F3]"
                    >
                      <Upload className="h-2.5 w-2.5" />
                      <span>Nạp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestProvider('gemini')}
                      className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                    >
                      <PlugZap className="h-3 w-3" />
                      <span>Test</span>
                    </button>
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                    >
                      <span>Lấy Key</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {hasEnvGeminiKey && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Đã lưu GEMINI_API_KEY trong .env</span>
                  </div>
                )}
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={geminiDraft}
                  onChange={(e) => setGeminiDraft(e.target.value)}
                  placeholder={
                    hasEnvGeminiKey && !geminiDraft
                      ? '•••••••••••• (đã lưu .env — bấm "Hiện key")'
                      : 'AIzaSy... hoặc AQ....'
                  }
                  className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                />
                {renderExpiryControl('gemini')}
                {renderTestStatus('gemini')}
              </div>

              {/* 5. NVIDIA NIM Free */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#006B68]">
                    5. NVIDIA NIM Free API Key — Nemotron 3.5 / DeepSeek / Qwen (Tự động chọn model mới)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => triggerImportFor('nvidia')}
                      className="flex items-center gap-0.5 rounded-md border border-[#B8D8D5] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-[#E6F4F3]"
                    >
                      <Upload className="h-2.5 w-2.5" />
                      <span>Nạp</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestProvider('nvidia')}
                      className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                    >
                      <PlugZap className="h-3 w-3" />
                      <span>Test</span>
                    </button>
                    <a
                      href="https://build.nvidia.com/settings/api-keys"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                    >
                      <span>Lấy Key</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                {hasEnvNvidiaKey && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Đã lưu NVIDIA_API_KEY trong .env</span>
                  </div>
                )}
                <input
                  type={showSecrets ? 'text' : 'password'}
                  value={nvidiaDraft}
                  onChange={(e) => setNvidiaDraft(e.target.value)}
                  placeholder={
                    hasEnvNvidiaKey && !nvidiaDraft
                      ? '•••••••••••• (đã lưu .env — bấm "Hiện key")'
                      : 'nvapi-...'
                  }
                  className="w-full rounded-lg border border-[#BED9D6] bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                />
                {renderExpiryControl('nvidia')}
                {renderTestStatus('nvidia')}
              </div>

              {/* 6. Local Ollama */}
              <div className="rounded-xl border border-[#D4E7E5] bg-[#F7FBFB] p-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#006B68]">
                    <Server className="h-3.5 w-3.5" />
                    <span>6. Local Ollama (100% Free Offline — 0đ mãi mãi)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleTestProvider('ollama')}
                      className="flex items-center gap-1 rounded-md border border-[#B8D8D5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#006B68] hover:bg-[#E6F4F3]"
                    >
                      <PlugZap className="h-3 w-3" />
                      <span>Test</span>
                    </button>
                    <a
                      href="https://ollama.com/download"
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 text-[10.5px] font-semibold text-[#006B68] hover:underline"
                    >
                      <span>Tải Ollama</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={ollamaDraft}
                    onChange={(e) => setOllamaDraft(e.target.value)}
                    placeholder="http://localhost:11434"
                    className="col-span-2 rounded-lg border border-[#BED9D6] bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                  />
                  <input
                    type="text"
                    value={ollamaModelDraft}
                    onChange={(e) => setOllamaModelDraft(e.target.value)}
                    placeholder="qwen2.5"
                    className="rounded-lg border border-[#BED9D6] bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-[#006B68]"
                  />
                </div>
                {renderTestStatus('ollama')}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#D2E6E4] bg-white px-3.5 sm:px-5 py-2.5 sm:py-3">
              <span className="text-[10px] sm:text-[10.5px] text-slate-500">
                Bấm <b>Lưu cấu hình</b> sẽ tự động ghi xuống file{' '}
                <code>.env</code> cục bộ (mã <code>APP_ACCESS_PIN</code> chỉnh trực tiếp trong <code>.env</code>).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setApiModalOpen(false)}
                  className="rounded-lg border border-[#CCE3E1] bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-[#F2F8F7]"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-[#006B68] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#005653] disabled:opacity-60"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu cấu hình (.env)'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Centered PIN Access Login Popup — opens only when user clicks "Hiện key" or "Export" */}
      {pinPromptAction && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#022423]/70 p-4 backdrop-blur-sm"
          onClick={(e) => {
            e.stopPropagation();
            setPinPromptAction(null);
            setRevealPinError(null);
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-teal-400/40 bg-white p-5 text-[#0F2F2E] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#006B68] text-[#FFC62F] shadow-md">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#004D4A]">
                Xác thực mã PIN Access
              </h3>
              <p className="mt-1 text-[11.5px] text-slate-600">
                {!pinEnabled
                  ? 'Chưa thiết lập APP_ACCESS_PIN trong file .env trên máy chủ. Hãy thêm dòng APP_ACCESS_PIN=mã_của_bạn trực tiếp trong .env để mở khóa xem/xuất API Key.'
                  : pinPromptAction === 'reveal'
                  ? 'Nhập mã APP_ACCESS_PIN (cấu hình trong file .env máy chủ) để hiển thị API Key.'
                  : 'Nhập mã APP_ACCESS_PIN (cấu hình trong file .env máy chủ) để xuất tệp API Key.'}
              </p>
            </div>

            {pinEnabled ? (
              <div className="mt-4">
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#006B68]">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Mã PIN truy cập (APP_ACCESS_PIN)</span>
                </label>
                <input
                  type="password"
                  autoFocus
                  value={revealPinInput}
                  onChange={(e) => setRevealPinInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleVerifyRevealPin();
                    }
                  }}
                  placeholder="Nhập mã PIN..."
                  className="w-full rounded-xl border-2 border-[#B8D8D5] bg-[#F7FBFB] px-3.5 py-2.5 text-center font-mono text-sm tracking-widest outline-none focus:border-[#006B68] focus:bg-white"
                />

                {revealPinError && (
                  <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-center text-[11px] font-semibold text-rose-700">
                    ⚠️ {revealPinError}
                  </div>
                )}

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPinPromptAction(null);
                      setRevealPinError(null);
                    }}
                    className="flex-1 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    disabled={verifyingPin || !revealPinInput.trim()}
                    onClick={() => void handleVerifyRevealPin()}
                    className="flex flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-[#006B68] py-2 text-xs font-extrabold text-[#FFC62F] shadow-md transition hover:bg-[#005552] disabled:opacity-50"
                  >
                    {verifyingPin ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {verifyingPin
                        ? 'Đang kiểm tra...'
                        : pinPromptAction === 'reveal'
                        ? 'Mở khóa xem Key'
                        : 'Xác nhận xuất'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-mono text-[11px] text-amber-900">
                  APP_ACCESS_PIN=123456
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPinPromptAction(null);
                    setRevealPinError(null);
                  }}
                  className="mt-3 w-full rounded-xl bg-[#006B68] py-2 text-xs font-bold text-white hover:bg-[#005552]"
                >
                  Đã hiểu
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
