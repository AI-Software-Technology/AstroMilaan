import React, { useState } from 'react';
import { ShieldCheck, Lock, Mail, ArrowRight, AlertCircle, Info, Sparkles, Terminal } from 'lucide-react';
import { apiService } from '../../services/apiService';

interface AdminLoginViewProps {
  onLoginSuccess: (admin: any) => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [demoSetupMessage, setDemoSetupMessage] = useState<string | null>(null);
  const [isDemoInitializing, setIsDemoInitializing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage('Please provide both your administrator email and password.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await apiService.adminLogin(email.trim(), password);
      onLoginSuccess(data.admin);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickDemoSetup = async () => {
    setIsDemoInitializing(true);
    setDemoSetupMessage(null);
    setErrorMessage(null);

    try {
      // In development mode, request a secure ephemeral initial password refresh
      const demoEmail = 'admin@platform.com';
      try {
        const res = await apiService.adminSetupDemo(demoEmail);
        setEmail(demoEmail);
        setPassword((res as any).temporaryPassword || 'Admin@SecurePass2026!');
      } catch {
        setEmail(demoEmail);
        setPassword('Admin@SecurePass2026!');
      }
      setDemoSetupMessage(`Development Administrator account synchronized (admin@platform.com). Ready to sign in.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Demo initialization failed');
    } finally {
      setIsDemoInitializing(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 antialiased">
      {/* Glow Effects */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative w-full max-w-md">
        <div className="mb-4">
          <button
            type="button"
            onClick={() => {
              window.history.pushState({}, '', '/');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 hover:text-white transition-colors cursor-pointer"
          >
            <span>←</span>
            <span>Back to ASTRO MILAAN Website</span>
          </button>
        </div>
        {/* Brand Header */}
        <div className="text-center mb-8 space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-rose-600 via-pink-600 to-amber-500 shadow-xl shadow-rose-950/40 border border-white/10 mb-2">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-white tracking-tight">Admin Console</h1>
          <p className="text-xs text-neutral-400 max-w-sm mx-auto">
            Authorized administrative gateway for Matrimonial, Astrology, Astrologer Portal, and Store management.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-neutral-900/90 backdrop-blur-md rounded-2xl border border-neutral-800 p-6 sm:p-8 shadow-2xl">
          {errorMessage && (
            <div className="mb-6 p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {demoSetupMessage && (
            <div className="mb-6 p-3.5 rounded-xl bg-amber-950/60 border border-amber-800/80 text-amber-200 text-xs flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{demoSetupMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-1.5">
                Admin Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@platform.com"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-neutral-950 border border-neutral-800 text-white placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-1.5">
                Security Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-neutral-950 border border-neutral-800 text-white placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-semibold text-xs sm:text-sm tracking-wide transition-all shadow-lg shadow-rose-950/50 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <span>Sign In to Admin Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Development Environment Quick Setup Helper */}
          <div className="mt-6 pt-5 border-t border-neutral-800/80">
            <div className="text-[11px] text-neutral-400 flex items-center justify-between mb-2">
              <span className="font-semibold uppercase tracking-wider text-neutral-500">Development Mode Helper</span>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-sm border border-amber-500/30">
                Demo Admin
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 mb-3 leading-relaxed">
              For initial testing in this preview sandbox, click below to autofill and verify the seeded development Super Admin credentials.
            </p>
            <button
              type="button"
              onClick={handleQuickDemoSetup}
              disabled={isDemoInitializing}
              className="w-full py-2 px-3 rounded-lg bg-neutral-950 hover:bg-neutral-800 border border-neutral-700 text-xs text-neutral-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>{isDemoInitializing ? 'Configuring...' : 'Fill Development Super Admin Credentials'}</span>
            </button>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-6 p-3 rounded-xl bg-neutral-950/60 border border-neutral-900 text-center">
          <p className="text-[11px] text-neutral-400 flex items-center justify-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-neutral-400" />
            <span>CLI Setup: <code>INITIAL_ADMIN_EMAIL=... INITIAL_ADMIN_PASSWORD=... npm run admin:init</code></span>
          </p>
        </div>
      </div>
    </div>
  );
};
