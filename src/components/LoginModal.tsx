import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Cloud, Key, LogOut, X } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  localPinCode: string;
  firebaseUser: User | null;
  canEditCloudCamp: boolean;
  campId: string;
  onClose: () => void;
  onUnlockLocalPin: () => void;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onSwitchCampId: (newCampId: string) => void;
}

export function LoginModal({
  isOpen,
  localPinCode,
  firebaseUser,
  canEditCloudCamp,
  campId,
  onClose,
  onUnlockLocalPin,
  onGoogleLogin,
  onGoogleLogout,
  onSwitchCampId,
}: LoginModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [targetCampId, setTargetCampId] = useState(campId);

  if (!isOpen) return null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === localPinCode) {
      setPinError(false);
      setPinInput('');
      onUnlockLocalPin();
      onClose();
    } else {
      setPinError(true);
    }
  };

  const handleGoogleClick = async () => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await onGoogleLogin();
      onClose();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google 登入失敗，請稍後再試');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCampSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = targetCampId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleaned) {
      onSwitchCampId(cleaned);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-md p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 id="login-modal-title" className="text-lg font-bold text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-amber-400" />
            <span>控台與編輯登入</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cloud Sync Google Auth */}
        <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-white flex items-center gap-2">
              <Cloud className="w-4 h-4 text-sky-400" />
              <span>雲端即時同步控台</span>
            </span>
            <span className="text-xs text-slate-400">跨裝置同步學員畫面</span>
          </div>

          {firebaseUser ? (
            <div className="space-y-3">
              <div className="text-xs text-slate-300 space-y-1">
                <div>已登入：{firebaseUser.email || firebaseUser.displayName}</div>
                <div className={canEditCloudCamp ? 'text-emerald-400' : 'text-amber-400'}>
                  {canEditCloudCamp
                    ? '您具備此營會看板的雲端編輯權限'
                    : '此營會看板由其他管理員建立，您可切換至自己的營會代碼或建立新看板'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onGoogleLogout()}
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>登出 Google 帳號</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void handleGoogleClick()}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition"
            >
              {authBusy ? '登入中...' : '使用 Google 帳號登入並同步'}
            </button>
          )}

          {authError && <p className="text-xs text-rose-400">{authError}</p>}
        </div>

        {/* Local PIN Login */}
        <form onSubmit={handlePinSubmit} className="space-y-3 pt-1 border-t border-slate-800">
          <div>
            <label htmlFor="loginPinInput" className="text-sm font-semibold text-white block">
              本機 PIN 碼快速解鎖
            </label>
            <p className="text-xs text-slate-400 mt-0.5">
              輸入管理 PIN 碼以在本機裝置控制計時與編輯課表（預設：1234）
            </p>
          </div>
          <input
            id="loginPinInput"
            type="password"
            maxLength={12}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError(false);
            }}
            placeholder="請輸入 PIN 碼"
            className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-tabular text-center tracking-widest text-base focus:outline-none focus:border-amber-400"
          />
          {pinError && (
            <div className="text-rose-400 text-xs text-center">PIN 碼錯誤，請再試一次</div>
          )}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
          >
            PIN 碼驗證登入
          </button>
        </form>

        {/* Camp ID switcher */}
        <form onSubmit={handleCampSwitch} className="space-y-2 pt-3 border-t border-slate-800">
          <label htmlFor="campIdInput" className="text-xs font-semibold text-slate-300 block">
            營會頻道代碼（用於多場營會或分享連結）
          </label>
          <div className="flex items-center gap-2">
            <input
              id="campIdInput"
              type="text"
              value={targetCampId}
              onChange={(e) => setTargetCampId(e.target.value)}
              placeholder="例如：main 或 youth-2026"
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono-tabular text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition whitespace-nowrap"
            >
              切換頻道
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
