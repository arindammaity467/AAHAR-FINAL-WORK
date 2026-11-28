import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface LuxuryImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function LuxuryImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: LuxuryImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-forest-tint via-forest-inset to-forest-dark text-ink-soft/80 p-6 text-center ${className}`}
      >
        <Utensils className="w-7 h-7 mb-2 text-accent-copper" strokeWidth={1.5} />
        <span className="font-editorial italic text-sm text-ink/85 line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
