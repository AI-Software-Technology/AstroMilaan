import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

export const EditProfileModal: React.FC = () => {
  const { 
    isEditProfileOpen, 
    setIsEditProfileOpen, 
    user, 
    updateUser 
  } = useApp();

  const [fullName, setFullName] = useState(user.fullName);
  const [city, setCity] = useState(user.city);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [minAge, setMinAge] = useState(user.partnerPreferences.ageRange[0]);
  const [maxAge, setMaxAge] = useState(user.partnerPreferences.ageRange[1]);
  const [preferredDiet, setPreferredDiet] = useState(user.partnerPreferences.diet[0] || 'Vegetarian');
  const [preferredManglik, setPreferredManglik] = useState(user.partnerPreferences.manglik);
  const [activeSection, setActiveSection] = useState<'basics' | 'career' | 'preferences'>('basics');

  if (!isEditProfileOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser({
      fullName,
      city,
      email,
      phone,
      matrimonialProfileCompletedPercent: Math.min(100, user.matrimonialProfileCompletedPercent + 5),
      partnerPreferences: {
        ...user.partnerPreferences,
        ageRange: [minAge, maxAge],
        diet: [preferredDiet],
        manglik: preferredManglik
      }
    });
    setIsEditProfileOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-2xl max-w-2xl w-full border border-neutral-200 shadow-2xl overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#BB0647]">
              Customer Matrimonial Profile
            </span>
            <h3 className="font-serif text-xl font-medium text-neutral-900 mt-0.5">
              Edit Profile & Partner Preferences
            </h3>
          </div>
          <button
            onClick={() => setIsEditProfileOpen(false)}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close edit profile modal"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-6 py-2.5 bg-neutral-100/60 border-b border-neutral-200/80 flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => setActiveSection('basics')}
            className={`px-3 py-1.5 rounded font-medium cursor-pointer transition-colors ${
              activeSection === 'basics' ? 'bg-white shadow-xs text-[#BB0647] font-semibold' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            1. Personal Details
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('career')}
            className={`px-3 py-1.5 rounded font-medium cursor-pointer transition-colors ${
              activeSection === 'career' ? 'bg-white shadow-xs text-[#BB0647] font-semibold' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            2. Career & Lifestyle
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('preferences')}
            className={`px-3 py-1.5 rounded font-medium cursor-pointer transition-colors ${
              activeSection === 'preferences' ? 'bg-white shadow-xs text-[#BB0647] font-semibold' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            3. Partner Preferences
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 sm:p-8 space-y-5">
          {activeSection === 'basics' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Full Legal Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Current City / Location</label>
                  <input
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Verified Mobile</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <span className="text-neutral-500 text-[11px] block">
                  Tip: Complete all fields to enhance recommendation accuracy across matrimonial matches.
                </span>
              </div>
            </div>
          )}

          {activeSection === 'career' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Profession</label>
                  <input
                    type="text"
                    defaultValue="Senior Technology Architect"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Highest Degree</label>
                  <input
                    type="text"
                    defaultValue="Master of Science (Computer Science)"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 mb-1">About Me (Bio)</label>
                <textarea
                  rows={3}
                  defaultValue="Passionate about architecture, weekend road cycling, and mindful living. Value balance, clear communication, and intellectual curiosity."
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                />
              </div>
            </div>
          )}

          {activeSection === 'preferences' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Min Age Preference</label>
                  <input
                    type="number"
                    value={minAge}
                    onChange={e => setMinAge(Number(e.target.value))}
                    min={21}
                    max={65}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Max Age Preference</label>
                  <input
                    type="number"
                    value={maxAge}
                    onChange={e => setMaxAge(Number(e.target.value))}
                    min={21}
                    max={65}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Diet Preference</label>
                  <select
                    value={preferredDiet}
                    onChange={e => setPreferredDiet(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 bg-white focus:outline-hidden"
                  >
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Eggetarian">Eggetarian</option>
                    <option value="Non-Vegetarian">Non-Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Does not matter">Does not matter</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-800 mb-1">Manglik Alignment</label>
                  <select
                    value={preferredManglik}
                    onChange={e => setPreferredManglik(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 bg-white focus:outline-hidden"
                  >
                    <option value="Non-Manglik">Non-Manglik</option>
                    <option value="Manglik">Manglik</option>
                    <option value="Anshik Manglik">Anshik Manglik</option>
                    <option value="Does not matter">Does not matter</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-neutral-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(false)}
              className="px-4 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
            >
              Cancel
            </button>
            <div className="flex items-center gap-2">
              {activeSection !== 'preferences' ? (
                <button
                  type="button"
                  onClick={() => setActiveSection(activeSection === 'basics' ? 'career' : 'preferences')}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 text-xs font-medium cursor-pointer"
                >
                  Next Section
                </button>
              ) : null}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Save Changes (Demo)
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
