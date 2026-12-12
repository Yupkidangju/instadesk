import { HeaderBar } from '../src/components/HeaderBar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useAppStore } from '../src/store/useAppStore';
import { cryptoVault } from '../src/services/cryptoVault';
import { instaboxClient } from '../src/services/instaboxClient';
import { WorkspaceGrid } from '../src/components/WorkspaceGrid';
import { terminalHistoryCache } from '../src/components/terminal/terminalHistoryCache';

import type { DesktopBridge } from '../src/types/desktopBridge';
import { TerminalView } from '../src/components/terminal/TerminalView';
import { SessionCommandBar } from '../src/components/SessionCommandBar';

const xtermProbe = vi.hoisted(() => ({
  instances: [] as Array<{
    writes: string[];
    onDataCallback?: (data: string) => void;
    clearCount: number;
    resetCount: number;
  }>,
}));

vi.mock('@xterm/xterm', () => ({
  Terminal: class {
    cols = 80;
    rows = 24;
    buffer = { active: { baseY: 0, viewportY: 0 } };
    writes: string[] = [];
    onDataCallback?: (data: string) => void;
    clearCount = 0;
    resetCount = 0;
    constructor() {
      xtermProbe.instances.push(this);
    }
    loadAddon() {}
    open() {}
    focus() {}
    writeln(value: string) {
      this.writes.push(`${value}\n`);
    }
    write(value: string, cb?: () => void) {
      this.writes.push(value);
      cb?.();
    }
    clear() {
      this.clearCount += 1;
      this.writes = [];
    }
    reset() {
      this.resetCount += 1;
      this.writes = [];
    }
    dispose() {}
    onData(cb: (data: string) => void) {
      this.onDataCallback = cb;
    }
    onResize() {}
    scrollLines() {}
  },
}));
vi.mock('@xterm/addon-fit', () => ({ FitAddon: class { fit() {} } }));
vi.mock('@xterm/addon-web-links', () => ({ WebLinksAddon: class {} }));
vi.mock('@xterm/addon-serialize', () => ({
  SerializeAddon: class {
    serialize() {
      return 'cached-banner-line\n';
    }
  },
}));

