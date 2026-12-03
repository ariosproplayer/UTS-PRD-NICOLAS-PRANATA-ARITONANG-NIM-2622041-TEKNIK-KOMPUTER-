import React from 'react';

interface HydraLogoProps {
  className?: string;
  size?: number;
}

/**
 * Custom cyber-industrial multi-headed Hydra crest emblem for Project Storm X Nexus.
 */
export const HydraLogo: React.FC<HydraLogoProps> = ({ className = '', size = 84 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Hydra Command Emblem"
    >
      <defs>
        <linearGradient id="hydraShieldGrad" x1="16" y1="10" x2="104" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#070d18" />
        </linearGradient>
        <linearGradient id="hydraNeonGrad" x1="20" y1="18" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#10b981" />
        </linearGradient>
      </defs>

      {/* Outer Hexagonal Naval Defense Crest */}
      <path
        d="M60 6L106 26V62C106 89 86 107 60 115C34 107 14 89 14 62V26L60 6Z"
        fill="url(#hydraShieldGrad)"
        stroke="url(#hydraNeonGrad)"
        strokeWidth="2.2"
      />
      <path
        d="M60 12L100 29.5V61.5C100 84.8 82.8 100.8 60 108C37.2 100.8 20 84.8 20 61.5V29.5L60 12Z"
        stroke="#1e293b"
        strokeWidth="1.2"
      />

      {/* Base Tidal Wave Collar */}
      <path
        d="M30 84C38 78 46 86 54 81C58 78.5 62 78.5 66 81C74 86 82 78 90 84"
        stroke="#22d3ee"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Left Hydra Neck & Angular Serpent Head */}
      <path
        d="M52 79C44 68 38 56 39 42L31 35L41 31L48 39C47 51 50 62 56 75"
        fill="#0d1b2a"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="40.5" cy="36.5" r="1.7" fill="#22d3ee" />

      {/* Right Hydra Neck & Angular Serpent Head */}
      <path
        d="M68 79C76 68 82 56 81 42L89 35L79 31L72 39C73 51 70 62 64 75"
        fill="#0d1b2a"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="79.5" cy="36.5" r="1.7" fill="#22d3ee" />

      {/* Center Apex Hydra Neck & Crowned Head */}
      <path
        d="M56 80V44L49 32L60 21L71 32L64 44V80Z"
        fill="#10253a"
        stroke="url(#hydraNeonGrad)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Hydra Crest Crown & Eyes */}
      <path d="M55 29L60 24L65 29" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="56.5" cy="35" r="1.7" fill="#22d3ee" />
      <circle cx="63.5" cy="35" r="1.7" fill="#22d3ee" />

      {/* Lower Core Anchor */}
      <path d="M46 92H74" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M53 98H67" stroke="#22d3ee" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
};
