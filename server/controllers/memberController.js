import fs from 'fs';
import Member from '../models/Member.js';
import { generateMembershipId } from '../utils/idGenerator.js';
import { isUsingLocalStore, localStore } from '../config/db.js';
import { sanitizePublicMember } from './paymentController.js';

const DUPLICATE_AADHAR_MSG =
  'ಈ ಆಧಾರ್ ಸಂಖ್ಯೆ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ, ದಯವಿಟ್ಟು ಬೇರೆ ಆಧಾರ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / This Aadhar number already exists, please change Aadhar number.';

const cleanupUploadedFile = (file) => {
  if (!file?.path) return;
  try {
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
  } catch {}
};

/**
 * Direct bypass protection on legacy registration route.
 * Public member registration must go through /api/payments/initiate -> /api/payments/confirm (Rs. 200 fixed).
 * POST /api/members/register
 */
export const registerMember = async (req, res) => {
  cleanupUploadedFile(req.file);
  return res.status(402).json({
    success: false,
    code: 'PAYMENT_REQUIRED',
    message:
      'ದಯವಿಟ್ಟು ₹200 ಆನ್‌ಲೈನ್ ಪಾವತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ / Direct registration without ₹200 online payment is not permitted.'
  });
};

/**
 * Public Verification Endpoint (Scanned from ID Card QR Code)
 * GET /api/members/verify/:membershipId
 */
export const verifyMember = async (req, res) => {
  try {
    const membershipId = req.params.membershipId || req.query.membershipId;
    if (!membershipId) {
      return res.status(400).json({
        success: false,
        message: 'ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆ ಅಗತ್ಯವಿದೆ / Membership ID is required.'
      });
    }

    let member = null;
    const cleanId = decodeURIComponent(membershipId).trim();

    if (isUsingLocalStore) {
      member = await localStore.findOne({ membershipId: cleanId });
    } else {
      try {
        member = await Member.findOne({
          membershipId: { $regex: new RegExp(`^${cleanId}$`, 'i') }
        });
      } catch (err) {
        member = await localStore.findOne({ membershipId: cleanId });
      }
    }

    if (!member) {
      return res.status(404).json({
        success: false,
        isVerified: false,
        message: 'ಕ್ಷಮಿಸಿ, ಈ ಸದಸ್ಯತ್ವ ಗುರುತು ಸಂಖ್ಯೆ ನಮ್ಮ ದತ್ತಸಂಚಯದಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ / Membership ID not found in official registry.',
        searchedId: cleanId
      });
    }

    const isPaymentBlocked =
      member.paymentStatus === 'pending_verification' || member.paymentStatus === 'rejected';
    const isActiveAndVerified = member.status === 'active' && !isPaymentBlocked;
    const verificationStatus = isActiveAndVerified
      ? 'Active Verified'
      : member.status === 'pending' || member.paymentStatus === 'pending_verification'
        ? 'Pending Payment Verification'
        : member.status === 'rejected' || member.paymentStatus === 'rejected'
          ? 'Payment Rejected'
          : 'Suspended';

    // Return public demographic & payment-lock metadata (never expose raw aadharNumber)
    return res.status(200).json({
      success: true,
      isVerified: isActiveAndVerified,
      verificationStatus,
      member: {
        membershipId: member.membershipId,
        fullName: member.fullName,
        fatherOrHusbandName: member.fatherOrHusbandName,
        designation: member.designation || 'Member',
        registrationType: member.registrationType || 'normal',
        district: member.district,
        taluk: member.taluk,
        profession: member.profession,
        bloodGroup: member.bloodGroup,
        photoUrl: member.photoUrl,
        status: member.status,
        paymentStatus: member.paymentStatus || (member.status === 'active' ? 'verified' : 'pending_verification'),
        paymentAmount: member.paymentAmount || 200,
        tradition: member.tradition || 'Trimathastha',
        gotra: member.gotra || '',
        specialization: member.specialization || '',
        issuedDate: member.issuedDate || member.createdAt,
        associationNameKn: 'ಅಖಿಲ ಕರ್ನಾಟಕ ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರ ಮತ್ತು ಪುರೋಹಿತರ ಕ್ಷೇಮಾಭಿವೃದ್ಧಿ ಸಮಿತಿ. (ರಿ)',
        associationNameEn: 'Akhila Karnataka Trimathastha Archakara and Purohitha Kshemabhivruddhi Samiti (Regd) (AKTAPA.)'
      },
      verifiedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'ಪರಿಶೀಲನೆಯಲ್ಲಿ ತಾಂತ್ರಿಕ ದೋಷ ಕಂಡುಬಂದಿದೆ / Server error during verification.',
      error: error.message
    });
  }
};

/**
 * Get member details by Membership ID
 * GET /api/members/:membershipId
 */
export const getMemberById = async (req, res) => {
  try {
    const { membershipId } = req.params;
    const cleanId = decodeURIComponent(membershipId).trim();

    let member = null;
    if (isUsingLocalStore) {
      member = await localStore.findOne({ membershipId: cleanId });
    } else {
      try {
        member = await Member.findOne({
          membershipId: { $regex: new RegExp(`^${cleanId}$`, 'i') }
        });
      } catch (err) {
        member = await localStore.findOne({ membershipId: cleanId });
      }
    }

    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'ಸದಸ್ಯರ ವಿವರಗಳು ಲಭ್ಯವಿಲ್ಲ / Member details not found.'
      });
    }

    return res.status(200).json({
      success: true,
      member: sanitizePublicMember(member)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching member details',
      error: error.message
    });
  }
};
