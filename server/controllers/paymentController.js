import crypto from 'crypto';
import fs from 'fs';
import Member from '../models/Member.js';
import { isUsingLocalStore, localStore } from '../config/db.js';
import { checkoutStore } from '../config/checkoutStore.js';
import { resolveNextMembershipId } from '../utils/idGenerator.js';
import {
  MEMBERSHIP_FEE_INR,
  MEMBERSHIP_FEE_PAISE,
  MEMBERSHIP_FEE_FORMATTED,
  ASSOCIATION_UPI,
  CHECKOUT_TTL_MS,
  getRazorpayCredentials,
  getRazorpayClient,
  signCheckoutOrder,
  verifyCheckoutSignature,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  mapRazorpayFailureMessage
} from '../utils/paymentConfig.js';

const DUPLICATE_AADHAR_MSG =
  'ಈ ಆಧಾರ್ ಸಂಖ್ಯೆ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ, ದಯವಿಟ್ಟು ಬೇರೆ ಆಧಾರ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / This Aadhar number already exists, please change Aadhar number.';

const DUPLICATE_PAYMENT_MSG =
  'ಈ ಪಾವತಿ ವಹಿವಾಟನ್ನು ಈಗಾಗಲೇ ಬಳಸಲಾಗಿದೆ / This payment transaction has already been redeemed.';

const inFlightActivations = new Map();

const cleanupFile = (file) => {
  if (!file?.path) return;
  try {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  } catch {}
};

const findExistingMemberByAadhar = async (cleanAadhar) => {
  let found = null;
  if (isUsingLocalStore) {
    found = await localStore.findByAadhar(cleanAadhar);
  } else {
    try {
      found = await Member.findOne({ aadharNumber: cleanAadhar }).lean();
    } catch {
      found = await localStore.findByAadhar(cleanAadhar);
    }
    if (!found) {
      found = await localStore.findByAadhar(cleanAadhar);
    }
  }
  return found;
};

const findExistingMemberByPaymentOrUtr = async (paymentId, utrValue) => {
  const cleanPayId = String(paymentId || '').trim();
  const cleanUtr = String(utrValue || '').trim().toUpperCase();

  if (isUsingLocalStore) {
    return (
      (cleanPayId && (await localStore.findByRazorpayPaymentId(cleanPayId))) ||
      (cleanUtr && (await localStore.findByUtr(cleanUtr))) ||
      null
    );
  }

  try {
    const queryOr = [];
    if (cleanPayId) queryOr.push({ razorpayPaymentId: cleanPayId });
    if (cleanUtr) queryOr.push({ utrNumber: cleanUtr });
    if (queryOr.length > 0) {
      const found = await Member.findOne({ $or: queryOr }).lean();
      if (found) return found;
    }
  } catch {}

  return (
    (cleanPayId && (await localStore.findByRazorpayPaymentId(cleanPayId))) ||
    (cleanUtr && (await localStore.findByUtr(cleanUtr))) ||
    null
  );
};

const findMemberByMembershipId = async (membershipId) => {
  if (!membershipId) return null;
  if (!isUsingLocalStore) {
    try {
      const doc = await Member.findOne({ membershipId }).lean();
      if (doc) return doc;
    } catch {}
  }
  return await localStore.findOne({ membershipId });
};

const rejectIfAmountTampered = (body) => {
  const candidates = [body.amount, body.feeAmount, body.fee, body.price].filter(
    (v) => v !== undefined && v !== null && String(v).trim() !== ''
  );
  for (const val of candidates) {
    const parsed = Number(val);
    if (!Number.isFinite(parsed) || parsed !== MEMBERSHIP_FEE_INR) {
      return true;
    }
  }
  return false;
};

export const sanitizePublicMember = (member) => {
  if (!member) return null;
  const plain = typeof member.toObject === 'function' ? member.toObject() : { ...member };
  delete plain.aadharNumber;
  return plain;
};

