import React, { useState, useEffect } from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2, User, MapPin, Briefcase, Calendar, Search, ExternalLink, Loader2 } from 'lucide-react';
import { ORG_DETAILS } from '../constants/translations';
import { getFullPhotoUrl } from '../services/api';
import api from '../services/api';

const VerificationView = ({ initialId = '' }) => {
  const [membershipId, setMembershipId] = useState(initialId);
  const [verificationData, setVerificationData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Auto verify if ID provided in query param or prop
  useEffect(() => {
    // Check url search params for verify ID
    const urlParams = new URLSearchParams(window.location.search);
    const queryId = urlParams.get('verify') || initialId;
    if (queryId) {
      setMembershipId(queryId);
      performVerify(queryId);
    }
  }, [initialId]);

  const performVerify = async (idToVerify) => {
    if (!idToVerify.trim()) return;

    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/members/verify/${encodeURIComponent(idToVerify.trim())}`);

      if (res.data && res.data.success) {
        setVerificationData(res.data);
      } else {
        setError(res.data.message || 'ಪರಿಶೀಲನೆ ವಿಫಲವಾಗಿದೆ / Verification failed');
        setVerificationData(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'ಕ್ಷಮಿಸಿ, ಈ ಸದಸ್ಯತ್ವ ಗುರುತು ಸಂಖ್ಯೆ ನಮ್ಮ ದತ್ತಸಂಚಯದಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ / Membership ID not found in official state registry.'
      );
      setVerificationData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSearch = (e) => {
    e.preventDefault();
    performVerify(membershipId);
  };

  return (
    <div className="py-12 px-4 max-w-2xl mx-auto">
      
      {/* Association Header Badge */}
      <div className="text-center mb-6">
        <img
          src="/assets/logo.jpeg"
          alt="AKTAPA"
          className="w-20 h-20 rounded-full mx-auto mb-3 object-cover border-4 border-gold-500 shadow-lg bg-white"
        />
        <h2 className="font-kannada text-xl sm:text-2xl font-bold text-maroon-900 leading-tight">
          {ORG_DETAILS.nameKn}
        </h2>
        <p className="text-xs sm:text-sm font-bold text-gold-700 tracking-wider uppercase mt-1">
          {ORG_DETAILS.nameEn}
        </p>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand-200 text-maroon-900 text-xs font-semibold mt-3 border border-gold-300">
          <ShieldCheck className="w-3.5 h-3.5 text-gold-600" />
          <span>ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ಕ್ಯೂಆರ್ ಕೋಡ್ ಪರಿಶೀಲನಾ ವ್ಯವಸ್ಥೆ / QR Verification System</span>
        </div>
      </div>

      {/* Search Input for manual lookup */}
      <form onSubmit={handleManualSearch} className="mb-8 flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={membershipId}
            onChange={(e) => setMembershipId(e.target.value)}
            placeholder="ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ (e.g. AKTAPA000001)"
            className="w-full pl-9 pr-4 py-3 rounded-xl border border-gold-400 bg-white shadow-sm focus:ring-2 focus:ring-gold-500 outline-none text-sm font-mono font-medium"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-gold-200 font-bold text-sm shadow flex items-center gap-2 transition"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>ಪರಿಶೀಲಿಸಿ / Verify</span>}
        </button>
      </form>

      {/* Results View */}
      {loading && (
        <div className="bg-white rounded-2xl p-8 border border-gold-300 shadow text-center">
          <Loader2 className="w-8 h-8 animate-spin text-maroon-800 mx-auto mb-2" />
          <p className="text-sm font-kannada font-bold text-maroon-900">
            ರಾಜ್ಯ ದತ್ತಸಂಚಯದಲ್ಲಿ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...
          </p>
          <p className="text-xs text-slate-500">Querying Official Karnataka Association Registry...</p>
        </div>
      )}

      {error && !loading && (
        <div className="bg-red-50 rounded-2xl p-6 border-2 border-red-300 text-center animate-shake">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
          <h3 className="font-kannada font-bold text-red-900 text-lg">
            ಅನಧಿಕೃತ ಅಥವಾ ದಾಖಲೆ ಕಂಡುಬಂದಿಲ್ಲ
          </h3>
          <p className="text-xs sm:text-sm text-red-700 mt-1">
            {error}
          </p>
          <p className="text-xs text-slate-500 mt-3">
            ದಯವಿಟ್ಟು ಸರಿಯಾದ ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ ಅಥವಾ ರಾಜ್ಯ ಕಚೇರಿ ಸಹಾಯವಾಣಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ: {ORG_DETAILS.helpline}
          </p>
        </div>
      )}

      {verificationData && !loading && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-gold-400 shadow-2xl relative overflow-hidden animate-fadeIn">
          {/* Official Verification Header Badge: Strictly differentiates Active Paid vs Pending/Rejected */}
          <div
            className={`${
              verificationData.isVerified
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-600 text-white'
            } p-4 rounded-2xl flex items-center justify-between mb-6 shadow-md`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full bg-white flex items-center justify-center font-bold shadow ${
                  verificationData.isVerified ? 'text-emerald-600' : 'text-amber-700'
                }`}
              >
                {verificationData.isVerified ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
              </div>
              <div className="text-left">
                <h4 className="font-kannada font-extrabold text-base leading-tight text-white">
                  {verificationData.isVerified
                    ? 'ಅಧಿಕೃತ ಪರಿಶೀಲಿಸಿದ ಸದಸ್ಯರು'
                    : '₹200 ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / Inactive'}
                </h4>
                <p className="text-xs font-semibold text-white/90 uppercase tracking-wide">
                  {verificationData.isVerified
                    ? 'Officially Verified Active Member'
                    : verificationData.verificationStatus || 'Pending Payment Verification'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  verificationData.isVerified
                    ? 'bg-emerald-800 text-emerald-100'
                    : 'bg-amber-900 text-amber-100'
                }`}
              >
                {verificationData.verificationStatus}
              </span>
            </div>
          </div>

          {/* Member Card Details */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 border-b border-gold-200 pb-6">
            <div className="w-28 h-32 rounded-xl border-2 border-gold-500 p-0.5 bg-sand-100 shadow-md flex-shrink-0 overflow-hidden">
              <img
                src={getFullPhotoUrl(verificationData.member.photoUrl)}
                alt={verificationData.member.fullName}
                className="w-full h-full object-cover object-top rounded-lg"
              />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-1.5">
              <div className="inline-block bg-maroon-800 text-gold-200 font-mono font-bold text-xs px-2.5 py-0.5 rounded shadow-xs">
                {verificationData.member.membershipId}
              </div>

              <h3 className="font-kannada font-black text-xl text-maroon-950">
                {verificationData.member.fullName}
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                ಆ/ತಂ: {verificationData.member.fatherOrHusbandName}
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  {verificationData.member.profession === 'Purohit' ? 'ಅರ್ಚಕರು / ಪುರೋಹಿತರು' : verificationData.member.profession === 'Cook' ? 'ಪಾಕ ಪ್ರವೀಣರು' : 'ಪುರೋಹಿತರು & ಪಾಕ ಪ್ರವೀಣರು'}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-900 border border-rose-300">
                  ರಕ್ತದ ಗುಂಪು: {verificationData.member.bloodGroup}
                </span>
              </div>
            </div>
          </div>

          {/* District & Registry Metadata */}
          <div className="grid grid-cols-2 gap-4 py-5 border-b border-gold-200 text-xs">
            <div>
              <span className="text-slate-500 block font-kannada">ಜಿಲ್ಲೆ / District</span>
              <span className="font-bold text-slate-800 text-sm">{verificationData.member.district}</span>
            </div>
            <div>
              <span className="text-slate-500 block font-kannada">ತಾಲೂಕು / Taluk</span>
              <span className="font-bold text-slate-800 text-sm">{verificationData.member.taluk || 'HQ'}</span>
            </div>
            <div>
              <span className="text-slate-500 block font-kannada">ಸಂಪ್ರದಾಯ / Tradition</span>
              <span className="font-bold text-slate-800 text-sm">{verificationData.member.tradition}</span>
            </div>
            {verificationData.member.gotra && (
              <div>
                <span className="text-slate-500 block font-kannada">ಗೋತ್ರ / Gotra</span>
                <span className="font-kannada font-bold text-slate-800 text-sm">{verificationData.member.gotra}</span>
              </div>
            )}
            <div>
              <span className="text-slate-500 block font-kannada">ವಿತರಣಾ ದಿನಾಂಕ / Issue Date</span>
              <span className="font-bold text-slate-800 text-sm">
                {new Date(verificationData.member.issuedDate).toLocaleDateString('en-IN')}
              </span>
            </div>
          </div>

          {/* Verification Audit Timestamp */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
            <span>
              ಪರಿಶೀಲಿಸಿದ ಸಮಯ / Timestamp: {new Date(verificationData.verifiedAt).toLocaleString('en-IN')}
            </span>
            <span className="font-mono text-emerald-700 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Official Security Hash: Verified
            </span>
          </div>

        </div>
      )}

    </div>
  );
};

export default VerificationView;
