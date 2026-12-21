import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';

export const AstrologerLoginView: React.FC = () => {
  const { astrologerLogin, navigateAstrologer, exitAstrologerPortal } = useApp();

  const [email, setEmail] = useState('acharya.vidyadhar@astro.example');
  const [password, setPassword] = useState('jyotish123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please provide your registered practitioner email address.');
      return;
    }

    if (!password) {
      setError('Please enter your portal password.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      const res = astrologerLogin(trimmedEmail, password);
      if (!res.success) {
        setError(res.error || 'Invalid credentials. Please verify your practitioner email.');
      }
    }, 400);
  };

  const handleQuickFillApproved = () => {
    setEmail('acharya.vidyadhar@astro.example');
    setPassword('jyotish123');
    setError(null);
  };

  const handleQuickFillPending = () => {
    setEmail('dr.kavita@astro.example');
    setPassword('jyotish123');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-between selection:bg-[#FFF6DF] selection:text-[#85420E]">
      
      {/* Top Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-[#FFE5A3] bg-[#FFFDF9]">
        <div className="flex items-center gap-3">
          <img
            src={ASSETS.astrologyLogo}
            onError={(e) => {
              (e.target as HTMLImageElement).src = ASSETS.astrologyLogoRemote;
            }}
            alt="Astrology Logo"
            className="h-10 w-auto object-contain"
          />
          <div className="border-l border-amber-300 pl-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#85420E] block leading-none">
              Astrologer Portal
            </span>
            <span className="text-[10px] text-neutral-500 font-medium">Practitioner Access</span>
          </div>
        </div>

        <button
          onClick={exitAstrologerPortal}
          className="text-xs font-medium text-neutral-600 hover:text-neutral-900 flex items-center gap-1 cursor-pointer"
        >
          <span>← Back to Customer Website</span>
        </button>
      </header>

      {/* Main Login Card */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-md bg-white rounded-2xl border border-amber-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#FFF6DF] border border-[#FFC43D] text-[#85420E] flex items-center justify-center text-xl shadow-2xs">
              🪐
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
              Astrologer Sign In
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              Access your consultation requests, active client sessions, and practitioner schedule.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <span className="shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Practitioner Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="acharya@astro.example"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] focus:ring-1 focus:ring-[#85420E] text-xs bg-white text-neutral-900 outline-hidden transition-all"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-neutral-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-[#85420E] hover:underline cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] focus:ring-1 focus:ring-[#85420E] text-xs bg-white text-neutral-900 outline-hidden transition-all"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-xs flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#29252A] border-t-transparent rounded-full animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <span>Sign In to Practitioner Portal →</span>
              )}
            </button>
          </form>

          {/* Clear Demo Credentials Quick Select */}
          <div className="pt-4 border-t border-neutral-100 space-y-2">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block text-center">
              Demo Access Shortcuts (For Evaluation)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleQuickFillApproved}
                className="p-2.5 rounded-lg border border-amber-300 bg-[#FFF6DF]/50 hover:bg-[#FFF6DF] text-left transition-colors cursor-pointer text-xs group"
              >
                <span className="font-semibold text-[#85420E] block group-hover:underline">
                  ✓ Approved Acharya
                </span>
                <span className="text-[10px] text-neutral-500 block truncate">
                  acharya.vidyadhar@astro.example
                </span>
              </button>

              <button
                type="button"
                onClick={handleQuickFillPending}
                className="p-2.5 rounded-lg border border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-left transition-colors cursor-pointer text-xs group"
              >
                <span className="font-semibold text-neutral-800 block group-hover:underline">
                  ⏳ Pending Applicant
                </span>
                <span className="text-[10px] text-neutral-500 block truncate">
                  dr.kavita@astro.example
                </span>
              </button>
            </div>
            <p className="text-[10px] text-neutral-500 text-center italic">
              Notice: Any password is accepted for evaluation. Approved accounts unlock full portal; pending applicant tests restricted view.
            </p>
          </div>

          {/* Onboarding CTA Link */}
          <div className="text-center pt-2">
            <p className="text-xs text-neutral-600">
              Not yet registered as an astrologer?{' '}
              <button
                type="button"
                onClick={() => navigateAstrologer('/astrologer/apply')}
                className="font-semibold text-[#85420E] hover:underline cursor-pointer"
              >
                Join as an Astrologer →
              </button>
            </p>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-neutral-400 border-t border-neutral-200/60 bg-[#FFFDF9]">
        <span>Astrologer Practitioner Portal · Confidential & Secure</span>
      </footer>

    </div>
  );
};
