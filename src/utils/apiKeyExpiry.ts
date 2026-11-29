export type ExpiryProviderId =
  | 'cloudflare'
  | 'openrouter'
  | 'groq'
  | 'gemini'
  | 'nvidia';

export type ApiKeyExpiryMap = Partial<Record<ExpiryProviderId, string>>;

const STORAGE_KEY_EXPIRIES = 'bidv_ai_api_key_expiries_v1';
export const EXPIRY_UPDATED_EVENT = 'bidv-api-key-expiries-updated';

export const PROVIDER_DISPLAY_NAMES: Record<ExpiryProviderId, string> = {
  cloudflare: 'Cloudflare Workers AI',
  openrouter: 'OpenRouter Free',
  groq: 'Groq Free',
  gemini: 'Google Gemini',
  nvidia: 'NVIDIA NIM Free',
};

export function loadApiKeyExpiries(): ApiKeyExpiryMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_EXPIRIES);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ApiKeyExpiryMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveApiKeyExpiries(map: ApiKeyExpiryMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_EXPIRIES, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(EXPIRY_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function addDaysIsoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatVnDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export interface KeyExpiryEvaluation {
  status: 'none' | 'ok' | 'warning' | 'expired';
  daysLeft: number | null;
  label: string;
}

export function evaluateKeyExpiry(isoDate?: string): KeyExpiryEvaluation {
  const clean = (isoDate || '').trim();
  if (!clean) {
    return {
      status: 'none',
      daysLeft: null,
      label: 'Chưa đặt hạn (Vô thời hạn)',
    };
  }
  const target = new Date(`${clean}T23:59:59`);
  if (Number.isNaN(target.getTime())) {
    return { status: 'none', daysLeft: null, label: 'Ngày không hợp lệ' };
  }
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const vnDate = formatVnDate(clean);

  if (daysLeft <= 0) {
    return {
      status: 'expired',
      daysLeft,
      label:
        daysLeft === 0
          ? `🚨 HẾT HẠN HÔM NAY (${vnDate})`
          : `🚨 ĐÃ HẾT HẠN ${Math.abs(daysLeft)} ngày (${vnDate})`,
    };
  }
  if (daysLeft <= 7) {
    return {
      status: 'warning',
      daysLeft,
      label: `⚠️ Sắp hết hạn: còn ${daysLeft} ngày (${vnDate})`,
    };
  }
  return {
    status: 'ok',
    daysLeft,
    label: `Còn ${daysLeft} ngày (đến ${vnDate})`,
  };
}

export function summarizeApiKeyExpiries(map: ApiKeyExpiryMap): {
  expired: Array<{ id: ExpiryProviderId; name: string; label: string }>;
  warning: Array<{ id: ExpiryProviderId; name: string; label: string }>;
  worst: 'ok' | 'warning' | 'expired';
} {
  const expired: Array<{ id: ExpiryProviderId; name: string; label: string }> = [];
  const warning: Array<{ id: ExpiryProviderId; name: string; label: string }> = [];

  (Object.keys(PROVIDER_DISPLAY_NAMES) as ExpiryProviderId[]).forEach((id) => {
    const ev = evaluateKeyExpiry(map[id]);
    if (ev.status === 'expired') {
      expired.push({ id, name: PROVIDER_DISPLAY_NAMES[id], label: ev.label });
    } else if (ev.status === 'warning') {
      warning.push({ id, name: PROVIDER_DISPLAY_NAMES[id], label: ev.label });
    }
  });

  const worst =
    expired.length > 0 ? 'expired' : warning.length > 0 ? 'warning' : 'ok';
  return { expired, warning, worst };
}
