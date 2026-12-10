import React from 'react';

interface TechVibeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const TECHVIBE_LOGO_SVG_STRING = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none">
  <rect width="48" height="48" rx="11" fill="#111114"/>
  <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="10.25" stroke="#27272A" stroke-width="1.5"/>
  <path d="M11 14H29L25.8 19.2H21.2V34H15.8V19.2H11V14Z" fill="#F4F4F5"/>
  <path d="M23.5 14H29.4L32.4 25.2L35.4 14H41L34.9 34H29.6L23.5 14Z" fill="#F59E0B"/>
  <path d="M26 30.5L29.5 34H22.5L26 30.5Z" fill="#F59E0B" fill-opacity="0.45"/>
</svg>`;

export function TechVibeLogo({
  size = 'md',
  showWordmark = true,
  className = '',
}: TechVibeLogoProps) {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <rect width="48" height="48" rx="11" fill="#141418" />
        <rect
          x="0.75"
          y="0.75"
          width="46.5"
          height="46.5"
          rx="10.25"
          stroke="#27272A"
          strokeWidth="1.5"
        />
        <path d="M10.5 14H28.5L25.4 19.2H21V34H15.6V19.2H10.5V14Z" fill="#F4F4F5" />
        <path d="M23.5 14H29.3L32.3 25.4L35.3 14H40.8L34.7 34H29.5L23.5 14Z" fill="#F59E0B" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-zinc-100 ${textSize}`}>
          Tech<span className="text-amber-400">Vibe</span>
        </span>
      )}
    </span>
  );
}
