import { useState } from 'react';

interface EntityAvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  shape?: 'circle' | 'square';
  className?: string;
}

const SIZE_CLS = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
};

export function EntityAvatar({
  src,
  name,
  size = 'sm',
  shape = 'circle',
  className = '',
}: EntityAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = (name || '?').trim().slice(0, 2).toUpperCase();
  const radius = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

  const validSrc = src && /^https?:\/\//i.test(src) ? src : '';

  if (!validSrc || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center border border-[var(--border-subtle)] bg-[var(--accent-soft)] font-bold text-[var(--accent-primary)] ${SIZE_CLS[size]} ${radius} ${className}`}
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={validSrc}
      alt={name}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] object-cover ${SIZE_CLS[size]} ${radius} ${className}`}
    />
  );
}
