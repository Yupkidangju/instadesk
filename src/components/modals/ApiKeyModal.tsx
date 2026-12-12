import { DialogLayer } from '../Panel';
import { useText, vaultMessage } from '../../i18n';
// src/components/modals/ApiKeyModal.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { instaboxClient } from '../../services/instaboxClient';
import { cryptoVault, MAX_FAILED_UNLOCK_ATTEMPTS } from '../../services/cryptoVault';
import {
  Key,
  Shield,
  Trash2,
  X,
  Lock,
  Unlock,
  Plus,
  CheckCircle2,
} from 'lucide-react';

export const ApiKeyModal: React.FC = () => {
  const t = useText();
  const {
    isApiKeyModalOpen,
    closeApiKeyModal,
    isVaultInitialized,
    isVaultUnlocked,
    initializeVault,
    changeMasterPassword,
    unlockVault,
    lockVault,
    profiles,
    addProfile,
    removeProfile,
    refreshMachines,
  } = useAppStore();

  const [masterPassword, setMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newProfileLabel, setNewProfileLabel] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [nextPasswordConfirm, setNextPasswordConfirm] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; label: string } | null>(null);

  const [isValidating, setIsValidating] = useState(false);
  const [isVaultSubmitting, setIsVaultSubmitting] = useState(false);
  const vaultSubmittingRef = useRef(false);

  useEffect(() => {
    if (!isVaultUnlocked || !isApiKeyModalOpen) {
      setPendingDelete(null);
      setMasterPassword(''); setConfirmPassword(''); setNewApiKey('');
      setCurrentPassword(''); setNextPassword(''); setNextPasswordConfirm('');
    }
  }, [isVaultUnlocked, isApiKeyModalOpen]);

  const handleClose = () => {
    setPendingDelete(null);
    setMasterPassword(''); setConfirmPassword(''); setNewApiKey('');
    setCurrentPassword(''); setNextPassword(''); setNextPasswordConfirm('');
    closeApiKeyModal();
  };

  const confirmDelete = () => {
    if (!pendingDelete || !profiles.some((profile) => profile.id === pendingDelete.id && profile.label === pendingDelete.label)) {
      setPendingDelete(null);
      setErrorMsg(t("The selected profile changed. Choose it again."));
      return;
    }
    try {
      removeProfile(pendingDelete.id);
      setSuccessMsg(t('Removed profile {name}. This cannot be undone.').replace('{name}', () => pendingDelete.label));
      setPendingDelete(null);
    } catch (error) {
      setErrorMsg((error as Error).message);
    }
  };

  if (!isApiKeyModalOpen) return null;

  const handleInitVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vaultSubmittingRef.current) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (masterPassword.length < 15) {
      setMasterPassword(''); setConfirmPassword('');
      setErrorMsg(t("Master passphrase must be at least 15 characters."));
      return;
    }
    if (masterPassword !== confirmPassword) {
      setMasterPassword(''); setConfirmPassword('');
      setErrorMsg(t("Passwords do not match."));
      return;
    }

    vaultSubmittingRef.current = true;
    setIsVaultSubmitting(true);
    try {
      await initializeVault(masterPassword);
      setSuccessMsg(t("Encrypted local vault initialized. AES-256-GCM ready."));
      setMasterPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
      setMasterPassword(''); setConfirmPassword('');
    } finally {
      vaultSubmittingRef.current = false;
      setIsVaultSubmitting(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vaultSubmittingRef.current) return;
    setErrorMsg(null);
    vaultSubmittingRef.current = true;
    setIsVaultSubmitting(true);
    try {
      const ok = await unlockVault(masterPassword);
      if (ok) {
        setSuccessMsg(t("Vault unlocked. API keys decrypted strictly on-demand."));
        setMasterPassword('');
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
      setMasterPassword('');
    } finally {
      vaultSubmittingRef.current = false;
      setIsVaultSubmitting(false);
    }
  };

  const handleAddKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsValidating(true);

    const cleanKey = newApiKey.trim();
    if (!cleanKey.startsWith('ibk_')) {
      setNewApiKey('');
      setErrorMsg(t("InstaBox API key must start with \"ibk_\"."));
      setIsValidating(false);
      return;
    }

    try {
      // 연결 실패는 키 오류의 증거가 아니므로 암호화된 기록을 보존한다.
      const label = newProfileLabel.trim() || t("InstaBox Workspace");
      const id = await addProfile(label, cleanKey);
      setNewProfileLabel('');
      setNewApiKey('');

      try {
        const discovered = await instaboxClient.listMachines(id, label);
        await refreshMachines();
        setSuccessMsg(t('[VERIFIED & STORED] Connected to InstaBox API! Discovered {n} microVM(s).').replace('{n}', String(discovered.length)));
      } catch (apiErr: unknown) {
        const error = apiErr as Error & { status?: number };
        const reason = error.message || t("Connection check failed");
        const nextStep = error.status
          ? t("Check this key and its InstaBox permissions.")
          : t("Check your network connection and retry the machine list.");
        setErrorMsg(`${t('[SAVED ENCRYPTED · CONNECTION UNVERIFIED]')} ${reason}. ${nextStep}`);
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message);
      setNewApiKey('');
    } finally {
      setIsValidating(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (vaultSubmittingRef.current) return;
    setErrorMsg(null); setSuccessMsg(null);
    const oldValue = currentPassword;
    const newValue = nextPassword;
    const matches = nextPassword === nextPasswordConfirm;
    setCurrentPassword(''); setNextPassword(''); setNextPasswordConfirm('');
    if (!matches) { setErrorMsg(t("Passphrases do not match.")); return; }
    vaultSubmittingRef.current = true;
    setIsVaultSubmitting(true);
    try {
      await changeMasterPassword(oldValue, newValue);
      setSuccessMsg(t("Master passphrase changed. Encrypted profiles were preserved."));
    } catch (error) {
      setErrorMsg((error as Error).message);
    } finally {
      vaultSubmittingRef.current = false;
      setIsVaultSubmitting(false);
    }
  };

  return (
    <DialogLayer form title={t('Key vault')} close={handleClose}>
      <div className="max-w-xl w-full bg-zinc-950 border border-zinc-700 shadow-2xl flex flex-col max-h-[90dvh] overflow-hidden">
        {/* 모달 헤더 */}
        <div className="h-12 bg-zinc-900 border-b border-zinc-800 px-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-2">
            <Key className="w-4 h-4 text-swiss-red" />
            <span className="font-extrabold text-sm text-zinc-100 tracking-tight">
              {t("Encrypted key vault")}
            </span>
          </div>
          <button
            aria-label={t('Close')}
            onClick={handleClose}
            className="p-1 text-zinc-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 모달 본문 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* 상태 알림 메시지 */}
          {errorMsg && (
            <div className="p-2.5 bg-red-950/80 border border-red-800 text-red-300 font-bold">
              {t("[ERROR]")} {vaultMessage(errorMsg)}
            </div>
          )}
          {successMsg && (
            <div className="p-2.5 bg-emerald-950/80 border border-emerald-800 text-emerald-300 font-bold flex items-center">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
              {successMsg}
            </div>
          )}

          {/* 1. 마스터 패스워드 설정 / 언락 섹션 */}
          <div className="p-3.5 border border-zinc-800 bg-zinc-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-200 flex items-center space-x-1.5">
                <Shield className="w-3.5 h-3.5 text-swiss-red" />
                <span>{t("Master password")}</span>
              </span>

            </div>

            {!isVaultInitialized ? (
              <form onSubmit={handleInitVault} className="space-y-2">
                <p className="text-zinc-400 text-[11px]">
                  {t("Create a passphrase of at least 15 characters. Keys are stored in this app's local vault and decrypted only for a request.")}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="password" autoComplete="new-password"
                    placeholder={t("MASTER PASSPHRASE (MIN 15 CHARS)")}
                    value={masterPassword}
                    onChange={(e) => setMasterPassword(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 p-2 text-xs focus:outline-none focus:border-zinc-500"
                    required
                  />
                  <input
                    type="password" autoComplete="new-password"
                    placeholder={t("CONFIRM MASTER PASSWORD")}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 p-2 text-xs focus:outline-none focus:border-zinc-500"
                    required
                  />
                </div>
                <button type="submit" disabled={isVaultSubmitting} className="neo-btn-primary w-full py-1.5">
                  {t("INITIALIZE ENCRYPTED VAULT")}
                </button>
              </form>
            ) : !isVaultUnlocked ? (
              <form onSubmit={handleUnlock} className="space-y-2">
                <p className="text-amber-400 text-[11px]">
                  {t("Vault is currently locked. Enter your master password to unlock and consume API keys. Stored vault data is erased after")} {MAX_FAILED_UNLOCK_ATTEMPTS} {t("failed attempts.")}
                </p>
                {cryptoVault.getFailedUnlockAttempts() > 0 && (
                  <p className="text-red-300 text-[11px] font-bold">
                    {t("Failed attempts:")} {cryptoVault.getFailedUnlockAttempts()} / {MAX_FAILED_UNLOCK_ATTEMPTS}
                  </p>
                )}
                <div className="flex space-x-2">
                  <input
                    type="password" autoComplete="current-password"
                    placeholder={t("ENTER MASTER PASSWORD...")}
                    value={masterPassword}
                    onChange={(e) => setMasterPassword(e.target.value)}
                    className="flex-1 bg-zinc-950 border border-zinc-800 p-2 text-xs focus:outline-none focus:border-zinc-500"
                    required
                  />
                  <button type="submit" disabled={isVaultSubmitting} className="neo-btn-primary px-4">
                    <Unlock className="w-3.5 h-3.5 mr-1" />
                    {t("UNLOCK")}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between text-zinc-300">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{t("Vault unlocked. Keys are safe and decrypted on-demand only.")}</span>
                </div>
                <button
                  onClick={lockVault}
                  className="neo-btn px-2 py-1 text-zinc-400 hover:text-white"
                >
                  <Lock className="w-3 h-3 mr-1" />
                  {t("LOCK NOW")}
                </button>
              </div>
            )}
          </div>

          {isVaultUnlocked && (
            <form onSubmit={handleChangePassword} className="p-3.5 border border-zinc-800 bg-zinc-900/60 space-y-2">
              <div className="font-bold text-zinc-200">{t("CHANGE MASTER PASSPHRASE")}</div>
              <p className="text-zinc-400 text-[11px]">{t("Older vaults migrate without losing profiles. If your original passphrase was short, replace it here with at least 15 characters. This does not rotate an InstaBox API key.")}</p>
              <input type="password" autoComplete="current-password" placeholder={t("CURRENT MASTER PASSPHRASE")} value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs" />
              <input type="password" autoComplete="new-password" placeholder={t("NEW MASTER PASSPHRASE (MIN 15 CHARS)")} value={nextPassword} onChange={e => setNextPassword(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs" />
              <input type="password" autoComplete="new-password" placeholder={t("CONFIRM NEW PASSPHRASE")} value={nextPasswordConfirm} onChange={e => setNextPasswordConfirm(e.target.value)} required className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs" />
              <button type="submit" disabled={isVaultSubmitting} className="neo-btn w-full py-1.5">{t("CHANGE PASSPHRASE")}</button>
            </form>
          )}

          {/* 2. 새 API 키 등록 폼 */}
          {isVaultUnlocked && (
            <form onSubmit={handleAddKey} className="p-3.5 border border-zinc-800 bg-zinc-900/60 space-y-3">
              <span className="font-bold text-zinc-200 flex items-center space-x-1.5">
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t("Register an InstaBox API key")}</span>
              </span>

              <p role="note" className="text-zinc-400 text-[11px]">{t("This desktop app connects directly to InstaBox. If verification fails, the key remains encrypted until you remove its profile.")}</p>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder={t("PROFILE LABEL (e.g., Personal Org, Production Agent)")}
                  value={newProfileLabel}
                  onChange={(e) => setNewProfileLabel(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs focus:outline-none focus:border-zinc-500"
                />
                <input
                  type="password" autoComplete="off"
                  placeholder={t("INSTABOX API KEY (ibk_...)")}
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 p-2 text-xs focus:outline-none focus:border-zinc-500"
                  required
                />
              </div>

              <button type="submit" disabled={isValidating} className="neo-btn-primary w-full py-2">
                {isValidating ? t("CHECKING INSTABOX CONNECTION...") : t("ENCRYPT, SAVE & CHECK CONNECTION")}
              </button>
            </form>
          )}

          {/* 2.5 데모 모드 토글 섹션 */}
          <div className="p-3 border border-zinc-800 bg-zinc-900/40 flex items-center justify-between">
            <div>
              <div className="font-bold text-zinc-200">{t("Demo mode")}</div>
              <div className="text-[11px] text-zinc-500">
                {t("Explore terminal, desktop, and broadcast with 4 simulated microVM nodes without real API keys.")}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const { isDemoMode, enableDemoMode, disableDemoMode } = useAppStore.getState();
                if (isDemoMode) {
                  disableDemoMode();
                  setSuccessMsg(t("Simulation demo mode deactivated."));
                } else {
                  enableDemoMode();
                  setSuccessMsg(t("Simulation demo mode activated."));
                }
              }}
              className={`neo-btn px-3 py-1 font-bold ${
                useAppStore.getState().isDemoMode
                  ? 'border-swiss-red bg-swiss-red/20 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {useAppStore.getState().isDemoMode ? t("DEACTIVATE DEMO") : t("ENABLE DEMO")}
            </button>
          </div>

          {/* 3. 등록된 프로필 목록 */}
          <div className="space-y-2">
            <span className="font-bold text-zinc-400 uppercase tracking-wider text-[11px]">
              {t("Encrypted profiles (")}{profiles.length})
            </span>

            {profiles.length === 0 ? (
              <div className="p-4 border border-zinc-800 bg-zinc-950 text-center text-zinc-500">
                {t("No real API profiles registered yet.")}
              </div>
            ) : (
              profiles.map((p) => (
                <div
                  key={p.id}
                  className="p-2.5 border border-zinc-800 bg-zinc-950 flex items-center justify-between"
                >
                  <div>
                    <h5 className="font-bold text-zinc-100">{p.label}</h5>
                    <span className="text-[10px] text-zinc-500">
                      ID: {p.id} {t("· Stored:")} {new Date(p.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <button
                    onClick={() => setPendingDelete({ id: p.id, label: p.label })}
                    title={t("Remove Profile")}
                    disabled={!isVaultUnlocked}
                    className="p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-900 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
            {pendingDelete && isVaultUnlocked && (
              <div role="alertdialog" aria-label={t("Confirm profile deletion")} className="p-3 border border-red-700 bg-red-950/60 space-y-2">
                <p className="text-red-200">{t("Permanently delete")} <strong>{pendingDelete.label}</strong> ({pendingDelete.id}{t(")? The local encrypted API key cannot be recovered. Its open sessions will close.")}</p>
                <div className="flex gap-2 justify-end">
                  <button type="button" className="neo-btn px-3 py-1" onClick={() => setPendingDelete(null)}>{t("CANCEL")}</button>
                  <button type="button" className="neo-btn px-3 py-1 border-red-500 text-red-200" onClick={confirmDelete}>{t("DELETE PROFILE")}</button>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* 모달 푸터 */}
        <div className="p-3 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between flex-shrink-0">
          <span className="text-zinc-500 text-[10px]">
            {t("Local vault · api.instabox.sh")}
          </span>
          <button onClick={handleClose} className="neo-btn px-4 py-1">
            {t("CLOSE")}
          </button>
        </div>
      </div>
    </DialogLayer>
  );
};
