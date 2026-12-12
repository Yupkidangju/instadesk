import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { cryptoVault } from '../src/services/cryptoVault';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  cryptoVault.resetVault();
  localStorage.removeItem('instabox_deck_presets_v1');
});

it('recovers a locked vault after startup read denial without overwriting storage (DBG-F027)', async () => {
  const password = 'read-recovery-fixture';
  await cryptoVault.initializeVault(password);
  const id = await cryptoVault.addProfile('Fixture', 'ibk_test');
  cryptoVault.lock();
  const key = 'instabox_deck_vault_v1';
  const before = localStorage.getItem(key);
  localStorage.setItem('instabox_deck_presets_v1', JSON.stringify([{
    id: 'saved', name: 'Saved layout', tiles: [{ machineId: 'vm_1', profileId: id }],
  }]));
  const writes = vi.spyOn(Storage.prototype, 'setItem');
  const reads = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Blocked', 'SecurityError');
  });
  const { App } = await import('../src/App');
  const { useAppStore } = await import('../src/store/useAppStore');
  render(<App />);
  expect(screen.getByRole('alert').textContent).toContain('Cannot read');
  expect(screen.queryByText('Connect API key')).toBeNull();
  fireEvent.click(screen.getByText('한국어'));
  fireEvent.click(screen.getByText('다시 시도'));
  expect(screen.getByRole('alert').textContent).toContain('보관함');
  expect(writes).not.toHaveBeenCalled();
  reads.mockRestore();
  await act(async () => fireEvent.click(screen.getByText('다시 시도')));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(useAppStore.getState().isVaultInitialized).toBe(true);
  expect(useAppStore.getState().isVaultUnlocked).toBe(false);
  expect(useAppStore.getState().profiles[0].id).toBe(id);
  expect(useAppStore.getState().presets[0].id).toBe('saved');
  expect(localStorage.getItem(key)).toBe(before);
});
