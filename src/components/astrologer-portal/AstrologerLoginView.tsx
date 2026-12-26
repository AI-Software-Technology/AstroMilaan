import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';
import { useAstrologerLive } from './AstrologerLiveContext';

type Mode = 'login' | 'forgot' | 'reset' | 'change_password';

export const AstrologerLoginView: React.FC = () => {
  const { navigateAstrologer, exitAstrologerPortal } = useApp();
  const { account, mustChangePassword, setAuthenticatedAccount, logout } = useAstrologerLive();

  const [mode, setMode] = useState<Mode>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') ? 'reset' : 'login';
  });

  // Login form
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Forgot password
  const [forgotIdentifier, setForgotIdentifier] = useState('');

  // Reset password
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') || '';
  });

  // Change / Reset new password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (account && mustChangePassword) {
      setMode('change_password');
    }
  }, [account, mustChangePassword]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    if (!loginId.trim() || !password) {
      setFormError('Please enter your Astrologer Login ID (or registered email) and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.login({
        loginId: loginId.trim(),
        password,
        rememberMe,
      });
      setAuthenticatedAccount(res.astrologer);
      if (res.mustChangePassword) {
        setCurrentPassword(password);
        setPassword('');
        setMode('change_password');
        setSuccessMsg('For security, please set a new password before entering the Astrologer Portal.');
      } else {
        setPassword('');
        navigateAstrologer('/astrologer/dashboard');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setFormError('Please complete all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('New password and confirmation do not match.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setAuthenticatedAccount(res.astrologer);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      navigateAstrologer('/astrologer/dashboard');
    } catch (err: any) {
      setFormError(err?.message || 'Unable to update password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    if (!forgotIdentifier.trim()) {
      setFormError('Please enter your registered email address or Astrologer Login ID.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.forgotPassword(forgotIdentifier.trim());
      setSuccessMsg(res.message);
    } catch (err: any) {
      setFormError(err?.message || 'Unable to process password reset request.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMsg(null);
    if (!resetToken.trim() || !newPassword || !confirmPassword) {
      setFormError('Reset token and new password fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await astrologerPortalApi.resetPassword({
        token: resetToken.trim(),
        newPassword,
        confirmPassword,
      });
      setSuccessMsg(res.message);
      setNewPassword('');
      setConfirmPassword('');
      setResetToken('');
      setMode('login');
      if (window.location.search.includes('resetToken=')) {
        window.history.replaceState({}, '', '/astrologer/login');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Unable to reset password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF3E3] text-[#29252A] flex flex-col justify-between selection:bg-[#FFF6DF] selection:text-[#85420E]">
      {/* Header */}
      <header className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between border-b border-[#E8D0A3] bg-[#FFFDF9]">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={ASSETS.astrologyLogo}
            onError={(e) => {
              (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
            }}
            alt="AstroMilaan Logo"
            className="h-9 w-auto object-contain shrink-0"
          />
          <div className="border-l border-[#E6CFA0] pl-3 hidden sm:block">
            <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
              Astrologer Portal
            </span>
            <span className="text-[11px] text-[#7A5B47]">Practitioner Sign-In</span>
          </div>
        </div>

        <button
          type="button"
          onClick={exitAstrologerPortal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6CFA0] bg-white hover:bg-[#FFF6DF] text-xs font-semibold text-[#5C3008] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Astrology Website</span>
        </button>
      </header>

      {/* Main Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] shadow-sm p-6 sm:p-8 space-y-5">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFF6DF] border border-[#D99B26] text-[#85420E] flex items-center justify-center">
                {mode === 'change_password' || mode === 'reset' ? (
                  <KeyRound className="w-5 h-5" aria-hidden="true" />
                ) : mode === 'forgot' ? (
                  <Mail className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Lock className="w-5 h-5" aria-hidden="true" />
                )}
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#5C3008] tracking-tight">
                {mode === 'change_password'
                  ? 'Set New Password'
                  : mode === 'forgot'
                    ? 'Forgot Password'
                    : mode === 'reset'
                      ? 'Reset Password'
                      : 'Astrologer Login'}
              </h1>
              <p className="text-xs text-[#6B4A35] leading-relaxed">
                {mode === 'change_password'
                  ? `Signed in as ${account?.loginId || ''}. Create a strong personal password to unlock your portal.`
                  : mode === 'forgot'
                    ? 'Enter your registered email address or Astrologer Login ID to receive a reset link.'
                    : mode === 'reset'
                      ? 'Choose a strong new password for your Astrologer Portal account.'
                      : 'Sign in with your approved Astrologer Login ID (ASTRO-XXXXXX) or registered email.'}
              </p>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="astro-login-id" className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    Astrologer Login ID / Registered Email
                  </label>
                  <input
                    id="astro-login-id"
                    type="text"
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="ASTRO-000001 or your@email.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="astro-login-password" className="text-xs font-semibold text-[#3D2E1E]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setSuccessMsg(null);
                        setMode('forgot');
                      }}
                      className="text-[11px] font-semibold text-[#85420E] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="astro-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs text-[#29252A] focus:outline-none focus:border-[#85420E] focus:ring-2 focus:ring-[#FFC43D]/50"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A5B47] hover:text-[#5C3008] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#5C3008] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#D99B26] text-[#85420E] focus:ring-[#D99B26]"
                  />
                  <span>Keep me signed in for 7 days</span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs transition-colors cursor-pointer disabled:opacity-60 shadow-2xs flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-[#29252A] border-t-transparent rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Login</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>
            )}

            {mode === 'change_password' && (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    Current / Temporary Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? 'Updating Password...' : 'Save Password & Enter Portal'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    setMode('login');
                  }}
                  className="w-full py-2 text-xs font-semibold text-[#7A5B47] hover:text-[#5C3008] cursor-pointer"
                >
                  Sign Out
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    Registered Email or Astrologer Login ID
                  </label>
                  <input
                    type="text"
                    value={forgotIdentifier}
                    onChange={(e) => setForgotIdentifier(e.target.value)}
                    placeholder="ASTRO-000001 or your@email.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? 'Requesting Reset...' : 'Send Reset Link'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setSuccessMsg(null);
                    setMode('login');
                  }}
                  className="w-full py-2 text-xs font-semibold text-[#85420E] hover:underline cursor-pointer"
                >
                  ← Back to Login
                </button>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    Reset Token
                  </label>
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs font-mono focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3D2E1E] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white text-xs focus:outline-none focus:border-[#85420E]"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold text-xs cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            )}

            <div className="pt-4 border-t border-[#EFE1C6] text-center space-y-2">
              <p className="text-[11px] text-[#7A5B47]">New practitioner applying to join AstroMilaan?</p>
              <button
                type="button"
                onClick={() => navigateAstrologer('/astrologer/apply')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6CFA0] bg-white hover:bg-[#FFF6DF] text-xs font-bold text-[#5C3008] cursor-pointer transition-colors"
              >
                Join as an Astrologer →
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-[#7A5B47] border-t border-[#E8D0A3] bg-[#FFFDF9]">
        <span>AstroMilaan Astrologer Portal · Protected Practitioner Workspace</span>
      </footer>
    </div>
  );
};
