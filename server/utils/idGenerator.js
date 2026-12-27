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
