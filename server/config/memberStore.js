import { Op, fn, col, where as sqlWhere } from 'sequelize';
import Member from '../models/Member.js';
import { connectDB, isUsingLocalStore, localStore } from './db.js';
import { initMySQL, getMySQLMember, getLastMySqlError } from './mysql.js';
import { checkoutStore } from './checkoutStore.js';
import { generateMembershipId } from '../utils/idGenerator.js';

let activeMode = 'local'; // 'mysql' | 'mongodb' | 'local'

const normalizeBlankToNull = (val) => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
};

const toPlainMember = (doc) => {
  if (!doc) return null;
  const plain =
    typeof doc.get === 'function'
      ? doc.get({ plain: true })
      : typeof doc.toObject === 'function'
        ? doc.toObject()
        : { ...doc };

  if (!plain._id && plain.id !== undefined) {
    plain._id = String(plain.id);
  }
  return plain;
};

const prepareMysqlPayload = (data) => ({
  ...data,
  dob: data.dob ? new Date(data.dob) : null,
  issuedDate: data.issuedDate ? new Date(data.issuedDate) : new Date(),
  paymentSubmittedAt: data.paymentSubmittedAt ? new Date(data.paymentSubmittedAt) : null,
  paymentVerifiedAt: data.paymentVerifiedAt ? new Date(data.paymentVerifiedAt) : null,
  aadharNumber: normalizeBlankToNull(data.aadharNumber),
  utrNumber: normalizeBlankToNull(data.utrNumber)?.toUpperCase() || null,
  razorpayPaymentId: normalizeBlankToNull(data.razorpayPaymentId),
  email: normalizeBlankToNull(data.email) || '',
  age: data.age !== undefined && data.age !== null && data.age !== '' ? Number(data.age) : null,
  experienceYears: Number.isFinite(Number(data.experienceYears)) ? Number(data.experienceYears) : 0,
  paymentAmount: Number.isFinite(Number(data.paymentAmount)) ? Number(data.paymentAmount) : 200,
  isVolunteer: Boolean(data.isVolunteer)
});

const buildMysqlWhere = ({ search = '', district = 'all', profession = 'all', bloodGroup = 'all', status = 'all' }) => {
  const andConditions = [];

  if (search && search.trim()) {
    const pattern = `%${search.trim()}%`;
    andConditions.push({
      [Op.or]: [
        { fullName: { [Op.like]: pattern } },
        { phone: { [Op.like]: pattern } },
        { membershipId: { [Op.like]: pattern } },
        { taluk: { [Op.like]: pattern } }
      ]
    });
  }

  if (district && district !== 'all') andConditions.push({ district });
  if (profession && profession !== 'all') andConditions.push({ profession });
  if (bloodGroup && bloodGroup !== 'all') andConditions.push({ bloodGroup });
  if (status && status !== 'all') andConditions.push({ status });

  return andConditions.length > 0 ? { [Op.and]: andConditions } : {};
};

const buildMongoQuery = ({ search = '', district = 'all', profession = 'all', bloodGroup = 'all', status = 'all' }) => {
  const query = {};
  if (search && search.trim()) {
    query.$or = [
      { fullName: { $regex: search.trim(), $options: 'i' } },
      { phone: { $regex: search.trim(), $options: 'i' } },
      { membershipId: { $regex: search.trim(), $options: 'i' } },
      { taluk: { $regex: search.trim(), $options: 'i' } }
    ];
  }
  if (district && district !== 'all') query.district = district;
  if (profession && profession !== 'all') query.profession = profession;
  if (bloodGroup && bloodGroup !== 'all') query.bloodGroup = bloodGroup;
  if (status && status !== 'all') query.status = status;
  return query;
};

