import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`bg-forest border border-forest-border rounded-xl shadow-sm transition-shadow duration-200 ease-out hover:shadow-md ${className}`}
    >
      {children}
    </div>
  );
}
