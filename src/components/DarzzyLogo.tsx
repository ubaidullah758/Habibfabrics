import React from 'react';

interface DarzzyLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  variant?: 'light' | 'dark' | 'white';
  showTagline?: boolean;
  className?: string;
}

export const DarzzyLogo: React.FC<DarzzyLogoProps> = ({
  size = 'md',
  variant = 'light',
  showTagline = false,
  className = '',
}) => {
  const iconConfig = {
    sm: { box: 'w-7 h-7 rounded-[8px]', text: 'text-sm sm:text-base', tagline: 'text-[9px]', gap: 'gap-2' },
    md: { box: 'w-9 h-9 sm:w-10 sm:h-10 rounded-[10px] sm:rounded-[12px]', text: 'text-base sm:text-lg', tagline: 'text-[10px]', gap: 'gap-2.5' },
    lg: { box: 'w-12 h-12 rounded-[14px]', text: 'text-xl', tagline: 'text-xs', gap: 'gap-3' },
    xl: { box: 'w-14 h-14 rounded-[16px]', text: 'text-2xl', tagline: 'text-sm', gap: 'gap-3.5' },
    '2xl': { box: 'w-20 h-20 rounded-[22px]', text: 'text-3xl sm:text-4xl', tagline: 'text-base', gap: 'gap-4' },
  }[size];

  const isWhiteOrDark = variant === 'dark' || variant === 'white';
  const textColor = isWhiteOrDark ? 'text-white' : 'text-[#0B1F3A]';
  const taglineColor = isWhiteOrDark ? 'text-[#E4B334]' : 'text-[#A6770C]';

  return (
    <div className={`inline-flex items-center ${iconConfig.gap} select-none ${className}`}>
      <img
        src="/habib-fabrics-icon.svg"
        alt="HABIB FABRICS"
        className={`${iconConfig.box} object-cover shrink-0 shadow-xs ring-1 ring-[#C89214]/40`}
        draggable={false}
      />

      <div className="flex flex-col justify-center min-w-0 leading-tight">
        <span
          className={`font-black tracking-[0.04em] leading-none uppercase whitespace-nowrap ${iconConfig.text} ${textColor}`}
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          HABIB FABRICS
        </span>
        {showTagline && (
          <span
            className={`${iconConfig.tagline} font-bold tracking-[0.08em] leading-none uppercase mt-1.5 whitespace-nowrap ${taglineColor}`}
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            &amp; Tailoring Shop
          </span>
        )}
      </div>
    </div>
  );
};
