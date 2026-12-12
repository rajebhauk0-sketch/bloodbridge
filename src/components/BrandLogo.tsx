import { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 34, className = '' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const leftWingId = `bb-wing-l-${uid}`;
  const rightWingId = `bb-wing-r-${uid}`;
  const coreDropId = `bb-core-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 drop-shadow-[0_4px_12px_rgba(230,57,70,0.4)] ${className}`}
    >
      <defs>
        <linearGradient id={leftWingId} x1="8" y1="5" x2="18" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7582" />
          <stop offset="55%" stopColor="#E63946" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <linearGradient id={rightWingId} x1="28" y1="6" x2="18" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FECDD3" />
          <stop offset="50%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
        <linearGradient id={coreDropId} x1="18" y1="18" x2="18" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFE4E6" />
        </linearGradient>
      </defs>

      {/* Left crimson bridge wing */}
      <path
        d="M18 3C18 3 6.5 14 6.5 22.2C6.5 28.6 11.6 33 18 33C13.6 29.8 12.6 24.4 18 15.2V3Z"
        fill={`url(#${leftWingId})`}
      />

      {/* Right rose-ruby bridge wing */}
      <path
        d="M18 3C18 3 29.5 14 29.5 22.2C29.5 28.6 24.4 33 18 33C22.4 29.8 23.4 24.4 18 15.2V3Z"
        fill={`url(#${rightWingId})`}
      />

      {/* Luminous pearl inner life droplet */}
      <path
        d="M18 18.2C18 18.2 14.6 22 14.6 24.6C14.6 26.48 16.12 28 18 28C19.88 28 21.4 26.48 21.4 24.6C21.4 22 18 18.2 18 18.2Z"
        fill={`url(#${coreDropId})`}
      />
    </svg>
  );
}
