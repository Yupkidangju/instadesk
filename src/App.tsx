import { useLanguage, useText } from './i18n';
import { useCoverDesktop } from './components/Panel';
// src/App.tsx
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAppStore } from './store/useAppStore';
import { HeaderBar } from './components/HeaderBar';
import { SidebarVmList } from './components/SidebarVmList';
import { WorkspaceGrid } from './components/WorkspaceGrid';
import { ApiKeyModal } from './components/modals/ApiKeyModal';
import { MasterUnlockModal } from './components/modals/MasterUnlockModal';
import { BroadcastExecModal } from './components/modals/BroadcastExecModal';
import { CreateVmModal } from './components/modals/CreateVmModal';
import { cryptoVault } from './services/cryptoVault';

export const App: React.FC = () => {
  const vaultReadError = useAppStore(s => s.vaultReadError);
  const retry = useAppStore(s => s.syncVaultState);
  const { language } = useLanguage();
  const t = useText();
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = 'InstaDesk';
  }, [language]);

  if (vaultReadError) return <main className="desk h-dvh grid place-items-center p-6 text-zinc-100">
    <section className="space-y-4 max-w-md">
      <h1 className="text-xl font-semibold">InstaDesk</h1>
      <p role="alert">{t('Cannot read the vault. Restore storage access and retry.')}</p>
      <div role="group" aria-label={t('Language')} className="flex gap-2">
        {(['ko', 'en'] as const).map(code => <button key={code} className="ctl" lang={code}
          aria-pressed={language === code} onClick={() => useLanguage.setState({ language: code })}>
          {code === 'ko' ? '한국어' : 'English'}
        </button>)}
      </div>
      <button className="ctl accent" onClick={retry}>{t('Retry')}</button>
    </section>
  </main>;
  return <Workspace />;
};

function Workspace() {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const header = useRef<HTMLDivElement>(null);
  const workspace = useRef<HTMLDivElement>(null);
  const {
    refreshMachines,
    autoRefreshInterval,
  } = useAppStore();

  const t = useText();
  useCoverDesktop(isSidebarOpen);
  useLayoutEffect(() => {
    if (!isSidebarOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const background = [header.current!, workspace.current!];
    background.forEach(element => element.setAttribute('inert', ''));
    return () => {
      background.forEach(element => element.removeAttribute('inert'));
      previous?.focus();
    };
  }, [isSidebarOpen]);
  useEffect(() => {
    const resize = () => { if (window.innerWidth >= 1024) setSidebarOpen(false); };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // 최초 로드 시 머신 목록 동기화
  useEffect(() => {
    refreshMachines();
  }, []);

  // 주기적 자동 새로고침 타이머
  useEffect(() => {
    if (autoRefreshInterval <= 0) return;
    const timer = setInterval(() => {
      if (!useAppStore.getState().isLoadingMachines) void refreshMachines();
    }, autoRefreshInterval * 1000);
    return () => clearInterval(timer);
  }, [autoRefreshInterval]);

  useEffect(() => {
    const onActivity = () => { if (cryptoVault.isUnlocked()) cryptoVault.touch(); };
    window.addEventListener('keydown', onActivity, { capture: true });
    window.addEventListener('pointerdown', onActivity, { capture: true });
    window.addEventListener('touchstart', onActivity, { capture: true });
    return () => {
      window.removeEventListener('keydown', onActivity, { capture: true });
      window.removeEventListener('pointerdown', onActivity, { capture: true });
      window.removeEventListener('touchstart', onActivity, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector("dialog[open]")) setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSidebarOpen]);

  return (
    <div className="flex flex-col h-dvh w-full overflow-hidden desk text-zinc-100 font-sans">
      {/* 1. 상단 시스템 네비게이션 헤더 */}
      <div ref={header} className="contents">
        <HeaderBar sidebarOpen={isSidebarOpen} onToggleSidebar={() => setSidebarOpen(open => !open)} />
      </div>

      {/* 2. 메인 워크스페이스 본문 (좌: 노드 인벤토리 사이드바, 우: 멀티 타일 분할 그리드) */}
      <div className="relative flex-1 min-h-0 flex w-full overflow-hidden">
        {isSidebarOpen && <button type="button" tabIndex={-1} aria-label={t('Close servers')} className="absolute inset-0 z-20 bg-black/70 lg:hidden" onClick={() => setSidebarOpen(false)} />}
        <SidebarVmList isOpen={isSidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div ref={workspace} className="contents"><WorkspaceGrid /></div>
      </div>

      {/* 4. 전역 모달 컴포넌트들 */}
      <ApiKeyModal />
      <MasterUnlockModal />
      <BroadcastExecModal />
      <CreateVmModal />
    </div>
  );
};
