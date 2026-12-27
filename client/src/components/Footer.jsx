import React from 'react';
import { ORG_DETAILS } from '../constants/translations';
import { CreditCard, ShieldCheck, Lock, UserPlus } from 'lucide-react';

const Footer = ({ onNavigate }) => {
  return (
    <footer className="relative z-[5] border-t border-gold-500/30 bg-[#6b0d14] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 text-center text-xs leading-relaxed sm:text-sm">
        <p className="font-medium text-amber-100">
          {ORG_DETAILS.headOfficeKn}
        </p>
        <p className="mt-1 opacity-90 text-amber-200">
          {ORG_DETAILS.email} · {ORG_DETAILS.helpline}
        </p>

        {/* Quick Portal Access Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
          <button
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-amber-200 hover:text-white border border-gold-500/30 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-gold-400" />
            <span>ನೋಂದಣಿ ಫಾರ್ಮ್ / Registration</span>
          </button>

          <button
            onClick={() => onNavigate('idcard')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-amber-200 hover:text-white border border-gold-500/30 transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5 text-gold-400" />
            <span>ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ / Digital ID</span>
          </button>

          <button
            onClick={() => onNavigate('verify')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-amber-200 hover:text-white border border-gold-500/30 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
            <span>ಕ್ಯೂಆರ್ ಪರಿಶೀಲನೆ / Verify Card</span>
          </button>

          <button
            onClick={() => {
              onNavigate('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#4a0b0b] hover:bg-[#5e0d0d] text-gold-200 hover:text-white border border-[#d4af37] shadow-md transition-all duration-300 hover:ring-2 hover:ring-[#d4af37]/40 cursor-pointer font-semibold text-xs"
            title="Super Admin Login / ಸೂಪರ್ ಆಡ್ಮಿನ್ ಲಾಗಿನ್"
          >
            <ShieldCheck className="w-4 h-4 text-[#d4af37]" />
            <span>Super Admin Login / ಸೂಪರ್ ಆಡ್ಮಿನ್ ಲಾಗಿನ್</span>
          </button>
        </div>

        <div className="gold-rule mx-auto my-4 w-32"></div>

        <p className="text-amber-100/90 font-medium">
          © 2026 {ORG_DETAILS.nameEn} - All Rights Reserved.
        </p>
        <p className="mt-1 text-amber-200/90 font-kannada font-semibold">
          © 2026 {ORG_DETAILS.nameKn} - ಸರ್ವ ಹಕ್ಕುಗಳನ್ನೂ ಕಾಯ್ದಿರಿಸಲಾಗಿದೆ.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
