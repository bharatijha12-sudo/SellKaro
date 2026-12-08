import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--sk-bg-brand)] text-[var(--sk-text-inverse)] hover:bg-[var(--sk-bg-brand-hover)] border border-transparent shadow-sm',
  secondary:
    'bg-[var(--sk-bg-surface)] text-[var(--sk-text-primary)] hover:bg-[var(--sk-bg-subtle)] border border-[var(--sk-border-strong)]',
  ghost:
    'bg-transparent text-[var(--sk-text-brand)] hover:bg-[var(--sk-bg-brand-soft)] border border-transparent',
  danger:
    'bg-[var(--sk-danger)] text-[var(--sk-text-inverse)] hover:opacity-90 border border-transparent',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8 px-3 text-xs rounded-[var(--sk-radius-sm)]',
  md: 'h-10 px-4 text-sm rounded-[var(--sk-radius-md)]',
  lg: 'h-12 px-6 text-sm rounded-[var(--sk-radius-md)]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sk-border-focus)] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
