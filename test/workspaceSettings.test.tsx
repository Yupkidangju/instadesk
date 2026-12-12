import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeaderBar } from '../src/components/HeaderBar';
import { ResourceBar } from '../src/components/telemetry/ResourceBar';
import { memory, rate } from '../src/components/telemetry/useMachineMetrics';
import { initialLanguage, useLanguage } from '../src/i18n';
import { instaboxClient } from '../src/services/instaboxClient';
import type { InstaboxMachine, MachineMetricsResponse } from '../src/types/instabox';

const sample = (cpu: number, age = 0) => ({
  timestamp: new Date(Date.now() - age).toISOString(), cpuUsedPct: cpu,
  memUsedBytes: 3 * 2 ** 30, memTotalBytes: 8 * 2 ** 30, netRxBytesSec: 0,
});
const stub = { current: null };
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  localStorage.removeItem('instadesk.language');
  useLanguage.setState({ language: 'en', saved: true });
});

describe('Workspace preferences and per-server metrics', () => {
  it('chooses a valid locale and keeps switching if storage fails', () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ko-KR');
    localStorage.setItem('instadesk.language', 'none');
    expect(initialLanguage()).toBe('ko');
    localStorage.setItem('instadesk.language', 'en');
    expect(initialLanguage()).toBe('en');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('storage'); });
    render(<HeaderBar sidebarOpen={false} onToggleSidebar={vi.fn()} />);
    fireEvent.click(screen.getByTitle('Settings'));
    fireEvent.click(screen.getByText('한국어'));
    expect(screen.getByRole('alert').textContent).toContain('현재 창');
    expect(screen.getByText('언어')).toBeDefined();
    expect(initialLanguage()).toBe('en');
  });

  it('shares a feed across three sessions, isolates profiles and stops after unmount', async () => {
    const [machine] = await instaboxClient.listMachines('demo-default');
    vi.useFakeTimers();
    const get = vi.spyOn(instaboxClient, 'getMetrics').mockImplementation(async profile => ({
      metrics: [sample(profile === 'a' ? 20 : 70), sample(99, 30000)],
    }));
    const bar = (profileId: string) => <ResourceBar machine={{ ...machine, profileId }} tile={stub} />;
    render(<>{bar('a')}{bar('a')}{bar('a')}{bar('b')}</>);
    await act(async () => { await vi.advanceTimersByTimeAsync(0); });
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.getAllByText('20%')).toHaveLength(3);
    expect(screen.getAllByText('70%')).toHaveLength(1);
    expect(screen.getAllByText('0 B/s')).toHaveLength(4);
    expect(screen.getAllByText('—')).toHaveLength(4);
    await act(async () => { await vi.advanceTimersByTimeAsync(30000); });
    expect(get).toHaveBeenCalledTimes(4);
    cleanup();
    await vi.advanceTimersByTimeAsync(60000);
    expect(get).toHaveBeenCalledTimes(4);
  });

  it('ignores late samples after server changes, treats old values and errors separately', async () => {
    const [machine] = await instaboxClient.listMachines('demo-default');
    vi.useFakeTimers();
    let finish!: (data: MachineMetricsResponse) => void;
    const get = vi.spyOn(instaboxClient, 'getMetrics')
      .mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
      .mockResolvedValueOnce({ metrics: [sample(48, 91000)] })
      .mockRejectedValueOnce(new Error('offline'));
    const bar = (m: InstaboxMachine) => <ResourceBar machine={m} tile={stub} />;
    const view = render(bar(machine));
    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(get).toHaveBeenCalledTimes(1);
    view.rerender(bar({ ...machine, id: 'another' }));
    await act(async () => { finish({ metrics: [sample(88)] }); });
    expect(screen.queryByText('88%')).toBeNull();
    expect(screen.getByText(/Delayed/)).toBeDefined();
    await act(async () => { await vi.advanceTimersByTimeAsync(30000); });
    expect(screen.getByText(/Metrics failed/)).toBeDefined();
    expect(screen.getByText('48%')).toBeDefined();
    view.rerender(bar({ ...machine, state: 'stopped' }));
    expect(screen.queryByText('48%')).toBeNull();
    expect(screen.getByText('Stopped')).toBeDefined();
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('avoids fake zeroes and invalid units', () => {
    expect(memory(sample(0))).toBe(38);
    expect(memory({ ...sample(0), memTotalBytes: 0 })).toBeNull();
    expect(rate(-1)).toBe('—');
    expect(rate(NaN)).toBe('—');
    expect(rate(1536)).toBe('1.5 KiB/s');
  });
});