const mapPaymentMethod = (method = '') => {
  const m = String(method).trim().toLowerCase();
  if (m === 'upi') return 'UPI';
  if (m === 'netbanking') return 'NETBANKING';
  if (m === 'card') return 'CARD';
  if (m === 'wallet') return 'WALLET';
  if (m === 'emi') return 'EMI';
  return 'UPI';
};

/**
 * Idempotent, concurrency-safe activation helper invoked ONLY after Razorpay payment === captured & Rs. 200.00.
 */
const finalizeVerifiedRazorpayMember = async ({ session, payment }) => {
  if (inFlightActivations.has(session.orderId)) {
    return inFlightActivations.get(session.orderId);
  }

  const run = (async () => {
    const latestSession = checkoutStore.get(session.orderId) || session;
    if (latestSession.used && latestSession.membershipId) {
      const existingMember = await findMemberByMembershipId(latestSession.membershipId);
      if (existingMember) {
        return { alreadyCompleted: true, member: existingMember };
      }
    }

    if (payment.order_id !== latestSession.razorpayOrderId) {
      const err = new Error('Order ID mismatch between checkout session and Razorpay payment.');
      err.status = 403;
      err.code = 'ORDER_MISMATCH';
      throw err;
    }

    if (Number(payment.amount) !== MEMBERSHIP_FEE_PAISE || String(payment.currency || '').toUpperCase() !== 'INR') {
      const err = new Error(
        `ಪಾವತಿ ಮೊತ್ತ ₹${MEMBERSHIP_FEE_INR} ಮಾತ್ರವಾಗಿರಬೇಕು / Paid amount mismatch. Exactly Rs. ${MEMBERSHIP_FEE_INR}.00 INR is required.`
      );
      err.status = 400;
      err.code = 'FEE_TAMPERED';
      throw err;
    }

    const acquirerRef =
      payment.acquirer_data?.rrn ||
      payment.acquirer_data?.upi_transaction_id ||
      payment.acquirer_data?.bank_transaction_id ||
      payment.id;
    const cleanUtr = String(acquirerRef || payment.id).trim().toUpperCase();

    const duplicatePayment = await findExistingMemberByPaymentOrUtr(payment.id, cleanUtr);
    if (duplicatePayment) {
      if (duplicatePayment.paymentOrderId === latestSession.razorpayOrderId) {
        checkoutStore.markCompleted(latestSession.orderId, {
          membershipId: duplicatePayment.membershipId,
          razorpayPaymentId: payment.id,
          utrNumber: cleanUtr
        });
        return { alreadyCompleted: true, member: duplicatePayment };
      }
      const err = new Error(DUPLICATE_PAYMENT_MSG);
      err.status = 409;
      err.code = 'DUPLICATE_PAYMENT';
      throw err;
    }

    const existingByAadhar = await findExistingMemberByAadhar(latestSession.cleanAadhar);
    if (existingByAadhar) {
      const err = new Error(DUPLICATE_AADHAR_MSG);
      err.status = 409;
      err.code = 'DUPLICATE_AADHAR';
      err.field = 'aadhar';
      throw err;
    }

    const membershipId = await resolveNextMembershipId({
      district: latestSession.memberDraft.district,
      isUsingLocalStore,
      localStore,
      Member,
      orgPrefix: 'AKTAPA'
    });
    const memberData = {
      ...latestSession.memberDraft,
      membershipId,
      paymentAmount: MEMBERSHIP_FEE_INR,
      paymentCurrency: 'INR',
      paymentStatus: 'verified',
      paymentMethod: mapPaymentMethod(payment.method),
      paymentUpiId: payment.vpa || ASSOCIATION_UPI.pa,
      paymentOrderId: latestSession.razorpayOrderId,
      razorpayPaymentId: payment.id,
      utrNumber: cleanUtr,
      paymentProofUrl: '',
      paymentSubmittedAt: new Date(),
      paymentVerifiedAt: new Date(),
      paymentVerifiedBy: 'razorpay_auto',
      status: 'active',
      issuedDate: new Date()
    };

    let savedMember;
    if (isUsingLocalStore) {
      savedMember = await localStore.create(memberData);
    } else {
      try {
        const newMember = new Member(memberData);
        savedMember = await newMember.save();
      } catch (dbErr) {
        if (dbErr?.code === 11000 && (dbErr?.keyPattern?.aadharNumber || dbErr?.message?.includes('aadharNumber'))) {
          const err = new Error(DUPLICATE_AADHAR_MSG);
          err.status = 409;
          err.code = 'DUPLICATE_AADHAR';
          err.field = 'aadhar';
          throw err;
        }
        if (
          dbErr?.code === 11000 &&
          (dbErr?.keyPattern?.utrNumber ||
            dbErr?.keyPattern?.razorpayPaymentId ||
            dbErr?.message?.includes('utrNumber') ||
            dbErr?.message?.includes('razorpayPaymentId'))
        ) {
          const err = new Error(DUPLICATE_PAYMENT_MSG);
          err.status = 409;
          err.code = 'DUPLICATE_PAYMENT';
          throw err;
        }
        console.warn('Fallback to local store upon verified member save error:', dbErr.message);
        savedMember = await localStore.create(memberData);
      }
    }

    checkoutStore.markCompleted(latestSession.orderId, {
      membershipId: savedMember.membershipId,
      razorpayPaymentId: payment.id,
      utrNumber: cleanUtr,
      lastFailure: null
    });

    return { alreadyCompleted: false, member: savedMember };
  })();

  inFlightActivations.set(session.orderId, run);
  try {
    return await run;
  } finally {
    inFlightActivations.delete(session.orderId);
  }
};

