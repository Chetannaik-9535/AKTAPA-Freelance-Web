import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ShieldCheck,
  Lock,
  Smartphone,
  QrCode,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Clock,
  RotateCcw,
  CreditCard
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

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

let razorpayScriptPromise = null;
const loadRazorpayCheckoutScript = () => {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'), { once: true });
      existing.addEventListener('error', () => {
        razorpayScriptPromise = null;
        resolve(false);
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay === 'function');
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
};

const POPULAR_INDIAN_APPS = [
  'Google Pay',
  'Paytm',
  'PhonePe',
  'BHIM UPI',
  'CRED / Amazon Pay',
  'All Bank UPI Apps & QR'
];

const PaymentCheckout = ({ checkoutSession, onPaymentSubmitted, onBackToRegister }) => {
  const [session, setSession] = useState(checkoutSession || null);
  const [loadingSession, setLoadingSession] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [openingGateway, setOpeningGateway] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const headingRef = useRef(null);
  const autoLaunchedOrderRef = useRef(null);
  const completedRef = useRef(false);
  const failedDuringModalRef = useRef(false);
  const razorpayInstanceRef = useRef(null);

  useEffect(() => {
    setSession(checkoutSession || null);
    setPaymentError(checkoutSession?.lastFailure?.message || '');
    completedRef.current = false;
    failedDuringModalRef.current = false;
    if (headingRef.current) {
      headingRef.current.focus();
    }
  }, [checkoutSession]);

  // Recover checkout session from URL query params (or unlock ID card if already settled via webhook)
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
        if (cancelled) return;

        if (res.data?.alreadyCompleted && res.data?.member) {
          completedRef.current = true;
          if (onPaymentSubmitted) onPaymentSubmitted(res.data.member);
          return;
        }

        if (res.data?.success) {
          setSession(res.data);
          if (res.data.lastFailure?.message) {
            setPaymentError(res.data.lastFailure.message);
          }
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
  }, [session, onPaymentSubmitted]);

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

  const launchRazorpayCheckout = useCallback(async () => {
    if (!session || openingGateway || verifying || completedRef.current) return;

    if (!session.razorpayKeyId || !session.razorpayOrderId) {
      setPaymentError(
        'ಪಾವತಿ ಗೇಟ್‌ವೇ ಆರ್ಡರ್ ಸಿದ್ಧವಾಗಿಲ್ಲ — ದಯವಿಟ್ಟು ನೋಂದಣಿ ಫಾರ್ಮ್ ನಿಂದ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment gateway order unavailable. Please retry from the registration form.'
      );
      return;
    }

    setOpeningGateway(true);
    setPaymentError('');
    failedDuringModalRef.current = false;

    const loaded = await loadRazorpayCheckoutScript();
    setOpeningGateway(false);

    if (!loaded || typeof window.Razorpay !== 'function') {
      const msg =
        'ಪಾವತಿ ವಿಂಡೋ ಲೋಡ್ ಆಗಲಿಲ್ಲ — ದಯವಿಟ್ಟು ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Unable to load Razorpay payment window. Please check your internet connection and try again.';
      setPaymentError(msg);
      toast.error(msg);
      return;
    }

    const applicant = session.applicantSummary || {};
    const options = {
      key: session.razorpayKeyId,
      amount: session.amount || PAYMENT_CONFIG.feeAmount * 100,
      currency: session.currency || 'INR',
      name: 'AKTAPA Membership',
      description: 'Official Digital ID Card Registration Fee (Fixed ₹200)',
      image: `${window.location.origin}/assets/logo.jpeg`,
      order_id: session.razorpayOrderId,
      prefill: {
        name: applicant.fullName || '',
        contact: applicant.phone || '',
        ...(applicant.email ? { email: applicant.email } : {})
      },
      notes: {
        app: 'AKTAPA',
        orderId: session.orderId,
        registrationType: applicant.registrationType || 'normal'
      },
      theme: {
        color: '#6b0d14'
      },
      modal: {
        confirm_close: true,
        ondismiss: () => {
          if (!completedRef.current && !failedDuringModalRef.current) {
            const msg =
              'ಪಾವತಿ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment was not completed. ID card was NOT generated. Please try again.';
            setPaymentError(msg);
            toast.error(msg);
          }
          failedDuringModalRef.current = false;
        }
      },
      handler: async (response) => {
        try {
          setVerifying(true);
          setPaymentError('');

          const verifyRes = await api.post('/payments/verify', {
            orderId: session.orderId,
            signature: session.signature,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature
          });

          if (verifyRes.data?.success && verifyRes.data?.member) {
            completedRef.current = true;
            if (onPaymentSubmitted) {
              onPaymentSubmitted(verifyRes.data.member);
            }
          } else {
            const errMsg =
              verifyRes.data?.message ||
              'ಪಾವತಿ ದೃಢೀಕರಣ ವಿಫಲವಾಗಿದೆ — ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment verification failed. ID card was NOT generated.';
            setPaymentError(errMsg);
            toast.error(errMsg);
          }
        } catch (err) {
          const msg =
            err.response?.data?.message ||
            'ಪಾವತಿ ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Unable to verify payment. ID card was NOT generated. Please try again.';
          setPaymentError(msg);
          toast.error(msg);
        } finally {
          setVerifying(false);
        }
      }
    };

    try {
      const rzp = new window.Razorpay(options);
      razorpayInstanceRef.current = rzp;

      rzp.on('payment.failed', async (failureResp) => {
        failedDuringModalRef.current = true;
        const errInfo = failureResp?.error || {};
        try {
          const failRes = await api.post('/payments/failure', {
            orderId: session.orderId,
            signature: session.signature,
            error: {
              code: errInfo.code,
              reason: errInfo.reason,
              description: errInfo.description,
              step: errInfo.step,
              source: errInfo.source
            }
          });
          const msg =
            failRes.data?.message ||
            'ಪಾವತಿ ವಿಫಲವಾಗಿದೆ — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment failed. ID card was NOT generated. Please try again.';
          setPaymentError(msg);
          toast.error(msg);
        } catch {
          const fallbackMsg = errInfo.description
            ? `ಪಾವತಿ ವಿಫಲವಾಗಿದೆ (${errInfo.description}) — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment failed (${errInfo.description}). ID card was NOT generated. Please try again.`
            : 'ಪಾವತಿ ವಿಫಲವಾಗಿದೆ — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment failed. ID card was NOT generated. Please try again.';
          setPaymentError(fallbackMsg);
          toast.error(fallbackMsg);
        }
      });

      rzp.open();
    } catch (openErr) {
      const msg =
        openErr?.message ||
        'ಪಾವತಿ ವಿಂಡೋ ತೆರೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to open payment window. Please try again.';
      setPaymentError(msg);
      toast.error(msg);
    }
  }, [session, openingGateway, verifying, onPaymentSubmitted]);

  // Immediately open Razorpay Checkout once after navigating from the Registration Form (unless returning to an error state)
  useEffect(() => {
    if (!session || session.lastFailure?.message || completedRef.current) return;
    if (autoLaunchedOrderRef.current === session.razorpayOrderId) return;
    autoLaunchedOrderRef.current = session.razorpayOrderId;
    const timer = setTimeout(() => {
      launchRazorpayCheckout();
    }, 250);
    return () => clearTimeout(timer);
  }, [session, launchRazorpayCheckout]);

  if (loadingSession) {
    return (
      <section className="my-10 mx-auto max-w-2xl bg-white rounded-2xl border-2 border-gold-500 p-10 text-center shadow-temple">
        <Loader2 className="w-9 h-9 animate-spin text-maroon-800 mx-auto mb-3" />
        <p className="font-kannada font-bold text-maroon-900">
          ಸುರಕ್ಷಿತ ₹200 ಪಾವತಿ ಪುಟವನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...
        </p>
        <p className="text-xs text-slate-600 mt-1">Loading secure Razorpay ₹200 payment checkout...</p>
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
  const isTestMode = String(session.razorpayKeyId || '').startsWith('rzp_test_');

  return (
    <section className="mt-6 mb-12 px-2 sm:px-4">
      <div
        className="mx-auto w-full max-w-2xl rounded-[20px] p-[10px] sm:p-[13px] shadow-2xl relative overflow-hidden"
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
                ಸಂಘದ ಅಧಿಕೃತ ಆನ್‌ಲೈನ್ ಪಾವತಿ / Association Online Payment
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">
                Instant ID Card Generated Automatically Only After Successful ₹200 Payment
              </p>
            </div>

            {/* Applicant & Strictly Locked Fee Strip */}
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
                      {isMainLeader ? 'Main People / Executive' : 'Member'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                    {applicant.district} · +91 {applicant.phone}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500">
                    Order: {session.orderId} · Aadhar: XXXX-XXXX-{applicant.aadharLast4}
                  </p>
                </div>
              </div>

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

            {/* Clean Single Card Payment Box */}
            <div className="bg-white rounded-2xl border-2 border-gold-500 p-5 sm:p-6 shadow-lg space-y-4">
              {paymentError && (
                <div
                  role="alert"
                  className="rounded-xl border-2 border-red-400 bg-red-50 p-3.5 text-left flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-red-900 space-y-1">
                    <p className="font-bold text-red-800">
                      ಪಾವತಿ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ — ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ / Payment Incomplete — ID Card Not Generated
                    </p>
                    <p className="leading-relaxed">{paymentError}</p>
                  </div>
                </div>
              )}

              {isTestMode && (
                <div className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-left text-[11px] text-amber-950 leading-relaxed">
                  <strong>Test Mode Active:</strong> Do not scan with real Google Pay / Paytm / PhonePe yet (Test QR uses a virtual test UPI ID). Inside the payment window, click <strong>UPI / Show UPI ID</strong> and enter <code className="font-mono font-bold bg-white px-1 rounded border border-amber-300">success@razorpay</code> (Success) or <code className="font-mono font-bold bg-white px-1 rounded border border-amber-300">failure@razorpay</code> (Failure). Real phone scanning works once Live Keys are enabled.
                </div>
              )}

              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-400 text-emerald-900 text-xs font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <span>Official Verified Checkout · Razorpay Secured</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left pt-1">
                  <div className="rounded-xl border border-gold-300 bg-sand-50 p-3 flex items-start gap-2.5">
                    <Smartphone className="w-5 h-5 text-maroon-800 shrink-0 mt-0.5" />
                    <div className="text-[11px]">
                      <p className="font-bold text-maroon-950">On Mobile Phone</p>
                      <p className="text-slate-600">
                        Opens <strong>Google Pay, Paytm, PhonePe, BHIM</strong> or any Indian UPI app directly for fixed <strong>₹200</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-gold-300 bg-sand-50 p-3 flex items-start gap-2.5">
                    <QrCode className="w-5 h-5 text-maroon-800 shrink-0 mt-0.5" />
                    <div className="text-[11px]">
                      <p className="font-bold text-maroon-950">On Laptop / Tablet</p>
                      <p className="text-slate-600">
                        Shows the live fixed <strong>₹200.00 UPI QR Scanner</strong> right on screen to scan with any phone app.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {POPULAR_INDIAN_APPS.map((label) => (
                    <span
                      key={label}
                      className="px-2.5 py-1 rounded-full bg-amber-50 border border-gold-300 text-[10px] font-bold text-maroon-900"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              {verifying ? (
                <div className="rounded-xl bg-amber-50 border border-gold-400 p-4 text-center">
                  <Loader2 className="w-7 h-7 animate-spin text-maroon-800 mx-auto mb-2" />
                  <p className="font-kannada font-bold text-sm text-maroon-950">
                    ₹200 ಪಾವತಿ ಮತ್ತು ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ...
                  </p>
                  <p className="text-xs text-slate-600">
                    Verifying bank confirmation and generating your Digital ID Card...
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={launchRazorpayCheckout}
                  disabled={openingGateway || secondsLeft === 0}
                  className="w-full flex items-center justify-center gap-2 bg-[#6b0d14] hover:bg-[#52080e] active:scale-[0.99] text-white font-bold py-3.5 px-6 rounded-xl shadow-temple transition cursor-pointer disabled:opacity-70 text-sm sm:text-base"
                >
                  {openingGateway ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-gold-300" />
                      <span>ಪಾವತಿ ವಿಂಡೋ ತೆರೆಯಲಾಗುತ್ತಿದೆ... / Opening Payment Apps &amp; QR...</span>
                    </>
                  ) : paymentError ? (
                    <>
                      <RotateCcw className="w-5 h-5 text-gold-300" />
                      <span>ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ · ₹200 ಪಾವತಿಸಿ / Please Try Again — Pay ₹200.00</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5 text-gold-300" />
                      <span>₹200.00 ಪಾವತಿಸಿ / Pay ₹200.00 (GPay · Paytm · PhonePe · QR)</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onBackToRegister}
                disabled={verifying}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-maroon-900 py-1.5 cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>ನೋಂದಣಿ ವಿವರಗಳನ್ನು ಬದಲಿಸಿ / Edit Registration Details</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PaymentCheckout;
