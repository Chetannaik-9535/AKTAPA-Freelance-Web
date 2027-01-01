import React, { useEffect, useId, useRef, useState } from 'react';
import { ORG_DETAILS, PAYMENT_CONFIG } from '../constants/translations';
import { CreditCard, ShieldCheck, UserPlus, X } from 'lucide-react';

const POLICY_DOCS = {
  terms: {
    title: 'Terms & Conditions / ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
    sections: [
      {
        heading: '1. Entity & Purpose',
        body: `${ORG_DETAILS.nameEn} (${ORG_DETAILS.regNo}) operates this official portal for member enrollment and issuance of Digital Identity Cards for Archakas and Purohits of the Three Traditions across Karnataka.`
      },
      {
        heading: '2. Membership Fee (Fixed ₹200)',
        body: `A fixed membership registration fee of ₹${PAYMENT_CONFIG.feeFormatted} INR (Rupees Two Hundred Only) applies uniformly to all categories. Payment is processed securely via Razorpay.`
      },
      {
        heading: '3. Accurate Declaration & Single Aadhar Rule',
        body: 'Applicants must submit accurate personal details, a genuine passport photograph (max 2 MB), and their own valid 12-digit Aadhar number (one registration per Aadhar number). Fraudulent or duplicate submissions may result in membership cancellation.'
      }
    ]
  },
  privacy: {
    title: 'Privacy Policy / ಗೌಪ್ಯತಾ ನೀತಿ',
    sections: [
      {
        heading: '1. Information Collected',
        body: 'We collect applicant name, date of birth, gotra, blood group, contact numbers, address/district/taluk, passport photo, and masked/verification Aadhar details strictly for Association membership verification and Digital ID card issuance.'
      },
      {
        heading: '2. Payment Security',
        body: 'All online payments of ₹200.00 are processed directly by Razorpay under PCI-DSS compliant encryption. AKTAPA does not store your UPI PIN, bank login credentials, or card numbers on its servers.'
      },
      {
        heading: '3. Data Protection & Usage',
        body: `Member details are never sold or shared with third-party marketers. Public QR verification displays only official membership validity and ID details. For privacy queries, email ${ORG_DETAILS.email}.`
      }
    ]
  },
  refund: {
    title: 'No Refund & Cancellation Policy / ಮರುಪಾವತಿ ಮತ್ತು ರದ್ದತಿ ಇಲ್ಲದ ನೀತಿ',
    sections: [
      {
        heading: '1. Strict No Refund Policy / ಮರುಪಾವತಿ ಇಲ್ಲದ ನೀತಿ',
        body: `ಸದಸ್ಯತ್ವ ನೋಂದಣಿ ಶುಲ್ಕ ₹${PAYMENT_CONFIG.feeFormatted} ಸಂಪೂರ್ಣವಾಗಿ ಮರುಪಾವತಿಸಲಾಗದು / All membership registration fees (fixed ₹${PAYMENT_CONFIG.feeFormatted} INR) paid to ${ORG_DETAILS.acronym} are strictly non-refundable and will not be refunded under any circumstances.`
      },
      {
        heading: '2. No Cancellation Policy / ರದ್ದತಿ ಅವಕಾಶವಿಲ್ಲ',
        body: 'ಪಾವತಿ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಸದಸ್ಯತ್ವ ನೋಂದಣಿಯನ್ನು ರದ್ದುಗೊಳಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ / Membership applications and Digital ID Card registrations cannot be cancelled or transferred after payment is completed.'
      },
      {
        heading: '3. Verify Details Before Paying / ಪಾವತಿಗೆ ಮುನ್ನ ಪರಿಶೀಲಿಸಿ',
        body: `ದಯವಿಟ್ಟು ₹${PAYMENT_CONFIG.feeFormatted} ಪಾವತಿಸುವ ಮೊದಲು ನಿಮ್ಮ ಹೆಸರು, ಆಧಾರ್ ಸಂಖ್ಯೆ, ಗೋತ್ರ ಮತ್ತು ಭಾವಚಿತ್ರವನ್ನು ಸರಿಯಾಗಿ ಪರಿಶೀಲಿಸಿ / Please verify all details carefully before making the ₹${PAYMENT_CONFIG.feeFormatted} payment. Failed, declined, or insufficient-funds attempts do not generate an ID card.`
      }
    ]
  },
  contact: {
    title: 'Contact Us & Fee Disclosure / ಸಂಪರ್ಕ ಮತ್ತು ಶುಲ್ಕ ವಿವರ',
    sections: [
      {
        heading: 'Registered Office & Legal Identity',
        body: `${ORG_DETAILS.nameEn} (${ORG_DETAILS.nameKn}) · ${ORG_DETAILS.regNo} · ${ORG_DETAILS.govtApproval}.`
      },
      {
        heading: 'Address / ವಿಳಾಸ',
        body: `${ORG_DETAILS.headOfficeKn} (${ORG_DETAILS.headOfficeEn})`
      },
      {
        heading: 'Helpline, Email & Official Fee',
        body: `Official Email: ${ORG_DETAILS.email} · Helpline Numbers: ${ORG_DETAILS.helpline} · Official Membership Fee: Fixed ₹${PAYMENT_CONFIG.feeFormatted} INR.`
      }
    ]
  }
};

