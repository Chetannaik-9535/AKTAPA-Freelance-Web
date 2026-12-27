import React, { useState, useEffect, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  ShieldCheck,
  Lock,
  Smartphone,
  Copy,
  Check,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  Upload,
  AlertCircle,
  Clock,
  Landmark
} from 'lucide-react';
import { toast } from 'sonner';
import { PAYMENT_CONFIG } from '../constants/translations';
import {
  sindoorMandalaFrameStyle,
  omWatermarkStyle,
  TopDeepamRow,
  OrnateCorner,
  HinduEdgeDecor
} from './SacredCardDecor';
import api, { getFullPhotoUrl } from '../services/api';

const PAYMENT_APPS = [
  {
    id: 'GPAY',
    label: 'Google Pay (₹200)',
    subtitle: 'Instant GPay UPI',
    key: 'gpay',
    accent: 'border-blue-500/60 bg-blue-50/90 hover:bg-blue-100 text-blue-950'
  },
  {
    id: 'PHONEPE',
    label: 'PhonePe (₹200)',
    subtitle: 'Instant PhonePe UPI',
    key: 'phonepe',
    accent: 'border-purple-500/60 bg-purple-50/90 hover:bg-purple-100 text-purple-950'
  },
  {
    id: 'PAYTM',
    label: 'Paytm (₹200)',
    subtitle: 'Instant Paytm UPI',
    key: 'paytm',
    accent: 'border-sky-500/60 bg-sky-50/90 hover:bg-sky-100 text-sky-950'
  },
  {
    id: 'NETBANKING',
    label: 'All UPI & Bank Apps (₹200)',
    subtitle: 'BHIM · KBL · SBI · HDFC · Any Bank',
    key: 'upi',
    accent: 'border-amber-500/70 bg-amber-50/90 hover:bg-amber-100 text-maroon-950'
  }
];