describe('live demo TerminalView + SessionCommandBar integration (IMP-F012, DBG-F018, SEC-F011)', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    xtermProbe.instances.length = 0;
    terminalHistoryCache.clear();
    cryptoVault.resetVault();
    useAppStore.getState().clearAllTiles();
    useAppStore.setState({
      isDemoMode: true,
      machines: await instaboxClient.listMachines('demo-default'),
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    terminalHistoryCache.clear();
    useAppStore.getState().clearAllTiles();
    cryptoVault.resetVault();
  });

  it('executes multi-char commands and Y/ESC quick replies in real demo TerminalView with full traffic-light transitions', async () => {
    const store = useAppStore.getState();
    store.addTile('m_demo_swiss_web_01', 'demo-default', 'terminal', 'main');
    const [tile] = useAppStore.getState().tiles;

    render(<><HeaderBar sidebarOpen={false} onToggleSidebar={vi.fn()} /><WorkspaceGrid /></>);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    expect(useAppStore.getState().sessionActivities[tile.tileId]?.status).toBe('idle');
    expect(screen.getByText('Idle')).toBeDefined();
    fireEvent.click(screen.getByText('Multi-control'));
    fireEvent.click(screen.getByText('All (1)'));

    // 1. LIVE PTY COMMAND 입력으로 'apt' 실행 -> 🟡 PROMPT 전이
    const cmdInput = screen.getByPlaceholderText('LIVE PTY COMMAND (ENTER TO SEND TO TARGETS)...');
    fireEvent.change(cmdInput, { target: { value: 'apt' } });
    await act(async () => fireEvent.click(screen.getByText('SEND')));

    expect(useAppStore.getState().sessionActivities[tile.tileId]?.status).toBe('prompt');
    expect(screen.getByText('Input required (1)')).toBeDefined();
    expect(screen.getByText(/Do you want to continue\? \[Y\/n\]/)).toBeDefined();

    // 2. 빠른 응답 'Y' 클릭 -> 🔴 RUN 전이 -> 350ms 후 🟢 IDLE 복귀
    await act(async () => fireEvent.click(screen.getAllByRole('button', { name: 'Y' })[0]));
    expect(useAppStore.getState().sessionActivities[tile.tileId]?.status).toBe('running');
    expect(screen.getAllByText('Executing')[0]).toBeDefined();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(400);
    });
    expect(useAppStore.getState().sessionActivities[tile.tileId]?.status).toBe('idle');
    expect(screen.getAllByText('Idle')[0]).toBeDefined();

    // 3. 'confirm' 후 ESC 빠른 응답 -> 취소 후 🟢 IDLE 복귀
    fireEvent.change(cmdInput, { target: { value: 'confirm' } });
    await act(async () => fireEvent.click(screen.getByText('SEND')));
    expect(useAppStore.getState().sessionActivities[tile.tileId]?.status).toBe('prompt');

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'ESC' })));
    expect(useAppStore.getState().sessionActivities[tile.tileId]?.status).toBe('idle');
    expect(xtermProbe.instances[0].writes.join('')).toContain('Cancelled.');
  });

  it('blocks keystroke mirroring when a synced terminal is at a sudo password prompt (SEC-F011)', async () => {
    const store = useAppStore.getState();
    store.addTile('m_demo_swiss_web_01', 'demo-default', 'terminal', 'main');
    store.addTile('m_demo_swiss_web_01', 'demo-default', 'terminal', 'agent');
    const [t1, t2] = useAppStore.getState().tiles;
    store.setSyncedTiles([t1.tileId, t2.tileId]);
    store.setKeystrokeMirroring(true);

    render(<WorkspaceGrid />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    const term1 = xtermProbe.instances[0];
    const term2 = xtermProbe.instances[1];
    expect(term1).toBeDefined();
    expect(term2).toBeDefined();

    // t1에서 sudo 입력 -> 미러링이 켜져 있으므로 t2로 미러링되지만 둘 다 sudo 프롬프트(isSensitive) 진입
    // t1을 직접 sudo로 전환시킨 뒤 비밀번호 입력 시 t2로 평문 비밀번호가 복제되지 않아야 함
    act(() => {
      term1.onDataCallback?.('sudo\r');
    });
    expect(useAppStore.getState().sessionActivities[t1.tileId]?.isSensitive).toBe(true);
    const writesBeforeSecret = term2.writes.join('');

    act(() => {
      term1.onDataCallback?.('my_secret_pw\r');
    });
    expect(term2.writes.join('')).toBe(writesBeforeSecret);
  });

  it('blocks shared and mirrored input when just one target is sensitive (SEC-F015)', async () => {
    const store = useAppStore.getState();
    store.addTile('vm-a', 'demo-default');
    store.addTile('vm-b', 'demo-default');
    render(<><HeaderBar sidebarOpen={false} onToggleSidebar={vi.fn()} /><WorkspaceGrid /></>);
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    const [first, second] = xtermProbe.instances;
    act(() => first.onDataCallback?.('sudo\r'));
    fireEvent.click(screen.getByText('Multi-control'));
    const input = screen.getByPlaceholderText(/LIVE PTY COMMAND/) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'AUDIT_FIXTURE' } });
    fireEvent.click(screen.getByText('All (2)'));
    fireEvent.click(screen.getByText('Mirror keystrokes'));
    expect(input.disabled).toBe(true);
    const previous = second.writes.join('');
    fireEvent.click(screen.getByText('SEND'));
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.click(screen.getByText('Y'));
    expect(first.writes.join('')).not.toContain('Authentication succeeded');
    act(() => first.onDataCallback?.('AUDIT_FIXTURE\r'));
    expect(first.writes.join('')).toContain('Authentication succeeded');
    expect(second.writes.join('')).toBe(previous);
  });

  it.each(['manual', 'filter', 'shared'])('completes both demo rejections via %s (DBG-F028)', async mode => {
    const store = useAppStore.getState();
    store.addTile('vm-a', 'demo-default');
    store.addTile('vm-b', 'demo-default');
    render(<><WorkspaceGrid /><SessionCommandBar /></>);
    await act(async () => { await vi.advanceTimersByTimeAsync(350); });
    fireEvent.click(screen.getByText('All (2)'));
    fireEvent.change(screen.getByPlaceholderText(/LIVE PTY/), { target: { value: 'confirm' } });
    await act(async () => fireEvent.click(screen.getByText('SEND')));
    if (mode !== 'manual') fireEvent.click(screen.getByText('Input required (2)'));
    if (mode === 'shared') {
      const shared = screen.getByText('Quick replies').closest('details')!;
      await act(async () => fireEvent.click(within(shared).getByText('N')));
    } else {
      fireEvent.click(screen.getByText('Mirror keystrokes'));
      const source = xtermProbe.instances[0];
      act(() => source.onDataCallback?.('n'));
      act(() => source.onDataCallback?.('\r'));
    }
    await act(async () => { await vi.advanceTimersByTimeAsync(600); });
    expect(xtermProbe.instances).toHaveLength(2);
    for (const terminal of xtermProbe.instances) {
      const text = terminal.writes.join('');
      expect(text).toContain('Aborted.');
      expect(text.match(/Completed \(n\)\./g)).toHaveLength(1);
      expect(text).not.toContain('Continuing operation');
    }
    expect(useAppStore.getState().isKeystrokeMirroring).toBe(mode === 'manual');
    if (mode !== 'manual') expect(useAppStore.getState().syncedTileIds).toEqual([]);
  });

  it('does not re-save or restore stale history on manual RECONNECT (DBG-F018)', async () => {
    const store = useAppStore.getState();
    store.addTile('m_demo_swiss_web_01', 'demo-default', 'terminal', 'main');
    const [tile] = useAppStore.getState().tiles;

    render(<WorkspaceGrid />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    fireEvent.click(screen.getByTitle('Tile menu'));
    fireEvent.click(screen.getByText('Reconnect'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(350);
    });

    expect(terminalHistoryCache.get(tile.tileId, 'main')).toBeNull();
    const lastInstance = xtermProbe.instances[xtermProbe.instances.length - 1];
    expect(lastInstance.writes.join('')).not.toContain('cached-banner-line');
  });
});

