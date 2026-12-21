import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const AstrologerSettingsView: React.FC = () => {
  const {
    currentAstrologer,
    updateAstrologerProfile,
    astrologerLogout,
    exitAstrologerPortal,
    showToast
  } = useApp();

  const [bankName, setBankName] = useState(currentAstrologer.bankName || 'HDFC Bank, BKC Branch');
  const [accountNumber, setAccountNumber] = useState(currentAstrologer.accountNumber || '50100489218492');
  const [ifscCode, setIfscCode] = useState(currentAstrologer.ifscCode || 'HDFC0001892');

  const [instantAlerts, setInstantAlerts] = useState(true);
  const [sessionBufferMinutes, setSessionBufferMinutes] = useState(15);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSaveBanking = (e: React.FormEvent) => {
    e.preventDefault();
    updateAstrologerProfile({
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      ifscCode: ifscCode.trim()
    });
    showToast('Bank details updated for simulated NEFT payouts.', 'success');
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Please enter your current password.', 'warning');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'warning');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    showToast('Password updated successfully for practitioner portal.', 'success');
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Account & Security Settings
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Configure your settlement bank account, consultation notification rules, security credentials, and session management.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Banking & Settlement Card */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
            <span className="text-base">🏦</span>
            <h2 className="font-serif text-lg font-medium text-neutral-900">
              Settlement Bank Account
            </h2>
          </div>
          <p className="text-neutral-600 leading-relaxed">
            Consultation earnings are transferred to this bank account via simulated NEFT. Ensure your IFSC and Account Number match your bank passbook.
          </p>

          <form onSubmit={handleSaveBanking} className="space-y-3.5">
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Bank & Branch Name
              </label>
              <input
                type="text"
                value={bankName}
                onChange={e => setBankName(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                required
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Account Number
              </label>
              <input
                type="text"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                required
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                IFSC Code
              </label>
              <input
                type="text"
                value={ifscCode}
                onChange={e => setIfscCode(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                required
              />
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs cursor-pointer shadow-xs transition-colors"
            >
              Save Banking Information →
            </button>
          </form>
        </div>

        {/* Consultation Preferences */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 space-y-4 text-xs">
          <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
            <span className="text-base">⚙️</span>
            <h2 className="font-serif text-lg font-medium text-neutral-900">
              Consultation Preferences
            </h2>
          </div>

          <div className="space-y-4">
            <label className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 border border-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                checked={instantAlerts}
                onChange={e => setInstantAlerts(e.target.checked)}
                className="mt-0.5 rounded border-neutral-300 text-[#85420E] focus:ring-[#85420E]"
              />
              <div className="space-y-0.5">
                <span className="font-semibold text-neutral-900 block">
                  Sound & Instant Browser Alerts
                </span>
                <span className="text-neutral-500 text-[11px] block">
                  Play acoustic chime whenever an incoming client request or instant horary query arrives.
                </span>
              </div>
            </label>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Buffer Time Between Consecutive Appointments
              </label>
              <select
                value={sessionBufferMinutes}
                onChange={e => setSessionBufferMinutes(Number(e.target.value))}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 outline-hidden focus:border-[#85420E]"
              >
                <option value={10}>10 Minutes Preparation Buffer</option>
                <option value={15}>15 Minutes Recommended Buffer</option>
                <option value={30}>30 Minutes Extended Break</option>
              </select>
              <span className="text-[11px] text-neutral-500 block mt-1">
                Allows sufficient time to study the client's natal chart before starting session.
              </span>
            </div>

            {/* Change Password */}
            <div className="pt-3 border-t border-neutral-100 space-y-3">
              <h3 className="font-semibold text-neutral-900 text-xs">
                Update Portal Password
              </h3>

              <form onSubmit={handleUpdatePassword} className="space-y-2.5">
                <input
                  type="password"
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                />
                <input
                  type="password"
                  placeholder="New Password (min 6 characters)"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-neutral-800 font-medium text-xs cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            </div>

          </div>
        </div>

      </div>

      {/* Danger Zone / Session Termination */}
      <div className="bg-white rounded-2xl border border-rose-200 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="space-y-1">
          <h2 className="font-semibold text-rose-900 text-sm">
            Practitioner Session Security
          </h2>
          <p className="text-neutral-600">
            Sign out of the practitioner portal on this browser. Your profile and active consultation schedule will remain preserved.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exitAstrologerPortal}
            className="px-4 py-2 rounded-lg border border-neutral-300 hover:bg-neutral-50 text-neutral-700 font-medium cursor-pointer"
          >
            Customer Website ↗
          </button>
          <button
            onClick={astrologerLogout}
            className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer shadow-xs"
          >
            Sign Out of Portal
          </button>
        </div>
      </div>

    </div>
  );
};