const rethrowDuplicateIfUnique = (dbErr, defaultMessages = {}) => {
  const msg = String(dbErr?.message || '') + ' ' + String(dbErr?.parent?.sqlMessage || '');
  const fieldList = Array.isArray(dbErr?.errors) ? dbErr.errors.map((e) => e.path).join(',') : '';
  const isUnique =
    dbErr?.code === 11000 ||
    dbErr?.name === 'SequelizeUniqueConstraintError' ||
    msg.includes('Duplicate entry');

  if (!isUnique) return;

  if (
    dbErr?.keyPattern?.aadharNumber ||
    fieldList.includes('aadharNumber') ||
    msg.includes('aadharNumber')
  ) {
    const err = new Error(defaultMessages.duplicateAadhar || 'Duplicate Aadhar number');
    err.status = 409;
    err.code = 'DUPLICATE_AADHAR';
    err.field = 'aadhar';
    throw err;
  }

  if (
    dbErr?.keyPattern?.utrNumber ||
    dbErr?.keyPattern?.razorpayPaymentId ||
    fieldList.includes('utrNumber') ||
    fieldList.includes('razorpayPaymentId') ||
    msg.includes('utrNumber') ||
    msg.includes('razorpayPaymentId')
  ) {
    const err = new Error(defaultMessages.duplicatePayment || 'Duplicate payment reference');
    err.status = 409;
    err.code = 'DUPLICATE_PAYMENT';
    throw err;
  }
};

