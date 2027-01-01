import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import Header from './components/Header';
import HeroBanner from './components/HeroBanner';
import LeadershipCarousel from './components/LeadershipCarousel';
import RegistrationForm from './components/RegistrationForm';
import PaymentCheckout from './components/PaymentCheckout';
import DigitalIdCard from './components/DigitalIdCard';
import VerificationView from './components/VerificationView';
import AdminDashboard from './components/AdminDashboard';
import AdminLogin from './components/AdminLogin';
import Footer from './components/Footer';
import SpiritualBackground, { useSpiritualHover } from './components/SpiritualBackground';
import { ORG_DETAILS } from './constants/translations';

function App() {
  const [activeTab, setActiveTab] = useState('register');
  const [registeredMember, setRegisteredMember] = useState(null);
  const [checkoutSession, setCheckoutSession] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const { stageRef, handleMouseMove, handleMouseLeave } = useSpiritualHover();

  // Check URL parameters and path for QR scan verification or Super Admin portal
  useEffect(() => {
    const syncRouteFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const verifyId = params.get('verify');
      const path = window.location.pathname;

      if (verifyId) {
        setActiveTab('verify');
      } else if (path === '/admin' || path === '/admin/dashboard' || params.has('admin') || params.get('tab') === 'admin') {
        setActiveTab('admin');
      } else if (path.toLowerCase() === '/registration' || params.get('tab') === 'register') {
        setActiveTab('register');
      } else if (params.get('tab')) {
        setActiveTab(params.get('tab'));
      }
    };

    syncRouteFromLocation();
    window.addEventListener('popstate', syncRouteFromLocation);

    // Check existing admin session in localStorage or sessionStorage
    const savedToken = localStorage.getItem('aktapa_admin_token') || sessionStorage.getItem('aktapa_admin_token');
    const savedUser = localStorage.getItem('aktapa_admin_user') || sessionStorage.getItem('aktapa_admin_user');
    if (savedToken && savedUser) {
      try {
        setAdminUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('aktapa_admin_token');
        localStorage.removeItem('aktapa_admin_user');
        sessionStorage.removeItem('aktapa_admin_token');
        sessionStorage.removeItem('aktapa_admin_user');
      }
    }

    const handleAdminLogoutEvent = () => {
      setAdminUser(null);
    };

    window.addEventListener('aktapa_admin_logout', handleAdminLogoutEvent);

    return () => {
      window.removeEventListener('popstate', syncRouteFromLocation);
      window.removeEventListener('aktapa_admin_logout', handleAdminLogoutEvent);
    };
  }, []);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'admin') {
      window.history.pushState(null, '', adminUser ? '/admin/dashboard' : '/admin');
    } else if (tab === 'register' || tab === 'home') {
      window.history.pushState(null, '', '/Registration');
    } else {
      window.history.pushState(null, '', `/?tab=${tab}`);
    }
  };

  // Handler when Registration Form is valid & signed Rs. 200 checkout order is created
  const handleProceedToPayment = (sessionData) => {
    setCheckoutSession(sessionData);
    setActiveTab('payment');
    const url = `/?tab=payment&order=${encodeURIComponent(sessionData.orderId)}&sig=${encodeURIComponent(sessionData.signature)}`;
    window.history.pushState(null, '', url);
    window.scrollTo({ top: 100, behavior: 'smooth' });
  };

  // Handler when Razorpay payment is cryptographically verified & Digital ID Card is issued
  const handleRegistrationSuccess = (newMember) => {
    setRegisteredMember(newMember);
    setCheckoutSession(null);
    handleTabChange('idcard');
    window.scrollTo({ top: 100, behavior: 'smooth' });
    const isVerified = newMember?.status === 'active' || newMember?.paymentStatus === 'verified';
    toast.success(
      isVerified
        ? '₹200 ಪಾವತಿ ಯಶಸ್ವಿಯಾಗಿದೆ! ನಿಮ್ಮ ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ ಸಿದ್ಧವಾಗಿದೆ / ₹200 payment successful! Your Digital ID Card is ready.'
        : '₹200 ಪಾವತಿ ವಿವರ ಸಲ್ಲಿಸಲಾಗಿದೆ / Payment submitted!'
    );
  };

  const handleAdminLoginSuccess = (user) => {
    setAdminUser(user);
    setActiveTab('admin');
    window.history.pushState(null, '', '/admin/dashboard');
  };

  const handleAdminLogout = () => {
    localStorage.removeItem('aktapa_admin_token');
    localStorage.removeItem('aktapa_admin_user');
    sessionStorage.removeItem('aktapa_admin_token');
    sessionStorage.removeItem('aktapa_admin_user');
    setAdminUser(null);
    setActiveTab('register');
    window.history.pushState(null, '', '/');
    toast.info('ನಿರ್ವಾಹಕ ಖಾತೆಯಿಂದ ಲಾಗೌಟ್ ಮಾಡಲಾಗಿದೆ / Admin logged out');
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden bg-sand-50 text-slate-900 selection:bg-maroon-800 selection:text-gold-200">
      {/* Toast notifications */}
      <Toaster position="top-right" richColors closeButton />

      {/* Official Bilingual Header matching akapbks.com */}
      <Header activeTab={activeTab} setActiveTab={handleTabChange} />

      {/* Main Container with Interactive Animated Hindu Mandala Background */}
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="flex-1 w-full spiritual-stage"
      >
        <SpiritualBackground variant="light" />
        <main className="relative z-10 mx-auto max-w-6xl px-2 sm:px-4 pt-6 pb-16">
          
          {/* PRIMARY REGISTRATION FLOW (Same as akapbks.com/Registration) */}
          {(activeTab === 'register' || activeTab === 'home') && (
            <div>
              {/* 1. About the Union panel */}
              <HeroBanner onNavigate={handleTabChange} />

              {/* 2. State Office-Bearers 3D Perspective Carousel */}
              <LeadershipCarousel />

              {/* 3. Official Registration Form (Normal Members & Main People - Both Fixed Rs. 200) */}
              <div id="registration-section">
                <RegistrationForm
                  onProceedToPayment={handleProceedToPayment}
                  onRegistrationSuccess={handleRegistrationSuccess}
                />
              </div>

              {/* 4. Head Office Floating Pill Tag */}
              <p className="mt-8 text-center text-[11px] sm:text-xs font-semibold text-white bg-black/60 backdrop-blur-sm py-2 px-4 rounded-full max-w-4xl mx-auto shadow-md border border-white/20">
                {ORG_DETAILS.headOfficeKn} · {ORG_DETAILS.email}
              </p>
            </div>
          )}

          {/* SECURE RS. 200 ASSOCIATION ONLINE PAYMENT CHECKOUT */}
          {activeTab === 'payment' && (
            <PaymentCheckout
              checkoutSession={checkoutSession}
              onPaymentSubmitted={handleRegistrationSuccess}
              onBackToRegister={() => handleTabChange('register')}
            />
          )}

          {/* DIGITAL CR80 PVC ID CARD STATION */}
          {activeTab === 'idcard' && (
            <div className="panel bg-[#FFFDF8]/92 backdrop-blur-sm rounded-3xl p-2 sm:p-4">
              <DigitalIdCard initialMember={registeredMember} />
            </div>
          )}

          {/* PUBLIC QR CODE SECURITY VERIFICATION PAGE */}
          {activeTab === 'verify' && (
            <div className="panel bg-[#FFFDF8]/92 backdrop-blur-sm rounded-3xl p-2 sm:p-4 max-w-3xl mx-auto">
              <VerificationView />
            </div>
          )}

          {/* STANDALONE EXECUTIVE LEADERSHIP VIEW */}
          {activeTab === 'leadership' && (
            <div className="py-4">
              <LeadershipCarousel />
            </div>
          )}

          {/* EXECUTIVE ADMIN PORTAL */}
          {activeTab === 'admin' && (
            <div className="py-4">
              {adminUser ? (
                <AdminDashboard adminUser={adminUser} onLogout={handleAdminLogout} />
              ) : (
                <AdminLogin 
                  onLoginSuccess={handleAdminLoginSuccess} 
                  onBackToRegistration={() => handleTabChange('register')}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Official Institutional Footer matching akapbks.com */}
      <Footer onNavigate={handleTabChange} />
    </div>
  );
}

export default App;
