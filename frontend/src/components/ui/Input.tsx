import React, { useId } from 'react';

interface BaseFieldProps {
  label: string;
  helper?: string;
  error?: string;
}

export interface InputProps
  extends BaseFieldProps,
    React.InputHTMLAttributes<HTMLInputElement> {}

export function Input({ label, helper, error, className = '', id, ...rest }: InputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-medium text-[var(--sk-text-primary)]">
        {label}
      </label>
      <input
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`h-10 w-full rounded-[var(--sk-radius-md)] border bg-[var(--sk-bg-surface)] px-3.5 text-sm text-[var(--sk-text-primary)] placeholder:text-[var(--sk-text-muted)] transition-colors focus:border-[var(--sk-border-focus)] focus:outline-none disabled:bg-[var(--sk-bg-subtle)] disabled:text-[var(--sk-text-muted)] ${
          error ? 'border-[var(--sk-danger)]' : 'border-[var(--sk-border-subtle)]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs text-[var(--sk-danger)]" role="alert">
          {error}
        </p>
      ) : helper ? (
        <p className="text-xs text-[var(--sk-text-muted)]">{helper}</p>
      ) : null}
    </div>
  );
}

export interface SelectProps
  extends BaseFieldProps,
    React.SelectHTMLAttributes<HTMLSelectElement> {
  options: { label: string; value: string }[];
}

export function Select({ label, helper, error, options, className = '', id, ...rest }: SelectProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-medium text-[var(--sk-text-primary)]">
        {label}
      </label>
      <select
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`h-10 w-full rounded-[var(--sk-radius-md)] border bg-[var(--sk-bg-surface)] px-3 text-sm text-[var(--sk-text-primary)] focus:border-[var(--sk-border-focus)] focus:outline-none ${
          error ? 'border-[var(--sk-danger)]' : 'border-[var(--sk-border-subtle)]'
        } ${className}`}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error ? (
        <p className="text-xs text-[var(--sk-danger)]" role="alert">
          {error}
        </p>
      ) : helper ? (
        <p className="text-xs text-[var(--sk-text-muted)]">{helper}</p>
      ) : null}
    </div>
  );
}

export interface TextAreaProps
  extends BaseFieldProps,
    React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export function TextArea({ label, helper, error, className = '', id, ...rest }: TextAreaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-xs font-medium text-[var(--sk-text-primary)]">
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={`min-h-[96px] w-full rounded-[var(--sk-radius-md)] border bg-[var(--sk-bg-surface)] p-3 text-sm text-[var(--sk-text-primary)] placeholder:text-[var(--sk-text-muted)] focus:border-[var(--sk-border-focus)] focus:outline-none ${
          error ? 'border-[var(--sk-danger)]' : 'border-[var(--sk-border-subtle)]'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs text-[var(--sk-danger)]" role="alert">
          {error}
        </p>
      ) : helper ? (
        <p className="text-xs text-[var(--sk-text-muted)]">{helper}</p>
      ) : null}
    </div>
  );
}
