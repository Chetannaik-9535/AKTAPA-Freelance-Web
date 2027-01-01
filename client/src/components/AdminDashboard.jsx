import React, { useState, useEffect, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { 
  Users, UserCheck, Briefcase, Utensils, Download, Search, Filter, 
  RefreshCw, LogOut, Printer, Eye, CheckCircle2, XCircle, Clock, 
  MapPin, Phone, Shield, X, Loader2, PlusCircle, Trash2, Calendar, 
  Award, FileText, AlertTriangle, Lock, QrCode 
} from 'lucide-react';
import { toast } from 'sonner';
import { KARNATAKA_DISTRICTS, BLOOD_GROUPS } from '../constants/karnatakaDistricts';
import { ORG_DETAILS, PAYMENT_CONFIG } from '../constants/translations';
import {
  INITIAL_COMMON_MEMBER_FIELDS,
  calculateAgeFromDob,
  validateCommonMemberFields,
  appendCommonMemberFormData
} from '../constants/memberFormOptions';
import DigitalIdCard from './DigitalIdCard';
import MemberDetailsFields from './MemberDetailsFields';
import { getFullPhotoUrl } from '../services/api';
import api, { SERVER_BASE_URL } from '../services/api';

const AdminDashboard = ({ adminUser, onLogout }) => {
  const [members, setMembers] = useState([]);
  const [totalMembersCount, setTotalMembersCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const PAGE_SIZE = 100;
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

  // Filters
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('all');
  const [profession, setProfession] = useState('all');
  const [bloodGroup, setBloodGroup] = useState('all');
  const [status, setStatus] = useState('all');

  // Modals state
  const [selectedMemberForCard, setSelectedMemberForCard] = useState(null);
  const [selectedMemberDetails, setSelectedMemberDetails] = useState(null);
  const [showVipModal, setShowVipModal] = useState(false);
  const [vipSubmitting, setVipSubmitting] = useState(false);
  const vipFileInputRef = useRef(null);

  // VIP Member Form State (Main Peoples Registration - Fixed Rs. 200 fee)
  const [showVipScanner, setShowVipScanner] = useState(false);
  const [vipErrors, setVipErrors] = useState({});
  const [vipForm, setVipForm] = useState({
    ...INITIAL_COMMON_MEMBER_FIELDS,
    district: 'Bengaluru Urban',
    blood: '',
    designation: 'Senior VIP Member / ವಿಶೇಷ ಗೌರವ ಸದಸ್ಯರು',
    profession: 'Both',
    aadhar: '',
    utrNumber: '',
    paymentMethod: 'UPI',
    photoFile: null,
    photoPreview: ''
  });

  const handleVipFieldChange = (field, value) => {
    setVipForm((prev) => ({ ...prev, [field]: value }));
    if (vipErrors[field]) setVipErrors((prev) => ({ ...prev, [field]: null }));
  };

  const handleVipNumericChange = (field, rawVal, maxLen) => {
    const clean = String(rawVal || '').replace(/\D/g, '').slice(0, maxLen);
    handleVipFieldChange(field, clean);
  };

  const handleVipDobChange = (dobValue) => {
    const computedAge = calculateAgeFromDob(dobValue);
    setVipForm((prev) => ({
      ...prev,
      dob: dobValue,
      ...(computedAge !== '' ? { age: computedAge } : {})
    }));
    if (vipErrors.dob || vipErrors.age) {
      setVipErrors((prev) => ({ ...prev, dob: null, age: null }));
    }
  };

  const vipFixedUpiUri = `upi://pay?ver=01&orgid=${PAYMENT_CONFIG.orgId}&mode=01&pa=${PAYMENT_CONFIG.upiId}&pn=${encodeURIComponent(PAYMENT_CONFIG.payeeName)}&mc=${PAYMENT_CONFIG.merchantCode}&cu=INR&am=${PAYMENT_CONFIG.feeFormatted}&mam=${PAYMENT_CONFIG.feeFormatted}&tn=${encodeURIComponent('AKTAPA VIP Fee 200')}`;

  // Live Clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Stats
  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/stats');
      if (res.data && res.data.success) {
        setStats(res.data.stats);
      }
    } catch (err) {
      console.error('Stats error:', err);
      if (err.response?.status === 401 && onLogout) {
        onLogout();
      }
    }
  };

  // Fetch Members (Fast 100-per-page paginated roster safe for 50,000+ registrations)
  const fetchMembers = async (targetPage = page) => {
    try {
      setLoading(true);
      const params = {
        search,
        district,
        profession,
        bloodGroup,
        status,
        page: targetPage,
        limit: PAGE_SIZE
      };
      const res = await api.get('/admin/members', { params });
      if (res.data && res.data.success) {
        setMembers(res.data.members || []);
        setTotalMembersCount(res.data.total ?? (res.data.members?.length || 0));
        setPage(res.data.page ?? targetPage);
        setTotalPages(Math.max(1, res.data.totalPages || 1));
      }
    } catch (err) {
      console.error('Members fetch error:', err);
      if (err.response?.status === 401) {
        toast.error('ಸೆಷನ್ ಅವಧಿ ಮುಗಿದಿದೆ, ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ / Session expired. Please sign in again.');
        if (onLogout) onLogout();
      } else {
        const errorDetail = err.response?.data?.message || err.message || 'Server connection error';
        toast.error(`ಸದಸ್ಯರ ಪಟ್ಟಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to fetch members (${errorDetail})`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchMembers(1);
  }, [district, profession, bloodGroup, status]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchMembers(1);
  };

  // Update member status (Active / Suspended / Rejected) & sync payment verification
  const handleStatusChange = async (memberId, currentStatus, explicitNextStatus = null) => {
    const nextStatus = explicitNextStatus || (currentStatus === 'active' ? 'suspended' : 'active');
    try {
      const res = await api.put(`/admin/members/${memberId}/status`, { status: nextStatus });
      if (res.data && res.data.success) {
        toast.success(`ಸದಸ್ಯರ ಸ್ಥಿತಿಯನ್ನು ${nextStatus} ಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ / Status updated to ${nextStatus}`);
        if (selectedMemberDetails && (selectedMemberDetails._id === memberId || selectedMemberDetails.membershipId === memberId)) {
          setSelectedMemberDetails(res.data.member);
        }
        fetchMembers();
        fetchStats();
      }
    } catch (err) {
      toast.error('ಸ್ಥಿತಿ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Status change failed');
    }
  };

  // Delete Member
  const handleDeleteMember = async (member) => {
    const confirmDelete = window.confirm(`ನೀವು ಖಚಿತವಾಗಿ ${member.fullName} (${member.membershipId}) ಅವರ ದಾಖಲೆಯನ್ನು ಅಳಿಸಲು ಬಯಸುವಿರಾ?\nAre you sure you want to delete this member record?`);
    if (!confirmDelete) return;

    try {
      const res = await api.delete(`/admin/members/${member._id || member.membershipId}`);
      if (res.data && res.data.success) {
        toast.success('ಸದಸ್ಯರ ದಾಖಲೆಯನ್ನು ಅಳಿಸಲಾಗಿದೆ / Member deleted successfully');
        fetchMembers();
        fetchStats();
      }
    } catch (err) {
      toast.error('ದಾಖಲೆ ಅಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to delete member');
    }
  };

  const handleVipPhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('ದಯವಿಟ್ಟು JPEG ಅಥವಾ PNG ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ / Please select JPEG or PNG photo');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('ಚಿತ್ರದ ಗಾತ್ರ 2MB ಗಿಂತ ಕಡಿಮೆ ಇರಬೇಕು / Photo size must be under 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setVipForm((prev) => ({
        ...prev,
        photoFile: file,
        photoPreview: reader.result
      }));
    };
    reader.readAsDataURL(file);
  };

  // Handle VIP Member Creation (Fixed Rs. 200 fee enforced on both registration forms)
  const handleVipSubmit = async (e) => {
    e.preventDefault();
    const fieldErrors = validateCommonMemberFields(vipForm);
    const cleanUtr = vipForm.utrNumber.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{10,24}$/.test(cleanUtr)) {
      fieldErrors.utrNumber = 'ಮಾನ್ಯ 12-ಅಂಕಿಯ UPI UTR / Ref ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Valid 12-digit UPI UTR required';
    }
    if (vipForm.aadhar && vipForm.aadhar.trim().length !== 12) {
      fieldErrors.aadhar = 'ಆಧಾರ್ ಸಂಖ್ಯೆ 12 ಅಂಕೆಗಳಿರಬೇಕು / Aadhar must be 12 digits';
    }
    if (!vipForm.photoFile && !vipForm.photoPreview) {
      fieldErrors.photo = 'ಪಾಸ್‌ಪೋರ್ಟ್ ಅಳತೆಯ ಭಾವಚಿತ್ರ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ / Passport-size photograph required';
    }
    setVipErrors(fieldErrors);

    const errKeys = Object.keys(fieldErrors);
    if (errKeys.length > 0) {
      const firstKey = errKeys[0];
      const target =
        firstKey === 'photo'
          ? vipFileInputRef.current
          : document.getElementById(`vip_${firstKey}`) || document.getElementById(firstKey);
      if (target?.focus) {
        target.focus();
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      toast.error(fieldErrors[firstKey]);
      return;
    }

    try {
      setVipSubmitting(true);
      const submitData = new FormData();
      appendCommonMemberFormData(submitData, vipForm);
      if (vipForm.aadhar.trim()) submitData.append('aadharNumber', vipForm.aadhar.trim());
      submitData.append('feeAmount', String(PAYMENT_CONFIG.feeAmount));
      submitData.append('utrNumber', cleanUtr);
      submitData.append('paymentMethod', vipForm.paymentMethod);
      if (vipForm.photoFile) {
        submitData.append('photo', vipForm.photoFile);
      } else if (vipForm.photoPreview) {
        submitData.append('photoUrl', vipForm.photoPreview);
      }

      const res = await api.post('/admin/members/vip', submitData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data && res.data.success) {
        toast.success('ವಿಶೇಷ VIP ಸದಸ್ಯರನ್ನು ₹200 ಶುಲ್ಕದೊಂದಿಗೆ ಸೇರಿಸಲಾಗಿದೆ! / Special VIP Member added (₹200 Verified)!');
        setShowVipModal(false);
        setShowVipScanner(false);
        setVipErrors({});
        setVipForm({
          ...INITIAL_COMMON_MEMBER_FIELDS,
          district: 'Bengaluru Urban',
          blood: '',
          designation: 'Senior VIP Member / ವಿಶೇಷ ಗೌರವ ಸದಸ್ಯರು',
          profession: 'Both',
          aadhar: '',
          utrNumber: '',
          paymentMethod: 'UPI',
          photoFile: null,
          photoPreview: ''
        });
        if (vipFileInputRef.current) vipFileInputRef.current.value = '';
        fetchMembers();
        fetchStats();
      }
    } catch (err) {
      console.error('VIP member error:', err);
      toast.error(err.response?.data?.message || 'ವಿಶೇಷ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಲು ವಿಫಲವಾಗಿದೆ / Failed to add VIP member');
    } finally {
      setVipSubmitting(false);
    }
  };

  // 1-Click Export CSV
  const handleExportCSV = async () => {
    try {
      setExporting(true);
      toast.info('ರಾಜ್ಯ ಸದಸ್ಯರ ರೋಸ್ಟರ್ CSV ಡೌನ್‌ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ... / Preparing CSV...');
      
      const token = localStorage.getItem('aktapa_admin_token') || sessionStorage.getItem('aktapa_admin_token');
      const response = await fetch(`${SERVER_BASE_URL}/api/admin/export-csv?district=${district}&profession=${profession}&status=${status}&search=${search}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `AKTAPA_State_Members_Roster_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success('CSV ಯಶಸ್ವಿಯಾಗಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ! / CSV downloaded successfully!');
    } catch (err) {
      console.error('Export error:', err);
      toast.error('CSV ರಫ್ತು ವಿಫಲವಾಗಿದೆ / CSV Export failed');
    } finally {
      setExporting(false);
    }
  };

  // Calculate distinct districts with members
  const activeDistrictsCount = stats?.districtCounts ? Object.keys(stats.districtCounts).length : 1;

  return (
    <div className="py-6 px-2 sm:px-4 max-w-7xl mx-auto">
      
      {/* 1. EXECUTIVE TOP BAR */}
      <div className="bg-gradient-to-r from-[#3b0408] via-[#52080e] to-[#6b0d14] rounded-2xl p-4 sm:p-5 border-2 border-gold-400 text-white shadow-xl mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Left: Association Title & Admin Badge */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-black/40 text-gold-300 flex items-center justify-center font-bold text-lg shadow border border-gold-400/80 shrink-0">
            <Shield className="w-6 h-6 text-gold-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-kannada font-bold text-base sm:text-lg text-amber-200">
                {ORG_DETAILS.nameKn}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-gold-500 text-maroon-950 font-bold text-[10px] tracking-wide uppercase shadow-sm">
                Super Administrator
              </span>
            </div>
            <p className="text-[11px] text-amber-100/90 font-medium">
              {ORG_DETAILS.nameEn}
            </p>
          </div>
        </div>

        {/* Right: Admin profile name, live timestamp & Logout button */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end flex-wrap">
          <div className="text-right">
            <p className="text-xs font-semibold text-amber-200">
              {adminUser?.username || adminUser?.email || 'Super Admin'}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-amber-300/80 font-mono justify-end">
              <Clock className="w-3 h-3 text-gold-400" />
              <span>{currentTime}</span>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600/90 hover:bg-red-700 text-white text-xs font-bold border border-red-400/50 shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout / ನಿರ್ಗಮಿಸಿ</span>
          </button>
        </div>
      </div>

      {/* TOP ACTION BAR: Add VIP Member + Export CSV */}
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div>
          <h3 className="text-lg font-bold text-maroon-900 font-serif">
            ಆಡಳಿತ ನಿಯಂತ್ರಣ ಕೇಂದ್ರ / Administrative Control Center
          </h3>
          <p className="text-xs text-slate-600 font-kannada">
            ಸದಸ್ಯತ್ವ ಪರಿಶೀಲನೆ, ಡಿಜಿಟಲ್ ಗುರುತಿನ ಚೀಟಿ ಮುದ್ರಣ ಮತ್ತು ರಾಜ್ಯಾದ್ಯಂತ ದತ್ತಾಂಶ ನಿರ್ವಹಣೆ
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowVipModal(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-amber-200" />
            <span>➕ Add Special / VIP Member</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={exporting}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all cursor-pointer disabled:opacity-75"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-emerald-200" />}
            <span>📥 Export to Excel / CSV</span>
          </button>

          <button
            onClick={() => { fetchStats(); fetchMembers(); }}
            className="p-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 bg-white text-slate-700 text-xs font-semibold transition cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      </div>

      {/* 2. 4 QUICK METRICS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-6">
        {/* Metric 1: Total Registered Members */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-gold-400 shadow-md">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-600 font-kannada">ಸದಸ್ಯರ ಒಟ್ಟು ಸಂಖ್ಯೆ</span>
            <div className="p-2 rounded-xl bg-maroon-50 text-maroon-800">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <h4 className="text-2xl sm:text-3xl font-black text-maroon-950 font-mono">
            {stats?.total ?? members.length}
          </h4>
          <p className="text-[11px] text-slate-500 font-medium">Total Registered Members</p>
        </div>

        {/* Metric 2: District-wise Active Count */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-blue-400 shadow-md">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-600 font-kannada">ಕಾರ್ಯನಿರತ ಜಿಲ್ಲೆಗಳು</span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-700">
              <MapPin className="w-5 h-5" />
            </div>
          </div>
          <h4 className="text-2xl sm:text-3xl font-black text-blue-900 font-mono">
            {activeDistrictsCount} <span className="text-xs font-normal text-slate-500">/ 31</span>
          </h4>
          <p className="text-[11px] text-slate-500 font-medium">31 Karnataka Districts Active</p>
        </div>

        {/* Metric 3: ID Cards Generated / Active */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-emerald-400 shadow-md">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-600 font-kannada">ಐಡಿ ಕಾರ್ಡ್ ವಿತರಣೆ</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <h4 className="text-2xl sm:text-3xl font-black text-emerald-700 font-mono">
            {stats?.active ?? members.filter(m => m.status === 'active').length}
          </h4>
          <p className="text-[11px] text-slate-500 font-medium">ID Cards Generated & Verified</p>
        </div>

        {/* Metric 4: Pending / Suspended Verifications */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-purple-400 shadow-md">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-slate-600 font-kannada">ಬಾಕಿ ಪರಿಶೀಲನೆಗಳು</span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-700">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <h4 className="text-2xl sm:text-3xl font-black text-purple-900 font-mono">
            {(stats?.pending || 0) + (stats?.suspended || 0) || members.filter(m => m.status !== 'active').length}
          </h4>
          <p className="text-[11px] text-slate-500 font-medium">Pending Review / Suspended</p>
        </div>
      </div>

      {/* 3. SEARCH & DISTRICT FILTER TOOLBAR */}
      <div className="bg-sand-100 rounded-2xl p-4 sm:p-5 border border-gold-400 mb-6 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಅಥವಾ ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆಯಿಂದ ಹುಡುಕಿ / Member Name, Mobile Number, or Membership ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-gold-500 outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-gold-200 font-bold text-xs sm:text-sm shadow cursor-pointer transition"
          >
            ಹುಡುಕಿ / Search
          </button>
        </form>

        {/* Dropdown Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gold-200 text-xs">
          {/* District filter */}
          <div>
            <label className="block text-slate-600 font-bold mb-1">ಜಿಲ್ಲೆ / District</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">ಎಲ್ಲಾ ೩೧ ಜಿಲ್ಲೆಗಳು / All 31 Districts</option>
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d.id} value={d.en}>{d.kn} ({d.en})</option>
              ))}
            </select>
          </div>

          {/* Profession filter */}
          <div>
            <label className="block text-slate-600 font-bold mb-1">ವೃತ್ತಿ / Profession</label>
            <select
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">ಎಲ್ಲಾ ವೃತ್ತಿಗಳು / All</option>
              <option value="Purohit">ಅರ್ಚಕರು & ಪುರೋಹಿತರು / Priests</option>
              <option value="Cook">ಪಾಕ ಪ್ರವೀಣರು / Cooks</option>
              <option value="Both">ಎರಡೂ / Both</option>
            </select>
          </div>

          {/* Blood group filter */}
          <div>
            <label className="block text-slate-600 font-bold mb-1">ರಕ್ತದ ಗುಂಪು / Blood Group</label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">ಎಲ್ಲಾ ರಕ್ತ ಗುಂಪುಗಳು / All</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <div>
            <label className="block text-slate-600 font-bold mb-1">ಸ್ಥಿತಿ / Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full p-2 rounded-lg border border-slate-300 bg-white font-medium"
            >
              <option value="all">ಎಲ್ಲಾ ಸ್ಥಿತಿಗಳು / All Statuses</option>
              <option value="pending">ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ / Pending Verify</option>
              <option value="active">ಸಕ್ರಿಯ / Active</option>
              <option value="suspended">ಅಮಾನತು / Suspended</option>
              <option value="rejected">ತಿರಸ್ಕೃತ / Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. MASTER MEMBER ROSTER TABLE */}
      <div className="bg-white rounded-2xl border-2 border-gold-300 shadow-xl overflow-hidden mb-8">
        <div className="p-4 bg-maroon-900 text-gold-200 flex items-center justify-between flex-wrap gap-2 border-b border-gold-500">
          <h3 className="font-kannada font-bold text-sm sm:text-base flex items-center gap-2">
            <span>ಸದಸ್ಯರ ಅಧಿಕೃತ ವಿವರಗಳ ಪಟ್ಟಿ ({totalMembersCount})</span>
            <span className="text-xs font-normal text-gold-300">/ Master Member Roster</span>
          </h3>
          <span className="text-xs text-amber-200 font-mono">
            {totalPages > 1
              ? `Showing ${members.length} on Page ${page} of ${totalPages}`
              : 'Statewide Verified Registry'}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <Loader2 className="w-8 h-8 animate-spin text-maroon-800 mx-auto mb-2" />
            <p className="text-sm font-kannada font-bold">ಮಾಹಿತಿಯನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...</p>
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <p className="font-kannada font-bold text-base text-maroon-900">ಯಾವುದೇ ಸದಸ್ಯರು ಕಂಡುಬಂದಿಲ್ಲ</p>
            <p className="text-xs text-slate-500 mt-1">No members match your selected search criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-sand-100 text-slate-700 border-b border-gold-300 font-bold">
                  <th className="p-3">Photo</th>
                  <th className="p-3">Membership ID</th>
                  <th className="p-3">Full Name</th>
                  <th className="p-3">District</th>
                  <th className="p-3">Mobile</th>
                  <th className="p-3">Fee &amp; UTR</th>
                  <th className="p-3">Reg Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {members.map((m) => (
                  <tr key={m._id || m.membershipId} className="hover:bg-sand-50/80 transition">
                    {/* Photo */}
                    <td className="p-3">
                      <img
                        src={getFullPhotoUrl(m.photoUrl)}
                        alt={m.fullName}
                        className="w-10 h-12 object-cover rounded border border-gold-400 bg-sand-100"
                      />
                    </td>

                    {/* Membership ID */}
                    <td className="p-3">
                      <span className="font-mono font-bold text-maroon-900 bg-gold-100 border border-gold-300 px-2 py-0.5 rounded text-[11px] whitespace-nowrap">
                        {m.membershipId}
                      </span>
                    </td>

                    {/* Full Name */}
                    <td className="p-3">
                      <p className="font-kannada font-bold text-slate-900 text-sm">{m.fullName}</p>
                      <p className="text-[11px] text-slate-500">ಆ/ತಂ: {m.fatherOrHusbandName}</p>
                    </td>

                    {/* District */}
                    <td className="p-3">
                      <p className="font-bold text-slate-800">{m.district}</p>
                      <p className="text-[11px] text-slate-500">{m.taluk || '—'}</p>
                    </td>

                    {/* Mobile */}
                    <td className="p-3">
                      <p className="font-mono font-semibold text-slate-800">{m.phone}</p>
                    </td>

                    {/* Fee & UTR */}
                    <td className="p-3 whitespace-nowrap">
                      <span className="inline-block font-mono font-bold text-maroon-900 bg-amber-50 border border-gold-300 px-1.5 py-0.5 rounded text-[10px]">
                        ₹{m.paymentAmount ?? 200}
                      </span>
                      {m.utrNumber ? (
                        <span className="block font-mono text-[10px] text-slate-600 mt-0.5">
                          UTR: {m.utrNumber}
                        </span>
                      ) : (
                        <span className="block text-[10px] text-slate-400 mt-0.5">Legacy / Direct</span>
                      )}
                    </td>

                    {/* Registration Date */}
                    <td className="p-3 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                      {new Date(m.createdAt || m.issuedDate || Date.now()).toLocaleDateString('en-IN')}
                    </td>

                    {/* Status */}
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          m.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : m.status === 'pending'
                              ? 'bg-amber-100 text-amber-900 border-amber-400'
                              : 'bg-red-100 text-red-800 border-red-300'
                        }`}
                      >
                        {m.status === 'active' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        ) : m.status === 'pending' ? (
                          <Clock className="w-3 h-3 text-amber-700" />
                        ) : (
                          <XCircle className="w-3 h-3 text-red-600" />
                        )}
                        <span>
                          {m.status === 'active'
                            ? 'Active · Paid'
                            : m.status === 'pending'
                              ? 'Pending Verify'
                              : m.status === 'rejected'
                                ? 'Rejected'
                                : 'Suspended'}
                        </span>
                      </span>
                    </td>

                    {/* Action Buttons: View Details, ID Card, Approve Payment / Suspend, Delete */}
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* 1. View Details Modal */}
                        <button
                          onClick={() => setSelectedMemberDetails(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] border border-slate-300 transition cursor-pointer"
                          title="View Member & Payment Details"
                        >
                          <Eye className="w-3 h-3 text-slate-600" />
                          <span>ವಿವರಗಳು</span>
                        </button>

                        {/* 2. Print / Download ID Card */}
                        <button
                          onClick={() => setSelectedMemberForCard(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-maroon-800 hover:bg-maroon-900 text-gold-200 font-bold text-[11px] shadow transition cursor-pointer"
                          title="Generate / Print ID Card"
                        >
                          <Printer className="w-3 h-3 text-gold-400" />
                          <span>ಐಡಿ ಕಾರ್ಡ್</span>
                        </button>

                        {/* 3. Payment Verification / Status Toggle */}
                        {m.status === 'pending' ? (
                          <>
                            <button
                              onClick={() => handleStatusChange(m._id || m.membershipId, m.status, 'active')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 transition cursor-pointer"
                              title="Verify ₹200 UTR & Activate ID Card"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Approve ₹200</span>
                            </button>
                            <button
                              onClick={() => handleStatusChange(m._id || m.membershipId, m.status, 'rejected')}
                              className="inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold border bg-red-50 hover:bg-red-100 text-red-800 border-red-300 transition cursor-pointer"
                              title="Reject Payment"
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(m._id || m.membershipId, m.status)}
                            className={`inline-flex items-center px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              m.status === 'active'
                                ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                                : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
                            }`}
                            title={m.status === 'active' ? 'Suspend Member' : 'Activate Member'}
                          >
                            {m.status === 'active' ? 'ಅಮಾನತು' : 'ಸಕ್ರಿಯ'}
                          </button>
                        )}

                        {/* 4. Delete Record */}
                        <button
                          onClick={() => handleDeleteMember(m)}
                          className="p-1 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 transition cursor-pointer"
                          title="Delete Member Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-sand-100 border-t border-gold-300 text-xs">
            <span className="font-semibold text-slate-700 font-kannada">
              ಪುಟ {page} / {totalPages} (ಒಟ್ಟು {totalMembersCount} ಸದಸ್ಯರು / Page {page} of {totalPages})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => fetchMembers(page - 1)}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-gold-100 text-maroon-900 font-bold border border-gold-400 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => fetchMembers(page + 1)}
                className="px-3 py-1.5 rounded-lg bg-maroon-800 hover:bg-maroon-900 text-gold-200 font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: VIEW DETAILS MODAL */}
      {selectedMemberDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto border-2 border-gold-500 shadow-2xl">
            <button
              onClick={() => setSelectedMemberDetails(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
              aria-label="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gold-300">
              <div className="w-10 h-10 rounded-xl bg-maroon-900 text-gold-300 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-kannada font-bold text-lg text-maroon-950">
                  ಸದಸ್ಯರ ಅಧಿಕೃತ ದಾಖಲೆ ವಿವರಗಳು / Member Record Details
                </h3>
                <span className="font-mono text-xs font-bold text-maroon-900 bg-gold-100 px-2 py-0.5 rounded border border-gold-300">
                  {selectedMemberDetails.membershipId}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="sm:col-span-1 flex flex-col items-center text-center">
                <img
                  src={getFullPhotoUrl(selectedMemberDetails.photoUrl)}
                  alt={selectedMemberDetails.fullName}
                  className="w-28 h-32 object-cover rounded-xl border-2 border-gold-500 shadow-md mb-2"
                />
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  selectedMemberDetails.status === 'active' ? 'bg-emerald-100 text-emerald-800 border-emerald-300' : 'bg-red-100 text-red-800 border-red-300'
                }`}>
                  {selectedMemberDetails.status === 'active' ? 'Active Verified' : 'Suspended'}
                </span>
              </div>

              <div className="sm:col-span-2 space-y-2 text-xs">
                <div className="bg-sand-50 p-2.5 rounded-lg border border-gold-200">
                  <p className="text-slate-500 font-medium">ಪೂರ್ಣ ಹೆಸರು / Full Name</p>
                  <p className="font-kannada font-bold text-sm text-slate-900">{selectedMemberDetails.fullName}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                    <p className="text-slate-500">ಆ/ತಂ / Father/Husband</p>
                    <p className="font-semibold text-slate-900">{selectedMemberDetails.fatherOrHusbandName || '—'}</p>
                  </div>
                  <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                    <p className="text-slate-500">ದೂರವಾಣಿ / Mobile</p>
                    <p className="font-mono font-bold text-slate-900">{selectedMemberDetails.phone}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                    <p className="text-slate-500">ಜಿಲ್ಲೆ &amp; ತಾಲೂಕು / District</p>
                    <p className="font-semibold text-slate-900">
                      {selectedMemberDetails.district}, {selectedMemberDetails.taluk || ''}{' '}
                      {selectedMemberDetails.pincode ? `(${selectedMemberDetails.pincode})` : ''}
                    </p>
                  </div>
                  <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                    <p className="text-slate-500">ಲಿಂಗ &amp; ವಯಸ್ಸು / Gender &amp; Age</p>
                    <p className="font-semibold text-slate-900">
                      {selectedMemberDetails.gender || '—'}
                      {selectedMemberDetails.age !== null && selectedMemberDetails.age !== undefined
                        ? ` · ${selectedMemberDetails.age} yrs`
                        : ''}
                    </p>
                  </div>
                  <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                    <p className="text-slate-500">ರಕ್ತದ ಗುಂಪು / Blood</p>
                    <p className="font-bold text-maroon-900">{selectedMemberDetails.bloodGroup || '—'}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {selectedMemberDetails.gotra && (
                    <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                      <p className="text-slate-500">ಗೋತ್ರ / Gotra</p>
                      <p className="font-kannada font-bold text-slate-900">{selectedMemberDetails.gotra}</p>
                    </div>
                  )}
                  {selectedMemberDetails.nakshatra && (
                    <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                      <p className="text-slate-500">ನಕ್ಷತ್ರ / Star</p>
                      <p className="font-kannada font-semibold text-slate-900">{selectedMemberDetails.nakshatra}</p>
                    </div>
                  )}
                  {selectedMemberDetails.rashi && (
                    <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                      <p className="text-slate-500">ರಾಶಿ / Zodiac</p>
                      <p className="font-kannada font-semibold text-slate-900">{selectedMemberDetails.rashi}</p>
                    </div>
                  )}
                  {selectedMemberDetails.veda && (
                    <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                      <p className="text-slate-500">ವೇದ / Veda</p>
                      <p className="font-kannada font-semibold text-slate-900">{selectedMemberDetails.veda}</p>
                    </div>
                  )}
                  {selectedMemberDetails.sutra && (
                    <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                      <p className="text-slate-500">ಸೂತ್ರ / Sutra</p>
                      <p className="font-kannada font-semibold text-slate-900">{selectedMemberDetails.sutra}</p>
                    </div>
                  )}
                  {selectedMemberDetails.subSect && (
                    <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                      <p className="text-slate-500">ಉಪಪಂಗಡ / Sub-sect</p>
                      <p className="font-kannada font-semibold text-slate-900">{selectedMemberDetails.subSect}</p>
                    </div>
                  )}
                </div>

                {(selectedMemberDetails.educationalQualification ||
                  selectedMemberDetails.jobDetails ||
                  selectedMemberDetails.annualIncome ||
                  selectedMemberDetails.email) && (
                  <div className="grid grid-cols-2 gap-2">
                    {selectedMemberDetails.educationalQualification && (
                      <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                        <p className="text-slate-500">ವಿದ್ಯಾರ್ಹತೆ / Traditional Education</p>
                        <p className="font-kannada font-semibold text-slate-900">
                          {selectedMemberDetails.educationalQualification}
                        </p>
                      </div>
                    )}
                    {selectedMemberDetails.jobDetails && (
                      <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                        <p className="text-slate-500">ಉದ್ಯೋಗ / Job ({selectedMemberDetails.experienceYears ?? 0} yrs)</p>
                        <p className="font-kannada font-semibold text-slate-900">{selectedMemberDetails.jobDetails}</p>
                      </div>
                    )}
                    {selectedMemberDetails.annualIncome && (
                      <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                        <p className="text-slate-500">ವಾರ್ಷಿಕ ಆದಾಯ / Annual Income</p>
                        <p className="font-semibold text-slate-900">{selectedMemberDetails.annualIncome}</p>
                      </div>
                    )}
                    {selectedMemberDetails.email && (
                      <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                        <p className="text-slate-500">ಇಮೇಲ್ / Email</p>
                        <p className="font-mono text-slate-900 truncate">{selectedMemberDetails.email}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-sand-50 p-2 rounded-lg border border-gold-200">
                  <p className="text-slate-500">ವಿಳಾಸ (ಆಧಾರ್ ಪ್ರಕಾರ) / Address (As per Aadhaar)</p>
                  <p className="text-slate-800">{selectedMemberDetails.address || '—'}</p>
                </div>

                {/* Payment Verification Details */}
                <div className="bg-amber-50/90 p-2.5 rounded-lg border border-gold-400 space-y-1.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-bold text-maroon-900">
                      ಪಾವತಿ ವಿವರಗಳು / Payment Details (Fixed ₹{selectedMemberDetails.paymentAmount ?? 200})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        selectedMemberDetails.status === 'active'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-amber-100 text-amber-900 border-amber-400'
                      }`}
                    >
                      {selectedMemberDetails.paymentStatus || selectedMemberDetails.status}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-800">
                    UPI: {selectedMemberDetails.paymentUpiId || PAYMENT_CONFIG.upiId} · UTR:{' '}
                    <strong>{selectedMemberDetails.utrNumber || 'N/A'}</strong>
                  </p>
                  {selectedMemberDetails.paymentProofUrl && (
                    <a
                      href={getFullPhotoUrl(selectedMemberDetails.paymentProofUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold text-maroon-800 underline"
                    >
                      View Uploaded Payment Screenshot ↗
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 flex-wrap">
              {selectedMemberDetails.status === 'pending' && (
                <button
                  onClick={() =>
                    handleStatusChange(
                      selectedMemberDetails._id || selectedMemberDetails.membershipId,
                      selectedMemberDetails.status,
                      'active'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verify ₹200 Payment &amp; Activate ID</span>
                </button>
              )}
              <button
                onClick={() => {
                  const m = selectedMemberDetails;
                  setSelectedMemberDetails(null);
                  setSelectedMemberForCard(m);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-gold-200 font-bold text-xs shadow cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>ಐಡಿ ಕಾರ್ಡ್ ವೀಕ್ಷಿಸಿ / Open ID Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ID CARD GENERATOR & PRINT MODAL */}
      {selectedMemberForCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 relative max-h-[90vh] overflow-y-auto border-2 border-gold-500 shadow-2xl">
            <button
              onClick={() => setSelectedMemberForCard(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
              aria-label="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>

            <DigitalIdCard initialMember={selectedMemberForCard} />
          </div>
        </div>
      )}

      {/* MODAL 3: ADD SPECIAL / VIP MEMBER MODAL */}
      {showVipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto border-2 border-gold-500 shadow-2xl">
            <button
              onClick={() => setShowVipModal(false)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
              aria-label="Close Modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-gold-300">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow">
                <Award className="w-5 h-5 text-amber-200" />
              </div>
              <div>
                <h3 className="font-kannada font-bold text-lg text-maroon-950">
                  ವಿಶೇಷ / VIP ಸದಸ್ಯರ ಸೇರ್ಪಡೆ
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Main Peoples Registration — Same Fixed Fee: ₹{PAYMENT_CONFIG.feeAmount} (Non-Editable)
                </p>
              </div>
            </div>

            {/* Locked Rs. 200 Fee Banner + Association Scanner Toggle for VIP Registration */}
            <div className="mb-3.5 rounded-xl bg-amber-50 border border-gold-400 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 font-bold text-maroon-950">
                  <Lock className="w-3.5 h-3.5 text-maroon-800" />
                  <span>Fixed Registration Fee: ₹{PAYMENT_CONFIG.feeAmount}.00 (Same for VIP &amp; Normal Members)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVipScanner((s) => !s)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#6b0d14] text-amber-200 font-bold text-[11px] cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-gold-400" />
                  <span>{showVipScanner ? 'Hide ₹200 Scanner' : 'Open ₹200 UPI Scanner'}</span>
                </button>
              </div>
              {showVipScanner && (
                <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-gold-300 bg-white rounded-lg p-2.5">
                  <QRCodeCanvas value={vipFixedUpiUri} size={112} level="H" />
                  <div className="text-[11px] space-y-1 text-slate-700">
                    <p className="font-bold text-maroon-900">
                      Association UPI ID: <span className="font-mono">{PAYMENT_CONFIG.upiId}</span>
                    </p>
                    <p>Scan with Google Pay, PhonePe, Paytm or NetBanking App — ₹200 is fixed &amp; locked.</p>
                  </div>
                </div>
              )}
            </div>

            <form noValidate onSubmit={handleVipSubmit} className="space-y-4 text-xs">
              <MemberDetailsFields
                idPrefix="vip"
                values={vipForm}
                errors={vipErrors}
                onChange={handleVipFieldChange}
                onNumericChange={handleVipNumericChange}
                onDobChange={handleVipDobChange}
                onGotraChange={(val) => handleVipFieldChange('gotra', val)}
                designationReadOnly={false}
                compact
              />

              <div>
                <label className="block font-bold text-slate-800 font-kannada mb-1" htmlFor="vip_photo">
                  ಪಾಸ್‌ಪೋರ್ಟ್ ಅಳತೆಯ ಫೋಟೋ / Passport Size Photo (Max 2MB) *
                </label>
                <div className="flex items-center gap-3">
                  <input
                    ref={vipFileInputRef}
                    id="vip_photo"
                    type="file"
                    accept="image/*"
                    required
                    onChange={handleVipPhotoSelect}
                    className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs shadow-sm transition-colors file:border-0 file:bg-gold-500 file:text-maroon-950 file:font-bold file:text-xs file:rounded file:px-2.5 file:py-1 file:cursor-pointer hover:file:bg-gold-400 focus:outline-none"
                  />
                  {vipForm.photoPreview && (
                    <img
                      src={vipForm.photoPreview}
                      alt="VIP Passport Preview"
                      className="w-11 h-12 rounded-lg object-cover object-top border-2 border-gold-500 shadow-sm shrink-0"
                    />
                  )}
                </div>
                {vipErrors.photo && <span className="text-[11px] text-red-600">{vipErrors.photo}</span>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-sand-50 p-3 rounded-xl border border-gold-300">
                <div>
                  <label className="block font-bold text-maroon-900 font-kannada mb-1" htmlFor="vip_utrNumber">
                    ₹200 UPI UTR / Ref ಸಂಖ್ಯೆ *
                  </label>
                  <input
                    id="vip_utrNumber"
                    type="text"
                    required
                    minLength={10}
                    maxLength={24}
                    value={vipForm.utrNumber}
                    onChange={(e) =>
                      handleVipFieldChange('utrNumber', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    placeholder="e.g. 412345678901"
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-mono font-bold focus:ring-2 focus:ring-gold-500 outline-none"
                  />
                  {vipErrors.utrNumber && <span className="text-[11px] text-red-600">{vipErrors.utrNumber}</span>}
                </div>
                <div>
                  <label className="block font-bold text-slate-800 font-kannada mb-1" htmlFor="vip_aadhar">
                    ಆಧಾರ್ ಸಂಖ್ಯೆ / Aadhar (Optional, 12 digits)
                  </label>
                  <input
                    id="vip_aadhar"
                    type="text"
                    maxLength={12}
                    value={vipForm.aadhar}
                    onChange={(e) => handleVipNumericChange('aadhar', e.target.value, 12)}
                    placeholder="12-digit Aadhar (optional)"
                    className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-mono focus:ring-2 focus:ring-gold-500 outline-none"
                  />
                  {vipErrors.aadhar && <span className="text-[11px] text-red-600">{vipErrors.aadhar}</span>}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowVipModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  ರದ್ದು / Cancel
                </button>
                <button
                  type="submit"
                  disabled={vipSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-gold-200 font-bold shadow transition cursor-pointer disabled:opacity-75"
                >
                  {vipSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
                  <span>ಸೇರಿಸಿ / Save VIP Member</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
