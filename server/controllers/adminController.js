import jwt from 'jsonwebtoken';
import Member from '../models/Member.js';
import { isUsingLocalStore, localStore } from '../config/db.js';
import { generateMembershipId } from '../utils/idGenerator.js';
import {
  MEMBERSHIP_FEE_INR,
  ASSOCIATION_UPI,
  normalizeAndValidateUtr
} from '../utils/paymentConfig.js';

/**
 * Admin Login
 * POST /api/admin/login
 */
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const inputEmail = (email || '').trim().toLowerCase();
    const validEmails = [
      (process.env.ADMIN_EMAIL || 'admin@akapbks.com').toLowerCase(),
      'admin@akapbks.com',
      'admin@aktapa.org',
      'aktapa.office@gmail.com',
      'akapbks.office@gmail.com'
    ];
    const validPasswords = [
      process.env.ADMIN_PASSWORD || 'akapbks@2026',
      'akapbks@2026',
      'aktapa@2026'
    ];

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ / Please provide email and password.'
      });
    }

    if (!validEmails.includes(inputEmail) || !validPasswords.includes(password)) {
      return res.status(401).json({
        success: false,
        message: 'ತಪ್ಪು ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ / Invalid email or password.'
      });
    }

    const adminEmail = inputEmail;
    const secret = process.env.JWT_SECRET || 'akapbks_secure_jwt_secret_2026_karnataka_archaka_purohit';
    const token = jwt.sign(
      {
        email: adminEmail,
        role: 'superadmin',
        org: 'AKAPBKS'
      },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.status(200).json({
      success: true,
      message: 'ಲಾಗಿನ್ ಯಶಸ್ವಿಯಾಗಿದೆ / Login successful!',
      token,
      admin: {
        email: adminEmail,
        role: 'SuperAdmin',
        name: 'ಸಂಘದ ಪ್ರಧಾನ ನಿರ್ವಾಹಕರು / State Administrator'
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({
      success: false,
      message: 'ಲಾಗಿನ್ ದೋಷ / Login server error',
      error: error.message
    });
  }
};

/**
 * Get Members List with Search and Multi-criteria Filters
 * GET /api/admin/members
 */
export const getMembers = async (req, res) => {
  try {
    const {
      search = '',
      district = 'all',
      profession = 'all',
      bloodGroup = 'all',
      status = 'all',
      page = 1,
      limit = 50
    } = req.query;

    let members = [];
    let total = 0;

    if (isUsingLocalStore) {
      const allFiltered = await localStore.find({
        search,
        district,
        profession,
        bloodGroup,
        status
      });
      const list = allFiltered.toArray();
      total = list.length;
      const skip = (Number(page) - 1) * Number(limit);
      members = list.slice(skip, skip + Number(limit));
    } else {
      try {
        const query = {};

        if (search) {
          query.$or = [
            { fullName: { $regex: search, $options: 'i' } },
            { phone: { $regex: search, $options: 'i' } },
            { membershipId: { $regex: search, $options: 'i' } },
            { taluk: { $regex: search, $options: 'i' } }
          ];
        }

        if (district && district !== 'all') {
          query.district = district;
        }

        if (profession && profession !== 'all') {
          query.profession = profession;
        }

        if (bloodGroup && bloodGroup !== 'all') {
          query.bloodGroup = bloodGroup;
        }

        if (status && status !== 'all') {
          query.status = status;
        }

        total = await Member.countDocuments(query);
        members = await Member.find(query)
          .sort({ createdAt: -1 })
          .skip((Number(page) - 1) * Number(limit))
          .limit(Number(limit));
      } catch (err) {
        // Fallback to local store
        const allFiltered = await localStore.find({
          search,
          district,
          profession,
          bloodGroup,
          status
        });
        const list = allFiltered.toArray();
        total = list.length;
        const skip = (Number(page) - 1) * Number(limit);
        members = list.slice(skip, skip + Number(limit));
      }
    }

    return res.status(200).json({
      success: true,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
      members
    });
  } catch (error) {
    console.error('Error fetching members:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch members list',
      error: error.message
    });
  }
};

/**
 * Update Member Status (Active / Suspended / Pending / Rejected)
 * PUT /api/admin/members/:id/status
 */
export const updateMemberStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['active', 'pending', 'suspended', 'rejected'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'ಅಮಾನ್ಯ ಸ್ಥಿತಿ / Invalid status value.'
      });
    }

    const paymentUpdate =
      status === 'active'
        ? {
            status,
            paymentStatus: 'verified',
            paymentVerifiedAt: new Date().toISOString(),
            paymentVerifiedBy: req.admin?.email || 'superadmin'
          }
        : status === 'rejected'
          ? { status, paymentStatus: 'rejected' }
          : status === 'pending'
            ? { status, paymentStatus: 'pending_verification' }
            : { status };

    let updatedMember = null;

    if (isUsingLocalStore) {
      updatedMember = await localStore.findByIdAndUpdate(id, paymentUpdate);
    } else {
      try {
        updatedMember = await Member.findByIdAndUpdate(id, paymentUpdate, { new: true });
        if (!updatedMember) {
          updatedMember = await Member.findOneAndUpdate({ membershipId: id }, paymentUpdate, { new: true });
        }
      } catch (err) {
        updatedMember = await localStore.findByIdAndUpdate(id, paymentUpdate);
      }
    }

    if (!updatedMember) {
      return res.status(404).json({
        success: false,
        message: 'ಸದಸ್ಯರು ಕಂಡುಬಂದಿಲ್ಲ / Member not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: `ಸ್ಥಿತಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ (${status}) / Status updated successfully.`,
      member: updatedMember
    });
  } catch (error) {
    console.error('Status update error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update member status',
      error: error.message
    });
  }
};

