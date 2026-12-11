'use client';
import type { ReactNode } from 'react';
import { CloudOff, SearchX, type LucideIcon } from 'lucide-react';
import { ApiError } from '@eyadti/types';
import { useT } from '@/lib/providers';
import { Button, Skeleton } from './primitives';

export function EmptyState({ icon: I = SearchX, title, body, action }: { icon?: LucideIcon; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-600/15"><I className="h-8 w-8" aria-hidden /></div>
      <h3 className="text-h2">{title}</h3>
      {body && <p className="mt-1.5 max-w-xs text-sm text-ink-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  const t = useT();
  const network = error instanceof ApiError && error.code === 'network';
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger-50 text-danger"><CloudOff className="h-8 w-8" aria-hidden /></div>
      <h3 className="text-h2">{t('states.errorTitle')}</h3>
      <p className="mt-1.5 max-w-xs text-sm text-ink-500">{network ? t('states.networkError') : t('states.errorBody')}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {onRetry && <Button onClick={onRetry}>{t('common.retry')}</Button>}
        <a href="https://wa.me/200000000000" className="inline-flex min-h-[44px] items-center rounded-button px-4 text-sm font-semibold text-cyan-700">{t('common.contactSupport')}</a>
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  const t = useT();
  return (
    <div className="space-y-3" role="status" aria-label={t('common.loading')}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-card border border-border bg-surface p-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /><Skeleton className="h-3 w-2/3" /></div>
        </div>
      ))}
    </div>
  );
}

/** Renders loading / error / content for a TanStack query */
export function QueryView<T>({ q, children, skeleton, empty }: { q: { isLoading: boolean; isError: boolean; error: unknown; data: T | undefined; refetch: () => unknown }; children: (d: T) => ReactNode; skeleton?: ReactNode; empty?: (d: T) => ReactNode | null }) {
  if (q.isLoading) return <>{skeleton ?? <ListSkeleton />}</>;
  if (q.isError || q.data === undefined) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const e = empty?.(q.data);
  if (e) return <>{e}</>;
  return <>{children(q.data)}</>;
}
