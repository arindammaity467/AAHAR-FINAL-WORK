import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant =
  | 'primary'
  | 'gold'
  | 'burgundy'
  | 'secondary'
  | 'ghost'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-copper text-forest-dark border border-accent-copper shadow-md hover:bg-accent-copper-hover hover:border-accent-copper-hover hover:shadow-lg',
  gold: 'bg-gradient-to-r from-accent-rose via-accent-copper to-accent-copper-deep text-forest-dark border border-accent-rose shadow-lg hover:brightness-105 hover:shadow-xl',
  burgundy:
    'bg-accent-emerald text-ink-soft border border-accent-emerald shadow-md hover:bg-accent-emerald/90 hover:border-accent-copper/60 hover:shadow-lg',
  secondary:
    'bg-forest-tint text-ink-soft border border-forest-border hover:border-accent-copper/75 hover:bg-forest-soft hover:shadow-md',
  ghost:
    'bg-transparent text-ink-muted border border-transparent hover:bg-forest-tint hover:text-ink hover:shadow-sm',
  danger:
    'bg-red-950 text-red-300 border border-red-600/40 shadow-sm hover:bg-red-900 hover:shadow-md',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.985] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-copper disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
