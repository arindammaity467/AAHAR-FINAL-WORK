import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';

interface BaseFieldProps {
  label: string;
  id: string;
  error?: string;
}

type InputProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>;

export function Input({
  label,
  id,
  error,
  className = '',
  ...props
}: InputProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-ink-soft mb-1.5"
      >
        {label}
      </label>
      <input
        id={id}
        className={`w-full px-3.5 py-2.5 text-sm bg-forest-inset border rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none transition-colors ${
          error
            ? 'border-red-400 focus:border-red-400 focus-visible:ring-2 focus-visible:ring-red-400/25'
            : 'border-forest-border focus:border-accent-copper focus:bg-forest-inset focus-visible:ring-2 focus-visible:ring-accent-copper/25'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
    </div>
  );
}

type TextareaProps = BaseFieldProps &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({
  label,
  id,
  error,
  className = '',
  ...props
}: TextareaProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-ink-soft mb-1.5"
      >
        {label}
      </label>
      <textarea
        id={id}
        className={`w-full px-3.5 py-2.5 text-sm bg-forest-inset border rounded-lg text-ink placeholder:text-ink-subtle focus:outline-none transition-colors ${
          error
            ? 'border-red-400 focus:border-red-400 focus-visible:ring-2 focus-visible:ring-red-400/25'
            : 'border-forest-border focus:border-accent-copper focus:bg-forest-inset focus-visible:ring-2 focus-visible:ring-accent-copper/25'
        } ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
    </div>
  );
}

type SelectProps = BaseFieldProps & SelectHTMLAttributes<HTMLSelectElement>;

export function Select({
  label,
  id,
  error,
  className = '',
  children,
  ...props
}: SelectProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium text-ink-soft mb-1.5"
      >
        {label}
      </label>
      <select
        id={id}
        className={`w-full px-3.5 py-2.5 text-sm bg-forest-inset border rounded-lg text-ink focus:outline-none transition-colors ${
          error
            ? 'border-red-400 focus:border-red-400 focus-visible:ring-2 focus-visible:ring-red-400/25'
            : 'border-forest-border focus:border-accent-copper focus:bg-forest-inset focus-visible:ring-2 focus-visible:ring-accent-copper/25'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-300">{error}</p>}
    </div>
  );
}
