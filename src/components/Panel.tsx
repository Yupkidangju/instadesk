import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { create } from 'zustand';
import { useText } from '../i18n';

export const useOverlay = create(() => ({ count: 0 }));

// 네이티브 Desktop이 메뉴나 모바일 서랍을 가리지 않도록 가시성만 전환한다.
export function useCoverDesktop(open: boolean) {
  useLayoutEffect(() => {
    if (!open) return;
    useOverlay.setState(s => ({ count: s.count + 1 }));
    return () => useOverlay.setState(s => ({ count: s.count - 1 }));
  }, [open]);
}

type PanelProps = { title: string; close: () => void; children: ReactNode };

export function DialogLayer({ title, close, children, form = false }: PanelProps & { form?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useCoverDesktop(true);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    if (dialog.showModal) dialog.showModal();
    else dialog.open = true;
    return () => dialog.close?.();
  }, []);
  return createPortal(
    <dialog className={form ? 'form-overlay' : 'panel'} ref={ref} aria-label={title}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (!form && event.target === ref.current) close(); }}>
      {children}
    </dialog>, document.body
  );
}

export function Panel({ title, close, children }: PanelProps) {
  const t = useText();
  return (
    <DialogLayer title={title} close={close}>
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="font-semibold text-lg flex-1 min-w-0 break-words">{title}</h2>
          <button className="ic" onClick={close} aria-label={t('Close')}><X /></button>
        </div>
        {children}
      </div>
    </DialogLayer>
  );
}
