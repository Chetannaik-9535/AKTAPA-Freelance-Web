import React from 'react';
import { Award, Crown, Sparkles } from 'lucide-react';
import { PRIMARY_LEADERS, CAROUSEL_OFFICE_BEARERS } from '../constants/dignitaries';
import { ORG_DETAILS } from '../constants/translations';

const LeadershipCarousel = () => {
  // Double list for completely seamless non-stop infinite loop
  const displayItems = [...CAROUSEL_OFFICE_BEARERS, ...CAROUSEL_OFFICE_BEARERS];

  return (
    <section className="mt-5 mb-8 px-2 sm:px-4">
      {/* Sacred Gayatri Devi & Trimathastha Acharyas Showcase (White Card Reference Layout) */}
      <div
        aria-label="ಶ್ರೀ ಗಾಯತ್ರಿ ದೇವಿ ಮತ್ತು ತ್ರಿಮತಸ್ಥ ಆಚಾರ್ಯರು / Sri Gayatri Devi and Trimathastha Acharyas"
        className="mx-auto mb-5 max-w-[350px] sm:max-w-[480px] bg-white rounded-2xl border-2 border-gold-500 shadow-temple px-3.5 py-3 sm:px-5 sm:py-4"
      >
        <div className="flex justify-center mb-2 sm:mb-2.5">
          <img
            src="/assets/gayatri_devi.jpg"
            alt="ಶ್ರೀ ಗಾಯತ್ರಿ ದೇವಿ / Sri Gayatri Devi"
            width={926}
            height={1136}
            className="block h-[96px] sm:h-[126px] w-auto aspect-[926/1136] object-contain rounded-md border border-gold-400/50 shadow-xs"
            loading="eager"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end">
          <div className="flex justify-center">
            <img
              src="/assets/adi_shankaracharya.jpg"
              alt="ಶ್ರೀ ಆದಿ ಶಂಕರಾಚಾರ್ಯರು / Sri Adi Shankaracharya"
              width={816}
              height={1162}
              className="block h-[96px] sm:h-[128px] w-auto max-w-full aspect-[816/1162] object-contain object-bottom"
              loading="eager"
            />
          </div>
          <div className="flex justify-center">
            <img
              src="/assets/ramanujacharya.jpg"
              alt="ಶ್ರೀ ರಾಮಾನುಜಾಚಾರ್ಯರು / Sri Ramanujacharya"
              width={1400}
              height={1568}
              className="block h-[96px] sm:h-[128px] w-auto max-w-full aspect-[1400/1568] object-contain object-bottom"
              loading="eager"
            />
          </div>
          <div className="flex justify-center">
            <img
              src="/assets/madhvacharya.jpg"
              alt="ಶ್ರೀ ಮಧ್ವಾಚಾರ್ಯರು / Sri Madhvacharya"
              width={264}
              height={294}
              className="block h-[96px] sm:h-[128px] w-auto max-w-full aspect-[264/294] object-contain object-bottom"
              loading="eager"
            />
          </div>
        </div>
      </div>

      {/* Section Title matching temple aesthetic */}
      <div className="text-center mb-6">
        <h2 className="text-xl font-bold text-amber-300 sm:text-2xl font-serif drop-shadow-md">
          ರಾಜ್ಯ ಪದಾಧಿಕಾರಿಗಳು / State Leadership
        </h2>
        <div className="gold-rule mx-auto my-2 w-32"></div>

        {/* Highlighted text in pure #ffffff */}
        <p 
          className="text-xs sm:text-sm md:text-base font-bold font-kannada max-w-2xl mx-auto drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] bg-black/50 backdrop-blur-xs py-1.5 px-4 rounded-full border border-white/20 inline-block"
          style={{ color: '#ffffff' }}
        >
          {ORG_DETAILS.nameKn} - ಗೌರವಾನ್ವಿತ ನಾಯಕತ್ವ
        </p>
      </div>

      {/* 1. FIXED TOP 5 LEADERS: Balanced 5-column row layout */}
      <div className="mx-auto max-w-6xl mb-8">
        <div className="text-center mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-maroon-900/90 text-amber-200 border border-gold-400/60 text-[11px] font-bold shadow-sm font-kannada">
            <Crown className="w-3.5 h-3.5 text-gold-400" />
            <span>ಸಂಸ್ಥಾಪಕ ರಾಜ್ಯಾಧ್ಯಕ್ಷರು ಮತ್ತು ರಾಜ್ಯ ಪ್ರಧಾನ ಕಾರ್ಯದರ್ಶಿಗಳು</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 items-stretch justify-items-center">
          {PRIMARY_LEADERS.map((person) => (
            <div
              key={person.id}
              className="group w-full max-w-[260px] sm:max-w-[240px] lg:max-w-none h-full bg-white rounded-2xl border-[2.5px] border-gold-500 shadow-temple overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 flex flex-col"
            >
              {/* Photo Frame - Adjustable Proportional Height */}
              <div
                className={`relative aspect-[4/3.6] w-full overflow-hidden ${
                  person.photoFit === 'contain' ? 'bg-white' : 'bg-stone-100'
                } border-b-2 border-gold-500/70`}
              >
                <img
                  src={person.photo}
                  alt={person.nameKn}
                  className={`w-full h-full ${
                    person.photoFit === 'contain'
                      ? 'object-contain object-center'
                      : `object-cover ${person.photoPosition || 'object-top'}`
                  } transition-transform duration-500 group-hover:scale-105`}
                  loading="eager"
                />
                
                {/* Gradient vignette */}
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/70 to-transparent pointer-events-none z-[2]"></div>

                {/* Badge top right */}
                <div className="absolute top-1.5 right-1.5 max-w-[85%] z-[3]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-maroon-950/90 backdrop-blur-xs border border-gold-400 px-1.5 py-0.5 text-[6.8px] xl:text-[7.5px] font-bold text-amber-200 shadow-sm max-w-full">
                    <Award className="w-2.5 h-2.5 text-gold-400 shrink-0" />
                    <span className="truncate">{person.badge}</span>
                  </span>
                </div>
              </div>

              {/* Caption Bar */}
              <div className="flex-1 flex flex-col justify-center bg-gradient-to-b from-[#6b0d14] via-[#52080e] to-[#3b0408] px-2 py-2 text-center text-white">
                <p className="font-kannada text-xs xl:text-[13px] font-bold text-amber-200 leading-snug drop-shadow-xs">
                  {person.nameKn}
                </p>
                <p className="text-[9px] xl:text-[9.5px] font-bold text-amber-300 tracking-wide uppercase mt-0.5 leading-tight">
                  {person.nameEn}
                </p>
                
                {/* Gold Rule */}
                <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent mx-auto my-1 opacity-80"></div>

                <div className="inline-block mx-auto bg-black/40 border border-gold-500/50 rounded-xl px-2 py-1 w-full">
                  <p className="font-kannada text-[9.5px] xl:text-[10px] font-bold text-white leading-tight">
                    {person.titleKn}
                  </p>
                  <p className="text-[8px] xl:text-[8.5px] text-amber-200/95 font-medium leading-tight mt-0.5">
                    {person.titleEn}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. DYNAMIC CONTINUOUS OFFICE-BEARERS CAROUSEL - DOES NOT STOP, KEEPS MOVING SLOWLY */}
      <div className="mx-auto max-w-6xl relative">
        {/* Controls Header - Clean, without any speed badge */}
        <div className="flex items-center justify-between gap-3 mb-3 px-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-amber-200 font-serif drop-shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              <span>ರಾಜ್ಯ ಪದಾಧಿಕಾರಿಗಳ ಮಂಡಳಿ / State Executive Council</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-amber-300 bg-maroon-950/80 px-2.5 py-0.5 rounded-full border border-gold-500/30">
              {CAROUSEL_OFFICE_BEARERS.length} ಪದಾಧಿಕಾರಿಗಳು
            </span>
          </div>
        </div>

        {/* Continuous Non-Stop Slow Motion Track */}
        <div className="overflow-hidden py-2 mask-gradient relative">
          <div className="animate-continuous-slow items-stretch">
            {displayItems.map((person, idx) => (
              <div 
                key={`${person.id}-${idx}`} 
                className="w-[215px] sm:w-[230px] flex-shrink-0 px-2 flex"
              >
                <div className="w-full h-full bg-white rounded-xl border-2 border-gold-500 shadow-lg overflow-hidden group transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 flex flex-col">
                  {/* Photo Frame - Compact Height */}
                  <div className="relative aspect-[4/3.8] w-full overflow-hidden bg-stone-100 border-b border-gold-500/70 shrink-0">
                    <img
                      src={person.photo}
                      alt={person.nameKn}
                      className={`w-full h-full object-cover ${person.photoPosition || 'object-top'} transition-transform duration-500 group-hover:scale-105`}
                      loading="lazy"
                    />

                    {/* Gradient vignette */}
                    <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/70 to-transparent pointer-events-none"></div>

                    {/* Badge top right */}
                    <div className="absolute top-1.5 right-1.5 max-w-[88%]">
                      <span className="inline-flex items-center gap-1 rounded-full bg-maroon-950/90 backdrop-blur-xs border border-gold-400/80 px-2 py-0.5 text-[7.5px] font-bold text-amber-200 shadow-sm max-w-full">
                        <Award className="w-2.5 h-2.5 text-gold-400 shrink-0" />
                        <span className="truncate">{person.badge}</span>
                      </span>
                    </div>
                  </div>

                  {/* Caption Bar - Flexible uniform height, full name & designation visible without clipping */}
                  <div className="flex-1 flex flex-col justify-center bg-gradient-to-b from-[#6b0d14] via-[#52080e] to-[#3b0408] px-2 py-2 text-center text-white">
                    <p className="font-kannada text-[11.5px] sm:text-xs font-black text-amber-200 leading-snug drop-shadow-xs">
                      {person.nameKn}
                    </p>
                    <p className="text-[8.5px] sm:text-[9px] font-extrabold text-amber-300 tracking-wide uppercase mt-0.5 leading-tight">
                      {person.nameEn}
                    </p>

                    {/* Gold Rule */}
                    <div className="w-12 h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent mx-auto my-1 opacity-80"></div>

                    <div className="inline-block mx-auto bg-black/40 border border-gold-500/50 rounded-xl px-2 py-1 w-full">
                      <p className="font-kannada text-[9.5px] font-bold text-white leading-tight">
                        {person.titleKn}
                      </p>
                      <p className="text-[8px] text-amber-200/95 font-medium leading-tight mt-0.5">
                        {person.titleEn}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default LeadershipCarousel;
