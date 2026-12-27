import crypto from 'crypto';
import fs from 'fs';
import Member from '../models/Member.js';
import { isUsingLocalStore, localStore } from '../config/db.js';
import { checkoutStore } from '../config/checkoutStore.js';
import { generateMembershipId } from '../utils/idGenerator.js';
import {
  MEMBERSHIP_FEE_INR,
  MEMBERSHIP_FEE_FORMATTED,
  ASSOCIATION_UPI,
  CHECKOUT_TTL_MS,
  signCheckoutOrder,
  verifyCheckoutSignature,
  buildFixedUpiLinks,
  normalizeAndValidateUtr
} from '../utils/paymentConfig.js';

const DUPLICATE_AADHAR_MSG =
  'ಈ ಆಧಾರ್ ಸಂಖ್ಯೆ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ, ದಯವಿಟ್ಟು ಬೇರೆ ಆಧಾರ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / This Aadhar number already exists, please change Aadhar number.';

const DUPLICATE_UTR_MSG =
  'ಈ UPI UTR / ವಹಿವಾಟು ಸಂಖ್ಯೆಯನ್ನು ಈಗಾಗಲೇ ಬಳಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ನಿಜವಾದ ಪಾವತಿ UTR ನಮೂದಿಸಿ / This UPI Transaction / UTR number has already been used.';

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