/**
 * Export Member Roster to CSV with UTF-8 BOM
 * GET /api/admin/export-csv
 */
export const exportMembersCsv = async (req, res) => {
  try {
    const { district = 'all', profession = 'all', status = 'all', search = '' } = req.query;

    let list = [];
    if (isUsingLocalStore) {
      const q = await localStore.find({ district, profession, status, search });
      list = q.toArray();
    } else {
      try {
        const query = {};
        if (district !== 'all') query.district = district;
        if (profession !== 'all') query.profession = profession;
        if (status !== 'all') query.status = status;
        if (search) {
          query.$or = [
            { fullName: { $regex: search, $options: 'i' } },
            { phone: { $regex: search, $options: 'i' } },
            { membershipId: { $regex: search, $options: 'i' } }
          ];
        }
        list = await Member.find(query).sort({ createdAt: -1 });
      } catch (err) {
        const q = await localStore.find({ district, profession, status, search });
        list = q.toArray();
      }
    }

    // Prepare CSV with Bilingual Headers including Registration Category & Payment Fee Audit
    const headers = [
      'ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆ / Membership ID',
      'ನೋಂದಣಿ ವಿಭಾಗ / Category',
      'ಹುದ್ದೆ / Designation',
      'ಪೂರ್ಣ ಹೆಸರು / Full Name',
      'ತಂದೆ/ಪತಿಯ ಹೆಸರು / Father or Husband Name',
      'ಹುಟ್ಟಿದ ದಿನಾಂಕ / DOB',
      'ಗೋತ್ರ / Gotra',
      'ಲಿಂಗ / Gender',
      'ರಕ್ತದ ಗುಂಪು / Blood Group',
      'ವೃತ್ತಿ / Profession',
      'ಅನುಭವ (ವರ್ಷಗಳು) / Experience (Yrs)',
      'ಸಂಪ್ರದಾಯ / Tradition',
      'ಮೊಬೈಲ್ / Mobile Phone',
      'ಪರ್ಯಾಯ ಮೊಬೈಲ್ / Alt Phone',
      'ಇಮೇಲ್ / Email',
      'ಆಧಾರ್ ಕೊನೆಯ 4 / Aadhaar Last 4',
      'ಜಿಲ್ಲೆ / District',
      'ತಾಲೂಕು / Taluk',
      'ಪಿನ್‌ಕೋಡ್ / Pincode',
      'ವಿಳಾಸ / Full Address',
      'ಶುಲ್ಕ / Fee (INR)',
      'ಪಾವತಿ ಸ್ಥಿತಿ / Payment Status',
      'UTR ಸಂಖ್ಯೆ / UTR Ref',
      'ಸ್ಥಿತಿ / Status',
      'ನೋಂದಣಿ ದಿನಾಂಕ / Registration Date'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = list.map(m => [
      escapeCsv(m.membershipId),
      escapeCsv(m.registrationType === 'main_leader' ? 'Main Leader / VIP' : 'Normal Member'),
      escapeCsv(m.designation || 'Member'),
      escapeCsv(m.fullName),
      escapeCsv(m.fatherOrHusbandName),
      escapeCsv(m.dob ? new Date(m.dob).toISOString().split('T')[0] : ''),
      escapeCsv(m.gotra || ''),
      escapeCsv(m.gender),
      escapeCsv(m.bloodGroup),
      escapeCsv(m.profession),
      escapeCsv(m.experienceYears),
      escapeCsv(m.tradition || 'Trimathastha'),
      escapeCsv(m.phone),
      escapeCsv(m.altPhone || ''),
      escapeCsv(m.email || ''),
      escapeCsv(m.aadharLast4 ? `XXXX-XXXX-${m.aadharLast4}` : ''),
      escapeCsv(m.district),
      escapeCsv(m.taluk),
      escapeCsv(m.pincode),
      escapeCsv(m.address),
      escapeCsv(m.paymentAmount ?? 200),
      escapeCsv(m.paymentStatus || (m.status === 'active' ? 'verified' : 'pending_verification')),
      escapeCsv(m.utrNumber || ''),
      escapeCsv(m.status),
      escapeCsv(m.createdAt ? new Date(m.createdAt).toISOString().split('T')[0] : '')
    ].join(','));

    // Prepend UTF-8 BOM for Microsoft Excel compatibility
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="AKTAPA_Members_Roster_${Date.now()}.csv"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error('CSV export error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate CSV export',
      error: error.message
    });
  }
};

