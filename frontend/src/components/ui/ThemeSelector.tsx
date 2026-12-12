import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { SELLKARO_THEMES, SellKaroThemeId } from '../../config/constants';
import { useAppContext } from '../../app/providers';

export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useAppContext();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const current = SELLKARO_THEMES.find((t) => t.id === theme) ?? SELLKARO_THEMES[0];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Select colour theme"
        aria-expanded={open}
        title={`Theme: ${current.name}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-subtle)] px-2.5 text-xs font-semibold text-[var(--sk-text-primary)] transition-colors hover:border-[var(--sk-border-strong)]"
      >
        <span
          className="h-3.5 w-3.5 rounded-full border border-white/60 shadow-sm"
          style={{ backgroundColor: current.swatches[0] }}
        />
        {!compact && <span className="hidden xl:inline">{current.shortName}</span>}
        <Palette className="h-3.5 w-3.5 text-[var(--sk-text-muted)]" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Colour themes"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-[var(--sk-radius-lg)] border border-[var(--sk-border-subtle)] bg-[var(--sk-bg-surface)] p-2 shadow-modal"
        >
          <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--sk-text-muted)]">
            SellKaro Colour Themes
          </p>
          <div className="mt-1 space-y-1">
            {SELLKARO_THEMES.map((item) => {
              const selected = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setTheme(item.id as SellKaroThemeId);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[var(--sk-radius-md)] px-2.5 py-2 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-[var(--sk-bg-brand-soft)] font-semibold text-[var(--sk-text-brand)]'
                      : 'text-[var(--sk-text-primary)] hover:bg-[var(--sk-bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-1">
                      {item.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div>
                      <p className="leading-tight">{item.name}</p>
                      <p className="text-[10px] text-[var(--sk-text-muted)]">{item.tagline}</p>
                    </div>
                  </div>
                  {selected && <Check className="h-3.5 w-3.5 text-[var(--sk-text-brand)]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