const findExistingMemberByUtr = async (cleanUtr) => {
  let found = null;
  if (isUsingLocalStore) {
    found = await localStore.findByUtr(cleanUtr);
  } else {
    try {
      found = await Member.findOne({ utrNumber: cleanUtr }).lean();
    } catch {
      found = await localStore.findByUtr(cleanUtr);
    }
    if (!found) {
      found = await localStore.findByUtr(cleanUtr);
    }
  }
  return found;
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

/**
 * Return immutable fixed fee and Association UPI metadata
 * GET /api/payments/fee-config
 */
export const getFeeConfig = (req, res) => {
  return res.status(200).json({
    success: true,
    feeAmount: MEMBERSHIP_FEE_INR,
    feeFormatted: MEMBERSHIP_FEE_FORMATTED,
    currency: 'INR',
    upiId: ASSOCIATION_UPI.pa,
    payeeName: ASSOCIATION_UPI.pn,
    merchantCode: ASSOCIATION_UPI.mc
  });
};

/**
 * Step 1: Validate Registration Data, Lock Fixed Rs. 200 Order & Generate Association UPI Links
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

    const {
      fullName,
      fatherOrHusbandName,
      dob,
      gotra,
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

    if (!fullName || !dob || !gotra || !gotra.trim() || !phone || !address || !district || !taluk) {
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

    // Strict registration category & designation normalization (both pay fixed Rs. 200)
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

    const memberDraft = {
      fullName: fullName.trim(),
      fatherOrHusbandName: (fatherOrHusbandName || '-').trim(),
      dob: new Date(dob).toISOString(),
      gotra: gotra.trim(),
      gender: gender || 'Male',
      bloodGroup: bloodGroup || blood || 'O+',
      photoUrl,
      phone: cleanPhone,
      altPhone: (altPhone || emergency || '').trim(),
      email: email ? email.trim() : '',
      aadharLast4: cleanAadhar.slice(-4),
      aadharNumber: cleanAadhar,
      address: address.trim(),
      district: district.trim(),
      taluk: taluk.trim(),
      pincode: (pincode || '560001').trim(),
      designation: finalDesignation,
      registrationType: normalizedType,
      profession: profession || 'Both',
      experienceYears: Number(experienceYears) || 5,
      tradition: tradition || 'Traditional',
      specialization: specialization ? specialization.trim() : 'Purohita & Paaka Seva'
    };

    checkoutStore.create({
      orderId,
      signature,
      feeAmount: MEMBERSHIP_FEE_INR,
      currency: 'INR',
      upiId: ASSOCIATION_UPI.pa,
      registrationType: normalizedType,
      cleanAadhar,
      expiresAt,
      used: false,
      memberDraft,
      createdAt: Date.now()
    });

    const links = buildFixedUpiLinks(orderId, memberDraft.fullName);

    return res.status(200).json({
      success: true,
      orderId,
      signature,
      feeAmount: MEMBERSHIP_FEE_INR,
      feeFormatted: MEMBERSHIP_FEE_FORMATTED,
      currency: 'INR',
      upiId: ASSOCIATION_UPI.pa,
      payeeName: ASSOCIATION_UPI.pn,
      expiresAt,
      upiUri: links.upiUri,
      appLinks: {
        gpay: links.gpayUri,
        phonepe: links.phonepeUri,
        paytm: links.paytmUri,
        bhim: links.bhimUri,
        upi: links.upiUri
      },
      applicantSummary: {
        fullName: memberDraft.fullName,
        phone: memberDraft.phone,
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
 * Retrieve signed active checkout session (survives mobile browser reload on UPI app return)
 * GET /api/payments/session/:orderId?sig=...
 */
export const getCheckoutSession = (req, res) => {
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

  if (session.used) {
    return res.status(409).json({
      success: false,
      code: 'SESSION_ALREADY_COMPLETED',
      membershipId: session.membershipId || null,
      message: 'ಈ ನೋಂದಣಿಯ ಪಾವತಿ ಈಗಾಗಲೇ ಸಲ್ಲಿಸಲ್ಪಟ್ಟಿದೆ / Payment for this registration is already submitted.'
    });
  }

  if (Date.now() > session.expiresAt) {
    return res.status(410).json({
      success: false,
      code: 'SESSION_EXPIRED',
      message: 'ಪಾವತಿ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಫಾರ್ಮ್ ನಿಂದ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Checkout expired. Please submit registration again.'
    });
  }

  const links = buildFixedUpiLinks(session.orderId, session.memberDraft.fullName);

  return res.status(200).json({
    success: true,
    orderId: session.orderId,
    signature: session.signature,
    feeAmount: MEMBERSHIP_FEE_INR,
    feeFormatted: MEMBERSHIP_FEE_FORMATTED,
    currency: 'INR',
    upiId: ASSOCIATION_UPI.pa,
    payeeName: ASSOCIATION_UPI.pn,
    expiresAt: session.expiresAt,
    upiUri: links.upiUri,
    appLinks: {
      gpay: links.gpayUri,
      phonepe: links.phonepeUri,
      paytm: links.paytmUri,
      bhim: links.bhimUri,
      upi: links.upiUri
    },
    applicantSummary: {
      fullName: session.memberDraft.fullName,
      phone: session.memberDraft.phone,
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
 * Step 2: Confirm Fixed Rs. 200 Payment Submission with Unique UTR + Signature Verification
 * POST /api/payments/confirm
 */
export const confirmCheckoutPayment = async (req, res) => {
  try {
    if (rejectIfAmountTampered(req.body)) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        code: 'FEE_TAMPERED',
        message: `ಪಾವತಿ ಮೊತ್ತ ₹${MEMBERSHIP_FEE_INR} ಮಾತ್ರವಾಗಿರಬೇಕು / Payment amount is strictly fixed at Rs. ${MEMBERSHIP_FEE_INR}.`
      });
    }

    const { orderId, signature, utrNumber, paymentMethod = 'UPI' } = req.body;
    const session = checkoutStore.get(orderId);

    if (!session) {
      cleanupFile(req.file);
      return res.status(404).json({
        success: false,
        code: 'SESSION_NOT_FOUND',
        message: 'ಪಾವತಿ ಸೆಷನ್ ಕಂಡುಬಂದಿಲ್ಲ / Payment session not found. Please start registration again.'
      });
    }

    const isValidSig = verifyCheckoutSignature({
      orderId: session.orderId,
      cleanAadhar: session.cleanAadhar,
      registrationType: session.registrationType,
      expiresAt: session.expiresAt,
      signature
    });

    if (!isValidSig) {
      cleanupFile(req.file);
      return res.status(403).json({
        success: false,
        code: 'INVALID_PAYMENT_SIGNATURE',
        message: 'ಭದ್ರತಾ ಸಹಿಯ ಪರಿಶೀಲನೆ ವಿಫಲವಾಗಿದೆ / Security signature verification failed.'
      });
    }

    if (session.used) {
      cleanupFile(req.file);
      return res.status(409).json({
        success: false,
        code: 'SESSION_ALREADY_COMPLETED',
        membershipId: session.membershipId || null,
        message: 'ಈ ಪಾವತಿ ಈಗಾಗಲೇ ದೃಢೀಕರಿಸಲ್ಪಟ್ಟಿದೆ / This payment session has already been completed.'
      });
    }

    if (Date.now() > session.expiresAt) {
      cleanupFile(req.file);
      return res.status(410).json({
        success: false,
        code: 'SESSION_EXPIRED',
        message: 'ಪಾವತಿ ಸೆಷನ್ ಅವಧಿ ಮುಗಿದಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ / Checkout session expired. Please register again.'
      });
    }

    // Validate UTR format & block dummy values
    const utrCheck = normalizeAndValidateUtr(utrNumber);
    if (!utrCheck.valid) {
      cleanupFile(req.file);
      return res.status(400).json({
        success: false,
        code: 'INVALID_UTR',
        field: 'utrNumber',
        message: utrCheck.message
      });
    }

    // Enforce global uniqueness of UTR number
    const existingByUtr = await findExistingMemberByUtr(utrCheck.clean);
    if (existingByUtr) {
      cleanupFile(req.file);
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_UTR',
        field: 'utrNumber',
        message: DUPLICATE_UTR_MSG
      });
    }

    // Double-check Aadhar uniqueness to guard against concurrent registrations
    const existingByAadhar = await findExistingMemberByAadhar(session.cleanAadhar);
    if (existingByAadhar) {
      cleanupFile(req.file);
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_AADHAR',
        field: 'aadhar',
        message: DUPLICATE_AADHAR_MSG
      });
    }

    let currentCount = 0;
    if (isUsingLocalStore) {
      currentCount = await localStore.countDocuments({});
    } else {
      try {
        currentCount = await Member.countDocuments({});
      } catch {
        currentCount = await localStore.countDocuments({});
      }
    }

    const membershipId = generateMembershipId(session.memberDraft.district, currentCount + 1, 'AKTAPA');
    const paymentProofUrl = req.file ? `/uploads/payments/${req.file.filename}` : '';
    const allowedMethods = ['UPI', 'UPI_QR', 'GPAY', 'PHONEPE', 'PAYTM', 'NETBANKING', 'BHIM'];
    const normalizedMethod = String(paymentMethod || 'UPI').trim().toUpperCase();
    const safeMethod = allowedMethods.includes(normalizedMethod) ? normalizedMethod : 'UPI';

    const memberData = {
      ...session.memberDraft,
      membershipId,
      paymentAmount: MEMBERSHIP_FEE_INR,
      paymentCurrency: 'INR',
      paymentStatus: 'pending_verification',
      paymentMethod: safeMethod,
      paymentUpiId: ASSOCIATION_UPI.pa,
      paymentOrderId: session.orderId,
      utrNumber: utrCheck.clean,
      paymentProofUrl,
      paymentSubmittedAt: new Date(),
      status: 'pending',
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
          cleanupFile(req.file);
          return res.status(409).json({
            success: false,
            code: 'DUPLICATE_AADHAR',
            field: 'aadhar',
            message: DUPLICATE_AADHAR_MSG
          });
        }
        if (dbErr?.code === 11000 && (dbErr?.keyPattern?.utrNumber || dbErr?.message?.includes('utrNumber'))) {
          cleanupFile(req.file);
          return res.status(409).json({
            success: false,
            code: 'DUPLICATE_UTR',
            field: 'utrNumber',
            message: DUPLICATE_UTR_MSG
          });
        }
        console.warn('Fallback to local store upon payment save error:', dbErr.message);
        savedMember = await localStore.create(memberData);
      }
    }

    checkoutStore.markCompleted(session.orderId, {
      membershipId: savedMember.membershipId,
      utrNumber: utrCheck.clean
    });

    return res.status(201).json({
      success: true,
      message:
        '₹200 ಪಾವತಿ ವಿವರಗಳು ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲ್ಪಟ್ಟಿವೆ! ಆಡಳಿತ ಮಂಡಳಿ ಪರಿಶೀಲನೆಯ ನಂತರ ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ ಸಕ್ರಿಯಗೊಳ್ಳುತ್ತದೆ / ₹200 payment submitted! Your official Digital ID Card will unlock once verified by Admin.',
      member: sanitizePublicMember(savedMember)
    });
  } catch (error) {
    cleanupFile(req.file);
    console.error('Payment confirmation error:', error);
    return res.status(500).json({
      success: false,
      message: 'ಪಾವತಿ ದೃಢೀಕರಣದಲ್ಲಿ ತಾಂತ್ರಿಕ ದೋಷ ಕಂಡುಬಂದಿದೆ / Error confirming payment.',
      error: error.message
    });
  }
};
