'use client';
import { create } from 'zustand';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/cn';

type Tone = 'success' | 'error' | 'info';
interface T { id: number; text: string; tone: Tone }
const useToasts = create<{ list: T[]; push: (text: string, tone?: Tone) => void }>((set) => ({
  list: [],
  push: (text, tone = 'info') => {
    const id = Date.now() + Math.random();
    set((s) => ({ list: [...s.list, { id, text, tone }] }));
    setTimeout(() => set((s) => ({ list: s.list.filter((x) => x.id !== id) })), 3800);
  },
}));
export const toast = (text: string, tone?: Tone) => useToasts.getState().push(text, tone);

export function ToastHost() {
  const list = useToasts((s) => s.list);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6">
      {list.map((t) => {
        const I = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
        return (
          <div key={t.id} role="status" className={cn('pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg',
            t.tone === 'success' ? 'bg-success-700' : t.tone === 'error' ? 'bg-danger-700' : 'bg-ink-900 dark:bg-slate-700')}>
            <I className="h-5 w-5 flex-none" aria-hidden />{t.text}
          </div>
        );
      })}
    </div>
  );
}
