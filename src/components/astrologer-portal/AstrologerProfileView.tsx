import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';
import { ImageWithFallback } from '../common/ImageWithFallback';

const AVAILABLE_SPECIALTIES = [
  'Vedic Kundli',
  'KP Astrology',
  'Prashna Jyotish',
  'Career Transit',
  'Relationship Harmony',
  'Muhurata Selection',
  'Planetary Remedies',
  'Gemstone Selection',
  'Vastu Shastra',
  'Numerology',
  'Palmistry'
];

const AVAILABLE_LANGUAGES = [
  'English',
  'Hindi',
  'Sanskrit',
  'Tamil',
  'Telugu',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Punjabi'
];

export const AstrologerProfileView: React.FC = () => {
  const { currentAstrologer, updateAstrologerProfile, showToast } = useApp();

  const [name, setName] = useState(currentAstrologer.name);
  const [title, setTitle] = useState(currentAstrologer.title);
  const [bio, setBio] = useState(currentAstrologer.bio);
  const [experienceYears, setExperienceYears] = useState(currentAstrologer.experienceYears);
  const [chatRate, setChatRate] = useState(currentAstrologer.chatRatePerMinute);
  const [videoRate, setVideoRate] = useState(currentAstrologer.videoRatePerMinute);
  const [photoUrl, setPhotoUrl] = useState(currentAstrologer.photoUrl);
  const [expertise, setExpertise] = useState<string[]>(currentAstrologer.expertise || ['Vedic Kundli']);
  const [languages, setLanguages] = useState<string[]>(currentAstrologer.languages || ['English', 'Hindi']);
  const [specialtyTag, setSpecialtyTag] = useState(currentAstrologer.specialtyTag || 'Vedic Master');

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const toggleSpecialty = (item: string) => {
    setExpertise(prev =>
      prev.includes(item) ? prev.filter(t => t !== item) : [...prev, item]
    );
  };

  const toggleLanguage = (lang: string) => {
    setLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Name cannot be blank.');
      return;
    }
    if (!title.trim()) {
      setError('Professional title cannot be blank.');
      return;
    }
    if (!bio.trim() || bio.trim().length < 20) {
      setError('Please provide a substantive biography (at least 20 characters).');
      return;
    }
    if (expertise.length === 0) {
      setError('Select at least one astrological area of expertise.');
      return;
    }
    if (languages.length === 0) {
      setError('Select at least one consultation language.');
      return;
    }
    if (chatRate < 10 || videoRate < 10) {
      setError('Consultation rates must be at least ₹10/min.');
      return;
    }

    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      updateAstrologerProfile({
        name: name.trim(),
        title: title.trim(),
        bio: bio.trim(),
        experienceYears: Number(experienceYears),
        chatRatePerMinute: Number(chatRate),
        videoRatePerMinute: Number(videoRate),
        photoUrl: photoUrl.trim() || ASSETS.astrologerPortraitVedic,
        expertise,
        languages,
        specialtyTag: specialtyTag.trim()
      });
      showToast('Profile updated! Changes are now live on the customer platform.', 'success');
    }, 350);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            My Practitioner Profile
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Edit your public astrological persona, consultation rates, languages, and specialties shown to customer seekers.
          </p>
        </div>

        <span className="text-[11px] px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 self-start sm:self-auto font-medium">
          ✓ Syncs with Customer Astrologer Directory
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Profile Form */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 sm:p-8 space-y-6">
          
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5 text-xs">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Practitioner Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Professional Title / Honorific *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Experience (Years) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={experienceYears}
                  onChange={e => setExperienceYears(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Badge / Specialty Tag
                </label>
                <input
                  type="text"
                  value={specialtyTag}
                  onChange={e => setSpecialtyTag(e.target.value)}
                  placeholder="e.g. Vedic Master"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Chat Rate (₹ / minute) *
                </label>
                <input
                  type="number"
                  min="15"
                  max="300"
                  value={chatRate}
                  onChange={e => setChatRate(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Video Call Rate (₹ / minute) *
                </label>
                <input
                  type="number"
                  min="20"
                  max="400"
                  value={videoRate}
                  onChange={e => setVideoRate(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                  required
                />
              </div>
            </div>

            {/* Profile Photo Presets & Input */}
            <div>
              <label className="block font-medium text-neutral-700 mb-1.5">
                Profile Photo Image URL
              </label>
              <div className="flex items-center gap-3 mb-2">
                <ImageWithFallback
                  src={photoUrl || ASSETS.astrologerPortraitVedic}
                  alt={`Avatar preview for ${name}`}
                  fallbackTitle={name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-amber-300 shrink-0"
                />
                <input
                  type="text"
                  value={photoUrl}
                  onChange={e => setPhotoUrl(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 text-xs outline-hidden focus:border-[#85420E]"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-neutral-400">Quick Presets:</span>
                <button
                  type="button"
                  onClick={() => setPhotoUrl(ASSETS.astrologerPortraitVedic)}
                  className="text-[11px] text-[#85420E] hover:underline cursor-pointer"
                >
                  Portrait 1 (Vedic Scholar)
                </button>
                <span className="text-neutral-300">·</span>
                <button
                  type="button"
                  onClick={() => setPhotoUrl(ASSETS.astrologerPortraitFemale)}
                  className="text-[11px] text-[#85420E] hover:underline cursor-pointer"
                >
                  Portrait 2 (Researcher)
                </button>
              </div>
            </div>

            {/* Biography */}
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Practitioner Biography & Lineage *
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={e => setBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
                required
              />
            </div>

            {/* Specialties */}
            <div>
              <label className="block font-medium text-neutral-700 mb-1.5">
                Areas of Expertise (Select all that apply) *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_SPECIALTIES.map(item => {
                  const isSelected = expertise.includes(item);
                  return (
                    <button
                      type="button"
                      key={item}
                      onClick={() => toggleSpecialty(item)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-[#FFC43D] text-[#29252A] border-amber-400 font-semibold'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}{item}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Languages */}
            <div>
              <label className="block font-medium text-neutral-700 mb-1.5">
                Consultation Languages *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_LANGUAGES.map(lang => {
                  const isSelected = languages.includes(lang);
                  return (
                    <button
                      type="button"
                      key={lang}
                      onClick={() => toggleLanguage(lang)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                        isSelected
                          ? 'bg-[#FFC43D] text-[#29252A] border-amber-400 font-semibold'
                          : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}{lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-100 flex items-center justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-xs flex items-center gap-2"
              >
                {isSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#29252A] border-t-transparent rounded-full animate-spin" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <span>Save Practitioner Profile →</span>
                )}
              </button>
            </div>

          </form>

        </div>

        {/* Right Col: Live Customer Preview Card */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 space-y-4 text-xs">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
              Customer Directory Preview
            </span>

            <div className="text-center space-y-2">
              <ImageWithFallback
                src={photoUrl || ASSETS.astrologerPortraitVedic}
                alt={`Portrait of ${name}`}
                fallbackTitle={name}
                className="w-20 h-20 rounded-full object-cover mx-auto border-2 border-[#FFC43D] shadow-xs"
              />
              <div>
                <h3 className="font-serif text-lg font-medium text-neutral-900">{name}</h3>
                <p className="text-[11px] text-amber-800 font-medium">{title}</p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-neutral-500">Experience:</span>
                <span className="font-medium text-neutral-900">{experienceYears} Years</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Rating:</span>
                <span className="font-semibold text-amber-700">★ {currentAstrologer.rating || 4.98}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Chat Rate:</span>
                <span className="font-semibold text-neutral-900">₹{chatRate}/min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Video Rate:</span>
                <span className="font-semibold text-neutral-900">₹{videoRate}/min</span>
              </div>
            </div>

            <p className="text-[11px] text-neutral-600 line-clamp-3 leading-relaxed italic">
              "{bio}"
            </p>

            <div className="pt-2 border-t border-neutral-100 flex flex-wrap gap-1">
              {expertise.slice(0, 3).map(e => (
                <span key={e} className="px-2 py-0.5 rounded bg-neutral-100 text-neutral-700 text-[10px]">
                  {e}
                </span>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
