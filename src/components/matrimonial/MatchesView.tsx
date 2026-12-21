import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { MatchCard } from './MatchCard';

export const MatchesView: React.FC = () => {
  const { profiles, setCurrentTab } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReligion, setSelectedReligion] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [selectedAgeRange, setSelectedAgeRange] = useState('All');
  const [selectedDiet, setSelectedDiet] = useState('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const filtered = useMemo(() => {
    return profiles.filter(p => {
      if (selectedReligion !== 'All' && p.religion !== selectedReligion) return false;
      if (selectedLocation !== 'All' && !p.location.toLowerCase().includes(selectedLocation.toLowerCase())) return false;
      if (selectedDiet !== 'All' && p.diet !== selectedDiet) return false;
      if (verifiedOnly && p.verifiedStatus !== 'demo_verified') return false;

      // Age range filter
      if (selectedAgeRange === '24-28' && (p.age < 24 || p.age > 28)) return false;
      if (selectedAgeRange === '29-33' && (p.age < 29 || p.age > 33)) return false;
      if (selectedAgeRange === '34+' && p.age < 34) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesOcc = p.occupation.toLowerCase().includes(q);
        const matchesLoc = p.location.toLowerCase().includes(q);
        const matchesEdu = p.education.toLowerCase().includes(q);
        const matchesComp = p.company.toLowerCase().includes(q);
        if (!matchesName && !matchesOcc && !matchesLoc && !matchesEdu && !matchesComp) return false;
      }
      return true;
    });
  }, [profiles, selectedReligion, selectedLocation, selectedAgeRange, selectedDiet, verifiedOnly, searchQuery]);

  const hasActiveFilters = 
    searchQuery.trim() !== '' ||
    selectedReligion !== 'All' ||
    selectedLocation !== 'All' ||
    selectedAgeRange !== 'All' ||
    selectedDiet !== 'All' ||
    verifiedOnly;

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedReligion('All');
    setSelectedLocation('All');
    setSelectedAgeRange('All');
    setSelectedDiet('All');
    setVerifiedOnly(false);
  };

  return (
    <div className="w-full bg-[#FAF9F8] py-8 lg:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#BB0647] mb-1">
              <span>Matrimonial Directory</span>
              <span aria-hidden="true">·</span>
              <span>Dedicated Match Search</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-neutral-900">
              Discover Verified Adult Matches
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-xl mt-1 leading-relaxed">
              Explore prospective life partners filtered by profession, education, location, cultural affinity, and lifestyle preferences.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setCurrentTab('shortlist');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-semibold text-neutral-700 hover:text-[#BB0647] hover:underline cursor-pointer"
            >
              View Shortlist ({profiles.filter(p => p.isShortlisted).length})
            </button>
            <span className="text-neutral-300">·</span>
            <button
              onClick={() => {
                setCurrentTab('requests');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xs font-semibold text-neutral-700 hover:text-[#BB0647] hover:underline cursor-pointer"
            >
              Requests ({profiles.filter(p => p.connectionStatus === 'request_received').length})
            </button>
          </div>
        </div>

        {/* Search & Comprehensive Filters Bar */}
        <div className="bg-white rounded-xl border border-neutral-200/80 p-5 space-y-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            
            {/* Search Input */}
            <div className="sm:col-span-2 relative">
              <input
                type="text"
                placeholder="Search by name, role, university, city..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-neutral-200 focus:outline-hidden focus:border-[#BB0647]"
              />
              <svg className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Location Select */}
            <div>
              <select
                value={selectedLocation}
                onChange={e => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:outline-hidden"
                aria-label="Filter by Location"
              >
                <option value="All">All Cities</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Delhi">Delhi NCR</option>
                <option value="Chennai">Chennai</option>
                <option value="Hyderabad">Hyderabad</option>
              </select>
            </div>

            {/* Religion Select */}
            <div>
              <select
                value={selectedReligion}
                onChange={e => setSelectedReligion(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:outline-hidden"
                aria-label="Filter by Religion"
              >
                <option value="All">All Religions</option>
                <option value="Hindu">Hindu</option>
                <option value="Sikh">Sikh</option>
                <option value="Jain">Jain</option>
              </select>
            </div>

            {/* Age Bracket Select */}
            <div>
              <select
                value={selectedAgeRange}
                onChange={e => setSelectedAgeRange(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-200 bg-neutral-50 focus:outline-hidden"
                aria-label="Filter by Age"
              >
                <option value="All">All Ages</option>
                <option value="24-28">24 to 28 Years</option>
                <option value="29-33">29 to 33 Years</option>
                <option value="34+">34+ Years</option>
              </select>
            </div>

          </div>

          {/* Sub-Filters: Verified Checkbox, Diet, Count & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-neutral-100 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer text-neutral-700">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={e => setVerifiedOnly(e.target.checked)}
                  className="text-[#BB0647] rounded cursor-pointer"
                />
                <span className="font-medium">Verified Profiles Only</span>
              </label>

              <div className="flex items-center gap-2 text-neutral-600">
                <span>Diet:</span>
                <select
                  value={selectedDiet}
                  onChange={e => setSelectedDiet(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded border border-neutral-200 bg-white"
                  aria-label="Filter by Diet"
                >
                  <option value="All">Any Diet</option>
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Eggetarian">Eggetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="text-[#BB0647] hover:underline font-medium cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>

            <div className="text-neutral-500 font-medium">
              Showing <strong>{filtered.length}</strong> of {profiles.length} available profiles
            </div>
          </div>
        </div>

        {/* Results Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(profile => (
              <MatchCard key={profile.id} profile={profile} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-neutral-200 p-12 text-center max-w-md mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-[#BB0647] flex items-center justify-center mx-auto">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            </div>
            <h3 className="font-serif text-lg font-medium text-neutral-900">No profiles match criteria</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">
              Try broadening your search filters, adjusting religion or location constraints, or clearing current keywords.
            </p>
            <button
              onClick={handleResetFilters}
              className="px-5 py-2.5 rounded-lg bg-[#E90058] hover:bg-[#BB0647] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
