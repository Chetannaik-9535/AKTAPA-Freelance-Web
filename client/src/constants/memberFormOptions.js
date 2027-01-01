// Shared bilingual Kannada & English options & helpers for Member & Executive Registration Forms

export const GENDER_OPTIONS = [
  { value: 'Male', labelKn: 'ಪುರುಷ', labelEn: 'Male' },
  { value: 'Female', labelKn: 'ಮಹಿಳೆ', labelEn: 'Female' },
  { value: 'Other', labelKn: 'ಇತರೆ', labelEn: 'Other' }
];

export const NAKSHATRA_OPTIONS = [
  '1. ಅಶ್ವಿನಿ (Ashwini)',
  '2. ಭರಣಿ (Bharani)',
  '3. ಕೃತ್ತಿಕೆ (Krittika)',
  '4. ರೋಹಿಣಿ (Rohini)',
  '5. ಮೃಗಶಿರ (Mrigashira)',
  '6. ಆರ್ದ್ರೆ (Ardra)',
  '7. ಪುನರ್ವಸು (Punarvasu)',
  '8. ಪುಷ್ಯ (Pushya)',
  '9. ಆಶ್ಲೇಷ (Ashlesha)',
  '10. ಮಖೆ (Magha)',
  '11. ಪೂರ್ವೆ (Purva Phalguni)',
  '12. ಉತ್ತರ (Uttara Phalguni)',
  '13. ಹಸ್ತ (Hasta)',
  '14. ಚಿತ್ರೆ (Chitra)',
  '15. ಸ್ವಾತಿ (Swati)',
  '16. ವಿಶಾಖು (Vishakha)',
  '17. ಅನೂರಾಧ (Anuradha)',
  '18. ಜ್ಯೇಷ್ಠ (Jyeshtha)',
  '19. ಮೂಲ (Moola)',
  '20. ಪೂರ್ವಾಷಾಢ (Purva Ashadha)',
  '21. ಉತ್ತರಾಷಾಢ (Uttara Ashadha)',
  '22. ಶ್ರವಣ (Shravana)',
  '23. ಧನಿಷ್ಯ (Dhanishta)',
  '24. ಶತಭಿಷ (Shatabhisha)',
  '25. ಪೂರ್ವಾಭಾದ್ರೆ (Purva Bhadrapada)',
  '26. ಉತ್ತರಾಭಾದ್ರೆ (Uttara Bhadrapada)',
  '27. ರೇವತಿ (Revati)'
];

export const RASHI_OPTIONS = [
  '1. ಮೇಷ (ಚೈತ್ರೆ) / Mesha (Chaitra)',
  '2. ವೃಷಭ (ವೈಶಾಖಿ) / Vrishabha (Vaishakha)',
  '3. ಮಿಥುನ (ಆಣಿ) / Mithuna (Aani)',
  '4. ಕರ್ಕಾಟಕ (ಆಡಿ) / Karkataka (Aadi)',
  '5. ಸಿಂಹ (ಆವಣಿ) / Simha (Avani)',
  '6. ಕನ್ಯಾ (ಪೆರಟ್ಟಾಸಿ) / Kanya (Perattasi)',
  '7. ತುಲಾ (ಅಪ್ಪಾಸಿ) / Tula (Aippasi)',
  '8. ವೃಶ್ಚಿಕ (ಕಾರ್ತಿಕೆ) / Vrishchika (Karthigai)',
  '9. ಧನುಸ್ಸು (ಮಾರ್ಗಳಿ) / Dhanussu (Margazhi)',
  '10. ಮಕರ (ತೈ) / Makara (Thai)',
  '11. ಕುಂಭ (ಮಾಸಿ) / Kumbha (Maasi)',
  '12. ಮೀನ (ಪಂಗುನಿ) / Meena (Panguni)'
];

export const VEDA_OPTIONS = [
  '1. ಋಗ್ವೇದ (Rigveda)',
  '2. ಯಜುರ್ವೇದ (Yajurveda)',
  '3. ಸಾಮವೇದ (Samaveda)',
  '4. ಅಥರ್ವವೇದ (Atharvaveda)'
];

export const SUB_SECT_OPTIONS = [
  '1. ಸ್ಮಾರ್ತ (Smartha)',
  '2. ವೈಷ್ಣವ (Vaishnava)',
  '3. ಮಾದ್ವ (Madhva)'
];

export const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const INITIAL_COMMON_MEMBER_FIELDS = {
  fullName: '',
  fatherOrHusbandName: '',
  dob: '',
  age: '',
  gender: '',
  blood: '',
  gotra: '',
  nakshatra: '',
  rashi: '',
  veda: '',
  sutra: '',
  subSect: '',
  educationalQualification: '',
  jobDetails: '',
  experienceYears: '',
  annualIncome: '',
  phone: '',
  email: '',
  emergency: '',
  district: '',
  taluk: '',
  pincode: '',
  address: ''
};