/**
 * Get Portal Statistics
 * GET /api/admin/stats
 */
export const getStats = async (req, res) => {
  try {
    let allMembers = [];
    if (isUsingLocalStore) {
      allMembers = localStore.getAll();
    } else {
      try {
        allMembers = await Member.find({});
      } catch (err) {
        allMembers = localStore.getAll();
      }
    }

    const total = allMembers.length;
    const active = allMembers.filter(m => m.status === 'active').length;
    const pending = allMembers.filter(m => m.status === 'pending').length;
    const suspended = allMembers.filter(m => m.status === 'suspended').length;

    const purohitCount = allMembers.filter(m => m.profession === 'Purohit').length;
    const cookCount = allMembers.filter(m => m.profession === 'Cook').length;
    const bothCount = allMembers.filter(m => m.profession === 'Both').length;

    // District breakdown
    const districtCounts = {};
    allMembers.forEach(m => {
      const d = m.district || 'Other';
      districtCounts[d] = (districtCounts[d] || 0) + 1;
    });

    return res.status(200).json({
      success: true,
      stats: {
        total,
        active,
        pending,
        suspended,
        professions: {
          purohit: purohitCount,
          cook: cookCount,
          both: bothCount
        },
        districtCounts
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};

/**
 * Delete a Member
 * DELETE /api/admin/members/:id
 */
export const deleteMember = async (req, res) => {
  try {
    const { id } = req.params;
    let deleted = null;

    if (isUsingLocalStore) {
      deleted = await localStore.findByIdAndDelete(id);
    } else {
      try {
        deleted = await Member.findByIdAndDelete(id);
      } catch (err) {
        deleted = await localStore.findByIdAndDelete(id);
      }
    }

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'ಸದಸ್ಯರು ಕಂಡುಬಂದಿಲ್ಲ / Member not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'ಸದಸ್ಯರ ದಾಖಲೆಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲಾಗಿದೆ / Member deleted successfully.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'ಸದಸ್ಯರನ್ನು ಅಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to delete member',
      error: error.message
    });
  }
};

/**
 * Add Special / VIP Member (Main People Form - Same Fixed Rs. 200 Fee)
 * POST /api/admin/members/vip
 */
export const createVipMember = async (req, res) => {
  try {
    const rawFee = req.body.feeAmount ?? req.body.paymentAmount ?? req.body.amount;
    if (rawFee !== undefined && rawFee !== null && String(rawFee).trim() !== '') {
      if (Number(rawFee) !== MEMBERSHIP_FEE_INR) {
        return res.status(400).json({
          success: false,
          code: 'FEE_TAMPERED',
          message: `ಮುಖ್ಯಸ್ಥರ ಮತ್ತು ಸದಸ್ಯರ ನೋಂದಣಿ ಶುಲ್ಕ ₹${MEMBERSHIP_FEE_INR} ಸ್ಥಿರವಾಗಿದೆ / Membership fee is strictly fixed at Rs. ${MEMBERSHIP_FEE_INR} for both forms.`
        });
      }
    }

    const {
      fullName,
      fatherOrHusbandName = '-',
      dob,
      gotra,
      phone,
      district,
      taluk = '',
      address = '',
      bloodGroup = 'O+',
      designation = 'VIP Member / ವಿಶೇಷ ಸದಸ್ಯರು',
      profession = 'Both',
      tradition = 'Traditional',
      specialization = 'Senior Scholar',
      photoUrl: bodyPhotoUrl = '',
      aadhar,
      aadharNumber,
      utrNumber,
      paymentMethod = 'UPI'
    } = req.body;

    let photoUrl = '';
    if (req.file) {
      photoUrl = `/uploads/photos/${req.file.filename}`;
    } else if (bodyPhotoUrl) {
      photoUrl = bodyPhotoUrl;
    }

    if (!fullName || !gotra || !gotra.trim() || !phone || !district) {
      return res.status(400).json({
        success: false,
        message: 'ದಯವಿಟ್ಟು ಹೆಸರು, ಗೋತ್ರ, ದೂರವಾಣಿ ಮತ್ತು ಜಿಲ್ಲೆ ನಮೂದಿಸಿ / Please provide full name, gotra, phone and district.'
      });
    }

    if (!photoUrl) {
      return res.status(400).json({
        success: false,
        field: 'photo',
        message: 'ಭಾವಚಿತ್ರ ಕಡ್ಡಾಯವಾಗಿದೆ / Passport photograph below 2 MB is required.'
      });
    }

    // Validate Rs. 200 UTR / Reference ID on VIP / Main Peoples Registration too
    const utrCheck = normalizeAndValidateUtr(utrNumber);
    if (!utrCheck.valid) {
      return res.status(400).json({
        success: false,
        field: 'utrNumber',
        message: utrCheck.message
      });
    }

    let duplicateUtr = null;
    if (isUsingLocalStore) {
      duplicateUtr = await localStore.findByUtr(utrCheck.clean);
    } else {
      try {
        duplicateUtr = await Member.findOne({ utrNumber: utrCheck.clean }).lean();
      } catch {
        duplicateUtr = await localStore.findByUtr(utrCheck.clean);
      }
      if (!duplicateUtr) duplicateUtr = await localStore.findByUtr(utrCheck.clean);
    }
    if (duplicateUtr) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_UTR',
        field: 'utrNumber',
        message: 'ಈ UPI UTR / ವಹಿವಾಟು ಸಂಖ್ಯೆಯನ್ನು ಈಗಾಗಲೇ ಬಳಸಲಾಗಿದೆ / This UPI UTR number has already been used.'
      });
    }

    // Optional Aadhar uniqueness check when supplied
    const rawAadhar = aadhar || aadharNumber || '';
    const cleanAadhar = String(rawAadhar).replace(/\D/g, '');
    if (rawAadhar && cleanAadhar.length !== 12) {
      return res.status(400).json({
        success: false,
        field: 'aadhar',
        message: '12 ಅಂಕೆಗಳ ಮಾನ್ಯ ಆಧಾರ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Aadhar must be 12 digits.'
      });
    }
    if (cleanAadhar.length === 12) {
      const existingAadhar = isUsingLocalStore
        ? await localStore.findByAadhar(cleanAadhar)
        : (await Member.findOne({ aadharNumber: cleanAadhar }).lean().catch(() => null)) ||
          (await localStore.findByAadhar(cleanAadhar));
      if (existingAadhar) {
        return res.status(409).json({
          success: false,
          code: 'DUPLICATE_AADHAR',
          field: 'aadhar',
          message: 'ಈ ಆಧಾರ್ ಸಂಖ್ಯೆ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲ್ಪಟ್ಟಿದೆ / This Aadhar number already exists.'
        });
      }
    }

    let count = 0;
    if (isUsingLocalStore) {
      count = await localStore.countDocuments({});
    } else {
      try {
        count = await Member.countDocuments({});
      } catch (err) {
        count = await localStore.countDocuments({});
      }
    }

    const membershipId = generateMembershipId(district, count + 1, 'AKTAPA');

    const memberDoc = {
      membershipId,
      fullName: fullName.trim(),
      fatherOrHusbandName: fatherOrHusbandName.trim(),
      dob: dob ? new Date(dob).toISOString() : new Date().toISOString(),
      gotra: gotra.trim(),
      gender: 'Male',
      phone: phone.trim(),
      district,
      taluk,
      address,
      bloodGroup,
      designation,
      registrationType: 'main_leader',
      profession,
      tradition,
      specialization,
      photoUrl,
      ...(cleanAadhar.length === 12 ? { aadharNumber: cleanAadhar, aadharLast4: cleanAadhar.slice(-4) } : {}),
      paymentAmount: MEMBERSHIP_FEE_INR,
      paymentCurrency: 'INR',
      paymentMethod: String(paymentMethod || 'UPI').toUpperCase(),
      paymentUpiId: ASSOCIATION_UPI.pa,
      utrNumber: utrCheck.clean,
      paymentStatus: 'verified',
      paymentSubmittedAt: new Date().toISOString(),
      paymentVerifiedAt: new Date().toISOString(),
      paymentVerifiedBy: req.admin?.email || 'superadmin',
      status: 'active',
      isVolunteer: true,
      issuedDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    let saved = null;
    if (isUsingLocalStore) {
      saved = await localStore.create(memberDoc);
    } else {
      try {
        saved = await Member.create(memberDoc);
      } catch (err) {
        saved = await localStore.create(memberDoc);
      }
    }

    return res.status(201).json({
      success: true,
      message: 'ವಿಶೇಷ ಸದಸ್ಯರನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಸೇರಿಸಲಾಗಿದೆ / Special VIP Member added successfully!',
      member: saved
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'ವಿಶೇಷ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to create VIP member',
      error: error.message
    });
  }
};

