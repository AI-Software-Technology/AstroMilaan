import React, { useState, useEffect, useRef } from 'react';
import {
  User,
  Calendar,
  MapPin,
  Home,
  Camera,
  CheckCircle2,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Star,
  Loader2,
  Save,
  X,
} from 'lucide-react';
import {
  astrologyCustomerApi,
  type AstrologyCustomerProfile,
  type AstrologyProfileCompletion,
  type AstrologySavedAddress,
} from '../../services/astrologyCustomerApi';

interface AstrologyMyProfileSectionProps {
  customer: AstrologyCustomerProfile;
  completion: AstrologyProfileCompletion | null;
  onProfileUpdated: (
    updated: AstrologyCustomerProfile,
    completion?: AstrologyProfileCompletion | null
  ) => void;
}

interface AddressFormState {
  fullName: string;
  mobile: string;
  houseFlatBuilding: string;
  streetArea: string;
  landmark: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  addressType: 'Home' | 'Office' | 'Other';
  isDefault: boolean;
}

const emptyAddressForm = (customer: AstrologyCustomerProfile): AddressFormState => ({
  fullName: customer.full_name || '',
  mobile: (customer.mobile_number || '').replace(/\D/g, '').slice(-10),
  houseFlatBuilding: '',
  streetArea: '',
  landmark: '',
  country: customer.country || 'India',
  state: customer.state || '',
  city: customer.city || '',
  pinCode: '',
  addressType: 'Home',
  isDefault: false,
});

function formatAddressLine(addr: AstrologySavedAddress): string {
  return [
    addr.houseFlatBuilding,
    addr.streetArea,
    addr.landmark ? `Near ${addr.landmark}` : '',
    addr.city,
    addr.state,
    addr.pinCode,
    addr.country,
  ]
    .filter(Boolean)
    .join(', ');
}

