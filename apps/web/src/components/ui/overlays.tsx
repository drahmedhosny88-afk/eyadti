'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = prev; };
  }, [open, onClose]);
}

/** Modal — centered dialog (desktop) */
export function Modal({ open, onClose, title, children, footer, closeLabel = 'Close', size = 'md' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; closeLabel?: string; size?: 'md' | 'lg' }) {
  useEscape(open, onClose);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) ref.current?.focus(); }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onClick={onClose}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={cn('max-h-[92vh] w-full overflow-auto rounded-t-sheet bg-surface shadow-xl outline-none sm:rounded-sheet', size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md')}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4">
          <h2 className="text-h2">{title}</h2>
          <button onClick={onClose} aria-label={closeLabel} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-bg-alt"><X className="h-5 w-5" aria-hidden /></button>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="sticky bottom-0 border-t border-border bg-surface px-5 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/** BottomSheet — slides up from the bottom on all sizes */
export function BottomSheet({ open, onClose, title, children, closeLabel = 'Close' }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; closeLabel?: string }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg animate-[slideUp_.2s_ease-out] rounded-t-sheet bg-surface pb-[max(16px,env(safe-area-inset-bottom))] shadow-xl">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-border" aria-hidden />
        {title && <div className="flex items-center justify-between px-5 pt-3"><h2 className="text-h2">{title}</h2>
          <button onClick={onClose} aria-label={closeLabel} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-bg-alt"><X className="h-5 w-5" aria-hidden /></button></div>}
        <div className="max-h-[75vh] overflow-auto px-5 py-4">{children}</div>
      </div>
      <style>{'@keyframes slideUp{from{transform:translateY(40px);opacity:.6}to{transform:none;opacity:1}}'}</style>
    </div>
  );
}
