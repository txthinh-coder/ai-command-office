import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Loader2, Lock, ShieldCheck } from 'lucide-react';
import {
  APP_PIN_STATUS_CHANGED_EVENT,
  setStoredPinToken,
} from '../utils/authSession';
import { useOfficeStore } from '../store/useOfficeStore';

export const PinLockOverlay: React.FC = () => {
  const checkServerConfig = useOfficeStore((s) => s.checkServerConfig);
  const [checking, setChecking] = useState(true);
  const [locked, setLocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (!res.ok) {
        setLocked(false);
        return;
      }
      const data = (await res.json()) as {
        pinEnabled?: boolean;
        authenticated?: boolean;
      };
      setLocked(Boolean(data.pinEnabled && !data.authenticated));
    } catch {
      setLocked(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void checkAuth();
    const onChanged = () => void checkAuth();
    window.addEventListener(APP_PIN_STATUS_CHANGED_EVENT, onChanged);
    return () =>
      window.removeEventListener(APP_PIN_STATUS_CHANGED_EVENT, onChanged);
  }, [checkAuth]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pinInput.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        setError(data.error || 'Sai mã PIN truy cập!');
      } else {
        setStoredPinToken(data.token);
        setLocked(false);
        setPinInput('');
        void checkServerConfig();
      }
    } catch {
      setError('Không kết nối được máy chủ xác thực.');
    } finally {
      setVerifying(false);
    }
  };

  if (checking || !locked) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-[#022423] via-[#004D4A] to-[#031F1E] p-4 backdrop-blur-md">
      <form
        onSubmit={handleUnlock}
        className="w-full max-w-sm rounded-2xl border border-teal-400/35 bg-white/96 p-6 text-[#0F2F2E] shadow-2xl"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#006B68] text-[#FFC62F] shadow-md">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-extrabold text-[#004D4A]">
            BIDV AI COMMAND OFFICE
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Hệ thống đang được bảo vệ bằng <strong>APP_ACCESS_PIN</strong>. Nhập mã PIN để truy cập và sử dụng API Key.
          </p>
        </div>

        <div className="mt-4">
          <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#006B68]">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Mã PIN truy cập (APP_ACCESS_PIN)</span>
          </label>
          <input
            type="password"
            autoFocus
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Nhập mã PIN..."
            className="w-full rounded-xl border-2 border-[#B8D8D5] bg-[#F7FBFB] px-3.5 py-2.5 text-center font-mono text-sm tracking-widest outline-none focus:border-[#006B68] focus:bg-white"
          />
        </div>

        {error && (
          <div className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-center text-[11px] font-semibold text-rose-700">
            ⚠️ {error}
          </div>
        )}

        <button
          type="submit"
          disabled={verifying || !pinInput.trim()}
          className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#006B68] py-2.5 text-xs font-extrabold text-[#FFC62F] shadow-md transition hover:bg-[#005552] disabled:opacity-50"
        >
          {verifying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ShieldCheck className="h-4 w-4" />
          )}
          <span>{verifying ? 'Đang xác thực...' : 'Mở khóa hệ thống'}</span>
        </button>
      </form>
    </div>
  );
};
