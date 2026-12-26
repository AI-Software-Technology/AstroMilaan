import React, { useState } from 'react';
import { KeyRound, LogOut, Settings } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';
import { useAstrologerLive } from './AstrologerLiveContext';

export const AstrologerSettingsView: React.FC = () => {
  const { navigateAstrologer } = useApp();
  const { account, setAuthenticatedAccount, logout } = useAstrologerLive();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (newPassword !== confirmPassword) {
      setMsg({ tone: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setIsSaving(true);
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
      setMsg({ tone: 'ok', text: 'Password updated successfully.' });
    } catch (err: any) {
      setMsg({ tone: 'err', text: err?.message || 'Unable to update password.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5">
        <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
          <Settings className="w-5 h-5 text-[#85420E]" />
          <span>Account / Settings</span>
        </h1>
        <p className="text-xs text-[#6B4A35] mt-1">Manage your practitioner credentials and session security.</p>
      </div>

      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <span className="text-[#7A5B47] block">Astrologer Login ID</span>
          <span className="font-mono font-bold text-[#5C3008]">{account?.loginId}</span>
        </div>
        <div>
          <span className="text-[#7A5B47] block">Registered Email</span>
          <span className="font-semibold text-[#3D2E1E]">{account?.email}</span>
        </div>
        <div>
          <span className="text-[#7A5B47] block">Account Status</span>
          <span className="font-bold text-emerald-700">{account?.accountStatus}</span>
        </div>
        <div>
          <span className="text-[#7A5B47] block">Last Login</span>
          <span className="text-[#3D2E1E]">
            {account?.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString('en-IN') : '—'}
          </span>
        </div>
      </div>

      <form onSubmit={handleChangePassword} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 space-y-4 text-xs">
        <h2 className="font-serif text-lg font-semibold text-[#5C3008] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#85420E]" />
          <span>Change Password</span>
        </h2>

        {msg && (
          <div
            className={`p-3 rounded-xl border ${
              msg.tone === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {msg.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white"
          />
          <input
            type="password"
            required
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold cursor-pointer disabled:opacity-60"
          >
            {isSaving ? 'Updating...' : 'Update Password'}
          </button>

          <button
            type="button"
            onClick={() => {
              void (async () => {
                await logout();
                navigateAstrologer('/astrologer/login');
              })();
            }}
            className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </form>
    </div>
  );
};
