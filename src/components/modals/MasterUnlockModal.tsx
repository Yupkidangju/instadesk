import { DialogLayer } from '../Panel';
import { useText, vaultMessage } from '../../i18n';
// src/components/modals/MasterUnlockModal.tsx
import React, { useEffect, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { cryptoVault, MAX_FAILED_UNLOCK_ATTEMPTS } from '../../services/cryptoVault';
import { Lock, Shield, Unlock, X } from 'lucide-react';

export const MasterUnlockModal: React.FC = () => {
  const t = useText();
  const {
    isUnlockModalOpen,
    closeUnlockModal,
    isVaultInitialized,
    unlockVault,
    initializeVault,
  } = useAppStore();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const failedAttempts = isVaultInitialized ? cryptoVault.getFailedUnlockAttempts() : 0;

  useEffect(() => {
    if (!isUnlockModalOpen) {
      setPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
    }
  }, [isUnlockModalOpen]);

  const handleClose = () => {
    setPassword('');
    setConfirmPassword('');
    setErrorMsg(null);
    closeUnlockModal();
  };

  if (!isUnlockModalOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 15) {
      setPassword('');
      setConfirmPassword('');
      setErrorMsg(t("Master passphrase must be at least 15 characters."));
      return;
    }
    if (password !== confirmPassword) {
      setPassword('');
      setConfirmPassword('');
      setErrorMsg(t("Passwords do not match."));
      return;
    }

    setIsSubmitting(true);
    try {
      await initializeVault(password);
      setPassword('');
      setConfirmPassword('');
      closeUnlockModal();
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || t("Failed to initialize vault"));
      setPassword('');
      setConfirmPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const ok = await unlockVault(password);
      if (ok) {
        setPassword('');
        closeUnlockModal();
      }
    } catch (err: unknown) {
      setErrorMsg((err as Error).message || t("Invalid master password"));
      setPassword('');
      setConfirmPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DialogLayer form title={t('Key vault')} close={handleClose}>
      <div className="max-w-md w-full bg-zinc-950 border border-zinc-700 shadow-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          {isVaultInitialized ? (
            <div className="flex items-center space-x-2 text-amber-400 font-bold">
              <Lock className="w-4 h-4" />
              <span className="text-sm">{t("Unlock your vault")}</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-emerald-400 font-bold">
              <Shield className="w-4 h-4" />
              <span className="text-sm">{t("Create a master password")}</span>
            </div>
          )}
          <button
            type="button"
            aria-label={t('Close')}
            onClick={handleClose}
            className="p-1 text-zinc-500 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-zinc-400 text-xs leading-relaxed">
          {isVaultInitialized
            ? t('Enter your master password. After {n} failed attempts all stored vault data is erased.').replace('{n}', String(MAX_FAILED_UNLOCK_ATTEMPTS))
            : t("No master key is configured yet. Create a master passphrase of at least 15 characters to encrypt and protect your local API keys.")}
        </p>

        {isVaultInitialized && failedAttempts > 0 && (
          <div className="p-2 bg-amber-950/60 border border-amber-800 text-amber-300 font-bold">
            {t("Failed unlock attempts:")} {failedAttempts} / {MAX_FAILED_UNLOCK_ATTEMPTS} (
            {MAX_FAILED_UNLOCK_ATTEMPTS - failedAttempts} {t("remaining before stored data is erased)")}
          </div>
        )}

        {errorMsg && (
          <div className="p-2 bg-red-950 border border-red-800 text-red-300 font-bold">
            {t("[ERROR]")} {vaultMessage(errorMsg)}
          </div>
        )}

        {isVaultInitialized ? (
          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              autoFocus
              placeholder={t("ENTER MASTER PASSWORD...")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 p-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              required
            />

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="neo-btn flex-1 py-2 text-zinc-400 hover:text-white"
              >
                {t("CANCEL")}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="neo-btn-primary flex-1 py-2 flex items-center justify-center space-x-1"
              >
                <Unlock className="w-3.5 h-3.5 mr-1" />
                <span>{isSubmitting ? t("VERIFYING...") : t("UNLOCK VAULT")}</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="password"
              autoFocus
              placeholder={t("CREATE MASTER PASSPHRASE (MIN 15 CHARS)")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 p-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              required
            />
            <input
              type="password" autoComplete="new-password"
              placeholder={t("CONFIRM MASTER PASSPHRASE")}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 p-2.5 text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-500"
              required
            />

            <div className="flex space-x-2 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="neo-btn flex-1 py-2 text-zinc-400 hover:text-white"
              >
                {t("CANCEL")}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="neo-btn-primary flex-1 py-2 flex items-center justify-center space-x-1"
              >
                <Shield className="w-3.5 h-3.5 mr-1" />
                <span>{isSubmitting ? t("CREATING...") : t("CREATE VAULT")}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </DialogLayer>
  );
};
