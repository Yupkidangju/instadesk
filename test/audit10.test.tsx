import { terminalRegistry } from '../src/components/terminal/terminalRegistry';
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { cryptoVault } from '../src/services/cryptoVault';
import { instaboxClient } from '../src/services/instaboxClient';
import { TerminalView } from '../src/components/terminal/TerminalView';
import { useAppStore } from '../src/store/useAppStore';
import type { DesktopBridge } from '../src/types/desktopBridge';

import { SessionCommandBar } from '../src/components/SessionCommandBar';
import { ResourceBar } from '../src/components/telemetry/ResourceBar';
import { useMachineMetrics } from '../src/components/telemetry/useMachineMetrics';
import { TerminalGateway } from '../electron/terminalGateway';

vi.mock('@xterm/xterm', () => ({ Terminal: class {
  cols = 80;
  rows = 24;
  loadAddon() {}
  open() {}
  writeln() {}
  write() {}
  clear() {}
  dispose() {}
  onData() {}
  onResize() {}
} }));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} } }));
vi.mock('@xterm/addon-web-links', () => ({ WebLinksAddon: class {} }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  useAppStore.getState().clearAllTiles();
  cryptoVault.resetVault();
  delete window.instadeskDesktop;
});

it('reports refusal from the main gateway and keeps the input', async () => {
  await cryptoVault.initializeVault('audit-fixture-only');
  const profileId = await cryptoVault.addProfile('Fixture', 'ibk_test');
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  let emit!: Parameters<DesktopBridge['onTerminalEvent']>[0];
  const gateway = new TerminalGateway(() => {});
  const send = vi.fn(async (id: string, data: string) => gateway.send(id, data));
  window.instadeskDesktop = {
    isDesktop: true,
    openTerminal: vi.fn().mockResolvedValue(undefined),
    closeTerminal: vi.fn(),
    closeAll: vi.fn(),
    closeProfile: vi.fn(),
    sendTerminal: send,
    resizeTerminal: vi.fn().mockResolvedValue(undefined),
    onTerminalEvent(cb) { emit = cb; return () => {}; },
    openDesktopView: vi.fn(),
    updateDesktopView: vi.fn(),
    closeDesktopView: vi.fn(),
    onDesktopEvent: vi.fn(),
  };
  vi.spyOn(instaboxClient, 'getTerminalWebSocketUrl').mockResolvedValue({ url: 'wss://example.invalid', protocols: [] });
  useAppStore.getState().addTile('m_1', profileId);
  const { tileId } = useAppStore.getState().tiles[0];
  render(<>
    <TerminalView tileId={tileId} machineId="m_1" profileId={profileId} sessionName="main" />
    <SessionCommandBar />
  </>);
  await waitFor(() => expect(emit).toBeTypeOf('function'));
  act(() => emit({ id: tileId, type: 'ready' }));
  fireEvent.click(screen.getByText('All (1)'));
  const input = screen.getByPlaceholderText(/LIVE PTY COMMAND/) as HTMLInputElement;
  fireEvent.change(input, { target: { value: 'echo audit' } });
  await act(async () => fireEvent.click(screen.getByText('SEND')));
  expect(send).toHaveBeenCalledOnce();
  await expect(send.mock.results[0].value).rejects.toThrow('Terminal session is not ready');
  expect(screen.getByRole('status').textContent).toContain('0/1');
  expect(input.value).toBe('echo audit');
});

function twoShells() {
  const store = useAppStore.getState();
  store.addTile('vm-a', 'demo-default');
  store.addTile('vm-b', 'demo-default');
  return useAppStore.getState().tiles.map(tile => tile.tileId);
}

function controller(tileId: string, sendInput: () => boolean | Promise<boolean>) {
  return terminalRegistry.register({ tileId, sendInput, clear: vi.fn(), focus: vi.fn(), reconnect: vi.fn() });
}

it.each(['end', 'replace', 'partial', 'add'])('invalidates a prompt selection on %s but preserves manual targets', async change => {
  const [a, b] = twoShells();
  const send = vi.fn(() => true);
  const release = [controller(a, send), controller(b, send)];
  const store = useAppStore.getState();
  const prompt = { status: 'prompt', updatedAt: 1 } as const;
  const idle = { status: 'idle', updatedAt: 2 } as const;
  store.setSessionActivity(a, prompt);
  if (change === 'partial') store.setSessionActivity(b, prompt);
  render(<SessionCommandBar />);
  fireEvent.click(screen.getByText(/^Input required \(/));
  if (change === 'partial') fireEvent.click(screen.getByText('Mirror keystrokes'));
  act(() => {
    if (change !== 'add') store.setSessionActivity(a, idle);
    if (change === 'replace' || change === 'add') store.setSessionActivity(b, prompt);
  });
  expect(screen.getByText('Selected 0')).toBeDefined();
  expect(useAppStore.getState().isKeystrokeMirroring).toBe(false);
  fireEvent.click(screen.getByText('Y'));
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('checkbox')[0]);
  act(() => store.setSessionActivity(a, { status: 'running', updatedAt: 3 }));
  await act(async () => fireEvent.click(screen.getByText('Y')));
  expect(send).toHaveBeenCalledOnce();
  release.forEach(remove => remove());
});

