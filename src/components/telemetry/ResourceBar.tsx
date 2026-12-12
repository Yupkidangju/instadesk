import { useState, type RefObject } from 'react';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import { stateLabels, useText } from '../../i18n';
import type { InstaboxMachine, MachineMetricSample } from '../../types/instabox';
import { Panel } from '../Panel';
import { capacity, memory, rate, staleAfter, useMachineMetrics, valid } from './useMachineMetrics';

function Trend({ samples }: { samples: MachineMetricSample[] }) {
  const data = samples.slice(-12);
  if (data.length < 2) return null;
  return <svg aria-hidden="true" className="trend" viewBox="0 0 110 100" preserveAspectRatio="none">
    {data.slice(1).map((sample, i) => {
      const a = data[i].cpuUsedPct;
      const b = sample.cpuUsedPct;
      const step = 110 / (data.length - 1);
      if (!valid(a) || !valid(b)) return null;
      return <line key={i} x1={i * step} x2={(i + 1) * step} y1={100 - Math.min(a, 100)} y2={100 - Math.min(b, 100)}
        stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" vectorEffect="non-scaling-stroke" />;
    })}
  </svg>;
}

export function ResourceBar({ machine, tile }: { machine?: InstaboxMachine; tile: RefObject<HTMLElement> }) {
  const t = useText();
  const [open, setOpen] = useState(false);
  const feed = useMachineMetrics(machine?.profileId ?? '', machine?.id ?? '', machine?.state === 'running', tile);
  const sample = feed.samples.at(-1);
  const age = sample ? Math.max(0, feed.now - Date.parse(sample.timestamp)) : 0;
  const stale = age >= staleAfter;
  const cpu = valid(sample?.cpuUsedPct) ? Math.round(sample.cpuUsedPct) + '%' : '—';
  const ram = sample && memory(sample);
  const elapsed = age < 60000 ? Math.floor(age / 1000) + t('s ago') : Math.floor(age / 60000) + t('m ago');
  const reason = !machine ? t('Server unavailable') :
    machine.state !== 'running' ? t(stateLabels[machine.state]) :
    feed.error ? t('Metrics failed') : !sample ? t('Waiting for metrics') : stale ? t('Delayed') : '';
  const title = t('Resources') + ' · ' + (machine?.name ?? '—');
  return <>
    <button className={'resource ' + (feed.error || stale ? 'delayed' : '')} title={title} onClick={() => setOpen(true)}>
      <span className="sr-only">{title}</span>
      {sample && <>
        <span>CPU <b>{cpu}</b><Trend samples={feed.samples} /></span>
        <span>RAM <b>{ram == null ? '—' : ram + '%'}</b>
          {ram != null && <i><em style={{ width: Math.min(ram, 100) + '%' }} /></i>}</span>
        {!reason && <>
          <span className="speed"><ArrowDown />{rate(sample.netRxBytesSec)}</span>
          <span className="speed"><ArrowUp />{rate(sample.netTxBytesSec)}</span>
        </>}
      </>}
      <span className="age">{reason} {sample && elapsed}<ChevronRight /></span>
    </button>
    {open && <Panel title={title} close={() => setOpen(false)}>
      <p className="text-slate-300">{machine?.profileLabel} · {reason} {sample && new Date(sample.timestamp).toLocaleString()}</p>
      {feed.error && <p role="alert" className="break-words text-amber-300">{feed.error}</p>}
      {sample && <>
        <div className="chart"><strong>CPU {cpu}</strong><Trend samples={feed.samples} />
          <div className="flex justify-between text-xs text-slate-400">
            <span>{new Date((feed.samples.at(-12) ?? feed.samples[0]).timestamp).toLocaleTimeString()}</span>
            <span>{new Date(sample.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>
        <p>RAM · {capacity(sample)} {ram != null && '(' + ram + '%)'}</p>
        <p>↓ {t('Received')} · {rate(sample.netRxBytesSec)}</p>
        <p>↑ {t('Sent')} · {rate(sample.netTxBytesSec)}</p>
      </>}
      {machine?.state === 'running' && <button className="ctl" onClick={feed.refresh} disabled={feed.loading}>
        {feed.error ? t('Retry') : t('Refresh')} · 30 s
      </button>}
    </Panel>}
  </>;
}
