import React from 'react';

interface RezmatixLogoProps {
  logoUrl?: string | null;
  brandName?: string | null;
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function RezmatixMark({ className = 'w-6 h-6', color = '#9AE600' }: { className?: string; color?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {Array.from({ length: 10 }, (_, idx) => {
        const angle = (idx * 36) - 90;
        const isPrimary = idx % 2 === 0;
        return (
          <rect
            key={idx}
            x="14.5"
            y={isPrimary ? '2.5' : '4.5'}
            width="3"
            height={isPrimary ? '8.5' : '6.5'}
            rx="1.5"
            fill={color}
            opacity={isPrimary ? 1 : 0.72}
            transform={`rotate(${angle} 16 16)`}
          />
        );
      })}
      <circle cx="16" cy="16" r="3" fill={color} />
    </svg>
  );
}

export function RezmatixLogo({
  logoUrl,
  brandName,
  variant = 'dark',
  size = 'md',
  className = '',
}: RezmatixLogoProps) {
  const displayName = (brandName || 'Rezmatix').trim();
  const isDark = variant === 'dark';

  const imgHeight = size === 'sm' ? 'h-6' : size === 'lg' ? 'h-9' : 'h-7';
  const iconSize = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';
  const textSize = size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-[22px]' : 'text-[17px]';

  if (logoUrl) {
    return (
      <span className={`inline-flex items-center whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={logoUrl}
          alt={displayName}
          className={`${imgHeight} max-w-[160px] w-auto object-contain block select-none`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      {isDark ? (
        <RezmatixMark className={iconSize} color="#9AE600" />
      ) : (
        <span className="inline-flex items-center justify-center rounded-xl bg-[#05231D] p-1.5 shadow-xs">
          <RezmatixMark className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} color="#9AE600" />
        </span>
      )}
      <span
        className={`soc-display font-bold tracking-[0.04em] uppercase ${textSize} ${
          isDark ? 'text-white' : 'text-[#05231D]'
        }`}
      >
        {displayName}
      </span>
    </span>
  );
}

export default RezmatixLogo;
