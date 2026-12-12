/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--sk-bg-canvas)',
        surface: 'var(--sk-bg-surface)',
        subtle: 'var(--sk-bg-subtle)',
        brand: {
          DEFAULT: 'var(--sk-bg-brand)',
          hover: 'var(--sk-bg-brand-hover)',
          soft: 'var(--sk-bg-brand-soft)',
        },
        ink: {
          primary: 'var(--sk-text-primary)',
          secondary: 'var(--sk-text-secondary)',
          muted: 'var(--sk-text-muted)',
          inverse: 'var(--sk-text-inverse)',
        },
        border: {
          subtle: 'var(--sk-border-subtle)',
          strong: 'var(--sk-border-strong)',
          focus: 'var(--sk-border-focus)',
        },
        trust: {
          DEFAULT: 'var(--sk-trust)',
          soft: 'var(--sk-trust-soft)',
        },
        warn: {
          DEFAULT: 'var(--sk-warn)',
          soft: 'var(--sk-warn-soft)',
        },
        danger: {
          DEFAULT: 'var(--sk-danger)',
          soft: 'var(--sk-danger-soft)',
        },
      },
      fontFamily: {
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        editorial: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: 'var(--sk-shadow-card)',
        'card-hover': 'var(--sk-shadow-card-hover)',
        pedestal: 'var(--sk-shadow-pedestal)',
        modal: 'var(--sk-shadow-modal)',
      },
      borderRadius: {
        sm: 'var(--sk-radius-sm)',
        md: 'var(--sk-radius-md)',
        lg: 'var(--sk-radius-lg)',
        xl: 'var(--sk-radius-xl)',
      },
    },
  },
  plugins: [],
};
