import { useCallback, useState } from 'react';
import { Bell, ChevronDown, Layers, LayoutGrid, Lock, Menu, Settings, Terminal, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useLanguage, useText } from '../i18n';
import { Panel } from './Panel';
import { SessionCommandBar } from './SessionCommandBar';
import { terminalRegistry } from './terminal/terminalRegistry';

export function jumpToTile(id: string) {
  useAppStore.getState().setFocusedTileId(id);
  requestAnimationFrame(() => {
    if (useAppStore.getState().focusedTileId !== id) return;
    document.querySelector<HTMLElement>(`[data-tile-id="${id}"]`)?.scrollIntoView?.({ block: 'nearest' });
    terminalRegistry.focusTile(id);
  });
}

function LayoutMenu({ close }: { close: () => void }) {
  const s = useAppStore();
  const t = useText();
  const [name, setName] = useState('');
  return <Panel title={t('Layout')} close={close}>
    <div className="flex flex-wrap gap-1">
      {(['1x1', '2x1', '2x2', 'auto'] as const).map(mode =>
        <button className="ctl flex-1" key={mode} aria-pressed={s.gridMode === mode} onClick={() => {
          s.setGridMode(mode);
          close();
        }}>{mode === 'auto' ? t('Auto') : mode.replace('x', ' × ')}</button>)}
    </div>
    <div className="flex gap-2">
      <button className="ctl flex-1" disabled={!s.tiles.length} onClick={() => { s.setAllTilesTab('terminal'); close(); }}>{t('All terminals')}</button>
      <button className="ctl flex-1" disabled={!s.tiles.length} onClick={() => { s.setAllTilesTab('split'); close(); }}>{t('All split')}</button>
    </div>
    <h3>{t('Presets')}</h3>
    <form className="flex gap-2" onSubmit={e => {
      e.preventDefault();
      if (s.savePreset(name)) setName('');
    }}>
      <input className="entry flex-1" value={name} onChange={e => setName(e.target.value)} maxLength={48}
        aria-label={t('Preset name')} placeholder={t('Preset name')} />
      <button className="ctl" disabled={!s.tiles.length || !name.trim()}>{t('Save layout')}</button>
    </form>
    {s.presets.map(p => <div key={p.id} className="flex items-center gap-2">
      <button className="ctl flex-1 truncate" onClick={() => { close(); s.applyPreset(p.id); }}>{p.name} · {p.gridMode}</button>
      <button className="ic" aria-label={t('Delete preset') + ' ' + p.name} onClick={() => s.deletePreset(p.id)}><Trash2 /></button>
    </div>)}
  </Panel>;
}

type MenuName = 'layout' | 'settings' | 'control' | 'prompts' | null;
export function HeaderBar({ sidebarOpen, onToggleSidebar }: { sidebarOpen: boolean; onToggleSidebar: () => void }) {
  const s = useAppStore();
  const t = useText();
  const { language, change, saved } = useLanguage();
  const [menu, setMenu] = useState<MenuName>(null);
  const close = useCallback(() => setMenu(null), []);
  const prompts = s.tiles.filter(tile => s.sessionActivities[tile.tileId]?.status === 'prompt');
  const paused = s.syncedTileIds.some(id => s.sessionActivities[id]?.isSensitive);
  const settings = t('Settings');
  return <header className="topbar">
    <div className="brand"><Terminal /> InstaDesk</div>
    <button className="ic lg:!hidden" aria-label={t('Servers')} aria-expanded={sidebarOpen} aria-controls="node-inventory" onClick={onToggleSidebar}><Menu /></button>
    <h1 className="hidden md:block font-semibold text-base">{t('Workspace')}</h1>
    <span className="hidden xl:block text-xs text-slate-400">{t('Sessions')} {s.tiles.length}</span>
    <div className="flex-1" />
    {s.syncError && <button className="ctl warn" title={s.syncError} onClick={() => {
      if (window.innerWidth < 1024) onToggleSidebar();
      else setMenu('settings');
    }}>{t('Sync error')}</button>}
    {prompts.length > 0 && <button className="ctl warn" aria-label={t('Input required') + ' ' + prompts.length}
      onClick={() => prompts.length === 1 ? jumpToTile(prompts[0].tileId) : setMenu('prompts')}>
      <Bell /><span className="hidden md:inline">{t('Input required')}</span>{prompts.length}
    </button>}
    {s.isKeystrokeMirroring && <button className="ctl warn" onClick={() => { s.setKeystrokeMirroring(false); s.clearSyncedTiles(); }}>
      {paused ? t('Paused · Stop mirroring') : t('Stop mirroring')} ({s.syncedTileIds.length})
    </button>}
    <button className="ctl" aria-label={t('Layout')} onClick={() => setMenu('layout')}>
      <LayoutGrid /><span className="hidden sm:inline">{t('Layout')}</span><ChevronDown className="hidden sm:block" />
    </button>
    <button className="ctl accent" onClick={() => setMenu('control')}><Layers />{t('Multi-control')}</button>
    {s.isVaultUnlocked && <button className="ic lg:!hidden" aria-label={t('Lock vault')} onClick={s.lockVault}><Lock /></button>}
    <button data-settings className="ic" aria-label={settings} title={settings} onClick={() => setMenu('settings')}><Settings /></button>
    {menu === 'settings' && <Panel title={settings} close={close}>
      <h3>{t('Language')}</h3>
      <div role="group" aria-label={t('Language')} className="flex gap-2">
        {(['ko', 'en'] as const).map(code => <button key={code} lang={code} className="ctl flex-1" aria-pressed={language === code}
          onClick={() => change(code)}>{code === 'ko' ? '한국어' : 'English'}</button>)}
      </div>
      {!saved && <p role="alert" className="text-amber-300">{t('Storage unavailable. Changes apply to this window only.')}</p>}
      <hr />
      <p>{t('Live server PTYs (excluding demo)')} · {Object.keys(s.sessionStates).length}</p>
      <p className="text-slate-400">{t('The server allows 8 PTYs per user including other clients.')}</p>
      <p className="text-slate-400">{t('Scroll terminal history with the wheel. Use Shift + wheel for tiles.')}</p>
      {s.syncError && <p role="alert">{s.syncError}</p>}
    </Panel>}
    {menu === 'layout' && <LayoutMenu close={close} />}
    {menu === 'control' && <Panel title={t('Multi-control')} close={close}>
      <SessionCommandBar onClose={close} />
    </Panel>}
    {menu === 'prompts' && <Panel title={t('Input required')} close={close}>
      {prompts.map(tile => {
        const m = s.machines.find(m => m.id === tile.machineId && m.profileId === tile.profileId);
        return <button key={tile.tileId} className="ctl w-full" onClick={() => { close(); jumpToTile(tile.tileId); }}>
          {m?.profileLabel} / {m?.name ?? tile.machineId} · {tile.terminalSessionName}
        </button>;
      })}
    </Panel>}
  </header>;
}