it.each(['edit', 'close', 'lock', 'reselect'])('handles partial refusal after %s during IPC', async change => {
  const [a, b] = twoShells();
  let finish!: (result: boolean) => void;
  const pending = new Promise<boolean>(resolve => { finish = resolve; });
  const accepted = vi.fn(() => pending);
  const release = [controller(a, accepted), controller(b, async () => { throw new Error('refused'); })];
  const view = render(<SessionCommandBar />);
  fireEvent.click(screen.getByText('All (2)'));
  const input = screen.getByPlaceholderText(/LIVE PTY COMMAND/) as HTMLInputElement;
  fireEvent.change(input, { target: { value: 'echo audit' } });
  fireEvent.click(screen.getByText('SEND'));
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(accepted).toHaveBeenCalledOnce();
  expect(screen.queryByRole('status')).toBeNull();
  if (change === 'edit') fireEvent.change(input, { target: { value: 'new input' } });
  if (change === 'close') { view.unmount(); render(<SessionCommandBar />); }
  if (change === 'lock') act(() => cryptoVault.lock());
  if (change === 'reselect') fireEvent.click(screen.getByText('Deselect'));
  await act(async () => finish(true));
  if (change === 'edit') {
    expect(screen.getByRole('status').textContent).toContain('Sent 1/2 · Failed demo-default/vm-b/main');
    expect(input.value).toBe('new input');
  } else {
    expect(screen.queryByRole('status')).toBeNull();
    if (change === 'lock') expect(input.value).toBe('');
  }
  release.forEach(remove => remove());
});

const sample = () => ({ timestamp: new Date().toISOString(), cpuUsedPct: 44, memUsedBytes: 1, memTotalBytes: 2 });

it('ages visible samples during a stalled refresh and clears the delay on recovery', async () => {
  const [machine] = await instaboxClient.listMachines('demo-default');
  vi.useFakeTimers();
  let finish!: (data: { metrics: ReturnType<typeof sample>[] }) => void;
  const data = vi.spyOn(instaboxClient, 'getMetrics').mockResolvedValueOnce({ metrics: [sample()] })
    .mockImplementation(() => new Promise(resolve => { finish = resolve; }));
  render(<ResourceBar machine={machine} tile={{ current: null }} />);
  await act(async () => { await vi.advanceTimersByTimeAsync(89000); });
  expect(screen.queryByText(/Delayed/)).toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(screen.getByText(/Delayed/)).toBeDefined();
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(screen.getByText(/Delayed/)).toBeDefined();
  expect(data).toHaveBeenCalledTimes(2);
  await act(async () => finish({ metrics: [sample()] }));
  expect(screen.queryByText(/Delayed/)).toBeNull();
  expect(screen.getByText('44%')).toBeDefined();
});

it('replays an empty batch immediately when a subscriber returns without another request', async () => {
  vi.useFakeTimers();
  const visibility: ((visible: boolean) => void)[] = [];
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
      visibility.push(isIntersecting => cb([{ isIntersecting }]));
    }
    observe() {}
    disconnect() {}
  });
  const data = vi.spyOn(instaboxClient, 'getMetrics').mockResolvedValueOnce({ metrics: [sample()] })
    .mockResolvedValue({ metrics: [] });
  function Tile() {
    const m = useMachineMetrics('p', 'v', true, React.useRef(document.body));
    return <span>{m.samples.length ? 'old' : 'empty'}</span>;
  }
  const view = render(<><Tile /><Tile /></>);
  await act(async () => { visibility[0](true); visibility[1](true); await vi.advanceTimersByTimeAsync(0); });
  expect(view.container.textContent).toBe('oldold');
  await act(async () => { visibility[1](false); await vi.advanceTimersByTimeAsync(30000); });
  expect(view.container.textContent).toBe('emptyold');
  act(() => visibility[1](true));
  expect(view.container.textContent).toBe('emptyempty');
  expect(data).toHaveBeenCalledTimes(2);
});
