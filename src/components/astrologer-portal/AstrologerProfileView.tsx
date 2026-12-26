import React, { useState } from 'react';
import { UserRound } from 'lucide-react';
import { astrologerPortalApi } from '../../services/astrologerPortalApi';
import { useAstrologerLive } from './AstrologerLiveContext';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { ASSETS } from '../../data/mockData';

export const AstrologerProfileView: React.FC = () => {
  const { account, setAuthenticatedAccount } = useAstrologerLive();
  const profile = account?.profile;

  const [bio, setBio] = useState(profile?.bio || '');
  const [specialtiesText, setSpecialtiesText] = useState((profile?.specialties || []).join(', '));
  const [languagesText, setLanguagesText] = useState((profile?.languages || []).join(', '));
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);
    try {
      const specialties = specialtiesText.split(',').map((s) => s.trim()).filter(Boolean);
      const languages = languagesText.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await astrologerPortalApi.updateProfile({ bio, specialties, languages });
      setAuthenticatedAccount(res.astrologer);
      setMessage({ tone: 'ok', text: 'Your public profile changes have been saved.' });
    } catch (err: any) {
      setMessage({ tone: 'err', text: err?.message || 'Unable to save profile.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 flex items-center gap-4">
        <ImageWithFallback
          src={profile?.photoUrl || ASSETS.astrologerPortraitVedic}
          alt={profile?.name || 'Astrologer'}
          fallbackTitle={profile?.name || 'Astrologer'}
          className="w-16 h-16 rounded-2xl object-cover border border-[#D99B26] shrink-0"
        />
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#5C3008] flex items-center gap-2">
            <UserRound className="w-5 h-5 text-[#85420E]" />
            <span>My Profile</span>
          </h1>
          <p className="text-xs text-[#6B4A35]">
            {account?.loginId} · {profile?.title} · {profile?.experienceYears || 0} yrs experience
          </p>
        </div>
      </div>

      {message && (
        <div
          className={`p-3 rounded-xl border text-xs ${
            message.tone === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[#FFFDF9] rounded-2xl border border-[#E8D0A3] p-5 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#FAF3E3]/70 border border-[#EFE1C6]">
          <div>
            <span className="text-[#7A5B47] block">Chat Rate (Admin-managed)</span>
            <span className="font-bold text-[#5C3008]">₹{profile?.chatRatePerMinute || 0}/min</span>
          </div>
          <div>
            <span className="text-[#7A5B47] block">Audio Rate (Admin-managed)</span>
            <span className="font-bold text-[#5C3008]">₹{profile?.audioRatePerMinute || 0}/min</span>
          </div>
          <div>
            <span className="text-[#7A5B47] block">Video Rate (Admin-managed)</span>
            <span className="font-bold text-[#5C3008]">₹{profile?.videoRatePerMinute || 0}/min</span>
          </div>
        </div>

        <div>
          <label className="block font-semibold text-[#3D2E1E] mb-1">Specialties (comma separated)</label>
          <input
            type="text"
            value={specialtiesText}
            onChange={(e) => setSpecialtiesText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#3D2E1E] mb-1">Consultation Languages (comma separated)</label>
          <input
            type="text"
            value={languagesText}
            onChange={(e) => setLanguagesText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#3D2E1E] mb-1">Public Biography</label>
          <textarea
            rows={4}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC48F] bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl bg-[#FFC43D] hover:bg-[#F5B82E] text-[#29252A] font-bold cursor-pointer disabled:opacity-60"
        >
          {isSaving ? 'Saving...' : 'Save Public Profile'}
        </button>
      </form>
    </div>
  );
};
