import type { InputHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export function Checkbox({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn('mt-1 h-4 w-4 rounded border-[hsl(var(--border))] text-[hsl(var(--primary))] focus:ring-2 focus:ring-blue-100', className)}
      {...props}
    />
  );
}
