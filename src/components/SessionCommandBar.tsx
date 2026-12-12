import { useLayoutEffect, useRef, useState } from 'react';
import { useText } from '../i18n';
import { promptSelectionChanged, promptTileIds, useAppStore } from '../store/useAppStore';
import { cryptoVault } from '../services/cryptoVault';
import { terminalRegistry } from './terminal/terminalRegistry';

const replies = [['Y', 'y\r'], ['N', 'n\r'], ['1', '1\r'], ['2', '2\r'], ['Enter', '\r'], ['ESC', '\x1b'], ['Ctrl+C', '\x03']];

export function SessionCommandBar({ onClose }: { onClose?: () => void }) {
  const s = useAppStore();
  const t = useText();
  const [command, setCommand] = useState('');
  const [result, setResult] = useState('');
  const generation = useRef(0);
  const edit = useRef(0);
  const [sending, setSending] = useState(false);
  const terminals = s.tiles.filter(tile => tile.activeTab === 'terminal' || tile.activeTab === 'split');
  const prompts = promptTileIds(s);
  const selected = terminals.filter(tile => s.syncedTileIds.includes(tile.tileId));
  const ids = selected.map(tile => tile.tileId);
  const sensitive = ids.some(id => s.sessionActivities[id]?.isSensitive);
  const blocked = !ids.length || sensitive || sending;

  useLayoutEffect(() => {
    const unsubscribe = cryptoVault.subscribe(() => {
      if (!cryptoVault.isUnlocked()) {
        generation.current++;
        setSending(false);
        setCommand('');
        setResult('');
        onClose?.();
      }
    });
    return () => {
      generation.current++;
      unsubscribe();
      const store = useAppStore.getState();
      if (!store.isKeystrokeMirroring) store.clearSyncedTiles();
    };
  }, [onClose]);

  function choose(next: string[], fromPrompts = false) {
    generation.current++;
    setSending(false);
    s.setKeystrokeMirroring(false);
    s.setSyncedTiles(next, fromPrompts);
    setResult('');
  }

  async function send(payload: string, clear = false) {
    const current = useAppStore.getState();
    if (blocked || current.syncedTileIds !== s.syncedTileIds || promptSelectionChanged(current) ||
        ids.some(id => current.sessionActivities[id]?.isSensitive)) return;

    const request = ++generation.current;
    const revision = edit.current;
    setSending(true);
    setResult('');
    const accepted = await Promise.all(ids.map(id => terminalRegistry.sendToTile(id, payload)));
    if (request !== generation.current) return;
    setSending(false);

    const missed = selected.filter((_, index) => !accepted[index]).map(tile => {
      const m = s.machines.find(m => m.id === tile.machineId && m.profileId === tile.profileId);
      return [m?.profileLabel ?? tile.profileId, m?.name ?? tile.machineId, tile.terminalSessionName].join('/');
    });
    const sent = ids.length - missed.length;
    setResult(sent === 0 ? '0/' + ids.length + t(' PTY READY (INPUT KEPT)') :
      t('Sent') + ' ' + sent + '/' + ids.length + (missed.length ? ' · ' + t('Failed') + ' ' + missed.join(', ') : ''));
    if (clear && sent && revision === edit.current) setCommand('');
  }

  const submit = () => { if (command.trim()) send(command + '\r', true); };
  return <section className="space-y-4">
    <div className="flex gap-2">
      <button className="ctl flex-1" aria-pressed="true">{t('Open shells')}</button>
      <button className="ctl flex-1" onClick={() => { choose([]); onClose?.(); s.openBroadcastModal(); }}>{t('Server batch')}</button>
    </div>
    <p className="text-slate-400">{t('Only connected terminals receive input. Changing targets stops mirroring.')}</p>
    <div className="flex flex-wrap gap-2">
      <button className="ctl" disabled={!terminals.length} onClick={() => choose(terminals.map(tile => tile.tileId))}>{t('All')} ({terminals.length})</button>
      <button className="ctl" disabled={!prompts.length} onClick={() => choose(prompts, true)}>{t('Input required')} ({prompts.length})</button>
      <button className="ctl" disabled={!ids.length} onClick={() => choose([])}>{t('Deselect')}</button>
    </div>
    <div className="max-h-48 overflow-auto">
      {terminals.map(tile => {
        const id = tile.tileId;
        const m = s.machines.find(m => m.id === tile.machineId && m.profileId === tile.profileId);
        return <label key={id} className="flex items-center gap-2 py-2 cursor-pointer break-all">
          <input type="checkbox" checked={ids.includes(id)} onChange={e => choose(e.target.checked ? [...ids, id] : ids.filter(other => other !== id))} />
          {m?.profileLabel ?? tile.profileId} / {m?.name ?? tile.machineId} · {tile.terminalSessionName}
          <span className="ml-auto shrink-0 text-xs text-slate-300">{t(activityLabels[s.sessionActivities[id]?.status ?? 'disconnected'])}</span>
        </label>;
      })}
    </div>
    <div className="flex items-center gap-2">
      <span className="flex-1">{t('Selected')} {ids.length}</span>
      <button className="ctl" aria-pressed={s.isKeystrokeMirroring} disabled={ids.length < 2 && !s.isKeystrokeMirroring}
        onClick={() => s.setKeystrokeMirroring(!s.isKeystrokeMirroring)}>{s.isKeystrokeMirroring ? t('Stop mirroring') : t('Mirror keystrokes')}</button>
    </div>
    {sensitive && <p className="text-amber-300">{t('Sensitive prompt. Use the individual shell. Shared input and mirroring are paused.')}</p>}
    <div className="flex gap-2">
      <input className="entry flex-1" disabled={sensitive} value={command} onChange={e => { edit.current++; setCommand(e.target.value); }}
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit(); }}
        placeholder={t('LIVE PTY COMMAND (ENTER TO SEND TO TARGETS)...')} />
      <button className="ctl accent" disabled={blocked || !command.trim()} onClick={submit}>{t('SEND')}</button>
    </div>
    <details open={prompts.length > 0}>
      <summary className="cursor-pointer">{t('Quick replies')}</summary>
      <div className="flex flex-wrap gap-1 mt-2">{replies.map(([label, payload]) =>
        <button className="ctl" key={label} disabled={blocked} onClick={() => send(payload)}>{label}</button>)}</div>
    </details>
    {result && <p role="status" className="break-words">{result}</p>}
    <hr />
    <div className="flex flex-wrap gap-2">
      <button className="ctl" disabled={!terminals.length} onClick={() => terminalRegistry.reconnectAll()}>{t('Reconnect all')}</button>
      <button className="ctl" disabled={!terminals.length} onClick={() => terminalRegistry.clearAll()}>{t('Clear all screens')}</button>
    </div>
  </section>;
}

export const activityLabels = {
  running: 'Executing', prompt: 'Input required', idle: 'Idle', disconnected: 'Disconnected',
} as const;
