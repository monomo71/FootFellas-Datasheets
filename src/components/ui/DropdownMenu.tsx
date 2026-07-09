import type { ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { Button } from './Button';

export function DropdownMenu({
  label = 'Acties',
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <details className="relative inline-block">
      <summary className="list-none">
        <Button variant="ghost" aria-label={label} className="h-9 w-9 px-0">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </summary>
      <div className="absolute right-0 z-20 mt-2 min-w-48 rounded-md border border-[hsl(var(--border))] bg-white p-1 shadow-lg">
        {children}
      </div>
    </details>
  );
}

export function DropdownMenuItem({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
