/**
 * District Abbreviation Mapping for Karnataka's 31 Districts
 */
export const DISTRICT_CODES = {
  'Bagalkote': 'BGK',
  'Ballari': 'BLI',
  'Belagavi': 'BGM',
  'Bengaluru Urban': 'BLR',
  'Bengaluru Rural': 'BLU',
  'Bidar': 'BDR',
  'Chamarajanagara': 'CMN',
  'Chikkaballapura': 'CKB',
  'Chikkamagaluru': 'CKM',
  'Chitradurga': 'CTA',
  'Dakshina Kannada': 'DKN',
  'Davanagere': 'DVG',
  'Dharwad': 'DWD',
  'Gadag': 'GDG',
  'Hassan': 'HSN',
  'Haveri': 'HVR',
  'Kalaburagi': 'KLB',
  'Kodagu': 'KDG',
  'Kolar': 'KLR',
  'Koppal': 'KPL',
  'Mandya': 'MDY',
  'Mysuru': 'MYS',
  'Raichur': 'RCR',
  'Ramanagara': 'RMG',
  'Shivamogga': 'SMG',
  'Tumakuru': 'TMK',
  'Udupi': 'UDP',
  'Uttara Kannada': 'UKN',
  'Vijayanagara': 'VJN',
  'Vijayapura': 'BJP',
  'Yadgir': 'YDG'
};

/**
 * Normalizes district to standard 3-letter code
 */
export const getDistrictCode = (districtName) => {
  if (!districtName) return 'KA';
  // Check direct match
  if (DISTRICT_CODES[districtName]) return DISTRICT_CODES[districtName];

  // Check case-insensitive match
  const lower = districtName.trim().toLowerCase();
  for (const [key, code] of Object.entries(DISTRICT_CODES)) {
    if (key.toLowerCase() === lower || lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return code;
    }
  }

  // Fallback: take first 3 alphanumeric uppercase characters
  return districtName.replace(/[^a-zA-Z]/g, '').substring(0, 3).toUpperCase() || 'KA';
};

/**
 * Generates formatted membership ID:
 * e.g. AKTAPA000001
 * @param {string} district - District Name
 * @param {number} serialNumber - Sequential index count
 * @param {string} orgPrefix - Default 'AKTAPA'
 */
export const generateMembershipId = (district, serialNumber = 1, orgPrefix = 'AKTAPA') => {
  const paddedSerial = String(serialNumber).padStart(6, '0');
  return `${orgPrefix}${paddedSerial}`;
};

/**
 * Resolves the next unique Membership ID without reusing numbers if older records are deleted.
 */
export const resolveNextMembershipId = async ({
  district,
  isUsingLocalStore,
  localStore,
  Member,
  orgPrefix = 'AKTAPA'
}) => {
  const suffixRegex = /(\d+)$/;

  if (isUsingLocalStore) {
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
        if (Number.isFinite(parsed) && parsed > maxSerial) {
          maxSerial = parsed;
        }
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

  // MongoDB O(1) path for 50,000+ members: inspect total count + recent 200 IDs, verify with index lookup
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
  } catch {
    const fallbackSerial = (localStore.getAll().length || 0) + 1;
    return generateMembershipId(district, fallbackSerial, orgPrefix);
  }
};