const Footer = ({ onNavigate }) => {
  const [activePolicyKey, setActivePolicyKey] = useState(null);
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const headingId = useId();

  // Support direct policy URL param access (?policy=terms|privacy|refund|contact)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const policy = params.get('policy');
    if (policy && POLICY_DOCS[policy]) {
      setActivePolicyKey(policy);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activePolicyKey) {
      if (!dialog.open) {
        dialog.showModal();
      }
      closeBtnRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activePolicyKey]);

  // Fallback for browsers without native <dialog closedby="any"> support (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const currentDoc = activePolicyKey ? POLICY_DOCS[activePolicyKey] : null;

  return (
    <footer className="relative z-[5] border-t border-gold-500/30 bg-[#6b0d14] text-white">
      <div className="mx-auto max-w-4xl px-4 py-8 text-center text-xs leading-relaxed sm:text-sm">
        <p className="font-medium text-amber-100">{ORG_DETAILS.headOfficeKn}</p>
        <p className="mt-1 opacity-90 text-amber-200">
          {ORG_DETAILS.email} · {ORG_DETAILS.helpline}
        </p>

        {/* Quick Portal Access Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-amber-200 hover:text-white border border-gold-500/30 transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-gold-400" />
            <span>ನೋಂದಣಿ ಫಾರ್ಮ್ / Registration</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('idcard')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-amber-200 hover:text-white border border-gold-500/30 transition-colors cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-gold-400" />
            <span>ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ / Digital ID</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('verify')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/40 text-amber-200 hover:text-white border border-gold-500/30 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
            <span>ಕ್ಯೂಆರ್ ಪರಿಶೀಲನೆ / Verify Card</span>
          </button>

          <button
            type="button"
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

        {/* Compliance & Payment Gateway Policy Links */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] sm:text-xs text-amber-200/90">
          <button
            type="button"
            onClick={() => setActivePolicyKey('terms')}
            className="underline underline-offset-2 hover:text-white cursor-pointer"
          >
            Terms &amp; Conditions
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActivePolicyKey('privacy')}
            className="underline underline-offset-2 hover:text-white cursor-pointer"
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActivePolicyKey('refund')}
            className="underline underline-offset-2 hover:text-white cursor-pointer"
          >
            Refund &amp; Cancellation Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActivePolicyKey('contact')}
            className="underline underline-offset-2 hover:text-white cursor-pointer"
          >
            Contact Us &amp; Fee (₹200)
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

      {/* Native Accessible Modal Dialog for KYC Policies */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby={headingId}
        onClose={() => {
          if (dialogRef.current) {
            dialogRef.current.returnValue = '';
          }
          setActivePolicyKey(null);
        }}
        className="m-auto w-[92vw] max-w-xl rounded-2xl border-2 border-[#C8922A] bg-[#FFFDF8] p-0 text-left text-slate-900 shadow-2xl"
      >
        {currentDoc && (
          <div className="flex max-h-[82vh] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-gold-400/50 bg-[#6b0d14] px-5 py-3.5 text-white">
              <h1 id={headingId} className="font-kannada text-sm sm:text-base font-bold text-amber-200">
                {currentDoc.title}
              </h1>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setActivePolicyKey(null)}
                aria-label="Close policy dialog"
                className="rounded-lg p-1 text-amber-200 hover:bg-black/25 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4 space-y-3.5 text-xs sm:text-sm leading-relaxed">
              {currentDoc.sections.map((sec) => (
                <div key={sec.heading} className="rounded-xl border border-gold-300/60 bg-white p-3.5 shadow-xs">
                  <h2 className="font-bold text-maroon-950 mb-1">{sec.heading}</h2>
                  <p className="text-slate-700">{sec.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </dialog>
    </footer>
  );
};

export default Footer;
