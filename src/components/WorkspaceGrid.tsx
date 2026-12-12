// src/components/WorkspaceGrid.tsx
import React from 'react';
import { useAppStore } from '../store/useAppStore';
import { VmTilePane } from './VmTilePane';
import { useText } from '../i18n';
import { LayoutGrid, Plus } from 'lucide-react';
import { jumpToTile } from './HeaderBar';

export const WorkspaceGrid: React.FC = () => {
  const s = useAppStore();
  const t = useText();
  const { tiles, machines, gridMode, focusedTileId } = s;
  if (!tiles.length) return <div className="flex-1 overflow-auto min-w-0 p-6 flex">
    <section className="m-auto text-center max-w-lg space-y-5">
      <LayoutGrid className="w-10 h-10 text-teal-300 mx-auto" />
      <h2 className="text-2xl font-semibold">{machines.length ? t('Open a session') : t('Connect a server')}</h2>
      <p className="text-slate-400 text-sm">{machines.length ? t('Select a running server to open a terminal.') :
        t('Connect with an InstaBox API key or explore the offline demo.')}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {!machines.length && <button className="ctl accent" onClick={s.openApiKeyModal}><Plus />{t('Connect API key')}</button>}
        {!s.isDemoMode && !machines.length && <button className="ctl" onClick={s.enableDemoMode}>{t('Try demo')}</button>}
        {machines.filter(m => m.state === 'running').slice(0, 6).map(m =>
          <button key={m.profileId + ':' + m.id} className="ctl break-all" onClick={() => s.addTile(m.id, m.profileId)}>{m.profileId.startsWith('demo-') ? t('Demo') : m.profileLabel} / {m.name}</button>)}
      </div>
      {s.presets.length > 0 && <div className="flex justify-center gap-2 flex-wrap">{s.presets.map(p =>
        <button className="ctl" key={p.id} onClick={() => s.applyPreset(p.id)}>{p.name}</button>)}</div>}
    </section>
  </div>;

  const focusedTile = tiles.find((tile) => tile.tileId === focusedTileId) ?? tiles[0];
  const displayTiles = gridMode === '1x1' ? [focusedTile] : tiles;

  const machineTileCounts = tiles.reduce<Record<string, number>>((acc, tile) => {
    const key = `${tile.profileId}:${tile.machineId}`;
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-transparent">
      <main data-workspace-scroll className="flex-1 min-w-0 min-h-0 w-full bg-transparent p-2 lg:p-3 overflow-y-auto flex flex-col">
        {gridMode === '1x1' && tiles.length > 1 && (
          <nav aria-label={t('Focused workspace')} className="flex gap-1 mb-2 overflow-x-auto">
            {tiles.map((tile) => {
              const machine = machines.find(m => m.id === tile.machineId && m.profileId === tile.profileId);
              const name = machine?.name ?? tile.machineId;
              const machineName = machines.some(m => m.name === name && m.profileId !== tile.profileId)
                ? (machine?.profileLabel ?? tile.profileId) + ' / ' + name : name;
              const hasMultiple = (machineTileCounts[`${tile.profileId}:${tile.machineId}`] ?? 0) > 1;
              return (
                <button
                  key={tile.tileId}
                  type="button"
                  onClick={() => jumpToTile(tile.tileId)}
                  className="ctl shrink-0" aria-pressed={focusedTile.tileId === tile.tileId}
                >
                  {hasMultiple ? `${machineName}:${tile.terminalSessionName}` : machineName}
                </button>
              );
            })}
          </nav>
        )}
        <div className={`grid grid-cols-1 min-h-0 ${displayTiles.length > 1 ? 'xl:grid-cols-2' : ''} gap-3 flex-1 w-full ${displayTiles.length === 1 ? 'grid-rows-1' : 'auto-rows-[minmax(308px,1fr)]'}`}>
          {displayTiles.map((tile) => (
            <VmTilePane key={tile.tileId} tile={tile} index={tiles.indexOf(tile)} />
          ))}
        </div>
      </main>
    </div>
  );
};
