import React, { useEffect, useRef, useState } from 'react';
import { Ellipsis, Filter, Lock, LockOpen, Plus, RefreshCw, Search, Server, Shield, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { InstaboxMachine } from '../types/instabox';
import { stateLabels, useText } from '../i18n';
import { Panel } from './Panel';
import { jumpToTile } from './HeaderBar';

const keyOf = (m: InstaboxMachine) => m.profileId + ':' + m.id;
export function SidebarVmList({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const s = useAppStore();
  const t = useText();
  const [menu, setMenu] = useState<'filter' | 'refresh' | 'manage' | null>(null);
  const [key, setKey] = useState('');
  const selected = s.machines.find(m => keyOf(m) === key);
  const close = () => { setMenu(null); setActionError(null); };
  const open = (m: InstaboxMachine) => { setKey(keyOf(m)); setMenu('manage'); };
  const { machines, searchQuery, stateFilter, profileFilter, controlMachine, deleteMachine } = s;
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    search.current?.focus();
  }, [isOpen]);

  const [pendingKeys, setPendingKeys] = useState<Set<string>>(() => new Set());
  const pendingKeysRef = useRef<Set<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const setPending = (key: string, active: boolean) => {
    if (active) pendingKeysRef.current.add(key);
    else pendingKeysRef.current.delete(key);
    setPendingKeys(new Set(pendingKeysRef.current));
  };

  // 필터링 적용
  const filteredMachines = machines.filter((m) => {
    // 1. 검색어 필터
    if (
      searchQuery &&
      !m.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !m.id.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    // 2. 상태 필터
    if (stateFilter !== 'all') {
      if (stateFilter === 'running' && m.state !== 'running') return false;
      if (stateFilter === 'suspended' && m.state !== 'suspended') return false;
      if (stateFilter === 'stopped' && m.state !== 'stopped') return false;
    }
    // 3. 프로필 필터
    if (profileFilter !== 'all' && m.profileId !== profileFilter) {
      return false;
    }
    return true;
  });

  const handleAction = async (e: React.MouseEvent, m: InstaboxMachine, action: 'start' | 'stop' | 'suspend' | 'resume') => {
    e.stopPropagation();
    const key = `${m.profileId}:${m.id}`;
    if (pendingKeysRef.current.has(key)) return;
    setPending(key, true);
    setActionError(null);
    try {
      await controlMachine(m.id, m.profileId, action);
    } catch (err: unknown) {
      setActionError(`${m.name} (${action}): ${err instanceof Error ? err.message : t('Action failed')}`);
    } finally {
      setPending(key, false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, m: InstaboxMachine) => {
    e.stopPropagation();
    const key = `${m.profileId}:${m.id}`;
    if (pendingKeysRef.current.has(key)) return;
    if (!confirm([m.profileLabel, m.name, m.id, t('Permanently delete this server? This cannot be undone.')].join('\n'))) return;
    setPending(key, true);
    setActionError(null);
    try {
      await deleteMachine(m.id, m.profileId, m.name);
    } catch (err: unknown) {
      setActionError(`${m.name} (delete): ${err instanceof Error ? err.message : t('Delete failed')}`);
    } finally {
      setPending(key, false);
    }
  };

  const groups = new Map<string, InstaboxMachine[]>();
  for (const m of filteredMachines) {
    if (!groups.has(m.profileId)) groups.set(m.profileId, []);
    groups.get(m.profileId)!.push(m);
  }
  const pending = pendingKeys.has(key);
  function visit(m: InstaboxMachine, kind: 'focus' | 'terminal' | 'desktop' | 'add') {
    if (m.state !== 'running') return open(m);
    const existing = s.tiles.find(tile => tile.profileId === m.profileId && tile.machineId === m.id);
    close();
    onClose();
    if (kind === 'focus' && existing) return jumpToTile(existing.tileId);
    if (kind === 'add') s.addNextSessionTile(m.id, m.profileId);
    else s.addTile(m.id, m.profileId, kind === 'focus' ? 'terminal' : kind);
    const id = useAppStore.getState().focusedTileId;
    if (id) jumpToTile(id);
  }

  function containTab(event: React.KeyboardEvent<HTMLElement>) {
    if (!isOpen || event.key !== 'Tab' || !event.currentTarget.contains(event.target as Node)) return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button:enabled, input:enabled, select:enabled, a[href], [tabindex="0"]'
    )).filter(element => element.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    if (first && last && event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return <aside id="node-inventory" onKeyDown={containTab} className={`inventory ${isOpen ? 'flex' : 'hidden'} lg:flex`}>
    <div className="flex items-center gap-1 px-3 pt-3">
      <h2 className="flex-1 font-semibold pl-1">{t('Servers')} <small className="text-slate-400">{filteredMachines.length}</small></h2>
      <button className="ic" title={t('Refresh settings')} onClick={() => setMenu('refresh')}><RefreshCw className={s.isLoadingMachines ? 'animate-spin' : ''} /></button>
      <button className="ic" title={t('New server')} onClick={() => {
        onClose();
        if (s.isDemoMode || (s.isVaultUnlocked && s.profiles.length)) s.openCreateVmModal();
        else s.openApiKeyModal();
      }}><Plus /></button>
      <button className="ic lg:!hidden" aria-label={t('Close servers')} onClick={onClose}><X /></button>
    </div>
    <div className="flex gap-1 px-3 my-3">
      <label className="entry flex items-center gap-2 flex-1"><Search />
        <input type="search" className="min-w-0 w-full bg-transparent" ref={search} placeholder={t('Search servers')}
          aria-label={t('Search servers')} value={searchQuery} onChange={e => s.setSearchQuery(e.target.value)} /></label>
      <button className="ic" aria-pressed={stateFilter !== 'all' || profileFilter !== 'all'} title={t('Filters')} onClick={() => setMenu('filter')}><Filter /></button>
    </div>
    <div className="overflow-y-auto min-h-0 flex-1 px-2">
      {Object.entries(s.profileErrors).map(([id, error]) => <p role="alert" key={id} className="text-amber-300 break-words p-2 text-xs">
        {s.profiles.find(p => p.id === id)?.label ?? id} · {error}
      </p>)}
      {!groups.size && <p className="text-slate-400 text-center py-8">{t('No matching servers')}</p>}
      {Array.from(groups, ([id, group]) => <section key={id} className="mb-5">
        <h3 className="text-xs text-slate-400 px-2 py-1 break-words">{id.startsWith('demo-') ? t('Demo') : group[0].profileLabel}</h3>
        {group.map(m => {
          const sessions = s.tiles.filter(tile => tile.profileId === id && tile.machineId === m.id);
          const active = sessions.find(tile => tile.tileId === s.focusedTileId);
          return <div key={m.id} className={`server-row ${active ? 'selected' : ''}`}>
            <button className="flex gap-3 items-center flex-1 min-w-0 text-left p-2" onClick={() => visit(m, 'focus')}>
              <Server />
              <span className="min-w-0 break-words"><strong className="font-semibold">{m.name}</strong>
                <small className="block text-slate-300 mt-0.5"><i className={'signal ' + m.state} /> {t(stateLabels[m.state])}
                  {sessions.length > 0 && ' · ' + sessions.map(tile => tile.terminalSessionName).join(', ')}</small>
              </span>
            </button>
            <button className="ic" aria-label={t('Manage') + ' ' + m.name} onClick={() => open(m)}><Ellipsis /></button>
          </div>;
        })}
      </section>)}
    </div>
    <div className="flex flex-wrap gap-1 border-t border-slate-700 p-2">
      <button className="ctl flex-1" onClick={() => { onClose(); s.openApiKeyModal(); }}><Shield />{t('Key vault')}</button>
      <button className="ic" title={s.isVaultUnlocked ? t('Lock vault') : s.isVaultInitialized ? t('Unlock vault') : t('SET MASTER KEY')}
        onClick={() => { onClose(); if (s.isVaultUnlocked) s.lockVault(); else s.openUnlockModal(); }}>
        {s.isVaultUnlocked ? <LockOpen className="text-teal-300" /> : <Lock />}</button>
    </div>
    {menu === 'filter' && <Panel title={t('Filters')} close={close}>
      <div className="flex flex-wrap gap-2">{(['all', 'running', 'suspended', 'stopped'] as const).map(state =>
        <button key={state} className="ctl" aria-pressed={state === stateFilter} onClick={() => s.setStateFilter(state)}>
          {state === 'all' ? t('All') : t(stateLabels[state])}
        </button>)}</div>
      <select className="entry w-full" aria-label={t('Profile')} value={profileFilter} onChange={e => s.setProfileFilter(e.target.value)}>
        <option value="all">{t('All profiles')}</option>
        {Array.from(new Map(machines.map(m => [m.profileId, m.profileLabel])), ([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </Panel>}
    {menu === 'refresh' && <Panel title={t('Refresh settings')} close={close}>
      <label className="flex items-center justify-between">{t('Server list interval')}
        <select className="entry" value={s.autoRefreshInterval} onChange={e => s.setAutoRefreshInterval(Number(e.target.value))}>
          {[5, 10, 30, 0].map(n => <option key={n} value={n}>{n ? n + ' s' : t('Off')}</option>)}
        </select>
      </label>
      <button className="ctl" disabled={s.isLoadingMachines} onClick={() => void s.refreshMachines()}><RefreshCw />{t('Refresh')} {s.lastSyncedAt?.toLocaleTimeString()}</button>
    </Panel>}
    {menu === 'manage' && selected && <Panel title={selected.name} close={close}>
      <p className="break-words">{selected.profileLabel} · {t(stateLabels[selected.state])}<br />{selected.id}</p>
      <p>{selected.spec.vcpus} vCPU · {selected.spec.memMiB} MiB · {selected.spec.persistentDiskGiB} GiB</p>
      <div className="flex gap-2 flex-wrap">
        <button className="ctl" onClick={() => void navigator.clipboard.writeText(selected.id).catch(() => setActionError(t('Copy failed')))}>{t('Copy ID')}</button>
        {selected.state === 'running' && <>
          <button className="ctl" onClick={() => visit(selected, 'terminal')}>{t('Terminal')}</button>
          <button className="ctl" onClick={() => visit(selected, 'desktop')}>{t('Desktop')}</button>
          <button className="ctl" onClick={() => visit(selected, 'add')}>{t('New session')}</button>
        </>}
      </div>
      <hr />
      <div className="flex gap-2">
        {selected.state === 'running' && <>
          <button className="ctl" title={t('Pause / Suspend')} disabled={pending} onClick={e => handleAction(e, selected, 'suspend')}>{t('Suspend')}</button>
          <button className="ctl" disabled={pending} onClick={e => handleAction(e, selected, 'stop')}>{t('Stop')}</button>
        </>}
        {selected.state === 'suspended' && <button className="ctl" disabled={pending} onClick={e => handleAction(e, selected, 'resume')}>{t('Resume')}</button>}
        {selected.state === 'stopped' && <button className="ctl" disabled={pending} onClick={e => handleAction(e, selected, 'start')}>{t('Start')}</button>}
      </div>
      {actionError && <p role="alert" className="text-amber-300">{actionError}</p>}
      <details><summary className="cursor-pointer text-red-300">{t('Permanent deletion')}</summary>
        <button disabled={pending} className="ctl mt-3" onClick={e => handleDelete(e, selected)}>{t('Delete server')}</button>
      </details>
    </Panel>}
  </aside>;
}
