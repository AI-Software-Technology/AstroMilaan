import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ASSETS } from '../../data/mockData';

const EXPERTISE_OPTIONS = [
  'Vedic Kundli',
  'KP Astrology',
  'Prashna (Horary)',
  'Career Transit',
  'Relationship Harmony',
  'Muhurata Timings',
  'Planetary Remedies',
  'Gemology Guidance',
  'Vastu Shastra',
  'Numerology',
  'Palmistry'
];

const LANGUAGE_OPTIONS = [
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

export const AstrologerApplyView: React.FC = () => {
  const { astrologerSignupApply, navigateAstrologer, exitAstrologerPortal } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [experienceYears, setExperienceYears] = useState(8);
  const [expertise, setExpertise] = useState<string[]>(['Vedic Kundli', 'Career Transit']);
  const [languages, setLanguages] = useState<string[]>(['English', 'Hindi']);
  const [chatRatePerMinute, setChatRatePerMinute] = useState(35);
  const [videoRatePerMinute, setVideoRatePerMinute] = useState(50);
  const [bio, setBio] = useState('');
  const [idProofType, setIdProofType] = useState('Aadhaar / National ID');
  const [qualificationProof, setQualificationProof] = useState('Jyotish Acharya / Certified Astrological Diploma');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleExpertise = (tag: string) => {
    setExpertise(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const toggleLanguage = (lang: string) => {
    setLanguages(prev =>
      prev.includes(lang) ? prev.filter(l => l !== lang) : [...prev, lang]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your full practitioner name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid practitioner email address.');
      return;
    }
    if (!phone.trim()) {
      setError('Please provide your mobile contact number.');
      return;
    }
    if (expertise.length === 0) {
      setError('Please select at least one astrological area of expertise.');
      return;
    }
    if (languages.length === 0) {
      setError('Please select at least one consultation language.');
      return;
    }
    if (!bio.trim() || bio.trim().length < 20) {
      setError('Please enter a practitioner summary/bio (at least 20 characters).');
      return;
    }
    if (!termsAccepted) {
      setError('Please accept the ethical guidelines and non-superstitious practitioner code.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      astrologerSignupApply({
        name,
        email,
        phone,
        title: title.trim() || 'Vedic Astrologer & Jyotish Scholar',
        experienceYears: Number(experienceYears),
        expertise,
        languages,
        chatRatePerMinute: Number(chatRatePerMinute),
        videoRatePerMinute: Number(videoRatePerMinute),
        bio,
        idProofType,
        qualificationProof
      });
    }, 500);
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
              Astrologer Onboarding
            </span>
            <span className="text-[10px] text-neutral-500 font-medium">Join Practitioner Network</span>
          </div>
        </div>

        <button
          onClick={exitAstrologerPortal}
          className="text-xs font-medium text-neutral-600 hover:text-neutral-900 flex items-center gap-1 cursor-pointer"
        >
          <span>← Back to Customer Website</span>
        </button>
      </header>

      {/* Main Form Container */}
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="bg-white rounded-2xl border border-amber-200/90 shadow-sm p-6 sm:p-10 space-y-8">
          
          <div className="space-y-2 border-b border-neutral-100 pb-6">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#85420E]">
              Scholar Registration
            </span>
            <h1 className="font-serif text-3xl font-medium text-neutral-900 tracking-tight">
              Join Our Astrological Practitioner Network
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              We partner with certified Vedic scholars, KP specialists, and mindful astrological counselors. Submit your credentials below for credential verification and onboarding.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <span className="shrink-0">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Section 1: Basic Info */}
            <div className="space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800 border-b border-neutral-100 pb-1.5">
                1. Personal & Contact Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Acharya Ramanand Shastri"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Professional Title / Honorific
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Senior Vedic Astrologer & Jyotish Acharya"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Practitioner Email Address *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="ramanand@jyotish.example"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Mobile Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Experience & Specialties */}
            <div className="space-y-4 pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800 border-b border-neutral-100 pb-1.5">
                2. Professional Credentials & Specialties
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Years of Practice *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={experienceYears}
                    onChange={e => setExperienceYears(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Chat Rate (₹ / minute) *
                  </label>
                  <input
                    type="number"
                    min="15"
                    max="200"
                    value={chatRatePerMinute}
                    onChange={e => setChatRatePerMinute(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Video Rate (₹ / minute) *
                  </label>
                  <input
                    type="number"
                    min="25"
                    max="300"
                    value={videoRatePerMinute}
                    onChange={e => setVideoRatePerMinute(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                    required
                  />
                </div>
              </div>

              {/* Specialties checkboxes */}
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Astrological Specialties (Select all that apply) *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EXPERTISE_OPTIONS.map(opt => {
                    const isSelected = expertise.includes(opt);
                    return (
                      <button
                        type="button"
                        key={opt}
                        onClick={() => toggleExpertise(opt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-[#FFC43D] text-[#29252A] border-amber-400 font-semibold'
                            : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}{opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Consultation Languages */}
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1.5">
                  Consultation Languages *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {LANGUAGE_OPTIONS.map(lang => {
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

              {/* Bio */}
              <div>
                <label className="block text-xs font-medium text-neutral-700 mb-1">
                  Practitioner Biography & Approach *
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  placeholder="Describe your lineage, astrological methodology, philosophy on remedies, and what clients can expect during a session..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                  required
                />
              </div>
            </div>

            {/* Section 3: Verification Documents (Simulated Demo) */}
            <div className="space-y-4 pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-800 border-b border-neutral-100 pb-1.5">
                3. Verification & Credential Details (Demo Audit)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Identity Verification Document Type
                  </label>
                  <select
                    value={idProofType}
                    onChange={e => setIdProofType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                  >
                    <option value="Aadhaar / National ID">Aadhaar / National ID Card</option>
                    <option value="Passport">Passport</option>
                    <option value="Voter ID">Voter ID</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Astrological Certification / University Proof
                  </label>
                  <input
                    type="text"
                    value={qualificationProof}
                    onChange={e => setQualificationProof(e.target.value)}
                    placeholder="e.g. BHU Jyotish Acharya or ICAS Certification"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-neutral-300 focus:border-[#85420E] text-xs bg-white text-neutral-900 outline-hidden"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FFF6DF]/70 border border-[#FFC43D]/50 text-xs text-[#85420E]">
                <p>
                  <strong>Verification Notice:</strong> In this demo environment, your submitted application will enter <em>Pending Review</em> status. You can test the administrative approval flow directly on the resulting status screen.
                </p>
              </div>
            </div>

            {/* Ethical Agreement */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-neutral-700">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={e => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-neutral-300 text-[#85420E] focus:ring-[#85420E]"
                />
                <span>
                  I pledge to follow the non-superstitious code of ethics, avoid fear-based predictions, provide honest remedial counsel, and maintain complete client confidentiality.
                </span>
              </label>
            </div>

            {/* Action buttons */}
            <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => navigateAstrologer('/astrologer/login')}
                className="text-xs text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Already registered? <strong>Sign In</strong>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-xs flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#29252A] border-t-transparent rounded-full animate-spin" />
                    <span>Submitting Application...</span>
                  </>
                ) : (
                  <span>Submit Practitioner Application →</span>
                )}
              </button>
            </div>

          </form>

        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-neutral-400 border-t border-neutral-200/60 bg-[#FFFDF9]">
        <span>Astrologer Practitioner Portal · Confidential & Secure</span>
      </footer>

    </div>
  );
};
