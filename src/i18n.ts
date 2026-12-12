import { create } from 'zustand';
import { korean } from './korean';

export type Language = 'ko' | 'en';
export type Label = keyof typeof korean;
const storageKey = 'instadesk.language';

export function initialLanguage(): Language {
  try {
    const value = localStorage.getItem(storageKey);
    if (value === 'ko' || value === 'en') return value;
  } catch { /* 저장소 차단 시에도 화면을 사용할 수 있게 한다. */ }
  return /^ko(-|$)/i.test(navigator.language) ? 'ko' : 'en';
}

export const useLanguage = create<{
  language: Language;
  saved: boolean;
  change: (language: Language) => void;
}>((set) => ({
  language: initialLanguage(),
  saved: true,
  change(language) {
    let saved = true;
    try { localStorage.setItem(storageKey, language); }
    catch { saved = false; }
    set({ language, saved });
  },
}));

const en = (label: Label): string => label;
const ko = (label: Label): string => korean[label];
export const useText = () => useLanguage(state => state.language === 'ko' ? ko : en);
// 비동기 연결 알림도 출력 시점의 언어를 사용하되 기존 터미널 기록은 수정하지 않는다.
export const textNow = (label: Label) => useLanguage.getState().language === 'ko' ? ko(label) : en(label);

export const stateLabels = {
  running: 'Running', stopped: 'Stopped', suspended: 'Suspended', creating: 'Creating',
  starting: 'Starting', stopping: 'Stopping', deleting: 'Deleting',
  suspending: 'Suspending', resuming: 'Resuming', error: 'Error',
} as const;

export function vaultMessage(value: string) {
  if (useLanguage.getState().language === 'en') return value;
  if (Object.hasOwn(korean, value)) return ko(value as Label);
  if (value.startsWith('Invalid master password.')) {
    const attempts = value.match(/\d+\/\d+/)?.[0];
    return [ko('Invalid master password.'), attempts && ko('Failed attempts') + ' ' + attempts,
      value.includes('has been erased') && ko('Vault data has been erased.')].filter(Boolean).join(' ');
  }
  return value;
}
