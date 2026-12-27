import React, { useState } from 'react';
import { Lock, User, Eye, EyeOff, ShieldCheck, ArrowRight, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { ORG_DETAILS } from '../constants/translations';
import api from '../services/api';
import SpiritualBackground, { useSpiritualHover } from './SpiritualBackground';

const AdminLogin = ({ onLoginSuccess, onBackToRegistration }) => {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { stageRef, handleMouseMove, handleMouseLeave } = useSpiritualHover();

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 600);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!usernameOrEmail.trim() || !password) {
      triggerShake();
      const msg = 'ದಯವಿಟ್ಟು ಇಮೇಲ್ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ / Please enter admin username and password';
      setErrorMessage(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/admin/login', { 
        email: usernameOrEmail.trim(), 
        password 
      });

      if (res.data && res.data.success && res.data.token) {
        if (keepSignedIn) {
          localStorage.setItem('aktapa_admin_token', res.data.token);
          localStorage.setItem('aktapa_admin_user', JSON.stringify(res.data.admin));
        } else {
          sessionStorage.setItem('aktapa_admin_token', res.data.token);
          sessionStorage.setItem('aktapa_admin_user', JSON.stringify(res.data.admin));
        }
        toast.success('ನಿರ್ವಾಹಕ ಪ್ರವೇಶ ಯಶಸ್ವಿಯಾಗಿದೆ! / Super Admin Login Successful!');
        if (onLoginSuccess) {
          onLoginSuccess(res.data.admin);
        }
      } else {
        triggerShake();
        const err = res.data.message || 'ಅಮಾನ್ಯ ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಗುಪ್ತಪದ / Invalid admin credentials';
        setErrorMessage(err);
        toast.error(err);
      }
    } catch (err) {
      triggerShake();
      console.error('Login error:', err);
      const errText = err.response?.data?.message || 'ಅಮಾನ್ಯ ಬಳಕೆದಾರ ಹೆಸರು ಅಥವಾ ಗುಪ್ತಪದ / Invalid admin credentials';
      setErrorMessage(errText);
      toast.error(errText);
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = () => {
    setUsernameOrEmail('admin@aktapa.org');
    setPassword('aktapa@2026');
    setErrorMessage('');
    toast.info('ಡೆಮೊ ರುಜುವಾತುಗಳನ್ನು ಭರ್ತಿ ಮಾಡಲಾಗಿದೆ / Demo credentials filled');
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="min-h-[85vh] py-10 px-4 flex items-center justify-center relative overflow-hidden rounded-3xl spiritual-stage spiritual-stage-dark border border-gold-500/30 shadow-temple"
      style={{
        background: 'linear-gradient(145deg, #4a0b0b 0%, #2b0609 50%, #1a0507 100%)'
      }}
    >
      {/* Interactive Animated Sacred Hindu Mandala Backdrop */}
      <SpiritualBackground variant="dark" />

      {/* Centered, Elevation-Shadowed Authentication Card */}
      <div 
        className={`relative z-10 w-full max-w-md bg-[#220508]/90 backdrop-blur-md rounded-3xl p-6 sm:p-8 border-2 border-[#d4af37] shadow-[0_20px_50px_rgba(0,0,0,0.8)] transition-all ${
          isShaking ? 'animate-shake' : ''
        }`}
      >
        {/* Top Header Section */}
        <div className="text-center mb-6">
          {/* Circular Organization Logo with Polished Gold Ring Border */}
          <div className="w-20 h-20 mx-auto rounded-full p-1 bg-gradient-to-tr from-[#d4af37] via-[#fae69e] to-[#b8860b] shadow-xl mb-3">
            <img 
              src="/assets/logo.jpeg" 
              alt="AKTAPA Emblem"
              className="w-full h-full object-cover rounded-full bg-white"
            />
          </div>

          {/* Security Pill Badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-black/50 border border-[#d4af37]/60 text-[11px] font-bold text-amber-200 shadow-sm mb-3">
            <span>🔐 ಅಧಿಕೃತ ಆಡಳಿತ ಮಂಡಳಿಗೆ ಮಾತ್ರ / Restricted Access</span>
          </div>

          {/* Titles */}
          <h2 className="font-kannada font-bold text-2xl text-[#FDE68A] drop-shadow-md">
            ಸೂಪರ್ ಆಡ್ಮಿನ್ ಲಾಗಿನ್
          </h2>
          <p className="text-white font-semibold text-base mt-0.5 tracking-wide">
            Super Admin Portal
          </p>

          {/* Gold Decorative Accent Divider Line */}
          <div className="w-28 h-0.5 bg-[#d4af37] mx-auto my-3 rounded-full opacity-80" />

          <p className="text-[11px] text-amber-200/80 font-kannada">
            {ORG_DETAILS.nameKn}
          </p>
        </div>

        {/* Inline Error Message (if any) */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/80 text-red-200 text-xs flex items-start gap-2 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="font-medium leading-tight">{errorMessage}</span>
          </div>
        )}

        {/* Input Form Fields */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 1. Username / Email Field */}
          <div>
            <label className="block text-xs font-bold text-amber-200 font-kannada mb-1.5 text-left">
              ಬಳಕೆದಾರರ ಹೆಸರು / Username or Admin Email
            </label>
            <div className="relative">
              <input
                type="text"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                placeholder="Enter admin username..."
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#d4af37]/50 bg-black/40 text-white placeholder-stone-400 focus:ring-2 focus:ring-[#d4af37] focus:border-[#d4af37] outline-none text-sm transition"
              />
              <User className="w-4 h-4 text-gold-400 absolute left-3 top-3" />
            </div>
          </div>

          {/* 2. Password Field */}
          <div>
            <label className="block text-xs font-bold text-amber-200 font-kannada mb-1.5 text-left">
              ಗುಪ್ತಪದ / Secret Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#d4af37]/50 bg-black/40 text-white placeholder-stone-400 focus:ring-2 focus:ring-[#d4af37] focus:border-[#d4af37] outline-none text-sm transition"
              />
              <Lock className="w-4 h-4 text-gold-400 absolute left-3 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-gold-400 hover:text-amber-200 transition"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 3. Remember Session Checkbox */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-amber-200/90 font-medium select-none">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="w-4 h-4 rounded border-gold-400 accent-[#6b0d14] cursor-pointer"
              />
              <span>ನನ್ನನ್ನು ನೆನಪಿನಲ್ಲಿಡಿ / Keep me signed in</span>
            </label>
          </div>

          {/* 4. Login Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-[#6B0D14] to-[#4A0B0B] hover:from-[#7e1019] hover:to-[#570d0d] text-[#FDE68A] hover:text-white font-bold text-sm shadow-xl border border-[#d4af37]/60 transition-all duration-200 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
                <span>ದೃಢೀಕರಿಸಲಾಗುತ್ತಿದೆ... / Authenticating...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-[#d4af37]" />
                <span className="font-kannada">ಲಾಗಿನ್ ಮಾಡಿ / Secure Sign In</span>
                <ArrowRight className="w-4 h-4 text-[#d4af37]" />
              </>
            )}
          </button>
        </form>

        {/* Demo Credentials Quick-Fill Pill */}
        <div className="mt-5 pt-3 border-t border-gold-500/20 text-center">
          <button
            type="button"
            onClick={handleFillDemo}
            className="text-[11px] text-amber-200 hover:text-white font-bold bg-black/40 hover:bg-black/60 px-3 py-1.5 rounded-lg border border-[#d4af37]/40 transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>⚡ ಡೆಮೊ ರುಜುವಾತು ಬಳಸಿ / Use Default Credentials</span>
          </button>
        </div>

        {/* Security Footer & Back Navigation */}
        <div className="mt-5 space-y-2 text-center">
          <p className="text-[10px] text-stone-400 italic">
            All login attempts and IP addresses are recorded for system security.
          </p>

          <button
            type="button"
            onClick={onBackToRegistration}
            className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-white hover:underline transition font-semibold cursor-pointer pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>← ಸಾರ್ವಜನಿಕ ನಮೂನೆಗೆ ಹಿಂತಿರುಗಿ / Back to Registration Form</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
