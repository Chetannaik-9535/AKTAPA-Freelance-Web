import React, { useState, useRef } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PAYMENT_CONFIG } from '../constants/translations';
import {
  INITIAL_COMMON_MEMBER_FIELDS,
  calculateAgeFromDob,
  validateCommonMemberFields,
  appendCommonMemberFormData
} from '../constants/memberFormOptions';
import MemberDetailsFields from './MemberDetailsFields';
import { SacredTempleMandalaArtwork } from './SpiritualBackground';
import {
  sindoorMandalaFrameStyle,
  omWatermarkStyle,
  TopDeepamRow,
  OrnateCorner,
  HinduEdgeDecor
} from './SacredCardDecor';
import api from '../services/api';

const RegistrationForm = ({ onProceedToPayment, onRegistrationSuccess }) => {
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);
  const aadharInputRef = useRef(null);

  const [formData, setFormData] = useState({
    ...INITIAL_COMMON_MEMBER_FIELDS,
    designation: 'Member',
    aadhar: '',
    photoFile: null,
    photoPreview: '',
    isVolunteer: false
  });

  const [errors, setErrors] = useState({});
  const [photoRejectReason, setPhotoRejectReason] = useState('');

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    clearError(field);
  };

  const handleNumericFieldChange = (field, rawVal, maxLen) => {
    const clean = String(rawVal || '').replace(/\D/g, '').slice(0, maxLen);
    handleFieldChange(field, clean);
  };

  const handleDobChange = (dobValue) => {
    const computedAge = calculateAgeFromDob(dobValue);
    setFormData((prev) => ({
      ...prev,
      dob: dobValue,
      ...(computedAge !== '' ? { age: computedAge } : {})
    }));
    clearError('dob');
    if (computedAge !== '') clearError('age');
  };

  const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoRejectReason('');
      setFormData((prev) => ({ ...prev, photoFile: null, photoPreview: '' }));
      setErrors((prev) => ({
        ...prev,
        photo: 'ಭಾವಚಿತ್ರ ಕಡ್ಡಾಯವಾಗಿದೆ / Photo is required. Please upload a photo below 2 MB.'
      }));
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      e.target.value = '';
      const msg =
        'ದಯವಿಟ್ಟು JPEG, PNG ಅಥವಾ WebP ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ / Please select a valid JPEG, PNG, or WebP photo below 2 MB.';
      setPhotoRejectReason(msg);
      setFormData((prev) => ({ ...prev, photoFile: null, photoPreview: '' }));
      setErrors((prev) => ({ ...prev, photo: msg }));
      toast.error(msg);
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      e.target.value = '';
      const msg = 'ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Photo exceeds 2 MB. Please add a photo below 2 MB.';
      setPhotoRejectReason(msg);
      setFormData((prev) => ({ ...prev, photoFile: null, photoPreview: '' }));
      setErrors((prev) => ({ ...prev, photo: msg }));
      toast.error(msg);
      return;
    }

    setPhotoRejectReason('');
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({
        ...prev,
        photoFile: file,
        photoPreview: reader.result
      }));
      clearError('photo');
    };
    reader.readAsDataURL(file);
  };

  const validate = () => {
    const newErrors = validateCommonMemberFields(formData);

    if (!formData.aadhar.trim() || formData.aadhar.trim().length !== 12) {
      newErrors.aadhar = '12 ಅಂಕೆಗಳ ಆಧಾರ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ / 12-digit Aadhar Number required';
    }
    if (!formData.photoFile && !formData.photoPreview) {
      newErrors.photo =
        photoRejectReason ||
        'ಭಾವಚಿತ್ರ ಕಡ್ಡಾಯವಾಗಿದೆ / Photo is required. Please upload a photo below 2 MB.';
    } else if (formData.photoFile && formData.photoFile.size > MAX_PHOTO_BYTES) {
      newErrors.photo =
        'ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Photo exceeds 2 MB. Please add a photo below 2 MB.';
    }
    if (!formData.isVolunteer) {
      newErrors.isVolunteer = 'ದಯವಿಟ್ಟು ಘೋಷಣೆಯನ್ನು ಒಪ್ಪಿಕೊಳ್ಳಿ / Please accept the declaration';
    }

    setErrors(newErrors);

    const firstKey = Object.keys(newErrors)[0];
    if (firstKey) {
      const targetEl =
        firstKey === 'photo'
          ? fileInputRef.current
          : document.getElementById(`reg_${firstKey}`) || document.getElementById(firstKey);
      if (targetEl?.focus) {
        targetEl.focus();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    const errorKeys = Object.keys(validationErrors);
    if (errorKeys.length > 0) {
      toast.error(
        errorKeys.length === 1 && validationErrors.photo
          ? validationErrors.photo
          : 'ದಯವಿಟ್ಟು ಎಲ್ಲಾ ಕಡ್ಡಾಯ ಕ್ಷೇತ್ರಗಳನ್ನು ಸರಿಯಾಗಿ ಭರ್ತಿ ಮಾಡಿ / Please fill all required fields'
      );
      return;
    }

    try {
      setLoading(true);

      const submitData = new FormData();
      submitData.append('registrationType', 'normal');
      appendCommonMemberFormData(submitData, formData);
      submitData.append('aadhar', formData.aadhar);
      submitData.append('aadharNumber', formData.aadhar);
      submitData.append('isVolunteer', String(Boolean(formData.isVolunteer)));
      submitData.append('feeAmount', String(PAYMENT_CONFIG.feeAmount));

      if (formData.photoFile) {
        submitData.append('photo', formData.photoFile);
      } else if (formData.photoPreview) {
        submitData.append('photoUrl', formData.photoPreview);
      }

      const res = await api.post('/payments/initiate', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data && res.data.success) {
        toast.success(
          `ವಿವರಗಳು ಪರಿಶೀಲಿಸಲ್ಪಟ್ಟಿವೆ! ದಯವಿಟ್ಟು ₹${PAYMENT_CONFIG.feeAmount} ಆನ್‌ಲೈನ್ ಪಾವತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ / Details verified! Proceeding to fixed ₹${PAYMENT_CONFIG.feeAmount} payment.`
        );

        if (onProceedToPayment) {
          onProceedToPayment(res.data);
        } else if (onRegistrationSuccess && res.data.member) {
          onRegistrationSuccess(res.data.member);
        }
      } else {
        toast.error(res.data.message || 'ನೋಂದಣಿ ವಿಫಲವಾಗಿದೆ / Registration failed');
      }
    } catch (err) {
      console.error('Registration initiation error:', err);
      const data = err.response?.data;
      const msg = data?.message || 'ನೋಂದಣಿ ಸಮಯದಲ್ಲಿ ತಾಂತ್ರಿಕ ದೋಷ / Registration server error';
      if (err.response?.status === 409 || data?.field === 'aadhar' || data?.code === 'DUPLICATE_AADHAR') {
        setErrors((prev) => ({ ...prev, aadhar: msg }));
        if (aadharInputRef.current) {
          aadharInputRef.current.focus();
          aadharInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else if (
        data?.field === 'photo' ||
        data?.code === 'PHOTO_REQUIRED' ||
        data?.code === 'PHOTO_TOO_LARGE' ||
        data?.code === 'INVALID_PHOTO_TYPE'
      ) {
        setErrors((prev) => ({ ...prev, photo: msg }));
        if (fileInputRef.current) {
          fileInputRef.current.focus();
          fileInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mt-8 mb-12 px-4">
      <form
        noValidate
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-3xl rounded-[20px] p-[10px] sm:p-[13px] shadow-2xl relative overflow-hidden"
        style={sindoorMandalaFrameStyle}
      >
        <TopDeepamRow count={8} />

        <div
          className="relative w-full rounded-[12px] border-[2px] border-[#C8922A] p-5 sm:p-8 overflow-hidden"
          style={omWatermarkStyle}
        >
          <HinduEdgeDecor />

          {/* Elaborate Quarter-Mandala (Ashtadala Padma) Corner Blossoms */}
          <OrnateCorner className="absolute top-0 left-0 z-[2]" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <OrnateCorner className="absolute top-0 right-0 z-[2] rotate-90" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <OrnateCorner className="absolute bottom-0 left-0 z-[2] -rotate-90" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <OrnateCorner className="absolute bottom-0 right-0 z-[2] rotate-180" sizeClass="w-16 h-16 sm:w-20 sm:h-20" />

          {/* Always-On Rotating Hand-Drawn Hindu Mandala in Form Middle */}
          <div className="form-middle-mandala" aria-hidden="true">
            <SacredTempleMandalaArtwork idPrefix="form-mid" />
          </div>

          <div className="relative z-10">
            <h2 className="text-center text-2xl font-semibold text-maroon-900 font-serif leading-tight">
              ತ್ರಿಮತಸ್ಥ ಅರ್ಚಕರ ಮತ್ತು ಪುರೋಹಿತರ ನೋಂದಣಿ ನಮೂನೆ
            </h2>
            <p className="text-center text-base font-medium text-slate-800 mt-0.5">
              Registration Form for Archakas and Purohitas of the Three Traditions (Trimathasthas)
            </p>

            <div className="gold-rule mx-auto my-4 w-40"></div>

            <p className="text-center text-sm text-slate-600 font-kannada">
              ದಯವಿಟ್ಟು ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಸರಿಯಾಗಿ ಭರ್ತಿ ಮಾಡಿ. ಈ ಮಾಹಿತಿಯ ಆಧಾರದ ಮೇಲೆ ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಗುರುತಿನ ಚೀಟಿಯನ್ನು ರಚಿಸಲಾಗುತ್ತದೆ.
            </p>
            <p className="mt-1 text-center text-xs text-slate-500">
              Please fill all details correctly. Your digital ID card will be created after fixed ₹{PAYMENT_CONFIG.feeAmount} online payment.
            </p>

            {/* Shared Personal, Traditional Lineage, Education/Profession & Address Fields */}
            <MemberDetailsFields
              idPrefix="reg"
              values={formData}
              errors={errors}
              onChange={handleFieldChange}
              onNumericChange={handleNumericFieldChange}
              onDobChange={handleDobChange}
              onGotraChange={(val) => handleFieldChange('gotra', val)}
              designationReadOnly
            />

            {/* Section 5: Identification Details */}
            <fieldset className="border-0 p-0 m-0 min-w-0">
              <legend className="mt-7 text-lg font-semibold text-maroon-900 font-serif border-b border-gold-500/20 pb-1 w-full mb-4">
                ಗುರುತಿನ ವಿವರಗಳು / Identification Details
              </legend>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Aadhar Number */}
                <div className="grid gap-1.5">
                  <label className="text-sm font-medium leading-none flex flex-col items-start gap-0.5" htmlFor="aadhar">
                    <span className="text-sm font-semibold text-maroon-900">
                      ಆಧಾರ್ ಸಂಖ್ಯೆ <span className="text-red-600" aria-hidden="true">*</span>
                    </span>
                    <span className="text-xs font-normal text-slate-500">
                      Aadhar Number (12 digits · One-time registration)
                    </span>
                  </label>
                  <input
                    ref={aadharInputRef}
                    type="text"
                    id="aadhar"
                    name="aadhar"
                    value={formData.aadhar}
                    onChange={(e) => handleNumericFieldChange('aadhar', e.target.value, 12)}
                    required
                    inputMode="numeric"
                    pattern="\d{12}"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={12}
                    aria-invalid={errors.aadhar ? 'true' : 'false'}
                    aria-describedby={errors.aadhar ? 'aadhar-error' : undefined}
                    placeholder="1234 5678 9012"
                    className={`flex h-10 w-full rounded-md border ${
                      errors.aadhar ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'
                    } bg-white/95 px-3 py-1 text-sm shadow-xs transition-colors focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500`}
                  />
                  {errors.aadhar && (
                    <span id="aadhar-error" role="alert" className="text-xs font-medium text-red-600">
                      {errors.aadhar}
                    </span>
                  )}
                </div>

                {/* Photo Upload */}
                <div className="grid gap-1.5">
                  <label className="text-sm font-medium leading-none flex flex-col items-start gap-0.5" htmlFor="photo">
                    <span className="text-sm font-semibold text-maroon-900">
                      ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ <span className="text-red-600" aria-hidden="true">*</span>
                    </span>
                    <span className="text-xs font-normal text-slate-500">Upload Photo (Required · Below 2 MB)</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      id="photo"
                      name="photo"
                      required
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      aria-invalid={errors.photo ? 'true' : 'false'}
                      aria-describedby={errors.photo ? 'photo-error' : undefined}
                      className={`flex h-10 w-full rounded-md border ${
                        errors.photo ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'
                      } bg-white/95 px-3 py-1.5 text-xs shadow-xs transition-colors file:border-0 file:bg-gold-500 file:text-maroon-950 file:font-bold file:text-xs file:rounded file:px-2.5 file:py-1 file:cursor-pointer hover:file:bg-gold-400 focus:outline-none`}
                    />
                    {formData.photoPreview && (
                      <img
                        src={formData.photoPreview}
                        alt="Passport Preview"
                        className="w-10 h-10 rounded-lg object-cover border-2 border-gold-500 shadow-sm shrink-0"
                      />
                    )}
                  </div>
                  {errors.photo && (
                    <span id="photo-error" role="alert" className="text-xs font-medium text-red-600">
                      {errors.photo}
                    </span>
                  )}
                </div>
              </div>
            </fieldset>

            {/* Declaration Checkbox */}
            <label className="mt-6 flex items-start gap-3 rounded-lg border border-gold-400/50 bg-amber-50/70 p-3.5 cursor-pointer hover:bg-amber-100/50 transition-colors">
              <input
                type="checkbox"
                id="isVolunteer"
                name="isVolunteer"
                checked={formData.isVolunteer}
                onChange={(e) => handleFieldChange('isVolunteer', e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-maroon-800 border-slate-400 focus:ring-gold-500 accent-[#6b0d14]"
              />
              <span className="text-xs leading-relaxed text-slate-800">
                <span className="block font-bold text-maroon-900 font-kannada">
                  ನಾನು ಈ ಸಂಸ್ಥೆಯಲ್ಲಿ ಸಾಮಾನ್ಯ ಸದಸ್ಯನಾಗಿ ಸ್ವಯಂಪ್ರೇರಣೆಯಿಂದ ಸೇವೆ ಸಲ್ಲಿಸಲು ಮುಂದೆ ಬರುತ್ತಿದ್ದೇನೆ.
                </span>
                I hereby volunteer to serve this organization voluntarily as a general member.
              </span>
            </label>
            {errors.isVolunteer && <p className="text-xs text-red-600 mt-1">{errors.isVolunteer}</p>}

            {/* Submit Button: Validates form then directly navigates to Fixed Rs. 200 Online Payment */}
            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full flex items-center justify-center gap-2 bg-[#6b0d14] hover:bg-[#52080e] active:scale-[0.99] text-white font-bold py-3.5 px-8 rounded-lg shadow-temple hover:shadow-lg transition-all duration-200 text-sm sm:text-base cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-gold-300" />
                  <span>ಪಾವತಿಗೆ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ... / Redirecting to ₹{PAYMENT_CONFIG.feeAmount} Payment...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-gold-400" />
                  <span>
                    ನೋಂದಣಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ · ₹{PAYMENT_CONFIG.feeAmount} ಪಾವತಿಸಿ / Complete Registration &amp; Pay ₹{PAYMENT_CONFIG.feeAmount}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};

export default RegistrationForm;
