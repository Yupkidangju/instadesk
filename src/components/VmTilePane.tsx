// src/components/VmTilePane.tsx
import React from 'react';
import { WorkspaceTile, WorkspacePanelType } from '../types/instabox';
import { useAppStore } from '../store/useAppStore';
import { TerminalView } from './terminal/TerminalView';
import { ExecRunnerView } from './terminal/ExecRunnerView';
import { DesktopScreenView } from './desktop/DesktopScreenView';
import { SplitWorkspaceView } from './SplitWorkspaceView';
import { MetricsLogsView } from './telemetry/MetricsLogsView';
import { ProcessListView } from './telemetry/ProcessListView';
import { terminalRegistry } from './terminal/terminalRegistry';
import { Ellipsis, Maximize2, Minimize2 } from 'lucide-react';
import { useText, stateLabels } from '../i18n';
import { Panel } from './Panel';
import { ResourceBar } from './telemetry/ResourceBar';
import { activityLabels } from './SessionCommandBar';
import { jumpToTile } from './HeaderBar';

const views = {
  terminal: 'Terminal', desktop: 'Desktop', split: 'Split', exec: 'Exec', logs: 'Logs', processes: 'Processes',
} as const;

export function VmTilePane({ tile }: { tile: WorkspaceTile; index: number }) {
  const s = useAppStore();
  const t = useText();
  const { isVaultUnlocked, setTileDesktopViewOnly, setTileSessionName } = s;
  const [menu, setMenu] = React.useState(false);
  const tileRef = React.useRef<HTMLDivElement>(null);
  const { tileId, machineId, profileId, terminalSessionName: session, activeTab } = tile;
  const machine = s.machines.find(m => m.id === machineId && m.profileId === profileId);
  const sameName = s.machines.some(m => m.name === machine?.name && (m.profileId !== profileId || m.id !== machineId));
  const title = machine ? (sameName ? machine.profileLabel + ' / ' : '') + machine.name : machineId;
  const activity = s.sessionActivities[tileId];
  const state = activity?.status ?? 'disconnected';
  const shell = activeTab === 'terminal' || activeTab === 'split';
  const zoom = s.gridMode === '1x1';
  const mirror = s.isKeystrokeMirroring && s.syncedTileIds.includes(tileId);
  const unlocked = isVaultUnlocked || profileId.startsWith('demo-');
  const changeSession = (value: string) => {
    if (value === '+') s.addNextSessionTile(machineId, profileId);
    else setTileSessionName(tileId, value);
    const id = useAppStore.getState().focusedTileId;
    if (id && id !== tileId) jumpToTile(id);
  };

  return <div className={'vm-tile ' + (s.focusedTileId === tileId ? 'focused' : '')} ref={tileRef}
    data-tile-id={tileId} onMouseDown={() => s.setFocusedTileId(tileId)}
    onFocusCapture={() => { if (s.focusedTileId !== tileId) s.setFocusedTileId(tileId); }}>
    <div className="tile-head">
      <i className={'signal ' + machine?.state} role="img" aria-label={machine ? t(stateLabels[machine.state]) : t('Server unavailable')} />
      <div className="identity">
        <strong className="host truncate" title={title}>{title}</strong>
        {shell && <span className={'activity ' + state}>{t(activityLabels[state])}</span>}
        {mirror && <span className="text-amber-300 text-xs">{t('Mirror')}</span>}
      </div>
      <select className="session" aria-label={t('Session')} value={session} onChange={e => changeSession(e.target.value)}>
        {['main', 'agent', 'aux'].map(name => <option key={name}>{name}</option>)}
        <option value="+" disabled={s.tiles.filter(v => v.profileId === profileId && v.machineId === machineId).length >= 3}>+ {t('New session')}</option>
      </select>
      <div className="flex-1" />
      <select aria-label={t('View')} className="view" value={activeTab} onChange={e => s.setTileTab(tileId, e.target.value as WorkspacePanelType)}>
        {Object.entries(views).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}
      </select>
      <button className="ic" title={zoom ? t('Restore layout') : t('Focus')} onClick={() => {
        s.setFocusedTileId(tileId);
        s.setGridMode(zoom ? s.previousGridMode : '1x1');
      }}>{zoom ? <Minimize2 /> : <Maximize2 />}</button>
      <button className="ic" title={t('Tile menu')} onClick={() => setMenu(true)}><Ellipsis /></button>
    </div>
    {menu && <Panel title={title + ' · ' + session} close={() => setMenu(false)}>
      <p className="break-words text-slate-300">{machine?.profileLabel} · {machineId}</p>
      {shell && <>
        <button className="ctl w-full" onClick={() => { terminalRegistry.reconnectTile(tileId); setMenu(false); }}>{t('Reconnect')}</button>
        <button className="ctl w-full" onClick={() => { terminalRegistry.clearTile(tileId); setMenu(false); }}>{t('Clear screen')}</button>
      </>}
      <button className="ctl w-full" onClick={() => s.removeTile(tileId)}>{t('Close tile')}</button>
    </Panel>}
      {/* 2. 타일 뷰포트 영역 */}
      <div className="flex-1 min-h-0 min-w-0 w-full overflow-hidden relative">
        {!isVaultUnlocked && !tile.profileId.startsWith('demo-') ? (
          <div className="p-4 text-zinc-400">{t('Unlock the vault to access this session.')}</div>
        ) : <>
        {tile.activeTab === 'terminal' && (
          <TerminalView
            tileId={tile.tileId}
            machineId={tile.machineId}
            profileId={tile.profileId}
            sessionName={tile.terminalSessionName}
            onSessionChange={(s) => setTileSessionName(tile.tileId, s)}
          />
        )}

        {tile.activeTab === 'desktop' && (
          <DesktopScreenView
            tileId={tile.tileId}
            machineId={tile.machineId}
            profileId={tile.profileId}
            viewOnly={tile.desktopViewOnly}
            onViewOnlyChange={(vo) => setTileDesktopViewOnly(tile.tileId, vo)}
          />
        )}

        {tile.activeTab === 'split' && (
          <SplitWorkspaceView tileId={tile.tileId} machineId={tile.machineId} profileId={tile.profileId}
            sessionName={tile.terminalSessionName} viewOnly={tile.desktopViewOnly}
            onSessionChange={(session) => setTileSessionName(tile.tileId, session)}
            onViewOnlyChange={(viewOnly) => setTileDesktopViewOnly(tile.tileId, viewOnly)} />
        )}

        {tile.activeTab === 'exec' && (
          <ExecRunnerView
            machineId={tile.machineId}
            profileId={tile.profileId}
          />
        )}

        {tile.activeTab === 'logs' && (
          <MetricsLogsView tile={tileRef} enabled={machine?.state === 'running'}
            machineId={tile.machineId}
            profileId={tile.profileId}
          />
        )}

        {tile.activeTab === 'processes' && (
          <ProcessListView
            machineId={tile.machineId}
            profileId={tile.profileId}
          />
        )}
        </>}
      </div>
    {shell && activity?.status === 'prompt' && <div role="status" className="reply">
      <span className="truncate flex-1">{activity.isSensitive ? t('Sensitive input') : activity.summary || t('Input required')}</span>
      {!activity.isSensitive && [['Y', 'y\r'], ['N', 'n\r'], ['1', '1\r'], ['Enter', '\r']].map(([label, payload]) =>
        <button key={label} className="ctl" onClick={() => terminalRegistry.sendToTile(tileId, payload)}>{label}</button>)}
    </div>}
    {unlocked && <ResourceBar machine={machine} tile={tileRef} />}
  </div>;
}
