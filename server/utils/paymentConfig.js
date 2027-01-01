import crypto from 'crypto';
import Razorpay from 'razorpay';

// Single server-authoritative fee & official Karnataka Bank / Razorpay config
export const MEMBERSHIP_FEE_INR = 200;
export const MEMBERSHIP_FEE_PAISE = MEMBERSHIP_FEE_INR * 100; // Strictly 20000 paise (Rs. 200.00)
export const MEMBERSHIP_FEE_FORMATTED = '200.00';
export const ASSOCIATION_UPI = {
  ver: '01',
  orgid: '159052',
  mode: '01',
  pa: 'AKTAPASAMITHI@kbl',
  pn: 'AKHILA KARNATAKA TRIMATHASTHA ARCHAKARA',
  mc: '8661',
  cu: 'INR'
};

export const CHECKOUT_TTL_MS = 45 * 60 * 1000; // 45 minutes

export const getRazorpayCredentials = () => ({
  keyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  keySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim()
});

export const getRazorpayClient = () => {
  const { keyId, keySecret } = getRazorpayCredentials();
  if (!keyId || !keySecret) {
    return null;
  }
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret
  });
};

/**
 * Verifies Razorpay Checkout response HMAC-SHA256 signature in constant time.
 */
export const verifyRazorpayPaymentSignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature
}) => {
  const { keySecret } = getRazorpayCredentials();
  if (!keySecret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const actualBuf = Buffer.from(String(razorpaySignature).trim(), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
};

/**
 * Verifies Razorpay webhook HMAC-SHA256 signature against raw JSON request bytes.
 */
export const verifyRazorpayWebhookSignature = (rawBodyBuffer, headerSignature) => {
  const { webhookSecret } = getRazorpayCredentials();
  if (!webhookSecret || !rawBodyBuffer || !headerSignature) return false;
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const actualBuf = Buffer.from(String(headerSignature).trim(), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
};

/**
 * Normalizes Razorpay / Bank failure reasons into clear user messages (no ID generated).
 */
export const mapRazorpayFailureMessage = (rawReason = '', rawDescription = '') => {
  const combined = `${rawReason} ${rawDescription}`.toLowerCase();
  if (combined.includes('insufficient') || combined.includes('balance') || combined.includes('funds')) {
    return 'ಖಾತೆಯಲ್ಲಿ ಸಾಕಷ್ಟು ಹಣವಿಲ್ಲ (Insufficient Funds) — ಪಾವತಿ ವಿಫಲವಾಗಿದೆ. ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Insufficient funds in account. ID card was NOT generated. Please try again.';
  }
  if (combined.includes('pending') || combined.includes('timeout') || combined.includes('expired')) {
    return 'ಪಾವತಿ ಬಾಕಿಯಿದೆ ಅಥವಾ ಸಮಯ ಮೀರಿದೆ (Payment Pending/Timed Out) — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment pending or timed out. ID card was NOT generated. Please try again.';
  }
  if (combined.includes('declined') || combined.includes('rejected') || combined.includes('cancel')) {
    return 'ಬ್ಯಾಂಕ್/ಯುಪಿಐ ಪಾವತಿಯನ್ನು ನಿರಾಕರಿಸಲಾಗಿದೆ (Payment Declined) — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment was declined or cancelled. ID card was NOT generated. Please try again.';
  }
  if (rawDescription) {
    return `ಪಾವತಿ ವಿಫಲವಾಗಿದೆ (${rawDescription}) — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment failed (${rawDescription}). ID card was NOT generated. Please try again.`;
  }
  return 'ಪಾವತಿ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ — ಐಡಿ ಕಾರ್ಡ್ ರಚಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Payment could not be completed. ID card was NOT generated. Please try again.';
};

const getSigningSecret = () =>
  process.env.PAYMENT_HMAC_SECRET ||
  process.env.JWT_SECRET ||
  'aktapa_secure_payment_hmac_secret_2026_kbl';

/**
 * Generates an HMAC-SHA256 signature binding orderId, aadhar, locked 200 fee, type, and expiry.
 */
export const signCheckoutOrder = ({ orderId, cleanAadhar, registrationType, expiresAt }) => {
  const payload = `${orderId}|${cleanAadhar}|${MEMBERSHIP_FEE_INR}|${registrationType}|${expiresAt}`;
  return crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('hex');
};

/**
 * Constant-time HMAC verification to prevent signature timing/tampering attacks.
 */
export const verifyCheckoutSignature = ({ orderId, cleanAadhar, registrationType, expiresAt, signature }) => {
  if (!orderId || !cleanAadhar || !registrationType || !expiresAt || !signature) return false;
  const expected = signCheckoutOrder({ orderId, cleanAadhar, registrationType, expiresAt });
  const actualBuf = Buffer.from(String(signature), 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
};

/**
 * Builds locked Rs. 200.00 UPI payment URLs using the Association Karnataka Bank parameters.
 * Note: Both `am` and `mam` are fixed to 200.00 so UPI apps lock the amount.
 */
export const buildFixedUpiLinks = (orderId, applicantName = '') => {
  const safeOrderId = String(orderId).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 35);
  const txnNote = `AKTAPA Reg Fee ${safeOrderId}`;
  const params = new URLSearchParams({
    ver: ASSOCIATION_UPI.ver,
    orgid: ASSOCIATION_UPI.orgid,
    mode: ASSOCIATION_UPI.mode,
    pa: ASSOCIATION_UPI.pa,
    pn: ASSOCIATION_UPI.pn,
    mc: ASSOCIATION_UPI.mc,
    cu: ASSOCIATION_UPI.cu,
    am: MEMBERSHIP_FEE_FORMATTED,
    mam: MEMBERSHIP_FEE_FORMATTED,
    tr: safeOrderId,
    tn: txnNote
  });

  const query = params.toString().replace(/\+/g, '%20').replace(/%40/gi, '@');

  return {
    upiUri: `upi://pay?${query}`,
    gpayUri: `tez://upi/pay?${query}`,
    phonepeUri: `phonepe://pay?${query}`,
    paytmUri: `paytmmp://pay?${query}`,
    bhimUri: `bhim://upi/pay?${query}`,
    applicantName
  };
};

/**
 * Validates UPI UTR / Transaction Reference strictly and blocks obvious sequential/dummy strings.
 */
export const normalizeAndValidateUtr = (rawUtr) => {
  const clean = String(rawUtr || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9]{10,24}$/.test(clean)) {
    return {
      valid: false,
      clean,
      message:
        'ದಯವಿಟ್ಟು ಮಾನ್ಯ 12-ಅಂಕಿಯ UPI UTR / ವಹಿವಾಟು ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Please enter a valid 12-digit UPI UTR / Transaction Reference ID.'
    };
  }

  // Block trivially fake / repeated / sequential placeholders
  const blockedPatterns = [
    /^(\d)\1{9,}$/,
    /^0123456789/,
    /^1234567890/,
    /^9876543210/,
    /^TEST/i,
    /^DEMO/i,
    /^FAKE/i,
    /^SAMPLE/i
  ];

  if (blockedPatterns.some((rx) => rx.test(clean))) {
    return {
      valid: false,
      clean,
      message:
        'ನಕಲಿ ಅಥವಾ ಅಮಾನ್ಯ UTR ಸಂಖ್ಯೆ ಸ್ವೀಕರಿಸಲಾಗುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ನಿಜವಾದ ಪಾವತಿ UTR ನಮೂದಿಸಿ / Invalid placeholder reference. Please enter your genuine bank UTR number.'
    };
  }

  return { valid: true, clean };
};