export const AstrologyMyProfileSection: React.FC<AstrologyMyProfileSectionProps> = ({
  customer,
  completion,
  onProfileUpdated,
}) => {
  // Profile form state (Personal Info + Birth Details + Current Location)
  const [fullName, setFullName] = useState(customer.full_name || '');
  const [gender, setGender] = useState<string>(customer.gender || '');
  const [dateOfBirth, setDateOfBirth] = useState(customer.date_of_birth || '');
  const [maritalStatus, setMaritalStatus] = useState(customer.marital_status || '');
  const [occupation, setOccupation] = useState(customer.occupation || '');

  const [birthDate, setBirthDate] = useState(customer.birth_date || '');
  const [birthTime, setBirthTime] = useState(customer.birth_time || '');
  const [birthCountry, setBirthCountry] = useState(customer.birth_country || customer.country || 'India');
  const [birthState, setBirthState] = useState(customer.birth_state || '');
  const [birthCity, setBirthCity] = useState(customer.birth_city || '');
  const [birthPlace, setBirthPlace] = useState(customer.birth_place || '');

  const [country, setCountry] = useState(customer.country || 'India');
  const [stateVal, setStateVal] = useState(customer.state || '');
  const [city, setCity] = useState(customer.city || '');
  const [completeAddress, setCompleteAddress] = useState(customer.complete_address || '');
  const [postalCode, setPostalCode] = useState(customer.postal_code || '');

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Photo upload state (preview before saving — no localStorage/sessionStorage usage)
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [pendingPhotoPreview, setPendingPhotoPreview] = useState<{
    dataUrl: string;
    fileName: string;
    fileSize: number;
  } | null>(null);
  const [photoNotice, setPhotoNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Saved Addresses state (lives inside My Profile)
  const [addresses, setAddresses] = useState<AstrologySavedAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressSuccess, setAddressSuccess] = useState<string | null>(null);

  const [isAddressFormOpen, setIsAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState<AddressFormState>(() => emptyAddressForm(customer));
  const [savingAddress, setSavingAddress] = useState(false);

  const [pendingDeleteAddress, setPendingDeleteAddress] = useState<AstrologySavedAddress | null>(null);
  const [deletingAddress, setDeletingAddress] = useState(false);

  // Sync form fields when customer prop updates
  useEffect(() => {
    setFullName(customer.full_name || '');
    setGender(customer.gender || '');
    setDateOfBirth(customer.date_of_birth || '');
    setMaritalStatus(customer.marital_status || '');
    setOccupation(customer.occupation || '');

    setBirthDate(customer.birth_date || '');
    setBirthTime(customer.birth_time || '');
    setBirthCountry(customer.birth_country || customer.country || 'India');
    setBirthState(customer.birth_state || '');
    setBirthCity(customer.birth_city || '');
    setBirthPlace(customer.birth_place || '');

    setCountry(customer.country || 'India');
    setStateVal(customer.state || '');
    setCity(customer.city || '');
    setCompleteAddress(customer.complete_address || '');
    setPostalCode(customer.postal_code || '');
  }, [customer]);

  // Load saved addresses from dedicated Astrology Customer API
  useEffect(() => {
    let active = true;
    setLoadingAddresses(true);
    setAddressError(null);
    astrologyCustomerApi
      .getAddresses()
      .then((res) => {
        if (!active) return;
        setAddresses(res.addresses || []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setAddressError(err instanceof Error ? err.message : 'Unable to load saved addresses.');
      })
      .finally(() => {
        if (active) setLoadingAddresses(false);
      });
    return () => {
      active = false;
    };
  }, [customer.customer_id]);

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setPhotoNotice(null);
    setProfileNotice(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoNotice({ type: 'error', text: 'Please select a JPG, PNG, or WebP image.' });
      return;
    }
    if (file.size === 0) {
      setPhotoNotice({ type: 'error', text: 'The selected image file is empty.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setPhotoNotice({ type: 'error', text: 'Profile photo must be 2 MB or smaller.' });
      return;
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read the selected image.'));
        reader.readAsDataURL(file);
      });

      setPendingPhotoPreview({
        dataUrl,
        fileName: file.name,
        fileSize: file.size,
      });
    } catch (err: unknown) {
      setPhotoNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not preview the selected image.',
      });
    }
  };

  const handleSaveSelectedPhoto = async () => {
    if (!pendingPhotoPreview || uploadingPhoto) return;
    setUploadingPhoto(true);
    setPhotoNotice(null);
    try {
      const res = await astrologyCustomerApi.uploadProfilePhoto(pendingPhotoPreview.dataUrl);
      onProfileUpdated(res.customer, res.profileCompletion);
      setPendingPhotoPreview(null);
      setPhotoNotice({ type: 'success', text: 'Profile photo updated and saved successfully.' });
    } catch (err: unknown) {
      setPhotoNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload profile photo.',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCancelPhotoPreview = () => {
    if (uploadingPhoto) return;
    setPendingPhotoPreview(null);
    setPhotoNotice(null);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);

    if (fullName.trim().length < 2) {
      setProfileNotice({ type: 'error', text: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!country.trim() || !stateVal.trim() || !city.trim()) {
      setProfileNotice({ type: 'error', text: 'Country, State, and City are required.' });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await astrologyCustomerApi.updateProfile({
        full_name: fullName.trim(),
        gender: gender ? (gender as 'Male' | 'Female' | 'Other') : null,
        date_of_birth: dateOfBirth.trim() || null,
        marital_status: maritalStatus.trim() || null,
        occupation: occupation.trim() || null,
        birth_date: birthDate.trim() || null,
        birth_time: birthTime.trim() || null,
        birth_country: birthCountry.trim() || null,
        birth_state: birthState.trim() || null,
        birth_city: birthCity.trim() || null,
        birth_place: birthPlace.trim() || null,
        country: country.trim(),
        state: stateVal.trim(),
        city: city.trim(),
        complete_address: completeAddress.trim() || null,
        postal_code: postalCode.trim() || null,
      });
      onProfileUpdated(res.customer, res.profileCompletion);
      setProfileNotice({ type: 'success', text: 'Your profile details have been saved.' });
    } catch (err: unknown) {
      setProfileNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const openNewAddressForm = () => {
    setAddressError(null);
    setAddressSuccess(null);
    setEditingAddressId(null);
    setAddressForm({
      ...emptyAddressForm(customer),
      isDefault: addresses.length === 0,
    });
    setIsAddressFormOpen(true);
  };

  const openEditAddressForm = (addr: AstrologySavedAddress) => {
    setAddressError(null);
    setAddressSuccess(null);
    setEditingAddressId(addr.id);
    setAddressForm({
      fullName: addr.fullName,
      mobile: addr.mobile,
      houseFlatBuilding: addr.houseFlatBuilding,
      streetArea: addr.streetArea,
      landmark: addr.landmark || '',
      country: addr.country,
      state: addr.state,
      city: addr.city,
      pinCode: addr.pinCode,
      addressType: addr.addressType,
      isDefault: addr.isDefault,
    });
    setIsAddressFormOpen(true);
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError(null);
    setAddressSuccess(null);

    if (addressForm.fullName.trim().length < 2) {
      setAddressError('Recipient full name is required.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(addressForm.mobile.replace(/\D/g, '').slice(-10))) {
      setAddressError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (
      !addressForm.houseFlatBuilding.trim() ||
      !addressForm.streetArea.trim() ||
      !addressForm.city.trim() ||
      !addressForm.state.trim() ||
      !addressForm.pinCode.trim()
    ) {
      setAddressError('Please fill in all required address fields.');
      return;
    }

    setSavingAddress(true);
    try {
      const payload = {
        fullName: addressForm.fullName.trim(),
        mobile: addressForm.mobile.replace(/\D/g, '').slice(-10),
        houseFlatBuilding: addressForm.houseFlatBuilding.trim(),
        streetArea: addressForm.streetArea.trim(),
        landmark: addressForm.landmark.trim() || undefined,
        country: addressForm.country.trim() || 'India',
        state: addressForm.state.trim(),
        city: addressForm.city.trim(),
        pinCode: addressForm.pinCode.trim(),
        addressType: addressForm.addressType,
        isDefault: addressForm.isDefault,
      };

      if (editingAddressId) {
        const res = await astrologyCustomerApi.updateAddress(editingAddressId, payload);
        setAddresses(res.addresses || []);
        setAddressSuccess('Saved address updated.');
      } else {
        const res = await astrologyCustomerApi.addAddress(payload);
        setAddresses(res.addresses || []);
        setAddressSuccess('New delivery address saved.');
      }

      setIsAddressFormOpen(false);
      setEditingAddressId(null);
    } catch (err: unknown) {
      setAddressError(err instanceof Error ? err.message : 'Unable to save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    setAddressError(null);
    setAddressSuccess(null);
    try {
      const res = await astrologyCustomerApi.setDefaultAddress(addressId);
      setAddresses(res.addresses || []);
      setAddressSuccess('Default delivery address updated.');
    } catch (err: unknown) {
      setAddressError(err instanceof Error ? err.message : 'Unable to update default address.');
    }
  };

  const handleConfirmDeleteAddress = async () => {
    if (!pendingDeleteAddress) return;
    setDeletingAddress(true);
    setAddressError(null);
    setAddressSuccess(null);
    try {
      const res = await astrologyCustomerApi.deleteAddress(pendingDeleteAddress.id);
      setAddresses(res.addresses || []);
      setPendingDeleteAddress(null);
      setAddressSuccess('Address removed.');
    } catch (err: unknown) {
      setAddressError(err instanceof Error ? err.message : 'Unable to delete address.');
    } finally {
      setDeletingAddress(false);
    }
  };

  const completionPercent = completion?.percent ?? customer.profile_completion_percent ?? 0;

  return (
    <div className="space-y-8" data-testid="astrology-my-profile-section">
      {/* Profile Completion Progress Banner */}
      <div className="p-5 rounded-xl bg-[#FFFDF8] border border-[#EEDBB8]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#3B180A]">Profile Completeness</h2>
            <p className="text-xs text-[#6B4A35] mt-0.5">
              Complete your birth details and location for accurate Kundli and consultation guidance.
            </p>
          </div>
          <span className="text-sm font-bold text-[#6B2B12] tabular-nums shrink-0">
            {completionPercent}% Complete
          </span>
        </div>
        <div className="mt-3 h-2 w-full rounded-full bg-[#F3E5C8] overflow-hidden">
          <div
            className="h-full bg-[#6B2B12] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, completionPercent))}%` }}
          />
        </div>
        {completion && completion.missingFields.length > 0 && (
          <p className="mt-2.5 text-[11px] text-[#7A5B47]">
            Remaining fields: {completion.missingFields.slice(0, 6).join(', ')}
            {completion.missingFields.length > 6 ? ` +${completion.missingFields.length - 6} more` : ''}
          </p>
        )}
      </div>

      {/* Main Profile Form: Personal Info + Birth Details + Current Location */}
      <form onSubmit={handleSaveProfile} className="space-y-8">
        {profileNotice && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
              profileNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {profileNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span>{profileNotice.text}</span>
          </div>
        )}

        {/* 1. Personal Information */}
        <section className="bg-white rounded-xl border border-[#ECE1CE] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F2E9D9] bg-[#FFFDF9] flex items-center gap-2.5">
            <User className="w-4 h-4 text-[#85420E]" />
            <div>
              <h3 className="font-serif text-base font-bold text-[#3B180A]">Personal Information</h3>
              <p className="text-[11px] text-[#7A5B47]">
                Your identity and verified contact details
              </p>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Photo Row */}
            <div className="space-y-3 pb-5 border-b border-neutral-100">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative w-20 h-20 shrink-0">
                  {pendingPhotoPreview ? (
                    <img
                      src={pendingPhotoPreview.dataUrl}
                      alt="Selected profile photo preview"
                      data-testid="astrology-photo-preview-img"
                      className="w-20 h-20 rounded-full object-cover border-2 border-[#6B2B12] ring-2 ring-[#FFC43D]/70"
                    />
                  ) : customer.profile_photo_url ? (
                    <img
                      src={customer.profile_photo_url}
                      alt={customer.full_name}
                      data-testid="astrology-current-photo-img"
                      className="w-20 h-20 rounded-full object-cover border-2 border-[#E8C067]"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-[#6B2B12] text-[#FFC43D] flex items-center justify-center font-bold text-xl border-2 border-[#E8C067]">
                      {(customer.full_name || 'AM')
                        .trim()
                        .split(/\s+/)
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      data-testid="astrology-photo-file-input"
                      className="hidden"
                      onChange={handlePhotoSelected}
                    />
                    {!pendingPhotoPreview ? (
                      <>
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          data-testid="astrology-select-photo-btn"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8C29D] bg-[#FFFDF8] hover:bg-[#FFF6DF] text-xs font-semibold text-[#3B180A] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#85420E]" />
                          {customer.profile_photo_url ? 'Change Profile Photo' : 'Upload Profile Photo'}
                        </button>
                        <span className="text-[11px] text-neutral-500">JPG, PNG, or WebP up to 2 MB</span>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={handleSaveSelectedPhoto}
                          data-testid="astrology-save-photo-btn"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {uploadingPhoto ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Save className="w-3.5 h-3.5" />
                          )}
                          {uploadingPhoto ? 'Uploading...' : 'Save Photo'}
                        </button>
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8C29D] bg-[#FFFDF8] hover:bg-[#FFF6DF] text-xs font-semibold text-[#3B180A] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#85420E]" />
                          Choose Another
                        </button>
                        <button
                          type="button"
                          disabled={uploadingPhoto}
                          onClick={handleCancelPhotoPreview}
                          data-testid="astrology-cancel-photo-btn"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                  {pendingPhotoPreview && (
                    <p className="text-[11px] text-[#6B2B12] font-medium truncate">
                      Preview ready: {pendingPhotoPreview.fileName} (
                      {(pendingPhotoPreview.fileSize / 1024).toFixed(0)} KB) — click <strong>Save Photo</strong> to update your profile.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#6B4A35]">
                    <span>
                      Email: <strong className="text-[#3B180A]">{customer.email}</strong>{' '}
                      {customer.email_verified ? (
                        <span className="text-emerald-700 font-semibold">(Verified)</span>
                      ) : (
                        <span className="text-neutral-500">(Unverified)</span>
                      )}
                    </span>
                    <span>
                      Mobile: <strong className="text-[#3B180A] tabular-nums">{customer.mobile_number}</strong>{' '}
                      {customer.mobile_verified ? (
                        <span className="text-emerald-700 font-semibold">(Verified)</span>
                      ) : (
                        <span className="text-neutral-500">(Unverified)</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {photoNotice && (
                <div
                  role={photoNotice.type === 'error' ? 'alert' : 'status'}
                  data-testid="astrology-photo-notice"
                  className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                    photoNotice.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {photoNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  )}
                  <span>{photoNotice.text}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                >
                  <option value="">Select gender</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Marital Status</label>
                <select
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                >
                  <option value="">Select status</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#3B180A] mb-1">Occupation</label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="e.g., Software Engineer, Business Owner, Educator"
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Birth Details (Astrology Section inside My Profile) */}
        <section className="bg-white rounded-xl border border-[#ECE1CE] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F2E9D9] bg-[#FFFDF9] flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-[#85420E]" />
            <div>
              <h3 className="font-serif text-base font-bold text-[#3B180A]">Birth Details</h3>
              <p className="text-[11px] text-[#7A5B47]">
                Used by Vedic astrologers for Kundli, Dasha, and Muhurat consultations
              </p>
            </div>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Birth Date</label>
                <input
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Birth Time</label>
                <input
                  type="time"
                  value={birthTime}
                  onChange={(e) => setBirthTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Birth Country</label>
                <input
                  type="text"
                  value={birthCountry}
                  onChange={(e) => setBirthCountry(e.target.value)}
                  placeholder="India"
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Birth State</label>
                <input
                  type="text"
                  value={birthState}
                  onChange={(e) => setBirthState(e.target.value)}
                  placeholder="e.g., Rajasthan"
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Birth City</label>
                <input
                  type="text"
                  value={birthCity}
                  onChange={(e) => setBirthCity(e.target.value)}
                  placeholder="e.g., Jaipur"
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3B180A] mb-1">Birth Place / Hospital</label>
                <input
                  type="text"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  placeholder="e.g., Jaipur, Rajasthan, India"
                  className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
                />
              </div>
            </div>

            {(customer.moon_sign_rashi || customer.nakshatra || customer.ascendant_lagna) && (
              <div className="pt-4 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F0E2C5]">
                  <span className="text-[11px] text-[#7A5B47] block">Moon Sign (Rashi)</span>
                  <span className="font-bold text-[#3B180A]">{customer.moon_sign_rashi || 'Pending'}</span>
                </div>
                <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F0E2C5]">
                  <span className="text-[11px] text-[#7A5B47] block">Nakshatra</span>
                  <span className="font-bold text-[#3B180A]">{customer.nakshatra || 'Pending'}</span>
                </div>
                <div className="p-3 rounded-lg bg-[#FFFDF8] border border-[#F0E2C5]">
                  <span className="text-[11px] text-[#7A5B47] block">Ascendant (Lagna)</span>
                  <span className="font-bold text-[#3B180A]">{customer.ascendant_lagna || 'Pending'}</span>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Current Location (inside My Profile) */}
        <section className="bg-white rounded-xl border border-[#ECE1CE] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F2E9D9] bg-[#FFFDF9] flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#85420E]" />
            <div>
              <h3 className="font-serif text-base font-bold text-[#3B180A]">Current Location</h3>
              <p className="text-[11px] text-[#7A5B47]">
                Your primary city and residential address
              </p>
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">Country *</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">State *</label>
              <input
                type="text"
                required
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-[#3B180A] mb-1">Complete Address</label>
              <input
                type="text"
                value={completeAddress}
                onChange={(e) => setCompleteAddress(e.target.value)}
                placeholder="House / Flat, Street, Locality"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#3B180A] mb-1">PIN / Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="e.g., 302017"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-300 bg-white text-neutral-900 focus:outline-none focus:border-[#85420E]"
              />
            </div>
          </div>

          <div className="px-5 py-4 border-t border-[#F2E9D9] bg-[#FFFDF9] flex items-center justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              data-testid="astrology-save-profile-btn"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </div>
        </section>
      </form>

      {/* 4. Saved Delivery Addresses (Integrated inside My Profile) */}
      <section className="bg-white rounded-xl border border-[#ECE1CE] overflow-hidden" data-testid="astrology-saved-addresses-section">
        <div className="px-5 py-4 border-b border-[#F2E9D9] bg-[#FFFDF9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Home className="w-4 h-4 text-[#85420E]" />
            <div>
              <h3 className="font-serif text-base font-bold text-[#3B180A]">Saved Delivery Addresses</h3>
              <p className="text-[11px] text-[#7A5B47]">
                Used for Astrology Store product checkout and delivery
              </p>
            </div>
          </div>

          {!isAddressFormOpen && (
            <button
              type="button"
              onClick={openNewAddressForm}
              data-testid="astrology-add-address-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FFF6DF] hover:bg-[#FFECBC] border border-[#E8C067] text-xs font-bold text-[#3B180A] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Address
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          {addressError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {addressError}
            </div>
          )}
          {addressSuccess && (
            <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              {addressSuccess}
            </div>
          )}

          {isAddressFormOpen && (
            <form
              onSubmit={handleSaveAddress}
              className="p-4 rounded-xl bg-[#FFFDF8] border border-[#E8D5B0] space-y-4 text-xs"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#F0E2C5]">
                <span className="font-bold text-[#3B180A]">
                  {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddressFormOpen(false);
                    setEditingAddressId(null);
                  }}
                  className="text-neutral-500 hover:text-neutral-800 cursor-pointer p-1"
                  aria-label="Cancel address form"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">Recipient Full Name *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.fullName}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={addressForm.mobile}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                      }))
                    }
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#3B180A] mb-1">House / Flat / Building *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.houseFlatBuilding}
                    onChange={(e) =>
                      setAddressForm((prev) => ({ ...prev, houseFlatBuilding: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#3B180A] mb-1">Street / Area *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.streetArea}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, streetArea: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">Landmark</label>
                  <input
                    type="text"
                    value={addressForm.landmark}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, landmark: e.target.value }))}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, state: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={addressForm.pinCode}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, pinCode: e.target.value.trim() }))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">Country *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.country}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, country: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3B180A] mb-1">Address Label</label>
                  <select
                    value={addressForm.addressType}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        addressType: e.target.value as 'Home' | 'Office' | 'Other',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-900"
                  >
                    <option value="Home">Home</option>
                    <option value="Office">Office</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-[#3B180A] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) => setAddressForm((prev) => ({ ...prev, isDefault: e.target.checked }))}
                  className="accent-[#6B2B12]"
                />
                <span>Set as default delivery address</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddressFormOpen(false);
                    setEditingAddressId(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6B2B12] hover:bg-[#54200C] text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingAddress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          )}

          {loadingAddresses ? (
            <div className="py-6 text-center text-xs text-neutral-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#85420E]" />
              Loading saved addresses...
            </div>
          ) : addresses.length === 0 ? (
            <div className="py-8 px-4 text-center border border-dashed border-[#E5D5B5] rounded-xl bg-[#FFFDF9]">
              <p className="text-sm font-semibold text-[#3B180A]">No saved delivery addresses yet</p>
              <p className="text-xs text-[#7A5B47] mt-1">
                Add your home or office address for faster Astrology Store checkout.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`p-4 rounded-xl border text-xs flex flex-col justify-between gap-3 ${
                    addr.isDefault ? 'border-[#85420E] bg-[#FFFDF7]' : 'border-[#E6DCC8] bg-white'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#3B180A] text-sm">{addr.fullName}</span>
                      <span className="text-[11px] font-semibold text-[#85420E]">
                        {addr.addressType}
                        {addr.isDefault ? ' · Default' : ''}
                      </span>
                    </div>
                    <p className="text-[#5C4130] leading-relaxed">{formatAddressLine(addr)}</p>
                    <p className="text-[11px] text-[#7A5B47] tabular-nums">Mobile: {addr.mobile}</p>
                  </div>

                  <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="inline-flex items-center gap-1 text-[#85420E] hover:underline cursor-pointer"
                      >
                        <Star className="w-3 h-3" /> Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditAddressForm(addr)}
                      className="inline-flex items-center gap-1 text-[#3B180A] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteAddress(addr)}
                      className="inline-flex items-center gap-1 text-red-700 hover:underline cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Delete Confirmation Modal (No window.confirm) */}
      {pendingDeleteAddress && (
        <div
          className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !deletingAddress && setPendingDeleteAddress(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-2xl max-w-sm w-full p-6 border border-[#E8D5B0] shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h4 className="font-serif text-lg font-bold text-[#3B180A]">Delete Saved Address?</h4>
            <p className="text-xs text-[#6B4A35] leading-relaxed">
              Are you sure you want to remove <strong>{pendingDeleteAddress.fullName}</strong>’s{' '}
              {pendingDeleteAddress.addressType} address ({pendingDeleteAddress.city})?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingAddress}
                onClick={() => setPendingDeleteAddress(null)}
                className="px-4 py-2 rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAddress}
                onClick={handleConfirmDeleteAddress}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {deletingAddress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete Address
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
