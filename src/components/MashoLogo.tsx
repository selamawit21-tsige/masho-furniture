import React from 'react';

interface MashoLogoProps {
  variant?: 'dark' | 'light';
  className?: string;
}

export const MashoLogo: React.FC<MashoLogoProps> = ({
  variant = 'dark',
  className = '',
}) => {
  const ink = variant === 'light' ? '#F7F5F0' : '#181818';
  const subInk = variant === 'light' ? '#E2DDD5' : '#66625C';

  return (
    <svg
      viewBox="0 0 230 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`h-9 w-auto shrink-0 ${className}`}
      role="img"
      aria-label="MASHO Furniture"
    >
      {/* Architectural Ethiopian-inspired Ma-Sho geometric glyph from catalog */}
      <g stroke={ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Left loop ("መ/ማ" inspired rounded architectural arch) */}
        <rect x="4" y="16" width="13" height="21" rx="6.5" />
        {/* Middle loop connected */}
        <rect x="21" y="16" width="13" height="21" rx="6.5" />
        {/* Bridge */}
        <line x1="17" y1="24" x2="21" y2="24" />
        {/* Descending stem and right arch ("ሾ") */}
        <path d="M34 26.5V43.5" />
        <path d="M40.5 43.5V22.5C40.5 18.8 43.5 16 47.2 16C50.9 16 53.8 18.8 53.8 22.5V35.5" />
        {/* Top bar of ሾ */}
        <line x1="41" y1="10.5" x2="53.5" y2="10.5" />
      </g>

      {/* Hairline architectural divider */}
      <line x1="66" y1="6" x2="66" y2="50" stroke={ink} strokeOpacity="0.4" strokeWidth="1.2" />

      {/* MASHO bold geometric uppercase sans-serif */}
      <text
        x="79"
        y="30"
        fill={ink}
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        fontWeight="700"
        fontSize="24"
        letterSpacing="0.22em"
      >
        MASHO
      </text>

      {/* Furniture light-weight sentence-case sans-serif */}
      <text
        x="80"
        y="46"
        fill={subInk}
        fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
        fontWeight="300"
        fontSize="12.5"
        letterSpacing="0.28em"
      >
        Furniture
      </text>
    </svg>
  );
};
