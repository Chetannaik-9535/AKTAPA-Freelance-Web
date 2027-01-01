import React from 'react';
import { KARNATAKA_DISTRICTS } from '../constants/karnatakaDistricts';
import {
  GENDER_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  NAKSHATRA_OPTIONS,
  RASHI_OPTIONS,
  VEDA_OPTIONS,
  SUB_SECT_OPTIONS
} from '../constants/memberFormOptions';
import GotraSelect from './GotraSelect';

/**
 * Shared accessible bilingual form field groups for both Normal Member Registration Form
 * and Main Peoples / Executive Registration Form.
 */
const MemberDetailsFields = ({
  idPrefix = 'reg',
  values,
  errors = {},
  onChange,
  onNumericChange,
  onDobChange,
  onGotraChange,
  designationReadOnly = true,
  compact = false
}) => {
  const fid = (field) => (idPrefix ? `${idPrefix}_${field}` : field);
  const inputHeight = compact ? 'h-9 text-xs' : 'h-10 text-sm';
  const baseControlCls = (hasErr, extra = '') =>
    `flex ${inputHeight} w-full rounded-md border ${
      hasErr ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'
    } bg-white/95 px-3 py-1 shadow-xs transition-colors focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 ${extra}`;

  const legendCls = compact
    ? 'text-sm font-bold text-maroon-900 font-serif border-b border-gold-500/25 pb-1 w-full mb-3'
    : 'mt-7 text-lg font-semibold text-maroon-900 font-serif border-b border-gold-500/20 pb-1 w-full mb-4';

  const Label = ({ htmlFor, kn, en, required = false }) => (
    <label
      htmlFor={htmlFor}
      className="text-sm font-medium leading-tight flex flex-col items-start gap-0.5"
    >
      <span className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-maroon-900 font-kannada`}>
        {kn} {required && <span className="text-red-600" aria-hidden="true">*</span>}
      </span>
      <span className={`${compact ? 'text-[10.5px]' : 'text-xs'} font-normal text-slate-500`}>
        {en}
      </span>
    </label>
  );

  const ErrMsg = ({ field }) =>
    errors[field] ? (
      <span id={`${fid(field)}-error`} role="alert" className="text-[11px] font-medium text-red-600">
        {errors[field]}
      </span>
    ) : null;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-2'}>
      {/* GROUP 1: PERSONAL INFORMATION */}
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={legendCls}>ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ / Personal Information</legend>
        <div className={`grid ${compact ? 'gap-3' : 'gap-4'} sm:grid-cols-2`}>
          {/* Full Name */}
          <div className="grid gap-1">
            <Label htmlFor={fid('fullName')} kn="ಪೂರ್ಣ ಹೆಸರು" en="Full Name" required />
            <input
              type="text"
              id={fid('fullName')}
              name="fullName"
              value={values.fullName}
              onChange={(e) => onChange('fullName', e.target.value)}
              required
              autoComplete="name"
              maxLength={120}
              placeholder="e.g. ಶ್ರೀ ರಾಮಚಂದ್ರ ಭಟ್ / Sri Ramachandra Bhat"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? `${fid('fullName')}-error` : undefined}
              className={baseControlCls(errors.fullName)}
            />
            <ErrMsg field="fullName" />
          </div>

          {/* Father's / Husband Name */}
          <div className="grid gap-1">
            <Label
              htmlFor={fid('fatherOrHusbandName')}
              kn="ತಂದೆ / ಪತಿ ಹೆಸರು"
              en="Father's / Husband Name"
              required
            />
            <input
              type="text"
              id={fid('fatherOrHusbandName')}
              name="fatherOrHusbandName"
              value={values.fatherOrHusbandName}
              onChange={(e) => onChange('fatherOrHusbandName', e.target.value)}
              required
              maxLength={120}
              placeholder="ತಂದೆ ಅಥವಾ ಪತಿಯ ಹೆಸರು / Father or Husband Name"
              aria-invalid={Boolean(errors.fatherOrHusbandName)}
              aria-describedby={errors.fatherOrHusbandName ? `${fid('fatherOrHusbandName')}-error` : undefined}
              className={baseControlCls(errors.fatherOrHusbandName)}
            />
            <ErrMsg field="fatherOrHusbandName" />
          </div>

          {/* Date of Birth */}
          <div className="grid gap-1">
            <Label htmlFor={fid('dob')} kn="ಜನ್ಮ ದಿನಾಂಕ" en="Date of Birth" required />
            <input
              type="date"
              id={fid('dob')}
              name="dob"
              value={values.dob}
              onChange={(e) => onDobChange(e.target.value)}
              required
              autoComplete="bday"
              aria-invalid={Boolean(errors.dob)}
              aria-describedby={errors.dob ? `${fid('dob')}-error` : undefined}
              className={baseControlCls(errors.dob)}
            />
            <ErrMsg field="dob" />
          </div>

          {/* Age */}
          <div className="grid gap-1">
            <Label htmlFor={fid('age')} kn="ವಯಸ್ಸು" en="Age (Auto-calculated or enter)" required />
            <input
              type="text"
              id={fid('age')}
              name="age"
              value={values.age}
              onChange={(e) => onNumericChange('age', e.target.value, 3)}
              required
              inputMode="numeric"
              maxLength={3}
              placeholder="e.g. 38"
              aria-invalid={Boolean(errors.age)}
              aria-describedby={errors.age ? `${fid('age')}-error` : undefined}
              className={baseControlCls(errors.age)}
            />
            <ErrMsg field="age" />
          </div>

          {/* Gender */}
          <div className="grid gap-1">
            <Label htmlFor={fid('gender')} kn="ಲಿಂಗ" en="Gender" required />
            <select
              id={fid('gender')}
              name="gender"
              value={values.gender}
              onChange={(e) => onChange('gender', e.target.value)}
              required
              autoComplete="sex"
              aria-invalid={Boolean(errors.gender)}
              aria-describedby={errors.gender ? `${fid('gender')}-error` : undefined}
              className={baseControlCls(errors.gender)}
            >
              <option value="">ಲಿಂಗ ಆಯ್ಕೆಮಾಡಿ / Select Gender</option>
              {GENDER_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.labelKn} ({g.labelEn})
                </option>
              ))}
            </select>
            <ErrMsg field="gender" />
          </div>

          {/* Blood Group (Optional) */}
          <div className="grid gap-1">
            <Label htmlFor={fid('blood')} kn="ರಕ್ತದ ಗುಂಪು" en="Blood Group (Optional)" />
            <select
              id={fid('blood')}
              name="blood"
              value={values.blood}
              onChange={(e) => onChange('blood', e.target.value)}
              className={baseControlCls(errors.blood)}
            >
              <option value="">ರಕ್ತದ ಗುಂಪು ಆಯ್ಕೆಮಾಡಿ / Select Blood Group</option>
              {BLOOD_GROUP_OPTIONS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
            <ErrMsg field="blood" />
          </div>
        </div>
      </fieldset>

      {/* GROUP 2: VEDIC, COMMUNITY & LINEAGE DETAILS */}
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={legendCls}>ಸಾಂಪ್ರದಾಯಿಕ ಮತ್ತು ವಂಶಾವಳಿ ವಿವರಗಳು / Traditional &amp; Lineage Details</legend>
        <div className={`grid ${compact ? 'gap-3' : 'gap-4'} sm:grid-cols-2`}>
          {/* Gotra */}
          <div className="grid gap-1 sm:col-span-2">
            <Label
              htmlFor={fid('gotra')}
              kn="ಗೋತ್ರ / Gotra"
              en="131 ಗೋತ್ರಗಳಲ್ಲಿ ಒಂದನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ / Select from list or type Gotra"
              required
            />
            <GotraSelect
              id={fid('gotra')}
              value={values.gotra}
              hasError={Boolean(errors.gotra)}
              required
              onChange={onGotraChange}
              inputClassName={
                compact
                  ? 'w-full h-9 p-2 pr-16 rounded-md border border-slate-300 focus:ring-1 focus:ring-gold-500 outline-none font-kannada text-xs bg-white/95'
                  : undefined
              }
            />
            <ErrMsg field="gotra" />
          </div>

          {/* Nakshatra (27 Stars - Optional) */}
          <div className="grid gap-1">
            <Label htmlFor={fid('nakshatra')} kn="ನಕ್ಷತ್ರ" en="Star (Select from 27 Nakshatras · Optional)" />
            <select
              id={fid('nakshatra')}
              name="nakshatra"
              value={values.nakshatra}
              onChange={(e) => onChange('nakshatra', e.target.value)}
              className={baseControlCls(errors.nakshatra, 'font-kannada')}
            >
              <option value="">ನಕ್ಷತ್ರ ಆಯ್ಕೆಮಾಡಿ / Select Star</option>
              {NAKSHATRA_OPTIONS.map((star) => (
                <option key={star} value={star}>
                  {star}
                </option>
              ))}
            </select>
            <ErrMsg field="nakshatra" />
          </div>

          {/* Rashi (12 Zodiac Signs - Optional) */}
          <div className="grid gap-1">
            <Label htmlFor={fid('rashi')} kn="ರಾಶಿ" en="Zodiac Sign (Select from 12 Rashis · Optional)" />
            <select
              id={fid('rashi')}
              name="rashi"
              value={values.rashi}
              onChange={(e) => onChange('rashi', e.target.value)}
              className={baseControlCls(errors.rashi, 'font-kannada')}
            >
              <option value="">ರಾಶಿ ಆಯ್ಕೆಮಾಡಿ / Select Zodiac Sign</option>
              {RASHI_OPTIONS.map((rashi) => (
                <option key={rashi} value={rashi}>
                  {rashi}
                </option>
              ))}
            </select>
            <ErrMsg field="rashi" />
          </div>

          {/* Veda or Shakhe */}
          <div className="grid gap-1">
            <Label htmlFor={fid('veda')} kn="ವೇದ / ಶಾಖೆ" en="Veda OR Śākhe" required />
            <select
              id={fid('veda')}
              name="veda"
              value={values.veda}
              onChange={(e) => onChange('veda', e.target.value)}
              required
              aria-invalid={Boolean(errors.veda)}
              aria-describedby={errors.veda ? `${fid('veda')}-error` : undefined}
              className={baseControlCls(errors.veda, 'font-kannada')}
            >
              <option value="">ವೇದ ಆಯ್ಕೆಮಾಡಿ / Select Veda</option>
              {VEDA_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
            <ErrMsg field="veda" />
          </div>

          {/* Sub-sect or Mata (Optional) */}
          <div className="grid gap-1">
            <Label htmlFor={fid('subSect')} kn="ಉಪಪಂಗಡ / ಮತ" en="Sub-sect OR Mata (Optional)" />
            <select
              id={fid('subSect')}
              name="subSect"
              value={values.subSect}
              onChange={(e) => onChange('subSect', e.target.value)}
              className={baseControlCls(errors.subSect, 'font-kannada')}
            >
              <option value="">ಉಪಪಂಗಡ ಆಯ್ಕೆಮಾಡಿ / Select Sub-sect</option>
              {SUB_SECT_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <ErrMsg field="subSect" />
          </div>

          {/* Sutra (Text Input - Optional) */}
          <div className="grid gap-1 sm:col-span-2">
            <Label htmlFor={fid('sutra')} kn="ಸೂತ್ರ" en="Sutra (Write your Sutra · Optional)" />
            <input
              type="text"
              id={fid('sutra')}
              name="sutra"
              value={values.sutra}
              onChange={(e) => onChange('sutra', e.target.value)}
              maxLength={120}
              placeholder="e.g. ಆಪಸ್ತಂಬ / Apastamba, ಆಶ್ವಲಾಯನ / Ashvalayana, ಬೋಧಾಯನ / Bodhayana"
              className={baseControlCls(errors.sutra)}
            />
            <ErrMsg field="sutra" />
          </div>
        </div>
      </fieldset>

      {/* GROUP 3: EDUCATION, PROFESSION & INCOME */}
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={legendCls}>ವಿದ್ಯಾರ್ಹತೆ, ಉದ್ಯೋಗ ಮತ್ತು ಆದಾಯ / Education, Job &amp; Income</legend>
        <div className={`grid ${compact ? 'gap-3' : 'gap-4'} sm:grid-cols-2`}>
          {/* Educational Qualification: Traditional Education */}
          <div className="grid gap-1 sm:col-span-2">
            <Label
              htmlFor={fid('educationalQualification')}
              kn="ವಿದ್ಯಾರ್ಹತೆ : ಪಾರಂಪರಿಕ ಶಿಕ್ಷಣ"
              en="Educational Qualification: Traditional Education"
            />
            <input
              type="text"
              id={fid('educationalQualification')}
              name="educationalQualification"
              value={values.educationalQualification}
              onChange={(e) => onChange('educationalQualification', e.target.value)}
              maxLength={150}
              placeholder="e.g. ವೇದಾಧ್ಯಯನ, ಆಗಮ ಶಾಸ್ತ್ರ, ಪದವಿ / Vedadhyayana, Agama Shastra, Degree"
              className={baseControlCls(errors.educationalQualification)}
            />
            <ErrMsg field="educationalQualification" />
          </div>

          {/* Job Details */}
          <div className="grid gap-1">
            <Label htmlFor={fid('jobDetails')} kn="ಉದ್ಯೋಗದ ವಿವರ" en="Job Details" />
            <input
              type="text"
              id={fid('jobDetails')}
              name="jobDetails"
              value={values.jobDetails}
              onChange={(e) => onChange('jobDetails', e.target.value)}
              maxLength={150}
              placeholder="e.g. ಅರ್ಚಕರು, ಪುರೋಹಿತರು, ಬಾಣಸಿಗರು / Archaka, Purohit, Cook"
              className={baseControlCls(errors.jobDetails)}
            />
            <ErrMsg field="jobDetails" />
          </div>

          {/* Work Experience */}
          <div className="grid gap-1">
            <Label
              htmlFor={fid('experienceYears')}
              kn="ಕೆಲಸದ ಅನುಭವ (ವರ್ಷಗಳು)"
              en="Work Experience (Write 0 if no experience)"
            />
            <input
              type="text"
              id={fid('experienceYears')}
              name="experienceYears"
              value={values.experienceYears}
              onChange={(e) => onNumericChange('experienceYears', e.target.value, 2)}
              inputMode="numeric"
              maxLength={2}
              placeholder="e.g. 5 (ಅನುಭವ ಇಲ್ಲದಿದ್ದರೆ 0 / Write 0 if none)"
              aria-invalid={Boolean(errors.experienceYears)}
              aria-describedby={errors.experienceYears ? `${fid('experienceYears')}-error` : undefined}
              className={baseControlCls(errors.experienceYears)}
            />
            <ErrMsg field="experienceYears" />
          </div>

          {/* Annual Income */}
          <div className="grid gap-1">
            <Label htmlFor={fid('annualIncome')} kn="ವಾರ್ಷಿಕ ಆದಾಯ (₹)" en="Annual Income" />
            <input
              type="text"
              id={fid('annualIncome')}
              name="annualIncome"
              value={values.annualIncome}
              onChange={(e) => onChange('annualIncome', e.target.value)}
              maxLength={40}
              placeholder="e.g. ₹1,50,000 / 2,00,000"
              className={baseControlCls(errors.annualIncome)}
            />
            <ErrMsg field="annualIncome" />
          </div>

          {/* Designation */}
          <div className="grid gap-1">
            <Label
              htmlFor={fid('designation')}
              kn="ಹುದ್ದೆ"
              en={designationReadOnly ? 'Designation' : 'Designation / Executive Role'}
            />
            <input
              type="text"
              id={fid('designation')}
              name="designation"
              value={values.designation}
              onChange={designationReadOnly ? undefined : (e) => onChange('designation', e.target.value)}
              readOnly={designationReadOnly}
              maxLength={120}
              className={
                designationReadOnly
                  ? `flex ${inputHeight} w-full rounded-md border border-slate-200 bg-slate-100 px-3 py-1 text-slate-600 shadow-xs cursor-not-allowed font-semibold`
                  : baseControlCls(errors.designation)
              }
            />
          </div>
        </div>
      </fieldset>

      {/* GROUP 4: CONTACT & ADDRESS (AS PER AADHAAR) */}
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={legendCls}>ಸಂಪರ್ಕ ಮತ್ತು ವಿಳಾಸ ವಿವರಗಳು / Contact &amp; Address Details</legend>
        <div className={`grid ${compact ? 'gap-3' : 'gap-4'} sm:grid-cols-2`}>
          {/* Phone Number */}
          <div className="grid gap-1">
            <Label htmlFor={fid('phone')} kn="ದೂರವಾಣಿ ಸಂಖ್ಯೆ" en="Mobile Number (10 digits)" required />
            <input
              type="tel"
              id={fid('phone')}
              name="phone"
              value={values.phone}
              onChange={(e) => onNumericChange('phone', e.target.value, 10)}
              required
              autoComplete="tel-national"
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 9845012345"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? `${fid('phone')}-error` : undefined}
              className={baseControlCls(errors.phone)}
            />
            <ErrMsg field="phone" />
          </div>

          {/* Email */}
          <div className="grid gap-1">
            <Label htmlFor={fid('email')} kn="ಇಮೇಲ್" en="Email" />
            <input
              type="email"
              id={fid('email')}
              name="email"
              value={values.email}
              onChange={(e) => onChange('email', e.target.value)}
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={120}
              placeholder="e.g. member@example.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? `${fid('email')}-error` : undefined}
              className={baseControlCls(errors.email)}
            />
            <ErrMsg field="email" />
          </div>

          {/* Emergency Contact */}
          <div className="grid gap-1">
            <Label htmlFor={fid('emergency')} kn="ತುರ್ತು ಸಂಪರ್ಕ" en="Emergency Contact (Optional)" />
            <input
              type="tel"
              id={fid('emergency')}
              name="emergency"
              value={values.emergency}
              onChange={(e) => onNumericChange('emergency', e.target.value, 10)}
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 9448054321"
              className={baseControlCls(false)}
            />
          </div>

          {/* District */}
          <div className="grid gap-1">
            <Label htmlFor={fid('district')} kn="ಜಿಲ್ಲೆ" en="District" required />
            <select
              id={fid('district')}
              name="district"
              value={values.district}
              onChange={(e) => onChange('district', e.target.value)}
              required
              aria-invalid={Boolean(errors.district)}
              aria-describedby={errors.district ? `${fid('district')}-error` : undefined}
              className={baseControlCls(errors.district)}
            >
              <option value="">ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ / Select District</option>
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d.id} value={d.en}>
                  {d.kn} ({d.en})
                </option>
              ))}
            </select>
            <ErrMsg field="district" />
          </div>

          {/* Taluk (Optional) */}
          <div className="grid gap-1">
            <Label htmlFor={fid('taluk')} kn="ತಾಲೂಕು" en="Taluk (Optional)" />
            <input
              type="text"
              id={fid('taluk')}
              name="taluk"
              value={values.taluk}
              onChange={(e) => onChange('taluk', e.target.value)}
              maxLength={100}
              placeholder="e.g. Bengaluru North / ತೀರ್ಥಹಳ್ಳಿ"
              className={baseControlCls(errors.taluk)}
            />
            <ErrMsg field="taluk" />
          </div>

          {/* Pincode */}
          <div className="grid gap-1">
            <Label htmlFor={fid('pincode')} kn="ಪಿನ್‌ಕೋಡ್" en="Pincode (6 digits)" required />
            <input
              type="text"
              id={fid('pincode')}
              name="pincode"
              value={values.pincode}
              onChange={(e) => onNumericChange('pincode', e.target.value, 6)}
              required
              autoComplete="postal-code"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 560001"
              aria-invalid={Boolean(errors.pincode)}
              aria-describedby={errors.pincode ? `${fid('pincode')}-error` : undefined}
              className={baseControlCls(errors.pincode)}
            />
            <ErrMsg field="pincode" />
          </div>

          {/* Address (As per Aadhaar Address) */}
          <div className="grid gap-1 sm:col-span-2">
            <Label
              htmlFor={fid('address')}
              kn="ವಿಳಾಸ (ಆಧಾರ್ ಕಾರ್ಡ್ ಪ್ರಕಾರ)"
              en="Address (As per Aadhaar Address)"
              required
            />
            <textarea
              id={fid('address')}
              name="address"
              value={values.address}
              onChange={(e) => onChange('address', e.target.value)}
              required
              autoComplete="street-address"
              maxLength={500}
              rows={compact ? 2 : 3}
              placeholder="ಆಧಾರ್ ಕಾರ್ಡ್ ನಲ್ಲಿರುವಂತೆ ಮನೆ ಸಂಖ್ಯೆ, ಬೀದಿ, ಗ್ರಾಮ/ನಗರ ವಿವರಗಳು / Address exactly as per Aadhaar card"
              aria-invalid={Boolean(errors.address)}
              aria-describedby={errors.address ? `${fid('address')}-error` : undefined}
              className={`flex min-h-[68px] w-full rounded-md border ${
                errors.address ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'
              } bg-white/95 px-3 py-2 text-sm shadow-xs transition-colors focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500`}
            ></textarea>
            <ErrMsg field="address" />
          </div>
        </div>
      </fieldset>
    </div>
  );
};

export default MemberDetailsFields;
