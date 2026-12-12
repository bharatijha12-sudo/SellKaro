import React, { useRef } from 'react';

export interface OtpInputProps {
  value: string;
  onChange: (val: string) => void;
  length?: number;
  label?: string;
  error?: string;
}

export function OtpInput({ value, onChange, length = 6, label, error }: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const nextArr = [...digits];
      nextArr[idx] = '';
      onChange(nextArr.join('').trimEnd());
      return;
    }

    // Handle paste of full OTP into any box
    if (clean.length > 1) {
      const sliced = clean.slice(0, length);
      onChange(sliced);
      const focusIdx = Math.min(length - 1, sliced.length - 1);
      inputsRef.current[focusIdx]?.focus();
      return;
    }

    const nextArr = [...digits];
    nextArr[idx] = clean[0];
    const joined = nextArr.join('');
    onChange(joined);
    if (idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && idx > 0) {
      inputsRef.current[idx - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  return (
    <div>
      {label && (
        <label className="mb-1.5 block text-xs font-semibold text-[var(--sk-text-primary)]">
          {label}
        </label>
      )}
      <div className="flex items-center gap-2">
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            maxLength={length}
            aria-label={`OTP digit ${idx + 1}`}
            value={digit}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={`h-11 w-10 sm:w-11 rounded-[var(--sk-radius-md)] border text-center font-mono text-base font-bold transition-colors focus:border-[var(--sk-border-focus)] focus:outline-none ${
              error
                ? 'border-[var(--sk-danger)] bg-[var(--sk-danger-soft)]'
                : 'border-[var(--sk-border-strong)] bg-[var(--sk-bg-surface)]'
            }`}
          />
        ))}
      </div>
      {error && <p className="mt-1.5 text-xs text-[var(--sk-danger)]">{error}</p>}
    </div>
  );
}