describe('Electron direct input while mirroring (DBG-F028)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    delete window.instadeskDesktop;
    cryptoVault.resetVault();
    useAppStore.getState().clearAllTiles();
    terminalHistoryCache.clear();
  });

  it.each([
    'manual', 'filter', 'sensitive', 'external-change', 'source-change', 'sensitive-during',
    'reselect', 'stop', 'restart', 'lock', 'refused',
  ])('checks the group at source acceptance for %s', async mode => {
    xtermProbe.instances.length = 0;
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    await cryptoVault.initializeVault('only-audit-fixture');
    const profileId = await cryptoVault.addProfile('Fixture', 'ibk_test');
    const store = useAppStore.getState();
    store.addTile('vm1', profileId);
    store.addTile('vm2', profileId);
    const tiles = useAppStore.getState().tiles;
    const [source, target] = tiles.map(tile => tile.tileId);
    const handlers = new Set<Parameters<DesktopBridge['onTerminalEvent']>[0]>();
    const events: [string, string][] = [];
    let accept!: () => void;
    const pendingEnter = new Promise<void>(resolve => { accept = resolve; });
    window.instadeskDesktop = {
      isDesktop: true, openTerminal: vi.fn().mockResolvedValue(undefined),
      closeTerminal: vi.fn(), closeAll: vi.fn(), closeProfile: vi.fn(),
      openDesktopView: vi.fn(), closeDesktopView: vi.fn(), updateDesktopView: vi.fn(), onDesktopEvent: vi.fn(),
      resizeTerminal: vi.fn().mockResolvedValue(undefined),
      async sendTerminal(id, data) {
        events.push([id, data]);
        if (id === source && data === '\r') {
          await pendingEnter;
          if (mode === 'refused') throw new Error('Input refused');
        }
      },
      onTerminalEvent(handler) {
        handlers.add(handler);
        return () => handlers.delete(handler);
      },
    };
    vi.spyOn(instaboxClient, 'getTerminalWebSocketUrl').mockResolvedValue({ url: 'wss://example.invalid', protocols: [] });
    render(<>
      {tiles.map(tile => <TerminalView key={tile.tileId} tileId={tile.tileId} machineId={tile.machineId}
        profileId={profileId} sessionName="main" />)}
      <SessionCommandBar />
    </>);
    await waitFor(() => expect(handlers.size).toBe(2));
    const feed = (id: string, data: string) => handlers.forEach(handler => handler({ id, type: 'data', data }));
    act(() => {
      for (const id of [source, target]) {
        handlers.forEach(handler => handler({ id, type: 'ready' }));
        feed(id, mode === 'sensitive' && id === source ? 'Password: ' : 'Continue? [Y/n] ');
      }
    });
    fireEvent.click(screen.getByText(mode === 'manual' ? 'All (2)' : 'Input required (2)'));
    fireEvent.click(screen.getByText('Mirror keystrokes'));
    expect(useAppStore.getState().isKeystrokeMirroring).toBe(true);
    const input = xtermProbe.instances[0].onDataCallback!;
    await act(async () => { await input('n'); });
    expect(useAppStore.getState().syncedTileIds).toHaveLength(2);
    await act(async () => {
      const pending = input('\r');
      expect(events).not.toContainEqual([target, '\r']);
      if (mode === 'external-change') feed(target, '\r\nuser@host:~$ ');
      if (mode === 'source-change') feed(source, '\r\nuser@host:~$ ');
      if (mode === 'sensitive-during') feed(target, '\r\nPassword: ');
      if (mode === 'reselect') {
        store.setSyncedTiles([source, target], true);
        store.setKeystrokeMirroring(true);
      }
      if (mode === 'stop' || mode === 'restart') store.setKeystrokeMirroring(false);
      if (mode === 'restart') store.setKeystrokeMirroring(true);
      if (mode === 'lock') cryptoVault.lock();
      accept();
      await pending;
    });
    const received = (id: string) => events.filter(([tileId]) => tileId === id).map(([, data]) => data);
    expect(received(source)).toEqual(['n', '\r']);
    if (mode === 'sensitive') expect(received(target)).toEqual([]);
    else if (mode === 'manual' || mode === 'filter') expect(received(target)).toEqual(['n', '\r']);
    else expect(received(target)).toEqual(['n']);
    if (mode === 'filter') {
      expect(useAppStore.getState().syncedTileIds).toEqual([]);
      expect(useAppStore.getState().isKeystrokeMirroring).toBe(false);
      await act(async () => { await input('x'); });
      expect(received(target)).toEqual(['n', '\r']);
    }
  });
});
