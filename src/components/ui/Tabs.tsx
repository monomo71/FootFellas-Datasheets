import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export function Tabs({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('space-y-4', className)}>{children}</div>;
}

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('inline-flex rounded-md border border-[hsl(var(--border))] bg-white p-1', className)}>{children}</div>;
}

export function TabsTrigger({
  children,
  active,
  onClick,
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        'rounded px-3 py-2 text-sm font-medium transition-colors',
        active ? 'bg-[hsl(var(--primary))] text-white' : 'text-slate-600 hover:bg-slate-100',
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}