/**
 * Return immutable fixed fee and public Razorpay Key ID (never secret)
 * GET /api/payments/fee-config
 */
export const getFeeConfig = (req, res) => {
  const { keyId } = getRazorpayCredentials();
  return res.status(200).json({
    success: true,
    gateway: 'razorpay',
    keyId,
    feeAmount: MEMBERSHIP_FEE_INR,
    amountPaise: MEMBERSHIP_FEE_PAISE,
    feeFormatted: MEMBERSHIP_FEE_FORMATTED,
    currency: 'INR',
    upiId: ASSOCIATION_UPI.pa,
    payeeName: ASSOCIATION_UPI.pn
  });
};

/**
 * Step 1: Validate Registration Data, Create Server-Locked Rs. 200 Razorpay Order
 * POST /api/payments/initiate
 */
export const initiateCheckout = async (req, res) => {
  try {
    if (rejectIfAmountTampered(req.body)) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        code: 'FEE_TAMPERED',
        message: `ಸದಸ್ಯತ್ವ ಶುಲ್ಕ ₹${MEMBERSHIP_FEE_INR} ಸ್ಥಿರವಾಗಿದೆ / Membership fee is strictly fixed at Rs. ${MEMBERSHIP_FEE_INR} and cannot be altered.`
      });
    }

    const razorpay = getRazorpayClient();
    const { keyId } = getRazorpayCredentials();
    if (!razorpay || !keyId) {
      cleanupFile(req.file);
      return res.status(503).json({
        success: false,
        code: 'GATEWAY_NOT_CONFIGURED',
        message:
          'ಪಾವತಿ ಗೇಟ್‌ವೇ ಕೀಗಳನ್ನು ಇನ್ನೂ ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ / Payment gateway API keys are not configured on the server.'
      });
    }

    const {
      fullName,
      fatherOrHusbandName,
      dob,
      age,
      gotra,
      nakshatra,
      rashi,
      veda,
      sutra,
      subSect,
      gender,
      bloodGroup,
      blood,
      phone,
      altPhone,
      emergency,
      email,
      aadhar,
      aadharNumber,
      address,
      district,
      taluk,
      pincode,
      designation,
      registrationType,
      profession,
      jobDetails,
      educationalQualification,
      annualIncome,
      experienceYears,
      tradition,
      specialization,
      isVolunteer
    } = req.body;

    // Require declaration checkbox acceptance
    const acceptedDeclaration =
      isVolunteer === true || String(isVolunteer).toLowerCase() === 'true' || isVolunteer === 'on';
    if (!acceptedDeclaration) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        field: 'isVolunteer',
        message: 'ದಯವಿಟ್ಟು ಘೋಷಣೆಯನ್ನು ಒಪ್ಪಿಕೊಳ್ಳಿ / Please accept the volunteer declaration checkbox.'
      });
    }

    if (!fullName || !dob || !gotra || !gotra.trim() || !phone || !address || !district) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        message: 'ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಕಡ್ಡಾಯ ಕ್ಷೇತ್ರಗಳನ್ನು ಭರ್ತಿ ಮಾಡಿ / Please fill in all required fields.'
      });
    }

    const cleanPhone = String(phone).trim().replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        field: 'phone',
        message: 'ದಯವಿಟ್ಟು 10 ಅಂಕೆಗಳ ಮಾನ್ಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Please enter a valid 10-digit mobile number.'
      });
    }

    const cleanAadhar = String(aadhar || aadharNumber || '').replace(/\D/g, '');
    if (!cleanAadhar || cleanAadhar.length !== 12) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        code: 'INVALID_AADHAR',
        field: 'aadhar',
        message: '12 ಅಂಕೆಗಳ ಮಾನ್ಯ ಆಧಾರ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Please enter a valid 12-digit Aadhar number.'
      });
    }

    const existingByAadhar = await findExistingMemberByAadhar(cleanAadhar);
    if (existingByAadhar) {
      cleanupFile(req.file);
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_AADHAR',
        field: 'aadhar',
        message: DUPLICATE_AADHAR_MSG
      });
    }

    const normalizedType = registrationType === 'main_leader' ? 'main_leader' : 'normal';
    let finalDesignation = 'Member';
    if (normalizedType === 'main_leader') {
      const cleanDesignation = String(designation || '').trim();
      if (!cleanDesignation) {
        cleanupFile(req.file);
        return res.status(400).json({
          success: false,
          field: 'designation',
          message: 'ಪ್ರಮುಖ ಪದಾಧಿಕಾರಿಗಳ ಹುದ್ದೆಯನ್ನು ನಮೂದಿಸಿ / Please select or enter the executive designation.'
        });
      }
      finalDesignation = cleanDesignation.slice(0, 120);
    }

    // Require photo upload below 2 MB
    const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
    let photoUrl = '';
    if (req.file) {
      if (req.file.size > MAX_PHOTO_BYTES) {
        cleanupFile(req.file);
        return res.status(400).json({
          success: false,
          code: 'PHOTO_TOO_LARGE',
          field: 'photo',
          message: 'ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Photo exceeds 2 MB. Please add a photo below 2 MB.'
        });
      }
      photoUrl = `/uploads/photos/${req.file.filename}`;
    } else if (req.body.photoUrl && String(req.body.photoUrl).trim()) {
      const rawUrl = String(req.body.photoUrl).trim();
      if (rawUrl.startsWith('data:')) {
        const base64Part = rawUrl.split(',')[1] || '';
        const approxBytes = Math.floor((base64Part.length * 3) / 4);
        if (approxBytes > MAX_PHOTO_BYTES) {
          return res.status(400).json({
            success: false,
            code: 'PHOTO_TOO_LARGE',
            field: 'photo',
            message: 'ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Photo exceeds 2 MB. Please add a photo below 2 MB.'
          });
        }
      }
      photoUrl = rawUrl;
    } else {
      return res.status(400).json({
        success: false,
        code: 'PHOTO_REQUIRED',
        field: 'photo',
        message: 'ಭಾವಚಿತ್ರ ಕಡ್ಡಾಯವಾಗಿದೆ / Photo is required. Please upload a photo below 2 MB.'
      });
    }

    const orderId = `AKTPAY${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const expiresAt = Date.now() + CHECKOUT_TTL_MS;
    const signature = signCheckoutOrder({
      orderId,
      cleanAadhar,
      registrationType: normalizedType,
      expiresAt
    });

    const parsedAge =
      age !== undefined && age !== null && String(age).trim() !== '' && Number.isFinite(Number(age))
        ? Math.max(0, Math.min(120, Math.floor(Number(age))))
        : null;
    const parsedExp =
      experienceYears !== undefined &&
      experienceYears !== null &&
      String(experienceYears).trim() !== '' &&
      Number.isFinite(Number(experienceYears))
        ? Math.max(0, Number(experienceYears))
        : 0;
    const cleanPincode = String(pincode || '').replace(/\D/g, '').slice(0, 6);

    const memberDraft = {
      fullName: fullName.trim(),
      fatherOrHusbandName: (fatherOrHusbandName || '-').trim(),
      dob: new Date(dob).toISOString(),
      age: parsedAge,
      gotra: gotra.trim(),
      nakshatra: (nakshatra || '').trim(),
      rashi: (rashi || '').trim(),
      veda: (veda || '').trim(),
      sutra: (sutra || '').trim(),
      subSect: (subSect || '').trim(),
      gender: (gender || 'Male').trim(),
      bloodGroup: (bloodGroup || blood || '').trim(),
      photoUrl,
      phone: cleanPhone,
      altPhone: (altPhone || emergency || '').trim(),
      email: email ? email.trim() : '',
      aadharLast4: cleanAadhar.slice(-4),
      aadharNumber: cleanAadhar,
      address: address.trim(),
      district: district.trim(),
      taluk: (taluk || '').trim(),
      pincode: cleanPincode || '560001',
      designation: finalDesignation,
      registrationType: normalizedType,
      profession: profession || 'Both',
      jobDetails: (jobDetails || '').trim(),
      educationalQualification: (educationalQualification || '').trim(),
      annualIncome: (annualIncome || '').trim(),
      experienceYears: parsedExp,
      tradition: (subSect || tradition || 'Traditional').trim(),
      specialization: (specialization || jobDetails || 'Purohita & Paaka Seva').trim()
    };

    // Create immutable Rs. 200.00 (20000 paise) order directly on Razorpay
    let rzpOrder;
    try {
      rzpOrder = await razorpay.orders.create({
        amount: MEMBERSHIP_FEE_PAISE,
        currency: 'INR',
        receipt: orderId,
        notes: {
          app: 'AKTAPA',
          orderId,
          applicantName: memberDraft.fullName.slice(0, 60),
          aadharLast4: memberDraft.aadharLast4,
          registrationType: normalizedType
        }
      });
    } catch (rzpErr) {
      cleanupFile(req.file);
      const errDesc = rzpErr?.error?.description || rzpErr?.message || 'Razorpay order creation failed';
      console.error('Razorpay orders.create failed:', errDesc);
      return res.status(502).json({
        success: false,
        code: 'RAZORPAY_ORDER_FAILED',
        message: `ಪಾವತಿ ಆರ್ಡರ್ ರಚಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Unable to initialize Razorpay payment (${errDesc}).`
      });
    }

    checkoutStore.create({
      orderId,
      razorpayOrderId: rzpOrder.id,
      signature,
      feeAmount: MEMBERSHIP_FEE_INR,
      amountPaise: MEMBERSHIP_FEE_PAISE,
      currency: 'INR',
      registrationType: normalizedType,
      cleanAadhar,
      expiresAt,
      used: false,
      lastFailure: null,
      memberDraft,
      createdAt: Date.now()
    });

    return res.status(200).json({
      success: true,
      gateway: 'razorpay',
      orderId,
      signature,
      razorpayKeyId: keyId,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      feeAmount: MEMBERSHIP_FEE_INR,
      feeFormatted: MEMBERSHIP_FEE_FORMATTED,
      currency: rzpOrder.currency || 'INR',
      expiresAt,
      lastFailure: null,
      applicantSummary: {
        fullName: memberDraft.fullName,
        phone: memberDraft.phone,
        email: memberDraft.email,
        district: memberDraft.district,
        taluk: memberDraft.taluk,
        designation: memberDraft.designation,
        registrationType: memberDraft.registrationType,
        aadharLast4: memberDraft.aadharLast4,
        photoUrl: memberDraft.photoUrl
      }
    });
  } catch (error) {
    cleanupFile(req.file);
    console.error('Payment initiate error:', error);
    return res.status(500).json({
      success: false,
      message: 'ಪಾವತಿ ಪ್ರಕ್ರಿಯೆಯನ್ನು ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to initiate payment checkout.',
      error: error.message
    });
  }
};

/**
 * Retrieve signed active checkout session (or completed member if webhook already settled it)
 * GET /api/payments/session/:orderId?sig=...
 */
export const getCheckoutSession = async (req, res) => {
  const { orderId } = req.params;
  const sig = req.query.sig || '';
  const session = checkoutStore.get(orderId);

  if (!session) {
    return res.status(404).json({
      success: false,
      code: 'SESSION_NOT_FOUND',
      message: 'ಪಾವತಿ ಸೆಷನ್ ಕಂಡುಬಂದಿಲ್ಲ ಅಥವಾ ಅವಧಿ ಮುಗಿದಿದೆ / Checkout session not found or expired.'
    });
  }

  const validSig = verifyCheckoutSignature({
    orderId: session.orderId,
    cleanAadhar: session.cleanAadhar,
    registrationType: session.registrationType,
    expiresAt: session.expiresAt,
    signature: sig
  });

  if (!validSig) {
    return res.status(403).json({
      success: false,
      code: 'INVALID_PAYMENT_SIGNATURE',
      message: 'ಅನಧಿಕೃತ ಪಾವತಿ ಸೆಷನ್ / Invalid checkout security signature.'
    });
  }

  if (session.used && session.membershipId) {
    const member = await findMemberByMembershipId(session.membershipId);
    return res.status(200).json({
      success: true,
      alreadyCompleted: true,
      orderId: session.orderId,
      member: sanitizePublicMember(member)
    });
  }

  if (Date.now() > session.expiresAt) {
    return res.status(410).json({
      success: false,
      code: 'SESSION_EXPIRED',
      message: 'ಪಾವತಿ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಫಾರ್ಮ್ ನಿಂದ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Checkout expired. Please submit registration again.'
    });
  }

  const { keyId } = getRazorpayCredentials();

  return res.status(200).json({
    success: true,
    gateway: 'razorpay',
    alreadyCompleted: false,
    orderId: session.orderId,
    signature: session.signature,
    razorpayKeyId: keyId,
    razorpayOrderId: session.razorpayOrderId,
    amount: session.amountPaise || MEMBERSHIP_FEE_PAISE,
    feeAmount: MEMBERSHIP_FEE_INR,
    feeFormatted: MEMBERSHIP_FEE_FORMATTED,
    currency: 'INR',
    expiresAt: session.expiresAt,
    lastFailure: session.lastFailure || null,
    applicantSummary: {
      fullName: session.memberDraft.fullName,
      phone: session.memberDraft.phone,
      email: session.memberDraft.email,
      district: session.memberDraft.district,
      taluk: session.memberDraft.taluk,
      designation: session.memberDraft.designation,
      registrationType: session.memberDraft.registrationType,
      aadharLast4: session.memberDraft.aadharLast4,
      photoUrl: session.memberDraft.photoUrl
    }
  });
};

/**
 * Step 2: Cryptographically Verify Razorpay Payment + Fetch Bank Status Before Generating Active ID Card
 * POST /api/payments/verify
 */
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const {
      orderId,
      signature,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    const session = checkoutStore.get(orderId);
    if (!session) {
      return res.status(404).json({
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'ಪಾವತಿ ಸೆಷನ್ ಕಂಡುಬಂದಿಲ್ಲ / Payment session not found. Please start registration again.'
      });
    }

    const validInternalSig = verifyCheckoutSignature({
      orderId: session.orderId,
      cleanAadhar: session.cleanAadhar,
      registrationType: session.registrationType,
      expiresAt: session.expiresAt,
      signature
    });

    if (!validInternalSig) {
      return res.status(403).json({
        success: false,
        code: 'INVALID_PAYMENT_SIGNATURE',
        message: 'ಅನಧಿಕೃತ ಪಾವತಿ ಸೆಷನ್ / Invalid checkout security signature.'
      });
    }

    // Idempotent recovery if already completed by webhook or retry
    if (session.used && session.membershipId) {
      const existingMember = await findMemberByMembershipId(session.membershipId);
      if (existingMember) {
        return res.status(200).json({
          success: true,
          alreadyCompleted: true,
          message: '₹200 ಪಾವತಿ ಈಗಾಗಲೇ ದೃಢೀಕರಿಸಲ್ಪಟ್ಟಿದೆ / ₹200 payment already verified!',
          member: sanitizePublicMember(existingMember)
        });
      }
    }

    if (Date.now() > session.expiresAt) {
      return res.status(410).json({
        success: false,
        code: 'SESSION_EXPIRED',
        message: 'ಪಾವತಿ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Checkout expired. Please register again.'
      });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_RAZORPAY_PARAMS',
        message: 'ಅಪೂರ್ಣ ಪಾವತಿ ವಿವರಗಳು / Incomplete payment confirmation data. ID card was NOT generated.'
      });
    }

    if (razorpay_order_id !== session.razorpayOrderId) {
      return res.status(403).json({
        success: false,
        code: 'ORDER_MISMATCH',
        message: 'ಪಾವತಿ ಆರ್ಡರ್ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿಲ್ಲ / Razorpay order mismatch.'
      });
    }

    const isAuthenticRzpSig = verifyRazorpayPaymentSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature
    });

    if (!isAuthenticRzpSig) {
      return res.status(403).json({
        success: false,
        code: 'INVALID_RAZORPAY_SIGNATURE',
        message: 'ಪಾವತಿ ಭದ್ರತಾ ಪರಿಶೀಲನೆ ವಿಫಲವಾಗಿದೆ / Razorpay cryptographic signature verification failed. ID card was NOT generated.'
      });
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return res.status(503).json({
        success: false,
        code: 'GATEWAY_NOT_CONFIGURED',
        message: 'Razorpay gateway keys missing on server.'
      });
    }

    let payment = await razorpay.payments.fetch(razorpay_payment_id);

    // If bank authorized but not auto-captured, attempt immediate capture for Rs. 200.00
    if (payment.status === 'authorized') {
      try {
        payment = await razorpay.payments.capture(razorpay_payment_id, MEMBERSHIP_FEE_PAISE, 'INR');
      } catch (captureErr) {
        console.warn('Razorpay capture attempt failed:', captureErr?.error?.description || captureErr.message);
      }
    }

    // Strict Gate: ONLY captured payments unlock/create Digital ID Card
    if (payment.status !== 'captured') {
      const failureMsg = mapRazorpayFailureMessage(payment.error_reason, payment.error_description);
      checkoutStore.updateSession(session.orderId, {
        lastFailure: {
          code: payment.error_code || 'PAYMENT_NOT_CAPTURED',
          reason: payment.error_reason || payment.status,
          description: payment.error_description || '',
          message: failureMsg,
          at: Date.now()
        }
      });

      return res.status(402).json({
        success: false,
        code: 'PAYMENT_NOT_CAPTURED',
        paymentStatus: payment.status,
        message: failureMsg
      });
    }

    const { member } = await finalizeVerifiedRazorpayMember({ session, payment });

    return res.status(201).json({
      success: true,
      message:
        '₹200 ಪಾವತಿ ಯಶಸ್ವಿಯಾಗಿದೆ! ನಿಮ್ಮ ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ ಸಿದ್ಧವಾಗಿದೆ / ₹200 payment successful! Your Digital ID Card is ready.',
      member: sanitizePublicMember(member)
    });
  } catch (error) {
    const status = error?.status || 500;
    console.error('Razorpay payment verification error:', error);
    return res.status(status).json({
      success: false,
      code: error?.code || 'VERIFY_FAILED',
      field: error?.field,
      message:
        error?.message ||
        'ಪಾವತಿ ಪರಿಶೀಲನೆ ವಿಫಲವಾಗಿದೆ — ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Unable to verify payment. ID card was NOT generated. Please try again.'
    });
  }
};

/**
 * Record payment failure (Insufficient Funds / Declined / Pending / Cancelled) without creating ID card
 * POST /api/payments/failure
 */
export const recordPaymentFailure = (req, res) => {
  const { orderId, signature, error: rzpError } = req.body || {};
  const session = checkoutStore.get(orderId);

  const friendlyMsg = mapRazorpayFailureMessage(rzpError?.reason, rzpError?.description);

  if (
    session &&
    !session.used &&
    verifyCheckoutSignature({
      orderId: session.orderId,
      cleanAadhar: session.cleanAadhar,
      registrationType: session.registrationType,
      expiresAt: session.expiresAt,
      signature
    })
  ) {
    checkoutStore.updateSession(session.orderId, {
      lastFailure: {
        code: rzpError?.code || 'PAYMENT_FAILED',
        reason: rzpError?.reason || 'failed',
        description: rzpError?.description || '',
        message: friendlyMsg,
        at: Date.now()
      }
    });
  }

  return res.status(200).json({
    success: false,
    code: rzpError?.code || 'PAYMENT_FAILED',
    message: friendlyMsg,
    retryAllowed: true
  });
};

/**
 * Official Razorpay Webhook Handler (Auto-confirms captured Rs. 200 payments & logs failed ones)
 * POST /api/payments/webhook
 */
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const sigHeader = req.headers['x-razorpay-signature'];
    const { webhookSecret } = getRazorpayCredentials();

    if (webhookSecret && !verifyRazorpayWebhookSignature(req.rawBody, sigHeader)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = req.body?.event;
    const paymentEntity = req.body?.payload?.payment?.entity;

    if (!paymentEntity?.order_id) {
      return res.status(200).json({ received: true });
    }

    const session = checkoutStore.getByRazorpayOrderId(paymentEntity.order_id);
    if (!session) {
      return res.status(200).json({ received: true });
    }

    if (event === 'payment.captured' || event === 'order.paid') {
      if (
        paymentEntity.status === 'captured' &&
        Number(paymentEntity.amount) === MEMBERSHIP_FEE_PAISE &&
        String(paymentEntity.currency || '').toUpperCase() === 'INR'
      ) {
        await finalizeVerifiedRazorpayMember({ session, payment: paymentEntity });
      }
    } else if (event === 'payment.failed' && !session.used) {
      const friendlyMsg = mapRazorpayFailureMessage(
        paymentEntity.error_reason,
        paymentEntity.error_description
      );
      checkoutStore.updateSession(session.orderId, {
        lastFailure: {
          code: paymentEntity.error_code || 'PAYMENT_FAILED',
          reason: paymentEntity.error_reason || 'failed',
          description: paymentEntity.error_description || '',
          message: friendlyMsg,
          at: Date.now()
        }
      });
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Razorpay webhook error:', err);
    return res.status(500).json({ received: false });
  }
};
