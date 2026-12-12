// test/App.test.tsx
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { App } from '../src/App';
import { cryptoVault } from '../src/services/cryptoVault';

// JSDOM matchMedia Mock
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// JSDOM ResizeObserver Mock
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

describe('InstaBox Deck App Full Integration', () => {
  beforeEach(() => {
    cryptoVault.resetVault();
  });

  it('groups navigation and applies the selected language without reloading', async () => {
    await act(async () => { render(<App />); });
    expect(screen.getByText('InstaDesk')).toBeDefined();
    expect(screen.getByText('Servers')).toBeDefined();
    expect(screen.queryByText('SYSTEMS OPERATIONAL')).toBeNull();
    expect(screen.queryByText('SEND')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.click(screen.getByText('한국어'));
    expect(screen.getByText('언어')).toBeDefined();
    expect(document.documentElement.lang).toBe('ko');
    expect(localStorage.getItem('instadesk.language')).toBe('ko');
    fireEvent.click(screen.getByText('English'));
    expect(screen.getByText('Language')).toBeDefined();
    expect(document.documentElement.lang).toBe('en');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('should open Key Vault modal upon clicking KEY VAULT button', async () => {
    await act(async () => { render(<App />); });

    const keyVaultBtn = screen.getByText('Key vault');
    fireEvent.click(keyVaultBtn);

    expect(screen.getByText(/Encrypted key vault/i)).toBeDefined();
    expect(screen.getByText(/INITIALIZE ENCRYPTED VAULT/i)).toBeDefined();
  });

  it('should open Broadcast Modal upon clicking BROADCAST button', async () => {
    await act(async () => { render(<App />); });

    fireEvent.click(screen.getByText('Multi-control'));
    const broadcastBtn = screen.getByText('Server batch');
    fireEvent.click(broadcastBtn);

    expect(screen.getByText(/Run on selected servers/i)).toBeDefined();
  });
});
