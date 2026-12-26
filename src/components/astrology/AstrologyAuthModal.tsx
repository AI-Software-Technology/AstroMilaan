/**
 * ASTRO MILAAN — Dedicated Astrology Customer Login, Signup, OTP & Password Reset Modal
 *
 * Connects strictly to `/api/astrology/auth/*`.
 * - No demo credentials, no fake OTPs, no client-side bypass, no role selector.
 * - Keeps Matrimonial AuthModal and Astrologer Portal Login completely untouched.
 */
import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, X, ShieldCheck, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAstrologyAuth } from '../../context/AstrologyAuthContext';
import {
  AstrologyApiError,
  astrologyCustomerApi,
  type AstrologyDevOtpNotice,
} from '../../services/astrologyCustomerApi';

const DEFAULT_RESEND_COOLDOWN = 60;

export const AstrologyAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalMode,
    pendingVerifyIdentifier,
    pendingVerifyChannel,
    closeAuthModal,
    setAuthModalMode,
    setPendingVerification,
    setAuthenticatedCustomer,
  } = useAstrologyAuth();

  // Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Signup state
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [verificationChannel, setVerificationChannel] = useState<'mobile' | 'email'>('mobile');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // OTP Verification state
  const [verifyIdentifier, setVerifyIdentifier] = useState('');
  const [verifyChannel, setVerifyChannel] = useState<'mobile' | 'email'>('mobile');
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Forgot / Reset Password state
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Shared UI feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [devOtpNotice, setDevOtpNotice] = useState<AstrologyDevOtpNotice | null>(null);

  useEffect(() => {
    if (pendingVerifyIdentifier) {
      setVerifyIdentifier(pendingVerifyIdentifier);
      setVerifyChannel(pendingVerifyChannel);
    }
  }, [pendingVerifyIdentifier, pendingVerifyChannel]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isAuthModalOpen) {
      setDevOtpNotice(null);
      return;
    }
    setErrorMsg(null);
    setSuccessMsg(null);
    if (authModalMode === 'login' || authModalMode === 'signup') {
      setDevOtpNotice(null);
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthModalOpen, authModalMode, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const switchMode = (nextMode: 'login' | 'signup' | 'verify_otp' | 'forgot_password') => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setDevOtpNotice(null);
    if (nextMode === 'forgot_password') {
      setResetStep('request');
      setResetOtp('');
      setResetNewPassword('');
      setResetConfirmPassword('');
    }
    setAuthModalMode(nextMode);
  };

  // Password strength helper
  const passwordHasLength = password.length >= 8;
  const passwordHasUpper = /[A-Z]/.test(password);
  const passwordHasLower = /[a-z]/.test(password);
  const passwordHasDigit = /\d/.test(password);

  // --------------------------------------------------------------------------
  // Handlers
  // --------------------------------------------------------------------------
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const id = loginIdentifier.trim();
    if (!id || !loginPassword) {
      setErrorMsg('Please enter your mobile number or email address and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.login({
        identifier: id,
        password: loginPassword,
      });
      setAuthenticatedCustomer(res.customer);
      setLoginPassword('');
      closeAuthModal();
    } catch (err) {
      if (err instanceof AstrologyApiError) {
        if (err.verificationRequired || err.code === 'ACCOUNT_NOT_VERIFIED') {
          const inferredChannel = id.includes('@') ? 'email' : 'mobile';
          setPendingVerification(id, inferredChannel);
          setVerifyIdentifier(id);
          setVerifyChannel(inferredChannel);
          setErrorMsg(err.message);
          setAuthModalMode('verify_otp');
          return;
        }
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to sign in right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobileNumber.replace(/\D/g, '').slice(-10))) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (country.trim().length < 2 || stateName.trim().length < 2 || city.trim().length < 2) {
      setErrorMsg('Please enter your Country, State, and City.');
      return;
    }
    if (!passwordHasLength || !passwordHasUpper || !passwordHasLower || !passwordHasDigit) {
      setErrorMsg('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.register({
        full_name: fullName.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        country: country.trim(),
        state: stateName.trim(),
        city: city.trim(),
        password,
        confirm_password: confirmPassword,
        verification_channel: verificationChannel,
      });

      const targetId = res.channel === 'email' ? email.trim().toLowerCase() : mobileNumber.trim();
      setPendingVerification(targetId, res.channel);
      setVerifyIdentifier(targetId);
      setVerifyChannel(res.channel);
      setOtpCode('');
      setDevOtpNotice(res.devOtp ?? null);
      setResendCooldown(DEFAULT_RESEND_COOLDOWN);
      setSuccessMsg(res.message);
      setAuthModalMode('verify_otp');
    } catch (err) {
      if (err instanceof AstrologyApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Unable to register right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const id = verifyIdentifier.trim();
    if (!id) {
      setErrorMsg('Please enter your registered mobile number or email address.');
      return;
    }
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.verifyOtp({
        identifier: id,
        otp: otpCode.trim(),
        purpose: 'registration',
      });
      setLoginIdentifier(id);
      setOtpCode('');
      setDevOtpNotice(null);
      setSuccessMsg(res.message || 'Verification complete. Please sign in with your password.');
      setAuthModalMode('login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify OTP right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const id = verifyIdentifier.trim();
    if (!id) {
      setErrorMsg('Please enter your mobile number or email first.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.resendOtp({
        identifier: id,
        purpose: 'registration',
        channel: verifyChannel,
      });
      setDevOtpNotice(res.devOtp ?? null);
      setResendCooldown(res.cooldownSeconds || DEFAULT_RESEND_COOLDOWN);
      setSuccessMsg(res.message);
    } catch (err) {
      if (err instanceof AstrologyApiError && err.retryAfterSeconds) {
        setResendCooldown(err.retryAfterSeconds);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resend OTP right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const id = resetIdentifier.trim();
    if (!id) {
      setErrorMsg('Please enter your registered mobile number or email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.forgotPassword({ identifier: id });
      setDevOtpNotice(res.devOtp ?? null);
      setResendCooldown(res.cooldownSeconds || DEFAULT_RESEND_COOLDOWN);
      setSuccessMsg(res.message);
      setResetStep('confirm');
    } catch (err) {
      if (err instanceof AstrologyApiError && err.retryAfterSeconds) {
        setResendCooldown(err.retryAfterSeconds);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to request password reset right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetHasLength = resetNewPassword.length >= 8;
  const resetHasUpper = /[A-Z]/.test(resetNewPassword);
  const resetHasLower = /[a-z]/.test(resetNewPassword);
  const resetHasDigit = /\d/.test(resetNewPassword);

  const handleResendResetOtp = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const id = resetIdentifier.trim();
    if (!id) {
      setResetStep('request');
      setErrorMsg('Please enter your registered mobile number or email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.forgotPassword({ identifier: id });
      setDevOtpNotice(res.devOtp ?? null);
      setResendCooldown(res.cooldownSeconds || DEFAULT_RESEND_COOLDOWN);
      setSuccessMsg(res.message);
    } catch (err) {
      if (err instanceof AstrologyApiError && err.retryAfterSeconds) {
        setResendCooldown(err.retryAfterSeconds);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to resend reset code right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!/^\d{6}$/.test(resetOtp.trim())) {
      setErrorMsg('Please enter the 6-digit password reset code.');
      return;
    }
    if (!resetHasLength || !resetHasUpper || !resetHasLower || !resetHasDigit) {
      setErrorMsg(
        'New password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMsg('New Password and Confirm Password do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await astrologyCustomerApi.resetPassword({
        identifier: resetIdentifier.trim(),
        otp: resetOtp.trim(),
        new_password: resetNewPassword,
        confirm_password: resetConfirmPassword,
      });
      setLoginIdentifier(resetIdentifier.trim());
      setResetOtp('');
      setResetNewPassword('');
      setResetConfirmPassword('');
      setDevOtpNotice(null);
      setSuccessMsg(res.message);
      setAuthModalMode('login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset password right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1F1209]/70 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="astro-auth-modal-title"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-lg rounded-2xl bg-[#FFFDF9] border border-[#E7D4B5] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Brand Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#EFE3CE] flex items-start justify-between gap-4 bg-[#FAF3E6]/70">
          <div>
            <p className="text-xs font-medium text-[#8B4C1A]">ASTRO MILAAN Astrology Account</p>
            <h2
              id="astro-auth-modal-title"
              className="mt-1 font-serif text-2xl font-bold text-[#2E160A] leading-tight"
            >
              {authModalMode === 'login' && 'Sign in to your account'}
              {authModalMode === 'signup' && 'Create your Astrology account'}
              {authModalMode === 'verify_otp' && 'Verify your account'}
              {authModalMode === 'forgot_password' && 'Reset your password'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close authentication modal"
            className="p-2 rounded-lg text-[#6B4A35] hover:text-[#2E160A] hover:bg-[#EFE3CE]/70 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs (Login / Sign Up) */}
        {(authModalMode === 'login' || authModalMode === 'signup') && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F3E8D5]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  authModalMode === 'login'
                    ? 'bg-white text-[#2E160A] shadow-xs'
                    : 'text-[#6B4A35] hover:text-[#2E160A]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  authModalMode === 'signup'
                    ? 'bg-white text-[#2E160A] shadow-xs'
                    : 'text-[#6B4A35] hover:text-[#2E160A]'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ==================== LOGIN VIEW ==================== */}
          {authModalMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="astro-login-id" className="block text-sm font-medium text-[#3B2111] mb-1.5">
                  Mobile Number or Email
                </label>
                <input
                  id="astro-login-id"
                  type="text"
                  autoComplete="username"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="Enter 10-digit mobile or email address"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520] focus:border-[#C98520]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="astro-login-pwd" className="block text-sm font-medium text-[#3B2111]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot_password')}
                    className="text-xs font-semibold text-[#8B4C1A] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="astro-login-pwd"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520] focus:border-[#C98520]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B4A35] hover:text-[#2E160A] cursor-pointer p-1"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-[#6B2B12] hover:bg-[#53200D] disabled:opacity-60 text-[#FFFDF7] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSubmitting ? 'Signing in...' : 'Login'}</span>
              </button>

              <div className="pt-2 border-t border-[#EFE3CE] flex items-center justify-between text-xs text-[#6B4A35]">
                <span>Need to verify a pending signup?</span>
                <button
                  type="button"
                  onClick={() => switchMode('verify_otp')}
                  className="font-semibold text-[#8B4C1A] hover:underline cursor-pointer"
                >
                  Enter OTP
                </button>
              </div>
            </form>
          )}

          {/* ==================== SIGNUP VIEW ==================== */}
          {authModalMode === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="astro-reg-name" className="block text-xs font-semibold text-[#3B2111] mb-1">
                  Full Name
                </label>
                <input
                  id="astro-reg-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="astro-reg-mobile" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    Mobile Number
                  </label>
                  <input
                    id="astro-reg-mobile"
                    type="tel"
                    autoComplete="tel"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="10-digit Indian mobile"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                  />
                </div>
                <div>
                  <label htmlFor="astro-reg-email" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    Email Address
                  </label>
                  <input
                    id="astro-reg-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="astro-reg-country" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    Country
                  </label>
                  <input
                    id="astro-reg-country"
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="India"
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                  />
                </div>
                <div>
                  <label htmlFor="astro-reg-state" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    State
                  </label>
                  <input
                    id="astro-reg-state"
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                  />
                </div>
                <div>
                  <label htmlFor="astro-reg-city" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    City
                  </label>
                  <input
                    id="astro-reg-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#3B2111] mb-1.5">
                  Send Verification OTP via
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVerificationChannel('mobile')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      verificationChannel === 'mobile'
                        ? 'bg-[#FFF5DC] border-[#C98520] text-[#5C2B0C]'
                        : 'bg-white border-[#DFC9A6] text-[#6B4A35] hover:bg-[#FAF3E6]'
                    }`}
                  >
                    Mobile SMS OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerificationChannel('email')}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      verificationChannel === 'email'
                        ? 'bg-[#FFF5DC] border-[#C98520] text-[#5C2B0C]'
                        : 'bg-white border-[#DFC9A6] text-[#6B4A35] hover:bg-[#FAF3E6]'
                    }`}
                  >
                    Email OTP
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="astro-reg-pwd" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="astro-reg-pwd"
                      type={showSignupPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 8 chars, Aa1"
                      required
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword((p) => !p)}
                      aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B4A35] hover:text-[#2E160A] p-1 cursor-pointer"
                    >
                      {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor="astro-reg-confirm" className="block text-xs font-semibold text-[#3B2111] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="astro-reg-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      required
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((p) => !p)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B4A35] hover:text-[#2E160A] p-1 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B4A35]">
                <span className={passwordHasLength ? 'text-emerald-700 font-medium' : ''}>8+ characters</span>
                <span aria-hidden="true">·</span>
                <span className={passwordHasUpper ? 'text-emerald-700 font-medium' : ''}>Uppercase</span>
                <span aria-hidden="true">·</span>
                <span className={passwordHasLower ? 'text-emerald-700 font-medium' : ''}>Lowercase</span>
                <span aria-hidden="true">·</span>
                <span className={passwordHasDigit ? 'text-emerald-700 font-medium' : ''}>Number</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-[#6B2B12] hover:bg-[#53200D] disabled:opacity-60 text-[#FFFDF7] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSubmitting ? 'Creating account...' : 'Create Account & Send OTP'}</span>
              </button>
            </form>
          )}

          {/* ==================== OTP VERIFICATION VIEW ==================== */}
          {authModalMode === 'verify_otp' && (
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div className="flex items-start gap-2.5 text-sm text-[#4D301E]">
                <ShieldCheck className="w-5 h-5 text-[#8B4C1A] shrink-0 mt-0.5" />
                <p>
                  Enter the 6-digit verification code sent to your registered{' '}
                  {verifyChannel === 'email' ? 'email address' : 'mobile number'}. Verification is
                  required before signing in.
                </p>
              </div>

              {devOtpNotice && devOtpNotice.mode === 'local_development' && (
                <div
                  data-testid="astro-dev-otp-notice"
                  className="p-3.5 rounded-xl bg-[#FFF6DF] border border-[#D99B26] text-[#3B180A] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#85420E]">
                    <span>{devOtpNotice.channelLabel}</span>
                    <span>DEV PREVIEW ONLY</span>
                  </div>
                  <p className="text-xs text-[#5C3A21] leading-relaxed">
                    {devOtpNotice.warning}
                  </p>
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#6B2B12]">Local 6-Digit OTP:</span>
                    <span
                      data-testid="astro-dev-otp-code"
                      className="font-mono text-lg font-bold tracking-[0.3em] tabular-nums text-[#3B180A] bg-white px-3 py-1 rounded-lg border border-[#E8C067]"
                    >
                      {devOtpNotice.code}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="astro-otp-id" className="block text-xs font-semibold text-[#3B2111] mb-1">
                  Mobile Number or Email
                </label>
                <input
                  id="astro-otp-id"
                  type="text"
                  value={verifyIdentifier}
                  onChange={(e) => setVerifyIdentifier(e.target.value)}
                  placeholder="Enter registered mobile or email"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                />
              </div>

              <div>
                <label htmlFor="astro-otp-code" className="block text-xs font-semibold text-[#3B2111] mb-1">
                  6-Digit OTP Code
                </label>
                <input
                  id="astro-otp-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  required
                  className="w-full px-3.5 py-3 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-center text-lg font-mono tracking-[0.4em] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-[#6B2B12] hover:bg-[#53200D] disabled:opacity-60 text-[#FFFDF7] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isSubmitting ? 'Verifying...' : 'Verify Account'}</span>
              </button>

              <div className="pt-2 border-t border-[#EFE3CE] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1 text-[#6B4A35] hover:text-[#2E160A] font-medium cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || resendCooldown > 0}
                  onClick={handleResendOtp}
                  className="font-semibold text-[#8B4C1A] hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer tabular-nums"
                >
                  {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* ==================== FORGOT / RESET PASSWORD VIEW ==================== */}
          {authModalMode === 'forgot_password' && (
            <div className="space-y-4">
              {resetStep === 'request' ? (
                <form onSubmit={handleForgotRequest} className="space-y-4">
                  <p className="text-sm text-[#4D301E]">
                    Enter your registered mobile number or email address to receive a 6-digit password reset code.
                  </p>
                  <div>
                    <label htmlFor="astro-reset-id" className="block text-xs font-semibold text-[#3B2111] mb-1">
                      Mobile Number or Email
                    </label>
                    <input
                      id="astro-reset-id"
                      type="text"
                      value={resetIdentifier}
                      onChange={(e) => setResetIdentifier(e.target.value)}
                      placeholder="10-digit mobile or email address"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-4 rounded-xl bg-[#6B2B12] hover:bg-[#53200D] disabled:opacity-60 text-[#FFFDF7] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Sending code...' : 'Send Reset OTP'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetConfirm} className="space-y-3.5">
                  {devOtpNotice && devOtpNotice.mode === 'local_development' && (
                    <div
                      data-testid="astro-dev-reset-otp-notice"
                      className="p-3.5 rounded-xl bg-[#FFF6DF] border border-[#D99B26] text-[#3B180A] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#85420E]">
                        <span>{devOtpNotice.channelLabel}</span>
                        <span>DEV PREVIEW ONLY</span>
                      </div>
                      <p className="text-xs text-[#5C3A21] leading-relaxed">
                        {devOtpNotice.warning}
                      </p>
                      <div className="pt-1 flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[#6B2B12]">Local Reset OTP:</span>
                        <span className="font-mono text-lg font-bold tracking-[0.3em] tabular-nums text-[#3B180A] bg-white px-3 py-1 rounded-lg border border-[#E8C067]">
                          {devOtpNotice.code}
                        </span>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="astro-reset-otp" className="block text-xs font-semibold text-[#3B2111] mb-1">
                      6-Digit Reset OTP
                    </label>
                    <input
                      id="astro-reset-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter 6-digit code"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-center font-mono tracking-[0.35em] tabular-nums text-base focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                    />
                  </div>

                  <div>
                    <label htmlFor="astro-reset-new-pwd" className="block text-xs font-semibold text-[#3B2111] mb-1">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        id="astro-reset-new-pwd"
                        type={showResetPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="Min 8 chars, uppercase, lowercase, number"
                        required
                        className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword((p) => !p)}
                        aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B4A35] hover:text-[#2E160A] p-1 cursor-pointer"
                      >
                        {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="astro-reset-confirm-pwd" className="block text-xs font-semibold text-[#3B2111] mb-1">
                      Confirm New Password
                    </label>
                    <input
                      id="astro-reset-confirm-pwd"
                      type="password"
                      autoComplete="new-password"
                      value={resetConfirmPassword}
                      onChange={(e) => setResetConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A6] bg-white text-[#2E160A] text-sm focus:outline-none focus:ring-2 focus:ring-[#C98520]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B4A35]">
                    <span className={resetHasLength ? 'text-emerald-700 font-medium' : ''}>8+ characters</span>
                    <span aria-hidden="true">·</span>
                    <span className={resetHasUpper ? 'text-emerald-700 font-medium' : ''}>Uppercase</span>
                    <span aria-hidden="true">·</span>
                    <span className={resetHasLower ? 'text-emerald-700 font-medium' : ''}>Lowercase</span>
                    <span aria-hidden="true">·</span>
                    <span className={resetHasDigit ? 'text-emerald-700 font-medium' : ''}>Number</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 px-4 rounded-xl bg-[#6B2B12] hover:bg-[#53200D] disabled:opacity-60 text-[#FFFDF7] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmitting ? 'Resetting password...' : 'Reset Password'}</span>
                  </button>
                </form>
              )}

              <div className="pt-2 border-t border-[#EFE3CE] flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1 text-[#6B4A35] hover:text-[#2E160A] font-medium cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login</span>
                </button>
                {resetStep === 'confirm' && (
                  <button
                    type="button"
                    disabled={isSubmitting || resendCooldown > 0}
                    onClick={handleResendResetOtp}
                    className="font-semibold text-[#8B4C1A] hover:underline disabled:opacity-50 cursor-pointer tabular-nums"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Reset OTP'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
