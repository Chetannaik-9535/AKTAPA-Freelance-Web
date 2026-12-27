import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { ORG_DETAILS } from '../constants/translations';

const Header = ({ activeTab, setActiveTab }) => {
  return (
    <header className="relative z-[5] overflow-hidden border-b border-gold-500/30 text-white shadow-lg">
      {/* Auspicious Saffron-Maroon Gradient Banner matching the sacred emblem aesthetic */}
      <div className="bg-gradient-to-br from-[#c45500] via-[#8b111b] to-[#500a0f] py-6 sm:py-8 px-4">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2.5 text-center">
          
          {/* Logo Emblem (First Media) */}
          <div 
            onClick={() => {
              if (setActiveTab) setActiveTab('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group cursor-pointer block"
            title={ORG_DETAILS.nameEn}
          >
            <img 
              src="/assets/logo.jpeg" 
              alt="AKTAPA Association Emblem" 
              className="size-24 sm:size-32 rounded-full border-4 border-gold-500 bg-white object-cover shadow-temple transition-transform duration-300 group-hover:scale-105"
            />
          </div>

          {/* Association Title in Kannada */}
          <div 
            onClick={() => {
              if (setActiveTab) setActiveTab('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="cursor-pointer hover:opacity-95 transition-opacity"
          >
            <h1 className="text-balance text-lg sm:text-2xl md:text-3xl font-extrabold leading-snug font-serif text-white tracking-wide font-kannada drop-shadow-sm">
              {ORG_DETAILS.nameKn}
            </h1>
          </div>

          {/* Association Title in English */}
          <p className="text-balance text-xs sm:text-sm md:text-base font-bold text-amber-200 tracking-wider max-w-3xl drop-shadow-xs">
            {ORG_DETAILS.nameEn}
          </p>

          {/* Auspicious Gold Rule Divider */}
          <div className="gold-rule w-44 my-1.5"></div>

          {/* Approved By Karnataka Govt Badge & Registration No & Super Admin Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
            <span className="rounded-full bg-[#52080e] border border-gold-400 px-4 py-1 text-xs sm:text-sm font-bold tracking-wider text-amber-200 shadow-md">
              {ORG_DETAILS.govtApproval}
            </span>
            <span className="rounded-full bg-black/50 border border-gold-400/80 px-4 py-1 text-xs sm:text-sm font-bold tracking-wider text-amber-200 shadow-md font-mono">
              {ORG_DETAILS.regNo}
            </span>
            <button
              onClick={() => {
                if (setActiveTab) setActiveTab('admin');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#4a0b0b] hover:bg-[#5e0d0d] text-gold-200 hover:text-white border border-[#d4af37] shadow-md transition-all duration-300 hover:ring-2 hover:ring-[#d4af37]/40 cursor-pointer font-semibold text-xs"
              title="Super Admin Login / ಸೂಪರ್ ಆಡ್ಮಿನ್ ಲಾಗಿನ್"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Super Admin Login / ಸೂಪರ್ ಆಡ್ಮಿನ್ ಲಾಗಿನ್</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
