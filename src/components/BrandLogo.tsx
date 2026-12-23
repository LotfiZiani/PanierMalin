import React from 'react';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-[#1F6B48] flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Smart grocery basket */}
          <path
            d="M7.5 16.5H28.5L26 26.5C25.7 27.7 24.6 28.5 23.4 28.5H12.6C11.4 28.5 10.3 27.7 10 26.5L7.5 16.5Z"
            stroke="#FAF8F3"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M12.5 16.5L15.8 10.5" stroke="#FAF8F3" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M23.5 16.5L20.2 10.5" stroke="#FAF8F3" strokeWidth="2.2" strokeLinecap="round" />
          {/* Fresh leaf accent */}
          <path
            d="M18 13C18 9.2 21.2 6.8 25 7.2C24.8 11 22.1 13.6 18 13Z"
            fill="#7CE4A8"
          />
          {/* Euro spark line */}
          <path d="M15 22.5H21" stroke="#F6C86E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display font-bold text-[19px] tracking-tight text-[#12372A]">
            Panier<span className="text-[#1B7A4E]">Malin</span>
          </div>
          <div className="text-[11px] font-medium text-[#5A6B62] tracking-wide">
            Courses & Budget · France
          </div>
        </div>
      )}
    </div>
  );
};
