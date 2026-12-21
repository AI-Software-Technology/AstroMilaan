import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';

export const AuthModal: React.FC = () => {
  const {
    currentTab,
    isAuthModalOpen,
    closeAuthModal,
    authModalMode,
    login,
    signup
  } = useApp();

  const [mode, setMode] = useState<'login' | 'signup'>(authModalMode || 'login');
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState('arjun.mehra@example.com');
  const [loginPassword, setLoginPassword] = useState('DemoSecure123!');
  const [loginRole, setLoginRole] = useState<UserRole>('member');

  // Sign up form state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupCity, setSignupCity] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupRole, setSignupRole] = useState<UserRole>('member');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isAstrology =
    currentTab === 'astrology' ||
    currentTab === 'astro_home' ||
    currentTab === 'astrologers' ||
    currentTab === 'astrology_chats' ||
    currentTab === 'live_sessions' ||
    currentTab === 'astro_store' ||
    currentTab === 'my_consultations' ||
    currentTab === 'astro_account' ||
    currentTab === 'astrologer_workspace';

  // Sync mode when modal opens with a specific mode
  React.useEffect(() => {
    if (authModalMode) {
      setMode(authModalMode);
      setErrorMessage(null);
    }
  }, [authModalMode]);

  if (!isAuthModalOpen) return null;

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!loginEmail.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!validateEmail(loginEmail)) {
      setErrorMessage('Please provide a valid email format (e.g., name@domain.com).');
      return;
    }
    if (!loginPassword || loginPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    login({
      email: loginEmail.trim(),
      password: loginPassword,
      role: loginRole
    });
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) {
      setErrorMessage('Please enter your full legal name.');
      return;
    }
    if (!signupEmail.trim() || !validateEmail(signupEmail)) {
      setErrorMessage('Please provide a valid email format (e.g., name@domain.com).');
      return;
    }
    if (!signupPhone.trim() || signupPhone.trim().length < 8) {
      setErrorMessage('Please enter a valid mobile number with at least 8 digits.');
      return;
    }
    if (!signupPassword || signupPassword.length < 6) {
      setErrorMessage('Password must contain at least 6 characters.');
      return;
    }

    signup({
      fullName: fullName.trim(),
      email: signupEmail.trim(),
      phone: signupPhone.trim(),
      city: signupCity.trim() || 'Mumbai, Maharashtra',
      password: signupPassword,
      role: signupRole
    });
  };

  const DEV_DEMO_TEST_ACCOUNTS = [
    { label: 'Customer A', balance: '₹0', email: 'customer.a@astromilaan.dev', note: 'Zero balance' },
    { label: 'Customer B', balance: '₹25', email: 'customer.b@astromilaan.dev', note: 'Low / ₹25 match' },
    { label: 'Customer C', balance: '₹55', email: 'customer.c@astromilaan.dev', note: '₹55 test case' },
    { label: 'Customer D', balance: '₹100', email: 'customer.d@astromilaan.dev', note: '₹100 all modes' },
    { label: 'Customer E', balance: '₹1,000', email: 'customer.e@astromilaan.dev', note: 'High balance' },
  ];

  const handleQuickDemoCustomerLogin = (email: string) => {
    setErrorMessage(null);
    login({
      email,
      password: 'AstroDemo@2026',
      role: 'member',
    });
  };

  const handleQuickDemoLogin = (role: UserRole) => {
    setErrorMessage(null);
    if (role === 'astrologer') {
      login({
        email: 'acharya.vidyadhar@astro.example',
        password: 'jyotish123',
        role: 'astrologer'
      });
    } else if (role === 'admin') {
      login({
        email: 'admin@platform.com',
        password: 'Admin@SecurePass2026!',
        role: 'admin'
      });
    } else {
      login({
        email: 'customer.c@astromilaan.dev',
        password: 'AstroDemo@2026',
        role: 'member'
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      onClick={closeAuthModal}
    >
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-auth-modal-title"
        className={`rounded-2xl max-w-md w-full border shadow-2xl overflow-hidden relative ${
          isAstrology
            ? 'bg-[#FFFDF9] border-[#D99B26]'
            : 'bg-white border-neutral-200'
        }`}
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className={`px-6 py-5 border-b flex items-center justify-between ${
            isAstrology
              ? 'border-[#E6CFA0] bg-[#FAF6EE]'
              : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-semibold uppercase tracking-wider ${
                  isAstrology ? 'text-[#85420E]' : 'text-[#BB0647]'
                }`}
              >
                {isAstrology ? 'Astrology Customer Authentication' : 'Customer Authentication'}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                DEMO SYSTEM
              </span>
            </div>
            <h3
              id="customer-auth-modal-title"
              className="font-serif text-xl font-medium text-neutral-900 mt-0.5"
            >
              {mode === 'login' ? 'Welcome Back' : 'Create Customer Account'}
            </h3>
          </div>

          <button
            onClick={closeAuthModal}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close Authentication Modal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tab Toggle: Sign In vs Sign Up */}
        <div
          className={`flex border-b text-xs font-medium ${
            isAstrology
              ? 'border-[#E6CFA0] bg-[#FAF0D7]/50'
              : 'border-neutral-200 bg-neutral-100/60'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-center transition-colors cursor-pointer ${
              mode === 'login'
                ? isAstrology
                  ? 'bg-[#FFFDF9] text-[#85420E] font-bold border-b-2 border-[#85420E]'
                  : 'bg-white text-[#BB0647] font-semibold border-b-2 border-[#BB0647]'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMessage(null);
            }}
            className={`flex-1 py-3 text-center transition-colors cursor-pointer ${
              mode === 'signup'
                ? isAstrology
                  ? 'bg-[#FFFDF9] text-[#85420E] font-bold border-b-2 border-[#85420E]'
                  : 'bg-white text-[#BB0647] font-semibold border-b-2 border-[#BB0647]'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            Create New Account
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Error Message Alert */}
          {errorMessage && (
            <div
              className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                isAstrology
                  ? 'bg-[#FFF6DF] border-[#D99B26] text-[#5C3008]'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <span className="font-bold">⚠️</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Quick Demo Role & Wallet Test Logins */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                Dev / Demo Customer Wallets (Single-Click)
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FFF6DF] border border-[#E6CFA0] text-[#6B2B12]">
                DEV TEST ONLY
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-xs">
              {DEV_DEMO_TEST_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => handleQuickDemoCustomerLogin(acct.email)}
                  className="px-2 py-2 rounded-lg border border-[#E6CFA0] bg-[#FFFDF7] hover:bg-[#FFF6DF] hover:border-[#6B2B12] text-[#6B2B12] transition-colors cursor-pointer text-center flex flex-col items-center justify-center"
                  title={`${acct.label} (${acct.balance}) — ${acct.note}`}
                >
                  <span className="text-[10px] font-semibold text-[#7A5B47] leading-tight">
                    {acct.label}
                  </span>
                  <span className="text-xs font-extrabold text-[#6B2B12] tabular-nums mt-0.5">
                    {acct.balance}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('member')}
                className={`p-2 rounded-lg border font-medium text-center transition-colors cursor-pointer ${
                  isAstrology
                    ? 'border-[#D99B26] bg-[#FFF6DF] hover:bg-[#FFE5A3]/70 text-[#85420E]'
                    : 'border-rose-200 bg-rose-50/50 hover:bg-rose-100/70 text-[#BB0647]'
                }`}
                title="Log in as Demo Customer C (₹55 wallet)"
              >
                👤 {isAstrology ? 'Demo Customer (₹55)' : 'Member'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('astrologer')}
                className="p-2 rounded-lg border border-amber-200 bg-amber-50/60 hover:bg-amber-100/80 text-[#85420E] font-medium text-center transition-colors cursor-pointer"
                title="Log in as demo Astrologer Acharya Vidyadhar"
              >
                🪐 Astrologer
              </button>
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <span className="absolute inset-x-0 h-px bg-neutral-200" />
            <span
              className={`relative px-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 ${
                isAstrology ? 'bg-[#FFFDF9]' : 'bg-white'
              }`}
            >
              Or Custom Credentials
            </span>
          </div>

          {/* LOGIN FORM */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="block font-semibold text-neutral-800">
                  Email Address <span className={isAstrology ? 'text-[#85420E]' : 'text-rose-500'}>*</span>
                </label>
                <input
                  type="email"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                    isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-neutral-800">
                  Password <span className={isAstrology ? 'text-[#85420E]' : 'text-rose-500'}>*</span>
                </label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                    isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-neutral-800">
                  Session Role
                </label>
                <select
                  value={loginRole}
                  onChange={e => setLoginRole(e.target.value as UserRole)}
                  className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-800 focus:outline-hidden ${
                    isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                  }`}
                >
                  <option value="member">Standard Member (Matrimonial + Astrology client)</option>
                  <option value="astrologer">Practicing Astrologer (Unlocks Astrologer Workspace)</option>
                </select>
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-lg font-bold text-xs tracking-wide transition-colors cursor-pointer text-center shadow-xs ${
                  isAstrology
                    ? 'bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A]'
                    : 'bg-[#E90058] hover:bg-[#BB0647] text-white'
                }`}
              >
                Sign In to Your Account →
              </button>
            </form>
          ) : (
            /* SIGN UP FORM */
            <form onSubmit={handleSignupSubmit} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="block font-semibold text-neutral-800">
                  Full Name <span className={isAstrology ? 'text-[#85420E]' : 'text-rose-500'}>*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="e.g. Maya Sharma"
                  required
                  className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                    isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-neutral-800">
                    Email <span className={isAstrology ? 'text-[#85420E]' : 'text-rose-500'}>*</span>
                  </label>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={e => setSignupEmail(e.target.value)}
                    placeholder="maya@example.com"
                    required
                    className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                      isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold text-neutral-800">
                    Phone <span className={isAstrology ? 'text-[#85420E]' : 'text-rose-500'}>*</span>
                  </label>
                  <input
                    type="tel"
                    value={signupPhone}
                    onChange={e => setSignupPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    required
                    className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                      isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-neutral-800">
                    City, State
                  </label>
                  <input
                    type="text"
                    value={signupCity}
                    onChange={e => setSignupCity(e.target.value)}
                    placeholder="e.g. Pune, Maharashtra"
                    className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                      isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-semibold text-neutral-800">
                    Account Type
                  </label>
                  <select
                    value={signupRole}
                    onChange={e => setSignupRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-800 focus:outline-hidden"
                  >
                    <option value="member">Member</option>
                    <option value="astrologer">Astrologer</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-neutral-800">
                  Create Password <span className={isAstrology ? 'text-[#85420E]' : 'text-rose-500'}>*</span>
                </label>
                <input
                  type="password"
                  value={signupPassword}
                  onChange={e => setSignupPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  className={`w-full px-3 py-2 rounded-lg border border-neutral-300 text-neutral-900 focus:outline-hidden ${
                    isAstrology ? 'focus:border-[#85420E]' : 'focus:border-[#BB0647]'
                  }`}
                />
              </div>

              <button
                type="submit"
                className={`w-full py-3 rounded-lg font-bold text-xs tracking-wide transition-colors cursor-pointer text-center shadow-xs ${
                  isAstrology
                    ? 'bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A]'
                    : 'bg-[#E90058] hover:bg-[#BB0647] text-white'
                }`}
              >
                Register Demo Account →
              </button>
            </form>
          )}

          {/* Safety & Demo Assurance Note */}
          <p className="text-[10px] text-neutral-500 text-center leading-relaxed">
            ✦ Demo environment simulation: No real passwords or credit details are transferred to external databases.
          </p>
        </div>
      </div>
    </div>
  );
};
