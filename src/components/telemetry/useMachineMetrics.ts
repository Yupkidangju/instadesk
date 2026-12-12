import { useEffect, useState, type RefObject } from 'react';
import { instaboxClient } from '../../services/instaboxClient';
import type { MachineMetricSample } from '../../types/instabox';

const interval = 30_000;
export const staleAfter = 90_000;
type Snapshot = { samples: MachineMetricSample[]; error: string | null; loading: boolean; now: number };
const empty: Snapshot = { samples: [], error: null, loading: false, now: 0 };
type Listener = (snapshot: Snapshot) => void;

// 한 머신의 세션들은 타이머와 진행 중인 요청까지 공유한다.
function createFeed(profile: string, machine: string) {
  const listeners = new Map<Listener, boolean>();
  let state = empty;
  let lastAttempt = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  function emit(next: Snapshot) {
    state = next;
    listeners.forEach((visible, listener) => { if (visible) listener(state); });
  }
  const active = () => !document.hidden && Array.from(listeners.values()).some(Boolean);
  async function refresh() {
    if (state.loading || !active()) return;
    lastAttempt = Date.now();
    emit({ ...state, loading: true, now: lastAttempt });
    try {
      const data = await instaboxClient.getMetrics(profile, machine);
      if (!listeners.size) return;
      const now = Date.now();
      const samples = data.metrics.filter(sample => sample && typeof sample.timestamp === 'string'
        && Date.parse(sample.timestamp) <= now + interval)
        .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)).slice(-60);
      emit({ samples, error: null, loading: false, now });
    } catch (error) {
      if (listeners.size) emit({ ...state, error: error instanceof Error ? error.message : 'Metrics unavailable', loading: false, now: Date.now() });
    }
  }
  function tick() {
    if (!active()) {
      clearInterval(timer);
      timer = undefined;
      return;
    }
    if (!timer) timer = setInterval(tick, 1000);
    const now = Date.now();
    if (!state.loading && (state === empty || now - lastAttempt >= interval)) void refresh();
    else if (state.samples.length) emit({ ...state, now });
  }
  document.addEventListener('visibilitychange', tick);
  return {
    refresh,
    listen(listener: Listener, visible: boolean) {
      listeners.set(listener, visible);
      if (visible) listener(state);
      tick();
    },
    remove(listener: Listener) {
      listeners.delete(listener);
      if (listeners.size) { tick(); return false; }
      document.removeEventListener('visibilitychange', tick);
      clearInterval(timer);
      state = empty;
      return true;
    },
  };
}
const feeds = new Map<string, ReturnType<typeof createFeed>>();

export function useMachineMetrics(profileId: string, machineId: string, enabled = true, tile?: RefObject<HTMLElement>) {
  const key = JSON.stringify([profileId, machineId]);
  const [current, setCurrent] = useState<{ key: string; data: Snapshot }>();
  useEffect(() => {
    setCurrent(undefined);
    if (!enabled) return;
    const feed = feeds.get(key) ?? createFeed(profileId, machineId);
    feeds.set(key, feed);
    const receive: Listener = data => setCurrent({ key, data });
    const element = tile?.current;
    let observer: IntersectionObserver | undefined;
    let disposed = false;
    if (element && typeof IntersectionObserver !== 'undefined') {
      feed.listen(receive, false);
      observer = new IntersectionObserver(([entry]) => { if (!disposed) feed.listen(receive, entry.isIntersecting); });
      observer.observe(element);
    } else feed.listen(receive, true);
    return () => {
      disposed = true;
      observer?.disconnect();
      if (feed.remove(receive)) feeds.delete(key);
    };
  }, [key, machineId, profileId, enabled, tile]);
  const snapshot = enabled && current?.key === key ? current.data : empty;
  return { ...snapshot, refresh: () => { if (enabled) void feeds.get(key)?.refresh(); } };
}

export type Metrics = ReturnType<typeof useMachineMetrics>;
export const valid = (n?: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
export function rate(n?: number) {
  if (!valid(n)) return '—';
  if (n < 1024) return Math.round(n) + ' B/s';
  return n < 1048576 ? +(n / 1024).toFixed(1) + ' KiB/s' : +(n / 1048576).toFixed(1) + ' MiB/s';
}
export function memory(sample: MachineMetricSample) {
  const { memTotalBytes: total, memUsedBytes: used } = sample;
  return valid(total) && total > 0 && valid(used) ? Math.round(used / total * 100) : null;
}
export function capacity(sample: MachineMetricSample) {
  return memory(sample) === null ? '—' :
    (sample.memUsedBytes / 2 ** 30).toFixed(1) + ' / ' + +(sample.memTotalBytes / 2 ** 30).toFixed(1) + ' GiB';
}