export const memberStore = {
  async initStore() {
    const requestedType = (process.env.DB_TYPE || 'mongodb').trim().toLowerCase();

    if (requestedType === 'mysql') {
      const mysqlConn = await initMySQL();
      if (mysqlConn?.MemberModel) {
        activeMode = 'mysql';
        await checkoutStore.attachMySQLModel(mysqlConn.CheckoutSessionModel);
        return activeMode;
      }
      console.warn('⚠️  Falling back to Local JSON Store because MySQL connection failed:', getLastMySqlError());
      activeMode = 'local';
      return activeMode;
    }

    if (requestedType === 'memory' || requestedType === 'local') {
      activeMode = 'local';
      return activeMode;
    }

    await connectDB();
    activeMode = isUsingLocalStore ? 'local' : 'mongodb';
    return activeMode;
  },

  getMode() {
    return activeMode;
  },

  getLabel() {
    if (activeMode === 'mysql') return 'MySQL (Hostinger / Sequelize)';
    if (activeMode === 'mongodb') return 'MongoDB';
    return 'Local JSON Store (Fallback)';
  },

  async seedIfEmpty(seedList = []) {
    if (!Array.isArray(seedList) || seedList.length === 0) return;

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      try {
        const count = await MySQLMember.count();
        if (count === 0) {
          await MySQLMember.bulkCreate(seedList.map(prepareMysqlPayload));
          console.log(`🌱 Seeded ${seedList.length} initial members into MySQL.`);
        }
        return;
      } catch (err) {
        console.warn('MySQL seed skipped:', err.message);
        return;
      }
    }

    if (activeMode === 'mongodb') {
      try {
        const count = await Member.countDocuments({});
        if (count === 0) {
          await Member.insertMany(seedList);
          console.log(`🌱 Seeded ${seedList.length} initial members into MongoDB.`);
        }
        return;
      } catch {}
    }

    localStore.seedIfEmpty(seedList);
  },

  async createMember(data, duplicateMessages = {}) {
    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      try {
        const created = await MySQLMember.create(prepareMysqlPayload(data));
        return toPlainMember(created);
      } catch (dbErr) {
        rethrowDuplicateIfUnique(dbErr, duplicateMessages);
        throw dbErr;
      }
    }

    if (activeMode === 'mongodb') {
      try {
        const created = await new Member(data).save();
        return toPlainMember(created);
      } catch (dbErr) {
        rethrowDuplicateIfUnique(dbErr, duplicateMessages);
        console.warn('Mongo createMember failed, falling back to local store:', dbErr.message);
      }
    }

    return toPlainMember(await localStore.create(data));
  },

  async findByMembershipId(cleanId) {
    if (!cleanId) return null;

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const row = await MySQLMember.findOne({
        where: sqlWhere(fn('LOWER', col('membershipId')), cleanId.toLowerCase())
      });
      return toPlainMember(row);
    }

    if (activeMode === 'mongodb') {
      try {
        const doc = await Member.findOne({
          membershipId: { $regex: new RegExp(`^${cleanId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        }).lean();
        if (doc) return toPlainMember(doc);
      } catch {}
    }

    return toPlainMember(await localStore.findOne({ membershipId: cleanId }));
  },

  async findByAadhar(cleanAadhar) {
    if (!cleanAadhar) return null;

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const row = await MySQLMember.findOne({ where: { aadharNumber: cleanAadhar } });
      return toPlainMember(row);
    }

    if (activeMode === 'mongodb') {
      try {
        const doc = await Member.findOne({ aadharNumber: cleanAadhar }).lean();
        if (doc) return toPlainMember(doc);
      } catch {}
    }

    return toPlainMember(await localStore.findByAadhar(cleanAadhar));
  },

  async findByUtr(cleanUtr) {
    if (!cleanUtr) return null;
    const upper = cleanUtr.trim().toUpperCase();

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const row = await MySQLMember.findOne({ where: { utrNumber: upper } });
      return toPlainMember(row);
    }

    if (activeMode === 'mongodb') {
      try {
        const doc = await Member.findOne({ utrNumber: upper }).lean();
        if (doc) return toPlainMember(doc);
      } catch {}
    }

    return toPlainMember(await localStore.findByUtr(upper));
  },

  async findByPaymentOrUtr(paymentId, utrValue) {
    const cleanPayId = String(paymentId || '').trim();
    const cleanUtr = String(utrValue || '').trim().toUpperCase();
    if (!cleanPayId && !cleanUtr) return null;

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const orClauses = [];
      if (cleanPayId) orClauses.push({ razorpayPaymentId: cleanPayId });
      if (cleanUtr) orClauses.push({ utrNumber: cleanUtr });
      const row = await MySQLMember.findOne({ where: { [Op.or]: orClauses } });
      return toPlainMember(row);
    }

    if (activeMode === 'mongodb') {
      try {
        const orClauses = [];
        if (cleanPayId) orClauses.push({ razorpayPaymentId: cleanPayId });
        if (cleanUtr) orClauses.push({ utrNumber: cleanUtr });
        const doc = await Member.findOne({ $or: orClauses }).lean();
        if (doc) return toPlainMember(doc);
      } catch {}
    }

    return toPlainMember(
      (cleanPayId && (await localStore.findByRazorpayPaymentId(cleanPayId))) ||
        (cleanUtr && (await localStore.findByUtr(cleanUtr))) ||
        null
    );
  },

  async listMembers({
    search = '',
    district = 'all',
    profession = 'all',
    bloodGroup = 'all',
    status = 'all',
    page = 1,
    limit = 50
  }) {
    const fetchAll = String(limit).toLowerCase() === 'all';
    const numericLimit = fetchAll ? 0 : Math.max(1, Number(limit) || 50);
    const numericPage = Math.max(1, Number(page) || 1);

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const where = buildMysqlWhere({ search, district, profession, bloodGroup, status });
      const queryOptions = {
        where,
        order: [
          ['createdAt', 'DESC'],
          ['id', 'DESC']
        ]
      };
      if (!fetchAll) {
        queryOptions.limit = numericLimit;
        queryOptions.offset = (numericPage - 1) * numericLimit;
      }
      const { count, rows } = await MySQLMember.findAndCountAll(queryOptions);
      return {
        total: count,
        page: fetchAll ? 1 : numericPage,
        limit: fetchAll ? count : numericLimit,
        totalPages: fetchAll ? 1 : Math.ceil(count / numericLimit),
        members: rows.map(toPlainMember)
      };
    }

    if (activeMode === 'mongodb') {
      try {
        const query = buildMongoQuery({ search, district, profession, bloodGroup, status });
        const total = await Member.countDocuments(query);
        const mongoQuery = Member.find(query).sort({ createdAt: -1 }).lean();
        if (!fetchAll) {
          mongoQuery.skip((numericPage - 1) * numericLimit).limit(numericLimit);
        }
        const docs = await mongoQuery;
        return {
          total,
          page: fetchAll ? 1 : numericPage,
          limit: fetchAll ? total : numericLimit,
          totalPages: fetchAll ? 1 : Math.ceil(total / numericLimit),
          members: docs.map(toPlainMember)
        };
      } catch (err) {
        console.warn('Mongo listMembers failed, falling back to local store:', err.message);
      }
    }

    const allFiltered = await localStore.find({ search, district, profession, bloodGroup, status });
    const list = allFiltered.toArray().map(toPlainMember);
    const total = list.length;
    const members = fetchAll
      ? list
      : list.slice((numericPage - 1) * numericLimit, (numericPage - 1) * numericLimit + numericLimit);
    return {
      total,
      page: fetchAll ? 1 : numericPage,
      limit: fetchAll ? total : numericLimit,
      totalPages: fetchAll ? 1 : Math.ceil(total / numericLimit),
      members
    };
  },

  async updateMemberStatus(id, paymentUpdate) {
    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const numericId = /^\d+$/.test(String(id)) ? Number(id) : null;
      const where = numericId ? { [Op.or]: [{ id: numericId }, { membershipId: id }] } : { membershipId: id };
      const existing = await MySQLMember.findOne({ where });
      if (!existing) return null;
      await existing.update({
        ...paymentUpdate,
        paymentVerifiedAt: paymentUpdate.paymentVerifiedAt ? new Date(paymentUpdate.paymentVerifiedAt) : existing.paymentVerifiedAt
      });
      return toPlainMember(existing);
    }

    if (activeMode === 'mongodb') {
      try {
        let updated = await Member.findByIdAndUpdate(id, paymentUpdate, { new: true });
        if (!updated) {
          updated = await Member.findOneAndUpdate({ membershipId: id }, paymentUpdate, { new: true });
        }
        if (updated) return toPlainMember(updated);
      } catch {}
    }

    return toPlainMember(await localStore.findByIdAndUpdate(id, paymentUpdate));
  },

  async deleteMember(id) {
    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const numericId = /^\d+$/.test(String(id)) ? Number(id) : null;
      const where = numericId ? { [Op.or]: [{ id: numericId }, { membershipId: id }] } : { membershipId: id };
      const existing = await MySQLMember.findOne({ where });
      if (!existing) return null;
      await existing.destroy();
      return toPlainMember(existing);
    }

    if (activeMode === 'mongodb') {
      try {
        let deleted = await Member.findByIdAndDelete(id);
        if (!deleted) {
          deleted = await Member.findOneAndDelete({ membershipId: id });
        }
        if (deleted) return toPlainMember(deleted);
      } catch {}
    }

    return toPlainMember(await localStore.findByIdAndDelete(id));
  },

  async getStats() {
    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const [total, statusRows, profRows, distRows] = await Promise.all([
        MySQLMember.count(),
        MySQLMember.findAll({
          attributes: ['status', [fn('COUNT', col('id')), 'count']],
          group: ['status'],
          raw: true
        }),
        MySQLMember.findAll({
          attributes: ['profession', [fn('COUNT', col('id')), 'count']],
          group: ['profession'],
          raw: true
        }),
        MySQLMember.findAll({
          attributes: ['district', [fn('COUNT', col('id')), 'count']],
          group: ['district'],
          raw: true
        })
      ]);

      const statusMap = Object.fromEntries(statusRows.map((r) => [r.status, Number(r.count)]));
      const profMap = Object.fromEntries(profRows.map((r) => [r.profession, Number(r.count)]));
      const districtCounts = Object.fromEntries(
        distRows.map((r) => [r.district || 'Other', Number(r.count)])
      );

      return {
        total,
        active: statusMap.active || 0,
        pending: statusMap.pending || 0,
        suspended: statusMap.suspended || 0,
        professions: {
          purohit: profMap.Purohit || 0,
          cook: profMap.Cook || 0,
          both: profMap.Both || 0
        },
        districtCounts
      };
    }

    if (activeMode === 'mongodb') {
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

        return {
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
        };
      } catch (err) {
        console.warn('Mongo stats aggregation failed, falling back:', err.message);
      }
    }

    const allMembers = localStore.getAll();
    const districtCounts = {};
    let active = 0;
    let pending = 0;
    let suspended = 0;
    let purohit = 0;
    let cook = 0;
    let both = 0;

    for (const m of allMembers) {
      if (m.status === 'active') active += 1;
      else if (m.status === 'pending') pending += 1;
      else if (m.status === 'suspended') suspended += 1;

      if (m.profession === 'Purohit') purohit += 1;
      else if (m.profession === 'Cook') cook += 1;
      else if (m.profession === 'Both') both += 1;

      const d = m.district || 'Other';
      districtCounts[d] = (districtCounts[d] || 0) + 1;
    }

    return {
      total: allMembers.length,
      active,
      pending,
      suspended,
      professions: { purohit, cook, both },
      districtCounts
    };
  },

  async resolveNextMembershipId({ district, orgPrefix = 'AKTAPA' }) {
    const suffixRegex = /(\d+)$/;

    if (activeMode === 'mysql') {
      const MySQLMember = getMySQLMember();
      const [totalCount, recentRows] = await Promise.all([
        MySQLMember.count(),
        MySQLMember.findAll({
          attributes: ['membershipId'],
          order: [
            ['createdAt', 'DESC'],
            ['id', 'DESC']
          ],
          limit: 200,
          raw: true
        })
      ]);

      let maxSerial = totalCount;
      for (const row of recentRows) {
        const match = String(row?.membershipId || '').trim().match(suffixRegex);
        if (match) {
          const parsed = Number(match[1]);
          if (Number.isFinite(parsed) && parsed > maxSerial) {
            maxSerial = parsed;
          }
        }
      }

      let nextSerial = maxSerial + 1;
      let candidate = generateMembershipId(district, nextSerial, orgPrefix);
      while (await MySQLMember.findOne({ attributes: ['id'], where: { membershipId: candidate } })) {
        nextSerial += 1;
        candidate = generateMembershipId(district, nextSerial, orgPrefix);
      }
      return candidate;
    }

    if (activeMode === 'mongodb') {
      try {
        const [totalCount, recentDocs] = await Promise.all([
          Member.countDocuments({}),
          Member.find({}, { membershipId: 1 }).sort({ createdAt: -1, _id: -1 }).limit(200).lean()
        ]);

        let maxSerial = totalCount;
        for (const doc of recentDocs) {
          const match = String(doc?.membershipId || '').trim().match(suffixRegex);
          if (match) {
            const parsed = Number(match[1]);
            if (Number.isFinite(parsed) && parsed > maxSerial) {
              maxSerial = parsed;
            }
          }
        }

        let nextSerial = maxSerial + 1;
        let candidate = generateMembershipId(district, nextSerial, orgPrefix);
        while (await Member.exists({ membershipId: candidate })) {
          nextSerial += 1;
          candidate = generateMembershipId(district, nextSerial, orgPrefix);
        }
        return candidate;
      } catch {}
    }

    const records = localStore.getAll();
    let maxSerial = records.length;
    const usedIds = new Set();
    for (const rec of records) {
      const id = String(rec?.membershipId || '').trim();
      if (!id) continue;
      usedIds.add(id.toUpperCase());
      const match = id.match(suffixRegex);
      if (match) {
        const parsed = Number(match[1]);
        if (Number.isFinite(parsed) && parsed > maxSerial) maxSerial = parsed;
      }
    }
    let nextSerial = maxSerial + 1;
    let candidate = generateMembershipId(district, nextSerial, orgPrefix);
    while (usedIds.has(candidate.toUpperCase())) {
      nextSerial += 1;
      candidate = generateMembershipId(district, nextSerial, orgPrefix);
    }
    return candidate;
  }
};
