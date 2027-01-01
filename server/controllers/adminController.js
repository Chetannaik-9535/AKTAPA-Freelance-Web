import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import Member from '../models/Member.js';
import { isUsingLocalStore, localStore } from '../config/db.js';
import { resolveNextMembershipId } from '../utils/idGenerator.js';
import {
  MEMBERSHIP_FEE_INR,
  ASSOCIATION_UPI,
  normalizeAndValidateUtr
} from '../utils/paymentConfig.js';

const safeStringEquals = (a, b) => {
  const hashA = crypto.createHash('sha256').update(String(a ?? ''), 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(String(b ?? ''), 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

/**
 * Admin Login (Strict Username & Password only)
 * POST /api/admin/login
 */
export const loginAdmin = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const inputUsername = String(username ?? email ?? '').trim();
    const inputPassword = String(password ?? '');

    const expectedUsername = (process.env.ADMIN_USERNAME || '').trim();
    const expectedPassword = process.env.ADMIN_PASSWORD || '';

    if (!expectedUsername || !expectedPassword) {
      return res.status(503).json({
        success: false,
        message: 'ಸರ್ವರ್ ನಿರ್ವಾಹಕ ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಅಪೂರ್ಣವಾಗಿವೆ / Server admin credentials are not configured.'
      });
    }

    if (!inputUsername || !inputPassword) {
      return res.status(400).json({
        success: false,
        message: 'ಬಳಕೆದಾರರ ಹೆಸರು ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ / Please enter username and password.'
      });
    }

    const userMatch = safeStringEquals(inputUsername, expectedUsername);
    const passMatch = safeStringEquals(inputPassword, expectedPassword);

    if (!userMatch || !passMatch) {
      return res.status(401).json({
        success: false,
        message: 'ತಪ್ಪು ಬಳಕೆದಾರರ ಹೆಸರು ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ / Invalid username or password.'
      });
    }

    const secret =
      process.env.JWT_SECRET ||
      (process.env.NODE_ENV === 'production'
        ? ''
        : 'aktapa_secure_jwt_secret_2026_karnataka_archaka_purohit');

    if (!secret) {
      return res.status(503).json({
        success: false,
        message: 'ಸರ್ವರ್ JWT ಸುರಕ್ಷತಾ ಕೀ ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ / Server JWT secret is not configured.'
      });
    }
    const token = jwt.sign(
      {
        username: expectedUsername,
        email: expectedUsername,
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
        username: expectedUsername,
        email: expectedUsername,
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

    const fetchAll = String(limit).toLowerCase() === 'all';
    const numericLimit = fetchAll ? 0 : Math.max(1, Number(limit) || 50);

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
      if (fetchAll) {
        members = list;
      } else {
        const skip = (Number(page) - 1) * numericLimit;
        members = list.slice(skip, skip + numericLimit);
      }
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
        const mongoQuery = Member.find(query).sort({ createdAt: -1 }).lean();
        if (!fetchAll) {
          mongoQuery.skip((Number(page) - 1) * numericLimit).limit(numericLimit);
        }
        members = await mongoQuery;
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
        if (fetchAll) {
          members = list;
        } else {
          const skip = (Number(page) - 1) * numericLimit;
          members = list.slice(skip, skip + numericLimit);
        }
      }
    }

    return res.status(200).json({
      success: true,
      total,
      page: fetchAll ? 1 : Number(page),
      limit: fetchAll ? total : numericLimit,
      totalPages: fetchAll ? 1 : Math.ceil(total / numericLimit),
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
      'ವಯಸ್ಸು / Age',
      'ಗೋತ್ರ / Gotra',
      'ನಕ್ಷತ್ರ / Star',
      'ರಾಶಿ / Zodiac Sign',
      'ವೇದ-ಶಾಖೆ / Veda',
      'ಸೂತ್ರ / Sutra',
      'ಉಪಪಂಗಡ-ಮತ / Sub-sect',
      'ಲಿಂಗ / Gender',
      'ರಕ್ತದ ಗುಂಪು / Blood Group',
      'ವೃತ್ತಿ / Profession',
      'ಉದ್ಯೋಗದ ವಿವರ / Job Details',
      'ವಿದ್ಯಾರ್ಹತೆ / Traditional Education',
      'ಕೆಲಸದ ಅನುಭವ (ವರ್ಷಗಳು) / Work Experience',
      'ವಾರ್ಷಿಕ ಆದಾಯ / Annual Income',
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
      escapeCsv(m.age ?? ''),
      escapeCsv(m.gotra || ''),
      escapeCsv(m.nakshatra || ''),
      escapeCsv(m.rashi || ''),
      escapeCsv(m.veda || ''),
      escapeCsv(m.sutra || ''),
      escapeCsv(m.subSect || ''),
      escapeCsv(m.gender),
      escapeCsv(m.bloodGroup),
      escapeCsv(m.profession),
      escapeCsv(m.jobDetails || ''),
      escapeCsv(m.educationalQualification || ''),
      escapeCsv(m.experienceYears ?? 0),
      escapeCsv(m.annualIncome || ''),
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
    if (!isUsingLocalStore) {
      try {
        const [agg] = await Member.aggregate([
          {
            $facet: {
              total: [{ $count: 'count' }],
              byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
              byProfession: [{ $group: { _id: '$profession', count: { $sum: 1 } } }],
              byDistrict: [{ $group: { _id: { $ifNull: ['$district', 'Other'] }, count: { $sum: 1 } } }]
            }
          }
        ]);

        const statusMap = Object.fromEntries((agg?.byStatus || []).map((x) => [x._id, x.count]));
        const profMap = Object.fromEntries((agg?.byProfession || []).map((x) => [x._id, x.count]));
        const districtCounts = Object.fromEntries((agg?.byDistrict || []).map((x) => [x._id || 'Other', x.count]));

        return res.status(200).json({
          success: true,
          stats: {
            total: agg?.total?.[0]?.count || 0,
            active: statusMap.active || 0,
            pending: statusMap.pending || 0,
            suspended: statusMap.suspended || 0,
            professions: {
              purohit: profMap.Purohit || 0,
              cook: profMap.Cook || 0,
              both: profMap.Both || 0
            },
            districtCounts
          }
        });
      } catch (aggErr) {
        console.warn('Mongo stats aggregation failed, falling back:', aggErr.message);
      }
    }

    const allMembers = localStore.getAll();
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
      age,
      gotra,
      nakshatra = '',
      rashi = '',
      veda = '',
      sutra = '',
      subSect = '',
      gender = 'Male',
      phone,
      email = '',
      district,
      taluk = '',
      pincode = '',
      address = '',
      bloodGroup = 'O+',
      designation = 'VIP Member / ವಿಶೇಷ ಸದಸ್ಯರು',
      profession = 'Both',
      jobDetails = '',
      educationalQualification = '',
      annualIncome = '',
      experienceYears = 0,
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

    const membershipId = await resolveNextMembershipId({
      district,
      isUsingLocalStore,
      localStore,
      Member,
      orgPrefix: 'AKTAPA'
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

    const memberDoc = {
      membershipId,
      fullName: fullName.trim(),
      fatherOrHusbandName: fatherOrHusbandName.trim(),
      dob: dob ? new Date(dob).toISOString() : new Date().toISOString(),
      age: parsedAge,
      gotra: gotra.trim(),
      nakshatra: String(nakshatra || '').trim(),
      rashi: String(rashi || '').trim(),
      veda: String(veda || '').trim(),
      sutra: String(sutra || '').trim(),
      subSect: String(subSect || '').trim(),
      gender: String(gender || 'Male').trim(),
      phone: phone.trim(),
      email: String(email || '').trim(),
      district,
      taluk,
      pincode: cleanPincode,
      address,
      bloodGroup,
      designation,
      registrationType: 'main_leader',
      profession,
      jobDetails: String(jobDetails || '').trim(),
      educationalQualification: String(educationalQualification || '').trim(),
      annualIncome: String(annualIncome || '').trim(),
      experienceYears: parsedExp,
      tradition: String(subSect || tradition || 'Traditional').trim(),
      specialization: String(specialization || jobDetails || 'Senior Scholar').trim(),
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