const PaymentCheckout = ({ checkoutSession, onPaymentSubmitted, onBackToRegister }) => {
  const [session, setSession] = useState(checkoutSession || null);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI_QR');
  const [utrNumber, setUtrNumber] = useState('');
  const [utrError, setUtrError] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const utrInputRef = useRef(null);
  const headingRef = useRef(null);

  useEffect(() => {
    setSession(checkoutSession || null);
    if (headingRef.current) {
      headingRef.current.focus();
    }
  }, [checkoutSession]);

  // Recover checkout session from URL query params if reloaded after mobile UPI app switch
  useEffect(() => {
    if (session) return;
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('order');
    const sig = params.get('sig');
    if (!orderId || !sig) {
      setSessionError(
        'ಪಾವತಿ ಸೆಷನ್ ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ನೋಂದಣಿ ಫಾರ್ಮ್ ನಿಂದ ಪ್ರಾರಂಭಿಸಿ / No active checkout session found. Please complete the registration form first.'
      );
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setLoadingSession(true);
        setSessionError('');
        const res = await api.get(`/payments/session/${encodeURIComponent(orderId)}`, {
          params: { sig }
        });
        if (!cancelled && res.data?.success) {
          setSession(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setSessionError(
            err.response?.data?.message ||
              'ಪಾವತಿ ಸೆಷನ್ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಫಾರ್ಮ್ ನಿಂದ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ / Payment session expired or invalid.'
          );
        }
      } finally {
        if (!cancelled) setLoadingSession(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [session]);

  // Live countdown timer for session expiry
  useEffect(() => {
    if (!session?.expiresAt) return;
    const updateTimer = () => {
      const rem = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    updateTimer();
    const id = setInterval(updateTimer, 1000);
    return () => clearInterval(id);
  }, [session?.expiresAt]);

  const formatTimer = (sec) => {
    const mins = Math.floor(sec / 60);
    const remSec = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(remSec).padStart(2, '0')}`;
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(PAYMENT_CONFIG.upiId);
      setCopiedUpi(true);
      toast.success(`UPI ID copied: ${PAYMENT_CONFIG.upiId}`);
      setTimeout(() => setCopiedUpi(false), 2500);
    } catch {
      toast.info(`Official UPI ID: ${PAYMENT_CONFIG.upiId}`);
    }
  };

  const handleAppLaunch = (app) => {
    setPaymentMethod(app.id);
    const targetUrl = session?.appLinks?.[app.key] || session?.upiUri;
    if (targetUrl) {
      toast.info(
        `Opening ${app.label} for fixed ₹${PAYMENT_CONFIG.feeAmount}.00 to ${PAYMENT_CONFIG.upiId}...`
      );
      window.location.href = targetUrl;
    }
  };

  const handleReceiptSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setReceiptFile(null);
      setReceiptPreview('');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      e.target.value = '';
      toast.error('ದಯವಿಟ್ಟು JPEG, PNG ಅಥವಾ WebP ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ / Please choose JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      e.target.value = '';
      toast.error('ರಸೀದಿ ಚಿತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Screenshot must be under 2 MB.');
      return;
    }
    setReceiptFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setReceiptPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!session) return;

    const cleanUtr = utrNumber.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{10,24}$/.test(cleanUtr)) {
      const msg =
        'ದಯವಿಟ್ಟು ನಿಮ್ಮ 12-ಅಂಕಿಯ UPI UTR / ವಹಿವಾಟು ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Please enter your valid 12-digit UPI UTR / Transaction Reference ID.';
      setUtrError(msg);
      utrInputRef.current?.focus();
      toast.error(msg);
      return;
    }

    try {
      setSubmitting(true);
      setUtrError('');

      const payload = new FormData();
      payload.append('orderId', session.orderId);
      payload.append('signature', session.signature);
      payload.append('utrNumber', cleanUtr);
      payload.append('paymentMethod', paymentMethod);
      // Fixed Rs. 200 fee enforced on server; sent only for integrity check
      payload.append('feeAmount', String(PAYMENT_CONFIG.feeAmount));
      if (receiptFile) {
        payload.append('paymentProof', receiptFile);
      }

      const res = await api.post('/payments/confirm', payload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data?.success && res.data?.member) {
        toast.success(
          '₹200 ಪಾವತಿ ವಿವರಗಳು ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲ್ಪಟ್ಟಿವೆ! / ₹200 payment details submitted for verification!'
        );
        if (onPaymentSubmitted) {
          onPaymentSubmitted(res.data.member);
        }
      } else {
        toast.error(res.data?.message || 'Payment submission failed');
      }
    } catch (err) {
      const data = err.response?.data;
      const msg = data?.message || 'ಪಾವತಿ ದೃಢೀಕರಣದಲ್ಲಿ ದೋಷ / Unable to confirm payment.';
      if (data?.field === 'utrNumber' || data?.code === 'DUPLICATE_UTR' || data?.code === 'INVALID_UTR') {
        setUtrError(msg);
        utrInputRef.current?.focus();
      }
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingSession) {
    return (
      <section className="my-10 mx-auto max-w-2xl bg-white rounded-2xl border-2 border-gold-500 p-10 text-center shadow-temple">
        <Loader2 className="w-9 h-9 animate-spin text-maroon-800 mx-auto mb-3" />
        <p className="font-kannada font-bold text-maroon-900">
          ಸುರಕ್ಷಿತ ₹200 ಪಾವತಿ ಪುಟವನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...
        </p>
        <p className="text-xs text-slate-600 mt-1">Loading secure Association payment checkout...</p>
      </section>
    );
  }

  if (!session || sessionError) {
    return (
      <section className="my-10 mx-auto max-w-xl bg-white rounded-2xl border-2 border-red-300 p-8 text-center shadow-xl">
        <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
        <h2 className="font-kannada font-bold text-lg text-maroon-950">
          ಪಾವತಿ ಸೆಷನ್ ಲಭ್ಯವಿಲ್ಲ / Checkout Session Unavailable
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-2">
          {sessionError || 'Please complete your membership registration form to initiate payment.'}
        </p>
        <button
          type="button"
          onClick={onBackToRegister}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6b0d14] hover:bg-[#52080e] text-white text-xs sm:text-sm font-bold shadow cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-gold-400" />
          <span>ನೋಂದಣಿ ಫಾರ್ಮ್ ಗೆ ಹಿಂತಿರುಗಿ / Back to Registration Form</span>
        </button>
      </section>
    );
  }

  const applicant = session.applicantSummary || {};
  const isMainLeader = applicant.registrationType === 'main_leader';

  return (
    <section className="mt-6 mb-12 px-2 sm:px-4">
      <div
        className="mx-auto w-full max-w-3xl rounded-[20px] p-[10px] sm:p-[13px] shadow-2xl relative overflow-hidden"
        style={sindoorMandalaFrameStyle}
      >
        <TopDeepamRow count={8} />

        <div
          className="relative w-full rounded-[12px] border-[2px] border-[#C8922A] p-4 sm:p-7 overflow-hidden"
          style={omWatermarkStyle}
        >
          <HinduEdgeDecor />
          <OrnateCorner className="absolute top-0 left-0 z-[2]" sizeClass="w-14 h-14 sm:w-18 sm:h-18" />
          <OrnateCorner className="absolute top-0 right-0 z-[2] rotate-90" sizeClass="w-14 h-14 sm:w-18 sm:h-18" />
          <OrnateCorner className="absolute bottom-0 left-0 z-[2] -rotate-90" sizeClass="w-14 h-14 sm:w-18 sm:h-18" />
          <OrnateCorner className="absolute bottom-0 right-0 z-[2] rotate-180" sizeClass="w-14 h-14 sm:w-18 sm:h-18" />

          <div className="relative z-10">
            {/* Step Progress Indicator */}
            <nav aria-label="Registration Progress" className="mb-4">
              <ol className="flex items-center justify-center gap-2 text-[11px] font-bold">
                <li className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-400">
                  1. Form Validated ✓
                </li>
                <li className="text-slate-400">→</li>
                <li
                  aria-current="step"
                  className="px-3 py-1 rounded-full bg-[#6b0d14] text-amber-200 border border-gold-400 shadow-xs"
                >
                  2. Pay ₹200 Online
                </li>
                <li className="text-slate-400">→</li>
                <li className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-300">
                  3. ID Card
                </li>
              </ol>
            </nav>

            {/* Heading */}
            <div className="text-center mb-4">
              <h2
                ref={headingRef}
                tabIndex={-1}
                className="font-kannada text-xl sm:text-2xl font-bold text-maroon-900 outline-none"
              >
                ಸಂಘದ ಅಧಿಕೃತ ಆನ್‌ಲೈನ್ ಪಾವತಿ / Association Official Payment
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">
                Same Fixed Membership Fee for All Members & Main Office Bearers
              </p>
            </div>

            {/* Applicant & Fixed Fee Lock Strip */}
            <div className="bg-white/95 rounded-xl border-2 border-gold-500 p-3.5 sm:p-4 shadow-md mb-5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                {applicant.photoUrl && (
                  <img
                    src={getFullPhotoUrl(applicant.photoUrl)}
                    alt={applicant.fullName || 'Applicant'}
                    className="w-12 h-14 rounded-lg object-cover object-top border-2 border-gold-500 shrink-0"
                  />
                )}
                <div className="min-w-0 text-left">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-kannada font-bold text-sm text-maroon-950 truncate">
                      {applicant.fullName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-maroon-900 border border-gold-400">
                      {isMainLeader ? 'Main People / Executive' : 'Normal Member'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                    {applicant.designation} · {applicant.district} · +91 {applicant.phone}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    Order: {session.orderId} · Aadhar: XXXX-XXXX-{applicant.aadharLast4}
                  </p>
                </div>
              </div>

              {/* Strictly Fixed Rs. 200 Amount Lock */}
              <div className="w-full sm:w-auto shrink-0 rounded-xl bg-gradient-to-br from-[#6b0d14] to-[#4a0408] text-white px-4 py-2.5 border border-gold-400 text-center shadow-sm">
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-200 uppercase tracking-wider">
                  <Lock className="w-3 h-3 text-gold-400" />
                  <span>Fixed Non-Editable Fee</span>
                </div>
                <p className="text-2xl font-black font-mono text-white leading-tight">
                  ₹{PAYMENT_CONFIG.feeFormatted}
                </p>
                <p className="text-[10px] text-amber-100 flex items-center justify-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 text-gold-300" />
                  <span>Expires in {formatTimer(secondsLeft)}</span>
                </p>
              </div>
            </div>

            {/* 2-Column Scanner & Direct UPI / NetBanking Apps */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              {/* Left: Association Fixed Rs. 200 Scanner */}
              <div className="bg-white rounded-2xl border-2 border-gold-500 p-4 sm:p-5 text-center shadow-lg">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-maroon-900 text-amber-200 text-[11px] font-bold mb-2.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-gold-400" />
                  <span>Scan & Pay Fixed ₹200.00</span>
                </div>

                {/* Live Fixed-200 Karnataka Bank UPI QR encoded straight from AKTAPASAMITHI@kbl params */}
                <div className="mx-auto w-[224px] p-3 rounded-xl border-2 border-gold-500 bg-white shadow-inner flex flex-col items-center">
                  <QRCodeCanvas
                    value={session.upiUri}
                    size={196}
                    level="H"
                    bgColor="#FFFFFF"
                    fgColor="#111827"
                    imageSettings={{
                      src: '/assets/logo.jpeg',
                      height: 36,
                      width: 36,
                      excavate: true
                    }}
                  />
                  <span className="mt-2 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-400 text-emerald-900 text-[11px] font-extrabold font-mono">
                    LOCKED AMOUNT: ₹200.00 ONLY
                  </span>
                </div>

                {/* UPI ID Copy Box + Official Scanner Thumbnail Verification */}
                <div className="mt-3 p-2.5 rounded-xl bg-sand-100 border border-gold-300 flex items-center justify-between gap-2 text-left">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={PAYMENT_CONFIG.scannerImage}
                      alt="Official Association KBL Scanner"
                      className="w-10 h-10 rounded border border-gold-400 object-contain bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold text-slate-500 uppercase">
                        Official Association UPI ID
                      </span>
                      <span className="block font-mono font-bold text-xs text-maroon-950 truncate">
                        {PAYMENT_CONFIG.upiId}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-gold-400 text-[11px] font-bold text-maroon-900 shrink-0 cursor-pointer"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-600 mt-2.5 leading-relaxed font-kannada">
                  Google Pay, PhonePe, Paytm, BHIM ಅಥವಾ ಯಾವುದೇ ಬ್ಯಾಂಕ್ ಆಪ್‌ನಿಂದ ಸ್ಕ್ಯಾನ್ ಮಾಡಿದಾಗ ₹200 ಮೊತ್ತ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಲಾಕ್ ಆಗಿ ಕಾಣಿಸುತ್ತದೆ.
                </p>
              </div>

              {/* Right: Direct Payment App Launchers + Strict UTR Proof Verification */}
              <div className="space-y-4">
                <div className="bg-white/95 rounded-2xl border border-gold-400 p-4 shadow-md">
                  <h3 className="text-sm font-bold text-maroon-950 flex items-center gap-1.5 mb-2">
                    <Smartphone className="w-4 h-4 text-maroon-800" />
                    <span>Pay ₹200 Directly via Banking / UPI Apps</span>
                  </h3>
                  <p className="text-[11px] text-slate-600 mb-3">
                    Tap any app on mobile to open directly with fixed ₹200 to {PAYMENT_CONFIG.upiId} (on PC, scan the QR on the left):
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_APPS.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => handleAppLaunch(app)}
                        className={`text-left px-3 py-2.5 rounded-xl border font-bold text-xs shadow-xs transition cursor-pointer ${app.accent} ${
                          paymentMethod === app.id ? 'ring-2 ring-maroon-800' : ''
                        }`}
                      >
                        <span className="block leading-tight">{app.label}</span>
                        <span className="block text-[10px] font-medium opacity-80 mt-0.5 leading-tight">
                          {app.subtitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Strict UTR Verification Form */}
                <form
                  noValidate
                  onSubmit={handleConfirmPayment}
                  className="bg-white rounded-2xl border-2 border-maroon-800/30 p-4 shadow-md space-y-3"
                >
                  <div className="flex items-center gap-2 border-b border-gold-200 pb-2">
                    <Landmark className="w-4 h-4 text-maroon-800 shrink-0" />
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-maroon-950">
                        ಪಾವತಿ ದೃಢೀಕರಣ / Confirm Payment Reference
                      </h3>
                      <p className="text-[10px] text-slate-600">
                        Enter your unique 12-digit UPI UTR / Reference ID after paying ₹200
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-1">
                    <label htmlFor="utrNumber" className="text-xs font-bold text-maroon-900">
                      12-ಅಂಕಿಯ UPI UTR / Ref ಸಂಖ್ಯೆ / 12-Digit UTR Number *
                    </label>
                    <input
                      ref={utrInputRef}
                      type="text"
                      id="utrNumber"
                      name="utrNumber"
                      value={utrNumber}
                      onChange={(e) => {
                        const clean = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
                        setUtrNumber(clean);
                        if (utrError) setUtrError('');
                      }}
                      required
                      minLength={10}
                      maxLength={24}
                      inputMode="text"
                      autoCorrect="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      aria-invalid={utrError ? 'true' : 'false'}
                      aria-describedby={utrError ? 'utr-error' : 'utr-help'}
                      placeholder="e.g. 412345678901"
                      className={`flex h-11 w-full rounded-lg border ${
                        utrError ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'
                      } px-3 font-mono text-sm font-bold tracking-wider focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500`}
                    />
                    <span id="utr-help" className="text-[10px] text-slate-500">
                      Shown in GPay (&quot;UPI transaction ID&quot;), PhonePe (&quot;UTR&quot;), Paytm (&quot;UPI Ref No&quot;). One UTR works once only.
                    </span>
                    {utrError && (
                      <span id="utr-error" role="alert" className="text-xs font-semibold text-red-600">
                        {utrError}
                      </span>
                    )}
                  </div>

                  {/* Optional Receipt Screenshot */}
                  <div className="grid gap-1">
                    <label htmlFor="paymentProof" className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5 text-maroon-700" />
                      <span>ಪಾವತಿ ರಸೀದಿ ಚಿತ್ರ / Payment Screenshot (Optional, Max 2 MB)</span>
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="file"
                        id="paymentProof"
                        name="paymentProof"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleReceiptSelect}
                        className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs file:border-0 file:bg-gold-500 file:text-maroon-950 file:font-bold file:text-xs file:rounded file:px-2 file:py-1 file:cursor-pointer"
                      />
                      {receiptPreview && (
                        <img
                          src={receiptPreview}
                          alt="Payment Screenshot Preview"
                          className="w-10 h-10 rounded-lg object-cover border border-gold-500 shrink-0"
                        />
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || secondsLeft === 0}
                    className="w-full flex items-center justify-center gap-2 bg-[#6b0d14] hover:bg-[#52080e] text-white font-bold py-3 px-5 rounded-xl shadow-temple transition cursor-pointer disabled:opacity-70 text-xs sm:text-sm"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-gold-300" />
                        <span>ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ... / Submitting ₹200 Payment...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-gold-400" />
                        <span>₹200 ಪಾವತಿ ದೃಢೀಕರಿಸಿ / Submit ₹200 Payment & Continue</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onBackToRegister}
                    className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-maroon-900 py-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Edit Registration Details</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PaymentCheckout;