export const calculateAgeFromDob = (dobStr) => {
  if (!dobStr) return '';
  const birth = new Date(dobStr);
  if (Number.isNaN(birth.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? String(age) : '';
};

export const validateCommonMemberFields = (values) => {
  const newErrors = {};
  if (!String(values.fullName || '').trim()) {
    newErrors.fullName = 'ಪೂರ್ಣ ಹೆಸರು ಅಗತ್ಯವಿದೆ / Full Name is required';
  }
  if (!String(values.fatherOrHusbandName || '').trim()) {
    newErrors.fatherOrHusbandName = "ತಂದೆ / ಪತಿ ಹೆಸರು ಅಗತ್ಯವಿದೆ / Father's / Husband Name is required";
  }
  if (!values.dob) {
    newErrors.dob = 'ಜನ್ಮ ದಿನಾಂಕ ಅಗತ್ಯವಿದೆ / Date of Birth is required';
  }
  const parsedAge = Number(values.age);
  if (String(values.age || '').trim() === '' || !Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
    newErrors.age = 'ಮಾನ್ಯ ವಯಸ್ಸು ನಮೂದಿಸಿ / Valid Age (1–120) is required';
  }
  if (!values.gender) {
    newErrors.gender = 'ಲಿಂಗ ಆಯ್ಕೆಮಾಡಿ / Please select Gender';
  }
  if (!String(values.gotra || '').trim()) {
    newErrors.gotra = 'ಗೋತ್ರ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ನಮೂದಿಸಿ / Gotra is required';
  }
  if (!values.veda) {
    newErrors.veda = 'ವೇದ ಅಥವಾ ಶಾಖೆ ಆಯ್ಕೆಮಾಡಿ / Select Veda or Śākhe';
  }
  if (
    String(values.experienceYears ?? '').trim() !== '' &&
    (!Number.isFinite(Number(values.experienceYears)) || Number(values.experienceYears) < 0)
  ) {
    newErrors.experienceYears = 'ಮಾನ್ಯ ಅನುಭವದ ವರ್ಷಗಳನ್ನು ನಮೂದಿಸಿ (ಇಲ್ಲದಿದ್ದರೆ 0) / Enter valid years or 0';
  }
  if (!/^\d{10}$/.test(String(values.phone || '').trim())) {
    newErrors.phone = '10 ಅಂಕೆಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ / 10-digit Phone Number required';
  }
  const trimmedEmail = String(values.email || '').trim();
  if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    newErrors.email = 'ಮಾನ್ಯ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ / Please enter a valid Email address';
  }
  if (!values.district) {
    newErrors.district = 'ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ / Select District';
  }
  if (!/^\d{6}$/.test(String(values.pincode || '').trim())) {
    newErrors.pincode = '6 ಅಂಕೆಗಳ ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ / 6-digit Pincode is required';
  }
  if (!String(values.address || '').trim()) {
    newErrors.address = 'ಆಧಾರ್ ಕಾರ್ಡ್ ಪ್ರಕಾರ ವಿಳಾಸ ನಮೂದಿಸಿ / Address (As per Aadhaar) is required';
  }
  return newErrors;
};

export const appendCommonMemberFormData = (submitData, values) => {
  submitData.append('fullName', String(values.fullName || '').trim());
  submitData.append('fatherOrHusbandName', String(values.fatherOrHusbandName || '').trim());
  submitData.append('dob', values.dob || '');
  submitData.append('age', String(values.age ?? '').trim());
  submitData.append('gender', values.gender || 'Male');
  submitData.append('bloodGroup', (values.blood || '').trim());
  submitData.append('blood', (values.blood || '').trim());
  submitData.append('gotra', String(values.gotra || '').trim());
  submitData.append('nakshatra', values.nakshatra || '');
  submitData.append('rashi', values.rashi || '');
  submitData.append('veda', values.veda || '');
  submitData.append('sutra', String(values.sutra || '').trim());
  submitData.append('subSect', values.subSect || '');
  submitData.append('educationalQualification', String(values.educationalQualification || '').trim());
  submitData.append('jobDetails', String(values.jobDetails || '').trim());
  submitData.append(
    'experienceYears',
    String(values.experienceYears ?? '').trim() === '' ? '0' : String(values.experienceYears).trim()
  );
  submitData.append('annualIncome', String(values.annualIncome || '').trim());
  submitData.append('designation', String(values.designation || 'Member').trim());
  submitData.append('phone', String(values.phone || '').trim());
  submitData.append('email', String(values.email || '').trim());
  submitData.append('emergency', String(values.emergency || '').trim());
  submitData.append('altPhone', String(values.emergency || '').trim());
  submitData.append('district', values.district || '');
  submitData.append('taluk', String(values.taluk || '').trim());
  submitData.append('pincode', String(values.pincode || '').trim());
  submitData.append('address', String(values.address || '').trim());
  submitData.append('profession', values.profession || 'Both');
  submitData.append('tradition', values.subSect || 'Traditional');
};
