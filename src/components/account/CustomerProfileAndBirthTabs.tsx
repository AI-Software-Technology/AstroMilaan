import React, { useEffect, useRef, useState } from 'react';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Calendar,
  Clock,
  MapPin,
  Briefcase,
  Heart,
  Camera,
  Edit3,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  Compass,
  Sparkles,
  Search,
  RefreshCw,
} from 'lucide-react';
import {
  apiService,
  type CustomerProfileCompletionInfo,
  type GeocodedCityOption,
  type SafeCustomerProfile,
} from '../../services/apiService';

const MARITAL_STATUS_OPTIONS = [
  'Single',
  'Married',
  'Divorced',
  'Widowed',
  'Separated',
  'Prefer not to say',
];

function formatRegistrationDate(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

interface ProfileTabProps {
  customer: SafeCustomerProfile;
  completion: CustomerProfileCompletionInfo | null;
  onProfileUpdated: (updated: SafeCustomerProfile, completion?: CustomerProfileCompletionInfo) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const CustomerProfileTab: React.FC<ProfileTabProps> = ({
  customer,
  completion,
  onProfileUpdated,
  showToast,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [form, setForm] = useState({
    fullName: customer.fullName || '',
    gender: (customer.gender || '') as '' | 'Male' | 'Female' | 'Other',
    dateOfBirth: customer.dateOfBirth || '',
    timeOfBirth: customer.timeOfBirth || '',
    placeOfBirth: customer.placeOfBirth || '',
    birthCountry: customer.birthCountry || 'India',
    birthState: customer.birthState || customer.state || '',
    birthCity: customer.birthCity || customer.city || '',
    currentLocation: customer.currentLocation || '',
    maritalStatus: customer.maritalStatus || '',
    occupation: customer.occupation || '',
  });

  useEffect(() => {
    setForm({
      fullName: customer.fullName || '',
      gender: (customer.gender || '') as '' | 'Male' | 'Female' | 'Other',
      dateOfBirth: customer.dateOfBirth || '',
      timeOfBirth: customer.timeOfBirth || '',
      placeOfBirth: customer.placeOfBirth || '',
      birthCountry: customer.birthCountry || 'India',
      birthState: customer.birthState || customer.state || '',
      birthCity: customer.birthCity || customer.city || '',
      currentLocation: customer.currentLocation || '',
      maritalStatus: customer.maritalStatus || '',
      occupation: customer.occupation || '',
    });
  }, [customer]);

  const pct = completion ? completion.percent : customer.profileCompletionPercent ?? 0;
  const isComplete = completion ? completion.completed : Boolean(customer.profileCompleted);
  const initials = (customer.fullName || 'AM')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please select a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Profile photo must be 2 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setUploadingPhoto(true);
      try {
        const res = await apiService.uploadCustomerPhoto(dataUrl);
        onProfileUpdated(res.customer, res.profileCompletion);
        showToast('Profile photo saved successfully.', 'success');
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to upload profile photo.');
      } finally {
        setUploadingPhoto(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (form.fullName.trim().length < 2) {
      setErrorMsg('Full Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiService.updateCustomerProfile({
        fullName: form.fullName.trim(),
        gender: form.gender,
        dateOfBirth: form.dateOfBirth.trim(),
        timeOfBirth: form.timeOfBirth.trim(),
        placeOfBirth: form.placeOfBirth.trim(),
        birthCountry: form.birthCountry.trim(),
        birthState: form.birthState.trim(),
        birthCity: form.birthCity.trim(),
        currentLocation: form.currentLocation.trim(),
        maritalStatus: form.maritalStatus,
        occupation: form.occupation.trim(),
      });
      onProfileUpdated(res.customer, res.profileCompletion);
      setIsEditing(false);
      showToast('Customer profile updated successfully.', 'success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="customer-profile-tab">
      {/* Header & Completion Bar */}
      <div className="bg-white rounded-2xl border border-[#F0E2C5] p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              {customer.profilePhotoUrl ? (
                <img
                  src={customer.profilePhotoUrl}
                  alt={customer.fullName}
                  data-testid="profile-photo-img"
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#FFC43D] shadow-sm"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#6B2B12] text-[#FFC43D] border-2 border-[#FFC43D] flex items-center justify-center font-serif text-xl font-bold shadow-sm">
                  {initials}
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoFileChange}
                className="hidden"
                data-testid="profile-photo-input"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                data-testid="profile-photo-upload-btn"
                title="Upload profile photo (JPEG, PNG, or WebP, max 2 MB)"
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#6B2B12] hover:bg-[#54200C] text-white border-2 border-white flex items-center justify-center shadow-xs cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A]">
                  Customer Profile
                </h2>
                <span
                  data-testid="profile-completion-badge"
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    isComplete
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {isComplete ? 'Complete (100%)' : `Incomplete (${pct}%)`}
                </span>
              </div>
              <p className="text-xs text-[#6B4A35] mt-1">
                {uploadingPhoto
                  ? 'Uploading & validating photo...'
                  : 'Keep your personal and astrology biodata updated for accurate consultations.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E8C067] bg-[#FFF8E6] hover:bg-[#FFF0CC] text-[#6B2B12] text-xs font-semibold cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{customer.profilePhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
            </button>
            {!isEditing && (
              <button
                type="button"
                data-testid="edit-profile-btn"
                onClick={() => {
                  setErrorMsg(null);
                  setIsEditing(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer shadow-2xs"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            )}
          </div>
        </div>

        {/* Completion Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#6B4A35]">Profile Completion Progress</span>
            <span className="font-bold text-[#3B180A] tabular-nums">{pct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#F5E7C8] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isComplete ? 'bg-emerald-600' : 'bg-[#D97706]'
              }`}
              style={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
            />
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Account Information (Read-only verified details) */}
      <div className="bg-white rounded-2xl border border-[#F0E2C5] p-6 shadow-2xs space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
          Account Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
            <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#A16207]" /> Full Name
            </div>
            <div className="font-semibold text-[#3B180A] mt-1">{customer.fullName}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
            <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#A16207]" /> Email Address
            </div>
            <div className="font-semibold text-[#3B180A] mt-1 break-all">{customer.email}</div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
            <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#A16207]" /> Mobile Number
            </div>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="font-semibold text-[#3B180A] tabular-nums">+91 {customer.mobile || customer.phone}</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  customer.mobileVerified
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                {customer.mobileVerified ? 'Verified' : 'Unverified'}
              </span>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
            <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A16207]" /> Account Status
            </div>
            <div className={`font-semibold mt-1 ${customer.accountStatus === 'ACTIVE' ? 'text-emerald-700' : 'text-red-700'}`}>
              {customer.accountStatus === 'ACTIVE' ? 'Active' : 'Inactive'}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
            <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#A16207]" /> Registration Date
            </div>
            <div className="font-semibold text-[#3B180A] mt-1 tabular-nums">
              {formatRegistrationDate(customer.createdAt)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
            <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#A16207]" /> Vedic Moon Sign (Rashi)
            </div>
            <div className="font-semibold text-[#3B180A] mt-1">
              {customer.birthCoordinates?.status === 'CALCULATED' && customer.birthCoordinates.moonSignRashi
                ? customer.birthCoordinates.moonSignRashi
                : 'Pending birth details'}
            </div>
          </div>
        </div>
      </div>

      {/* Personal & Astrology Biodata */}
      <div className="bg-white rounded-2xl border border-[#F0E2C5] p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#85420E]">
              Personal & Astrology Biodata
            </h3>
            <p className="text-xs text-[#6B4A35] mt-0.5">
              Saving your birth details here also recalculates your Vedic Moon Sign (Lahiri Ayanamsha).
            </p>
          </div>
          {isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="space-y-4" data-testid="edit-profile-form">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  data-testid="profile-input-fullname"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Gender</label>
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value as any })}
                  data-testid="profile-input-gender"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  data-testid="profile-input-dob"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Time of Birth</label>
                <input
                  type="time"
                  value={form.timeOfBirth}
                  onChange={(e) => setForm({ ...form, timeOfBirth: e.target.value })}
                  data-testid="profile-input-tob"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Place of Birth</label>
                <input
                  type="text"
                  placeholder="e.g., Jaipur, Rajasthan"
                  value={form.placeOfBirth}
                  onChange={(e) => setForm({ ...form, placeOfBirth: e.target.value })}
                  data-testid="profile-input-pob"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Country</label>
                <input
                  type="text"
                  placeholder="India"
                  value={form.birthCountry}
                  onChange={(e) => setForm({ ...form, birthCountry: e.target.value })}
                  data-testid="profile-input-country"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">State</label>
                <input
                  type="text"
                  placeholder="e.g., Rajasthan"
                  value={form.birthState}
                  onChange={(e) => setForm({ ...form, birthState: e.target.value })}
                  data-testid="profile-input-state"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">City</label>
                <input
                  type="text"
                  placeholder="e.g., Jaipur"
                  value={form.birthCity}
                  onChange={(e) => setForm({ ...form, birthCity: e.target.value })}
                  data-testid="profile-input-city"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Current Location</label>
                <input
                  type="text"
                  placeholder="e.g., Pune, Maharashtra"
                  value={form.currentLocation}
                  onChange={(e) => setForm({ ...form, currentLocation: e.target.value })}
                  data-testid="profile-input-current-location"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Marital Status</label>
                <select
                  value={form.maritalStatus}
                  onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
                  data-testid="profile-input-marital"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                >
                  <option value="">Select Marital Status</option>
                  {MARITAL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#3B180A] mb-1">Occupation</label>
                <input
                  type="text"
                  placeholder="e.g., Software Engineer / Business Owner"
                  value={form.occupation}
                  onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                  data-testid="profile-input-occupation"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#F3E8D2]">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                data-testid="save-profile-btn"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving Changes...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {[
              { label: 'Full Name', value: customer.fullName, icon: <User className="w-3.5 h-3.5" /> },
              { label: 'Gender', value: customer.gender, icon: <User className="w-3.5 h-3.5" /> },
              { label: 'Date of Birth', value: customer.dateOfBirth, icon: <Calendar className="w-3.5 h-3.5" /> },
              { label: 'Time of Birth', value: customer.timeOfBirth, icon: <Clock className="w-3.5 h-3.5" /> },
              { label: 'Place of Birth', value: customer.placeOfBirth, icon: <MapPin className="w-3.5 h-3.5" /> },
              { label: 'Country', value: customer.birthCountry, icon: <MapPin className="w-3.5 h-3.5" /> },
              { label: 'State', value: customer.birthState || customer.state, icon: <MapPin className="w-3.5 h-3.5" /> },
              { label: 'City', value: customer.birthCity || customer.city, icon: <MapPin className="w-3.5 h-3.5" /> },
              { label: 'Current Location', value: customer.currentLocation, icon: <MapPin className="w-3.5 h-3.5" /> },
              { label: 'Marital Status', value: customer.maritalStatus, icon: <Heart className="w-3.5 h-3.5" /> },
              { label: 'Occupation', value: customer.occupation, icon: <Briefcase className="w-3.5 h-3.5" /> },
              { label: 'Profile Photo', value: customer.profilePhotoUrl ? 'Uploaded' : null, icon: <Camera className="w-3.5 h-3.5" /> },
            ].map((item) => (
              <div key={item.label} className="p-3.5 rounded-xl bg-[#FFFDF8] border border-[#F3E8D2]">
                <div className="text-[11px] text-[#7A5B47] flex items-center gap-1.5">
                  <span className="text-[#A16207]">{item.icon}</span>
                  {item.label}
                </div>
                <div className={`mt-1 font-semibold ${item.value ? 'text-[#3B180A]' : 'text-neutral-400 italic font-normal'}`}>
                  {item.value || 'Not added yet'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Birth Details & Kundli Tab (Authentic Lahiri Ayanamsha Calculation)
// ============================================================================
interface BirthDetailsTabProps {
  customer: SafeCustomerProfile;
  onProfileUpdated: (updated: SafeCustomerProfile, completion?: CustomerProfileCompletionInfo) => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const CustomerBirthDetailsTab: React.FC<BirthDetailsTabProps> = ({
  customer,
  onProfileUpdated,
  showToast,
}) => {
  const [dateOfBirth, setDateOfBirth] = useState(customer.dateOfBirth || '');
  const [timeOfBirth, setTimeOfBirth] = useState(customer.timeOfBirth || '');
  const [placeOfBirth, setPlaceOfBirth] = useState(customer.placeOfBirth || '');
  const [country, setCountry] = useState(customer.birthCountry || 'India');
  const [state, setState] = useState(customer.birthState || customer.state || '');
  const [city, setCity] = useState(customer.birthCity || customer.city || '');
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number; timezoneId: string } | null>(
    customer.birthCoordinates?.latitude !== null &&
      customer.birthCoordinates?.latitude !== undefined &&
      customer.birthCoordinates?.longitude !== null &&
      customer.birthCoordinates?.longitude !== undefined &&
      customer.birthCoordinates?.timezone
      ? {
          lat: customer.birthCoordinates.latitude,
          lng: customer.birthCoordinates.longitude,
          timezoneId: customer.birthCoordinates.timezone,
        }
      : null
  );

  const [cityQuery, setCityQuery] = useState('');
  const [cityOptions, setCityOptions] = useState<GeocodedCityOption[]>([]);
  const [searchingCities, setSearchingCities] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingReason, setPendingReason] = useState<string | null>(null);

  useEffect(() => {
    setDateOfBirth(customer.dateOfBirth || '');
    setTimeOfBirth(customer.timeOfBirth || '');
    setPlaceOfBirth(customer.placeOfBirth || '');
    setCountry(customer.birthCountry || 'India');
    setState(customer.birthState || customer.state || '');
    setCity(customer.birthCity || customer.city || '');
  }, [customer]);

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setCityOptions([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchingCities(true);
      try {
        const list = await apiService.searchKundliCities(q);
        if (active) setCityOptions(list);
      } catch {
        if (active) setCityOptions([]);
      } finally {
        if (active) setSearchingCities(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [cityQuery]);

  const handleSelectCity = (opt: GeocodedCityOption) => {
    setCity(opt.name);
    setState(opt.state);
    setCountry(opt.country);
    setPlaceOfBirth([opt.name, opt.state, opt.country].filter(Boolean).join(', '));
    setSelectedCoords({ lat: opt.lat, lng: opt.lng, timezoneId: opt.timezoneId });
    setCityQuery('');
    setShowDropdown(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPendingReason(null);

    if (!dateOfBirth || !timeOfBirth) {
      setErrorMsg('Both Date of Birth and exact Time of Birth are required for Vedic Lahiri Moon Sign calculation.');
      return;
    }
    if (!placeOfBirth.trim() && !city.trim()) {
      setErrorMsg('Please enter or select your Place of Birth / City.');
      return;
    }

    setSaving(true);
    try {
      const res = await apiService.saveCustomerBirthDetails({
        dateOfBirth: dateOfBirth.trim(),
        timeOfBirth: timeOfBirth.trim(),
        placeOfBirth: placeOfBirth.trim() || [city, state, country].filter(Boolean).join(', '),
        country: country.trim() || 'India',
        state: state.trim(),
        city: city.trim() || placeOfBirth.split(',')[0].trim(),
        latitude: selectedCoords?.lat ?? null,
        longitude: selectedCoords?.lng ?? null,
        timezone: selectedCoords?.timezoneId ?? null,
      });

      onProfileUpdated(res.customer, res.profileCompletion);
      if (res.birthChart?.status === 'PENDING' && res.birthChart.reason) {
        setPendingReason(res.birthChart.reason);
      }
      showToast(res.message || 'Birth details updated.', res.birthChart?.status === 'CALCULATED' ? 'success' : 'info');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save birth details.');
    } finally {
      setSaving(false);
    }
  };

  const coords = customer.birthCoordinates;
  const isCalculated = coords?.status === 'CALCULATED' && Boolean(coords?.moonSignRashi);

  return (
    <div className="space-y-6" data-testid="customer-birth-details-tab">
      {/* BIRTH DETAILS & ASTRONOMICAL CHART COORDINATES */}
      <div className="bg-white rounded-2xl border border-[#F0E2C5] p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#85420E]">
              BIRTH DETAILS & ASTRONOMICAL CHART COORDINATES
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#3B180A] mt-0.5">
              Vedic Kundli & Sidereal Moon Sign
            </h2>
          </div>
          <span
            data-testid="kundli-calculation-status"
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold self-start sm:self-center ${
              isCalculated
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {isCalculated ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
            <span>{isCalculated ? 'Calculated (Lahiri Ayanamsha)' : 'Pending'}</span>
          </span>
        </div>

        {isCalculated ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-gradient-to-br from-[#FFF8E6] to-[#FFF2CC] border border-[#E8C067]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#85420E] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Vedic Moon Sign (Rashi)
                </div>
                <div data-testid="calculated-moon-sign" className="font-serif text-lg font-bold text-[#3B180A] mt-1.5">
                  {coords.moonSignRashi}
                </div>
                {coords.nakshatra && (
                  <div className="text-[11px] text-[#6B4A35] mt-1">
                    Nakshatra: <strong>{coords.nakshatra}</strong>
                    {coords.nakshatraPada ? ` (Pada ${coords.nakshatraPada})` : ''}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#F0E2C5]">
                <div className="text-[11px] text-[#7A5B47]">Latitude & Longitude</div>
                <div data-testid="calculated-coordinates" className="text-sm font-bold text-[#3B180A] tabular-nums mt-1.5">
                  {coords.latitude !== null ? `${coords.latitude.toFixed(4)}°` : '—'},{' '}
                  {coords.longitude !== null ? `${coords.longitude.toFixed(4)}°` : '—'}
                </div>
                <div className="text-[11px] text-[#6B4A35] mt-1">
                  Auto-resolved geocentric coordinates
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#F0E2C5]">
                <div className="text-[11px] text-[#7A5B47]">Historical IANA Timezone</div>
                <div data-testid="calculated-timezone" className="text-sm font-bold text-[#3B180A] mt-1.5">
                  {coords.timezone || '—'}
                </div>
                <div className="text-[11px] text-[#6B4A35] mt-1 tabular-nums">
                  {typeof coords.timezoneOffset === 'number'
                    ? `UTC${coords.timezoneOffset >= 0 ? '+' : ''}${coords.timezoneOffset}`
                    : 'Resolved automatically'}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FFFDF8] border border-[#F0E2C5]">
                <div className="text-[11px] text-[#7A5B47]">Ascendant (Lagna) & Ayanamsha</div>
                <div className="text-sm font-bold text-[#3B180A] mt-1.5">
                  {coords.ascendantLagna || '—'}
                </div>
                <div className="text-[11px] text-[#6B4A35] mt-1 tabular-nums">
                  {coords.ayanamshaSystem || 'Standard Lahiri (Chitra Paksha)'}
                  {typeof coords.ayanamshaValueDeg === 'number' ? ` • ${coords.ayanamshaValueDeg.toFixed(2)}°` : ''}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              {[
                { label: 'Date of Birth', val: customer.dateOfBirth },
                { label: 'Time of Birth', val: customer.timeOfBirth },
                { label: 'Place of Birth', val: customer.placeOfBirth },
                { label: 'City', val: customer.birthCity },
                { label: 'State', val: customer.birthState },
                { label: 'Country', val: customer.birthCountry },
              ].map((cell) => (
                <div key={cell.label} className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#EFE3CE]">
                  <div className="text-[10px] text-[#7A5B47]">{cell.label}</div>
                  <div className="font-semibold text-[#3B180A] mt-0.5 truncate" title={cell.val || ''}>
                    {cell.val || '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#FFF8E6] border border-[#F2D590] text-xs text-[#6B4A35] space-y-1.5">
            <p className="font-bold text-[#3B180A]">Astronomical Chart Calculation Pending</p>
            <p>
              {pendingReason ||
                'Enter your Date of Birth, exact Time of Birth, and Birth Location below. ASTRO MILAAN automatically resolves Latitude, Longitude, and Timezone and calculates your Vedic Moon Sign (Rashi) using Standard Lahiri Ayanamsha (Chitra Paksha).'}
            </p>
          </div>
        )}
      </div>

      {/* Edit & Recalculate Form */}
      <form
        onSubmit={handleSubmit}
        data-testid="birth-details-form"
        className="bg-white rounded-2xl border border-[#F0E2C5] p-6 shadow-2xs space-y-5"
      >
        <div>
          <h3 className="font-serif text-lg font-bold text-[#3B180A]">
            {isCalculated ? 'Edit Birth Details & Recalculate' : 'Enter Birth Details'}
          </h3>
          <p className="text-xs text-[#6B4A35] mt-0.5">
            Vedic Moon Sign (Rashi) is computed strictly from exact birth date, time, geographic coordinates, and timezone — never from date alone.
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Quick City Search Autocomplete */}
        <div className="relative">
          <label className="block text-xs font-semibold text-[#3B180A] mb-1">
            Search Birth City (Auto-fills City, State, Country, Coordinates & Timezone)
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#85420E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              placeholder="Type a city name (e.g., Jaipur, Varanasi, Mumbai, London, New York)..."
              data-testid="birth-city-search-input"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#E5D3B3] bg-[#FFFDF9] text-xs focus:outline-none focus:border-[#85420E]"
            />
          </div>

          {showDropdown && cityQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-1 rounded-xl bg-white border border-[#E8C067] shadow-lg z-30 max-h-56 overflow-y-auto">
              {searchingCities ? (
                <div className="p-3 text-xs text-[#7A5B47]">Searching supported locations...</div>
              ) : cityOptions.length === 0 ? (
                <div className="p-3 text-xs text-[#7A5B47]">
                  No quick match found — enter City, State, and Country manually below.
                </div>
              ) : (
                cityOptions.map((opt) => (
                  <button
                    key={`${opt.name}-${opt.state}-${opt.lat}`}
                    type="button"
                    onClick={() => handleSelectCity(opt)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#FFF8E6] border-b border-neutral-100 last:border-b-0 flex items-center justify-between gap-2 text-xs cursor-pointer"
                  >
                    <div>
                      <div className="font-semibold text-[#3B180A]">
                        {opt.name}, {opt.state}
                      </div>
                      <div className="text-[11px] text-[#7A5B47]">{opt.country}</div>
                    </div>
                    <span className="text-[10px] font-mono text-[#85420E] shrink-0">
                      {opt.lat.toFixed(2)}°, {opt.lng.toFixed(2)}° • {opt.timezoneId}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[#3B180A] mb-1">Date of Birth *</label>
            <input
              type="date"
              required
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              data-testid="birth-input-dob"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#3B180A] mb-1">Exact Time of Birth *</label>
            <input
              type="time"
              required
              value={timeOfBirth}
              onChange={(e) => setTimeOfBirth(e.target.value)}
              data-testid="birth-input-tob"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#3B180A] mb-1">Place of Birth *</label>
            <input
              type="text"
              required
              placeholder="e.g., Varanasi, Uttar Pradesh"
              value={placeOfBirth}
              onChange={(e) => {
                setPlaceOfBirth(e.target.value);
                setSelectedCoords(null);
              }}
              data-testid="birth-input-place"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#3B180A] mb-1">City *</label>
            <input
              type="text"
              required
              placeholder="e.g., Varanasi"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setSelectedCoords(null);
              }}
              data-testid="birth-input-city"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#3B180A] mb-1">State *</label>
            <input
              type="text"
              required
              placeholder="e.g., Uttar Pradesh"
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setSelectedCoords(null);
              }}
              data-testid="birth-input-state"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#3B180A] mb-1">Country *</label>
            <input
              type="text"
              required
              placeholder="India"
              value={country}
              onChange={(e) => {
                setCountry(e.target.value);
                setSelectedCoords(null);
              }}
              data-testid="birth-input-country"
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5D3B3] bg-[#FFFDF9] focus:outline-none focus:border-[#85420E]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F3E8D2]">
          <p className="text-[11px] text-[#7A5B47]">
            Ayanamsha: <strong>Standard Lahiri (Chitra Paksha)</strong> • Ephemeris: VSOP87 / ELP-2000
          </p>
          <button
            type="submit"
            disabled={saving}
            data-testid="save-birth-details-btn"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold cursor-pointer disabled:opacity-60 shadow-2xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} />
            <span>{saving ? 'Calculating Chart...' : 'Save & Recalculate Moon Sign'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
