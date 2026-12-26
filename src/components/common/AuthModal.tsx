import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { apiService } from '../../services/apiService';

function evaluatePasswordStrength(password: string) {
  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [hasMinLen, hasUpper && hasLower, hasNumber, hasSpecial].filter(Boolean).length;
  const label =
    score === 0 ? '' : score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong';
  return { hasMinLen, hasUpper, hasLower, hasNumber, hasSpecial, score, label };
}

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalMode,
    closeAuthModal,
    openProfileModal,
    hydrateAuthenticatedCustomer,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'signup'>(authModalMode);

  // Shared / preserved fields across Login <-> Signup tab toggle
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password placeholder state (Login tab)
  const [showForgotNotice, setShowForgotNotice] = useState(false);

  // Signup OTP state (backend-generated Development OTP)
  const [otpInput, setOtpInput] = useState('');
  const [devOtpDisplay, setDevOtpDisplay] = useState<string | null>(null);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState<number>(0);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);

  // Status & errors
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Sync mode when modal opens
  useEffect(() => {
    if (isAuthModalOpen) {
      setMode(authModalMode);
      setErrorMsg(null);
      setInfoMsg(null);
      setShowForgotNotice(false);
    }
  }, [authModalMode, isAuthModalOpen]);

  // Lock background page scroll & listen for Escape key when modal is open
  useEffect(() => {
    if (!isAuthModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAuthModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAuthModalOpen, closeAuthModal]);

  // Live countdown timer for Development OTP expiry
  useEffect(() => {
    if (!otpExpiresAt || otpVerified) {
      setOtpSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((otpExpiresAt - Date.now()) / 1000));
      setOtpSecondsLeft(diff);
      if (diff === 0) {
        setDevOtpDisplay(null);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [otpExpiresAt, otpVerified]);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);
  const cleanMobile = mobile.replace(/\D/g, '').slice(-10);

  if (!isAuthModalOpen) return null;

  const switchMode = (nextMode: 'login' | 'signup') => {
    setErrorMsg(null);
    setInfoMsg(null);
    setShowForgotNotice(false);

    // Sensibly carry entered identifier/email/mobile across Login <-> Signup toggle
    if (nextMode === 'login' && !loginIdentifier.trim()) {
      if (mobile.trim()) setLoginIdentifier(mobile.trim());
      else if (email.trim()) setLoginIdentifier(email.trim());
    } else if (nextMode === 'signup') {
      const trimmed = loginIdentifier.trim();
      if (trimmed) {
        if (trimmed.includes('@') && !email.trim()) {
          setEmail(trimmed);
        } else if (/^\d{10}$/.test(trimmed.replace(/\D/g, '')) && !mobile.trim()) {
          setMobile(trimmed.replace(/\D/g, '').slice(-10));
        }
      }
    }

    setMode(nextMode);
  };

  const resetSensitiveFields = () => {
    setPassword('');
    setConfirmPassword('');
    setOtpInput('');
    setDevOtpDisplay(null);
    setOtpExpiresAt(null);
    setOtpVerified(false);
    setErrorMsg(null);
    setInfoMsg(null);
    setShowForgotNotice(false);
  };

  const handleMobileChange = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 10);
    setMobile(digits);
    if (otpVerified || devOtpDisplay) {
      setOtpVerified(false);
      setDevOtpDisplay(null);
      setOtpExpiresAt(null);
      setOtpInput('');
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number first.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await apiService.sendCustomerDevOtp(cleanMobile);
      setDevOtpDisplay(res.devOtp || null);
      setOtpExpiresAt(Date.now() + (res.expiresInSeconds || 300) * 1000);
      setOtpVerified(false);
      setInfoMsg(res.message || 'Development OTP generated. Enter it below to verify your mobile.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to generate OTP right now.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setErrorMsg('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^\d{6}$/.test(otpInput.trim())) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await apiService.verifyCustomerOtp(cleanMobile, otpInput.trim());
      if (res.verified) {
        setOtpVerified(true);
        setDevOtpDisplay(null);
        setInfoMsg('Mobile number verified successfully. You can now create your account.');
      }
    } catch (err: any) {
      setOtpVerified(false);
      setErrorMsg(err?.message || 'OTP verification failed.');
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (
      !strength.hasMinLen ||
      !strength.hasUpper ||
      !strength.hasLower ||
      !strength.hasNumber
    ) {
      setErrorMsg(
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }
    if (!otpVerified) {
      setErrorMsg('Please verify your mobile number with the 6-digit OTP before creating your account.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiService.registerCustomerAccount({
        fullName: fullName.trim(),
        mobile: cleanMobile,
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
        otp: otpInput.trim(),
      });

      hydrateAuthenticatedCustomer(res.customer);
      resetSensitiveFields();
      closeAuthModal();
      openProfileModal();
      showToast(`Welcome to ASTRO MILAAN, ${res.customer.fullName}! Complete your profile anytime.`, 'success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!loginIdentifier.trim()) {
      setErrorMsg('Please enter your registered mobile number or email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiService.loginCustomerAccount(loginIdentifier.trim(), password);
      hydrateAuthenticatedCustomer(res.customer);
      resetSensitiveFields();
      closeAuthModal();
      showToast(`Welcome back, ${res.customer.fullName}!`, 'success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid mobile/email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const formattedCountdown = `${Math.floor(otpSecondsLeft / 60)}:${String(otpSecondsLeft % 60).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-auth-modal-title"
      data-testid="customer-auth-modal"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto overscroll-contain rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header — ASTRO MILAAN Customer-Only Branding */}
        <div className="sticky top-0 z-10 px-5 sm:px-6 pt-5 pb-4 bg-gradient-to-r from-[#FFF6DF] via-[#FFF9EC] to-[#FFF6DF] border-b border-[#E8D4A2]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFE8A3] text-[#6B2B12] border border-[#E8C067]">
                ASTRO MILAAN · Customer Account
              </span>
              <h2
                id="customer-auth-modal-title"
                className="text-lg sm:text-xl font-bold text-[#3B180A] mt-1.5"
              >
                {mode === 'login' ? 'Customer Login' : 'Create Customer Account'}
              </h2>
              <p className="text-xs text-[#6B4A35] mt-0.5">
                {mode === 'login'
                  ? 'Sign in with your mobile number or email to access your profile & consultations.'
                  : 'Register with verified mobile OTP without leaving this page.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close customer authentication popup"
              className="w-8 h-8 rounded-full border border-[#E8D4A2] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] flex items-center justify-center text-base font-bold transition-colors cursor-pointer shrink-0"
            >
              ×
            </button>
          </div>

          {/* Login / Sign Up Mode Tabs */}
          <div className="mt-4 grid grid-cols-2 p-1 rounded-xl bg-[#F3E5C3]/70 border border-[#E8D4A2]">
            <button
              type="button"
              onClick={() => switchMode('login')}
              data-testid="auth-tab-login"
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#6B2B12] text-[#FFFDF7] shadow-xs'
                  : 'text-[#6B2B12] hover:bg-[#FFFDF7]/60'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              data-testid="auth-tab-signup"
              className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#6B2B12] text-[#FFFDF7] shadow-xs'
                  : 'text-[#6B2B12] hover:bg-[#FFFDF7]/60'
              }`}
            >
              Sign Up
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 py-5">
          {errorMsg && (
            <div
              role="alert"
              data-testid="auth-error-banner"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              data-testid="auth-info-banner"
              className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
            >
              {infoMsg}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="customer-login-identifier"
                  className="block text-xs font-bold text-[#4A2512] mb-1"
                >
                  Mobile Number or Email
                </label>
                <input
                  id="customer-login-identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="9876543210 or you@example.com"
                  className="w-full rounded-xl border border-[#DFC48C] bg-white px-3.5 py-2.5 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="customer-login-password"
                    className="block text-xs font-bold text-[#4A2512]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotNotice((prev) => !prev)}
                    data-testid="forgot-password-trigger"
                    className="text-[11px] font-semibold text-[#85420E] hover:text-[#6B2B12] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="customer-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-[#DFC48C] bg-white px-3.5 py-2.5 pr-14 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#85420E] hover:text-[#6B2B12] cursor-pointer"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                {showForgotNotice && (
                  <div
                    data-testid="forgot-password-notice"
                    className="mt-2 rounded-xl border border-[#E8C067] bg-[#FFF6DF] px-3 py-2 text-[11px] text-[#5C3008]"
                  >
                    <strong>Forgot Password:</strong> Self-service password reset via verified mobile/email OTP will be enabled in the next milestone. Please contact Customer Care if you need immediate account access.
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="customer-login-submit"
                className="w-full py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54200C] disabled:opacity-60 text-[#FFFDF7] font-bold text-sm tracking-wide shadow-md transition-colors cursor-pointer"
              >
                {submitting ? 'Signing In...' : 'LOGIN'}
              </button>

              <p className="text-center text-xs text-[#6B4A35] pt-1">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-bold text-[#6B2B12] underline underline-offset-2 hover:text-[#85420E] cursor-pointer"
                >
                  Sign Up
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5" noValidate>
              {/* Full Name */}
              <div>
                <label
                  htmlFor="customer-signup-name"
                  className="block text-xs font-bold text-[#4A2512] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="customer-signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#DFC48C] bg-white px-3.5 py-2.5 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                />
              </div>

              {/* Mobile Number + Generate Dev OTP */}
              <div>
                <label
                  htmlFor="customer-signup-mobile"
                  className="block text-xs font-bold text-[#4A2512] mb-1"
                >
                  Mobile Number
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex flex-1 min-w-0">
                    <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-[#DFC48C] bg-[#FFF6DF] text-xs font-bold text-[#6B2B12]">
                      +91
                    </span>
                    <input
                      id="customer-signup-mobile"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => handleMobileChange(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full min-w-0 rounded-r-xl border border-[#DFC48C] bg-white px-3 py-2.5 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={otpSending || otpVerified}
                    data-testid="send-dev-otp-btn"
                    className="px-3.5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#ebb12e] disabled:opacity-60 text-[#3B180A] border border-[#D99B26] text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {otpVerified
                      ? 'Verified ✓'
                      : otpSending
                        ? 'Sending...'
                        : devOtpDisplay
                          ? 'Resend OTP'
                          : 'Generate Dev OTP'}
                  </button>
                </div>
              </div>

              {/* Development OTP Display (Testing Only) & Verification Box */}
              {(devOtpDisplay || otpVerified || otpInput) && (
                <div className="rounded-xl border border-[#E8C067] bg-[#FFF8E6] p-3 space-y-2.5">
                  {devOtpDisplay && !otpVerified && (
                    <div
                      data-testid="dev-otp-box"
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#85420E]">
                          Development OTP (Testing Only)
                        </p>
                        <p
                          data-testid="dev-otp-code"
                          className="font-mono text-base font-extrabold tracking-[0.25em] text-[#3B180A]"
                        >
                          {devOtpDisplay}
                        </p>
                        <p className="text-[10px] text-[#6B4A35]">
                          Expires in {formattedCountdown} · Single-use
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOtpInput(devOtpDisplay)}
                        data-testid="fill-dev-otp-btn"
                        className="px-2.5 py-1.5 rounded-lg border border-[#D99B26] bg-[#FFF6DF] hover:bg-[#FFE8A3] text-[11px] font-bold text-[#6B2B12] shrink-0 cursor-pointer"
                      >
                        Fill OTP
                      </button>
                    </div>
                  )}

                  {otpVerified ? (
                    <div
                      data-testid="otp-verified-badge"
                      className="flex items-center gap-2 text-xs font-bold text-emerald-700"
                    >
                      <span>✓</span>
                      <span>Mobile number +91 {cleanMobile} verified</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <input
                        id="customer-signup-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                        aria-label="6-digit Mobile OTP"
                        data-testid="otp-code-input"
                        className="flex-1 min-w-0 rounded-lg border border-[#DFC48C] bg-white px-3 py-2 text-sm font-mono tracking-widest text-[#29252A] focus:border-[#85420E] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={otpVerifying || otpInput.length !== 6}
                        data-testid="verify-otp-btn"
                        className="px-3.5 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                      >
                        {otpVerifying ? 'Verifying...' : 'Verify OTP'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Email Address */}
              <div>
                <label
                  htmlFor="customer-signup-email"
                  className="block text-xs font-bold text-[#4A2512] mb-1"
                >
                  Email Address
                </label>
                <input
                  id="customer-signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#DFC48C] bg-white px-3.5 py-2.5 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                />
              </div>

              {/* Password + Strength Meter */}
              <div>
                <label
                  htmlFor="customer-signup-password"
                  className="block text-xs font-bold text-[#4A2512] mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="customer-signup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, uppercase, number & symbol"
                    className="w-full rounded-xl border border-[#DFC48C] bg-white px-3.5 py-2.5 pr-14 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#85420E] hover:text-[#6B2B12] cursor-pointer"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                {password.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((bar) => (
                        <span
                          key={bar}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            strength.score >= bar
                              ? strength.score <= 2
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                              : 'bg-[#EADAC0]'
                          }`}
                        />
                      ))}
                      <span className="text-[10px] font-bold text-[#6B4A35] w-11 text-right">
                        {strength.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
                      <span className={strength.hasMinLen ? 'text-emerald-700 font-semibold' : 'text-neutral-500'}>
                        {strength.hasMinLen ? '✓' : '○'} 8+ chars
                      </span>
                      <span className={strength.hasUpper ? 'text-emerald-700 font-semibold' : 'text-neutral-500'}>
                        {strength.hasUpper ? '✓' : '○'} Uppercase
                      </span>
                      <span className={strength.hasLower ? 'text-emerald-700 font-semibold' : 'text-neutral-500'}>
                        {strength.hasLower ? '✓' : '○'} Lowercase
                      </span>
                      <span className={strength.hasNumber ? 'text-emerald-700 font-semibold' : 'text-neutral-500'}>
                        {strength.hasNumber ? '✓' : '○'} Number
                      </span>
                      <span className={strength.hasSpecial ? 'text-emerald-700 font-semibold' : 'text-neutral-500'}>
                        {strength.hasSpecial ? '✓' : '○'} Special
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="customer-signup-confirm"
                  className="block text-xs font-bold text-[#4A2512] mb-1"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="customer-signup-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl border border-[#DFC48C] bg-white px-3.5 py-2.5 pr-14 text-sm text-[#29252A] placeholder:text-neutral-400 focus:border-[#85420E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#85420E] hover:text-[#6B2B12] cursor-pointer"
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {confirmPassword.length > 0 && confirmPassword !== password && (
                  <p className="mt-1 text-[11px] font-medium text-red-600">
                    Passwords do not match.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="customer-signup-submit"
                className="w-full py-3 rounded-xl bg-[#6B2B12] hover:bg-[#54200C] disabled:opacity-60 text-[#FFFDF7] font-bold text-sm tracking-wide shadow-md transition-colors cursor-pointer"
              >
                {submitting ? 'Creating Account...' : 'CREATE ACCOUNT'}
              </button>

              <p className="text-center text-xs text-[#6B4A35] pt-0.5">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-bold text-[#6B2B12] underline underline-offset-2 hover:text-[#85420E] cursor-pointer"
                >
                  Login
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
