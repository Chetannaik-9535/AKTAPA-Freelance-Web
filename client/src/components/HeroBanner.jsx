import React from 'react';

const HeroBanner = () => {
  return (
    <div className="pt-6 pb-2 px-4">
      {/* About the Union panel matching akapbks.com */}
      <section className="panel mx-auto max-w-3xl p-5 sm:p-7 text-center bg-white/95 rounded-2xl border border-gold-500/40 shadow-temple">
        <h2 className="text-xl font-semibold text-maroon-900 sm:text-2xl font-serif">
          ಸಂಘದ ಪರಿಚಯ / About the Union
        </h2>

        <div className="gold-rule mx-auto my-3 w-28"></div>

        <p className="text-sm sm:text-base leading-relaxed text-slate-800 font-kannada font-medium">
          ಅಖಿಲ ಕರ್ನಾಟಕದ ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರು ಮತ್ತು ಪುರೋಹಿತರ ಹಿತರಕ್ಷಣೆ, ಗೌರವ ಮತ್ತು ಕಲ್ಯಾಣಕ್ಕಾಗಿ ಈ ಸಂಘವು ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತಿದೆ. ಸದಸ್ಯರಾಗಿ ನೋಂದಾಯಿಸಿಕೊಂಡು ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ಗುರುತಿನ ಚೀಟಿಯನ್ನು ಪಡೆಯಿರಿ.
        </p>
        <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600">
          The association works for the dignity, welfare, protection and recognition of Archakas and Purohitas of the Three Traditions (Trimathasthas) across Karnataka. Register as a member below and receive your official digital identity card.
        </p>
      </section>
    </div>
  );
};

export default HeroBanner;
