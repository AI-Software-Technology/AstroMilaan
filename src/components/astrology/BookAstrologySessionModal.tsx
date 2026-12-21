import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Video,
  Calendar,
  Clock,
  Check,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  BadgeCheck,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

const AVAILABLE_TIME_SLOTS = [
  '10:00 AM - 10:30 AM',
  '11:30 AM - 12:00 PM',
  '02:00 PM - 02:30 PM',
  '04:30 PM - 05:00 PM',
  '06:00 PM - 06:30 PM',
] as const;

const DURATION_OPTIONS = [15, 30, 60] as const;

export const BookAstrologySessionModal: React.FC = () => {
  const {
    bookSessionModal,
    closeBookSessionModal,
    confirmSessionBooking,
    user,
    setCurrentTab,
  } = useApp();

  const [step, setStep] = useState<'options' | 'details' | 'review'>('options');
  const [selectedType, setSelectedType] = useState<'chat' | 'video'>('video');
  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [selectedDate, setSelectedDate] = useState<string>('2026-10-24');
  const [selectedSlot, setSelectedSlot] = useState<string>('11:30 AM - 12:00 PM');

  useEffect(() => {
    if (bookSessionModal.isOpen) {
      setStep('options');
      setDetailsError(null);
      if (bookSessionModal.defaultType) {
        setSelectedType(bookSessionModal.defaultType);
      }
    }
  }, [bookSessionModal.isOpen, bookSessionModal.defaultType, bookSessionModal.astrologer?.id]);

  // Close modal on Escape key
  useEffect(() => {
    if (!bookSessionModal.isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeBookSessionModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bookSessionModal.isOpen, closeBookSessionModal]);

  // Birth Details state
  const [clientName, setClientName] = useState(user.fullName || 'Arjun Mehra');
  const [dob, setDob] = useState(user.birthDetails?.dob || '1995-08-24');
  const [tob, setTob] = useState(user.birthDetails?.time || '06:45 AM');
  const [pob, setPob] = useState(user.birthDetails?.place || 'Mumbai, Maharashtra, India');
  const [topic, setTopic] = useState(
    'Career transitions, partnership timing, and general transit clarity'
  );
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!bookSessionModal.isOpen || !bookSessionModal.astrologer) return null;

  const a = bookSessionModal.astrologer;

  // Calculate simulated fee based on duration and per-minute rate
  const ratePerMinute = selectedType === 'video' ? a.videoRatePerMinute : a.chatRatePerMinute;
  const rawFee = ratePerMinute * selectedDuration;
  // Apply a discount for longer packages
  const calculatedFee =
    selectedDuration === 60
      ? Math.round(rawFee * 0.85)
      : selectedDuration === 30
        ? Math.round(rawFee * 0.9)
        : rawFee;
  const packageSavings = Math.max(0, rawFee - calculatedFee);

  const stepIndex = step === 'options' ? 0 : step === 'details' ? 1 : 2;

  const stepsMeta = [
    { key: 'options' as const, num: 1, label: 'Format & Slot' },
    { key: 'details' as const, num: 2, label: 'Birth Details' },
    { key: 'review' as const, num: 3, label: 'Review & Confirm' },
  ];

  const handleProceedToReview = () => {
    setDetailsError(null);
    if (!clientName.trim()) {
      setDetailsError('Please enter the client full name.');
      return;
    }
    if (!dob) {
      setDetailsError('Please enter your date of birth.');
      return;
    }
    if (!pob.trim()) {
      setDetailsError('Please enter the city and country of birth.');
      return;
    }
    setStep('review');
  };

  const handleConfirm = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      confirmSessionBooking({
        astrologerId: a.id,
        type: selectedType,
        date: selectedDate,
        timeSlot: selectedSlot,
        durationMinutes: selectedDuration,
        fee: calculatedFee,
        birthDetails: {
          name: clientName.trim(),
          dob,
          time: tob.trim() || 'Exact time not known (Prashna)',
          place: pob.trim(),
          topic: topic.trim() || 'General astrological guidance',
        },
      });
      setCurrentTab('my_consultations');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2A1409]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-session-modal-title"
      onClick={closeBookSessionModal}
    >
      <div
        className="bg-[#FFFDF7] rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col border border-[#E6D3B1] shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 bg-[#FFF6DF] border-b border-[#E6D3B1] px-5 sm:px-7 pt-5 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 border-[#FFC43D]/70 bg-[#FFFDF7] shadow-xs">
                <ImageWithFallback
                  src={a.photoUrl}
                  alt={a.name}
                  fallbackTitle={a.name}
                  fallbackCategory="Astrologer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wide text-[#85420E]">
                  Scheduled Consultation Booking
                </p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <h2
                    id="book-session-modal-title"
                    className="font-serif text-lg sm:text-xl font-bold text-[#6B2B12] truncate"
                  >
                    Book Session with {a.name}
                  </h2>
                  {a.verificationBadge && (
                    <BadgeCheck className="w-4 h-4 text-[#6B2B12] shrink-0" aria-label={a.verificationBadge} />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B4A35] mt-0.5">
                  <span className="truncate">{a.title}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{a.experienceYears} Yrs Exp</span>
                  {typeof a.rating === 'number' && a.rating > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#6B2B12] tabular-nums">
                        <Star className="w-3 h-3 fill-[#FFC43D] text-[#D99B16]" />
                        {a.rating.toFixed(1)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={closeBookSessionModal}
              aria-label="Close booking dialog"
              className="shrink-0 w-9 h-9 rounded-lg bg-[#FFFDF7] border border-[#E6D3B1] flex items-center justify-center text-[#6B4A35] hover:text-[#6B2B12] hover:border-[#6B2B12]/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Step Progress Rail */}
          <nav aria-label="Booking progress" className="mt-4 pt-3.5 border-t border-[#E6D3B1]/80">
            <ol className="grid grid-cols-3 gap-2">
              {stepsMeta.map((item, idx) => {
                const isActive = idx === stepIndex;
                const isCompleted = idx < stepIndex;
                const canJumpBack = isCompleted;
                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      disabled={!canJumpBack}
                      onClick={() => canJumpBack && setStep(item.key)}
                      className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-colors ${
                        isActive
                          ? 'bg-[#6B2B12] text-[#FFFDF7] shadow-xs'
                          : isCompleted
                            ? 'bg-[#FFFDF7] text-[#6B2B12] border border-[#E6D3B1] hover:bg-[#FFFDF7]/80 cursor-pointer'
                            : 'bg-[#FFFDF7]/60 text-[#8A6D57] border border-transparent cursor-default'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          isActive
                            ? 'bg-[#FFC43D] text-[#3B180A]'
                            : isCompleted
                              ? 'bg-[#FFF6DF] text-[#6B2B12] border border-[#FFC43D]'
                              : 'bg-[#F3E6CC] text-[#8A6D57]'
                        }`}
                      >
                        {isCompleted ? <Check className="w-3 h-3 stroke-[2.5]" /> : item.num}
                      </span>
                      <span className="text-xs font-semibold truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 sm:py-6 space-y-6">
          {/* STEP 1: OPTIONS & DURATION */}
          {step === 'options' && (
            <div className="space-y-6">
              {/* Consultation Type */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label className="text-xs font-bold text-[#6B2B12] tracking-wide">
                    Select Consultation Type
                  </label>
                  <span className="text-[11px] text-[#7A5B47]">Choose your preferred format</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedType('chat')}
                    className={`relative p-4 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                      selectedType === 'chat'
                        ? 'border-[#6B2B12] bg-[#FFF6DF] ring-2 ring-[#FFC43D]/60 shadow-xs'
                        : 'border-[#E6D3B1] bg-[#FFFDF7] hover:border-[#C9A66B]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                            selectedType === 'chat'
                              ? 'bg-[#6B2B12] text-[#FFC43D]'
                              : 'bg-[#FFF6DF] text-[#6B2B12] border border-[#E6D3B1]'
                          }`}
                        >
                          <MessageSquare className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-semibold text-sm text-[#3B180A] block">
                            Private Text Chat
                          </span>
                          <span className="text-xs text-[#6B4A35] tabular-nums">
                            ₹{a.chatRatePerMinute}/min demo rate
                          </span>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 mt-0.5 ${
                          selectedType === 'chat'
                            ? 'bg-[#6B2B12] border-[#6B2B12] text-[#FFC43D]'
                            : 'border-[#D5B98A] bg-white'
                        }`}
                      >
                        {selectedType === 'chat' && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedType('video')}
                    className={`relative p-4 rounded-xl border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                      selectedType === 'video'
                        ? 'border-[#6B2B12] bg-[#FFF6DF] ring-2 ring-[#FFC43D]/60 shadow-xs'
                        : 'border-[#E6D3B1] bg-[#FFFDF7] hover:border-[#C9A66B]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                            selectedType === 'video'
                              ? 'bg-[#6B2B12] text-[#FFC43D]'
                              : 'bg-[#FFF6DF] text-[#6B2B12] border border-[#E6D3B1]'
                          }`}
                        >
                          <Video className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-semibold text-sm text-[#3B180A] block">
                            1-on-1 HD Video Call
                          </span>
                          <span className="text-xs text-[#6B4A35] tabular-nums">
                            ₹{a.videoRatePerMinute}/min demo rate
                          </span>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 mt-0.5 ${
                          selectedType === 'video'
                            ? 'bg-[#6B2B12] border-[#6B2B12] text-[#FFC43D]'
                            : 'border-[#D5B98A] bg-white'
                        }`}
                      >
                        {selectedType === 'video' && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Duration Options */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label className="text-xs font-bold text-[#6B2B12] tracking-wide">
                    Choose Session Duration
                  </label>
                  <span className="text-[11px] text-[#7A5B47]">Longer sessions include savings</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {DURATION_OPTIONS.map(mins => {
                    const basePrice = ratePerMinute * mins;
                    const finalPrice =
                      mins === 60
                        ? Math.round(basePrice * 0.85)
                        : mins === 30
                          ? Math.round(basePrice * 0.9)
                          : basePrice;
                    const discountLabel =
                      mins === 60 ? 'Save 15%' : mins === 30 ? 'Save 10%' : 'Standard';
                    const isSelected = selectedDuration === mins;

                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setSelectedDuration(mins)}
                        className={`p-3.5 rounded-xl border text-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                          isSelected
                            ? 'border-[#6B2B12] bg-[#FFF6DF] ring-2 ring-[#FFC43D]/60 shadow-xs'
                            : 'border-[#E6D3B1] bg-[#FFFDF7] hover:border-[#C9A66B]'
                        }`}
                      >
                        <span className="text-sm font-bold text-[#3B180A] block tabular-nums">
                          {mins} Mins
                        </span>
                        <div className="mt-1 flex items-baseline justify-center gap-1.5 tabular-nums">
                          <span className="text-base font-bold text-[#6B2B12]">
                            ₹{finalPrice.toLocaleString()}
                          </span>
                          {finalPrice < basePrice && (
                            <span className="text-[11px] text-[#9A7F6B] line-through">
                              ₹{basePrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <span
                          className={`mt-1 block text-[11px] font-semibold ${
                            mins === 15 ? 'text-[#7A5B47]' : 'text-[#85420E]'
                          }`}
                        >
                          {discountLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Date & Time Window */}
              <div className="space-y-4 pt-1 border-t border-[#EFE1C6]">
                <div className="space-y-1.5 pt-3">
                  <label
                    htmlFor="booking-preferred-date"
                    className="text-xs font-bold text-[#6B2B12] flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#85420E]" />
                    <span>Preferred Date</span>
                  </label>
                  <input
                    id="booking-preferred-date"
                    type="date"
                    value={selectedDate}
                    onChange={e => setSelectedDate(e.target.value)}
                    className="w-full sm:max-w-xs px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] text-sm text-[#3B180A] tabular-nums focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#6B2B12] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#85420E]" />
                    <span>Available Time Window</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {AVAILABLE_TIME_SLOTS.map(slot => {
                      const isSlotSelected = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          className={`px-3 py-2.5 min-h-[42px] rounded-xl border text-xs font-semibold tabular-nums transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                            isSlotSelected
                              ? 'border-[#6B2B12] bg-[#6B2B12] text-[#FFFDF7] shadow-xs'
                              : 'border-[#E6D3B1] bg-[#FFFDF7] text-[#4E2A17] hover:border-[#C9A66B] hover:bg-[#FFF6DF]/50'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: BIRTH DETAILS FORM */}
          {step === 'details' && (
            <div className="space-y-5">
              <div className="p-3.5 rounded-xl bg-[#FFF6DF] border border-[#E6D3B1] text-xs text-[#6B2B12] leading-relaxed">
                Astrological calculations require your accurate date, exact time, and geographic
                coordinates of birth so {a.name} can prepare your chart before the session.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="booking-client-name"
                    className="text-xs font-bold text-[#6B2B12] block"
                  >
                    Full Name
                  </label>
                  <input
                    id="booking-client-name"
                    type="text"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] text-sm text-[#3B180A] focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="booking-dob"
                    className="text-xs font-bold text-[#6B2B12] block"
                  >
                    Date of Birth
                  </label>
                  <input
                    id="booking-dob"
                    type="date"
                    value={dob}
                    onChange={e => setDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] text-sm text-[#3B180A] tabular-nums focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="booking-tob"
                    className="text-xs font-bold text-[#6B2B12] block"
                  >
                    Exact Time of Birth
                  </label>
                  <input
                    id="booking-tob"
                    type="text"
                    value={tob}
                    onChange={e => setTob(e.target.value)}
                    placeholder="e.g. 06:45 AM"
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] text-sm text-[#3B180A] placeholder:text-[#A38771] focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="booking-pob"
                    className="text-xs font-bold text-[#6B2B12] block"
                  >
                    Place of Birth (City, Country)
                  </label>
                  <input
                    id="booking-pob"
                    type="text"
                    value={pob}
                    onChange={e => setPob(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] text-sm text-[#3B180A] focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="booking-topic"
                  className="text-xs font-bold text-[#6B2B12] block"
                >
                  Primary Topic / Query of Inquiry
                </label>
                <textarea
                  id="booking-topic"
                  rows={3}
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DFC9A1] bg-[#FFFDF7] text-sm text-[#3B180A] leading-relaxed focus:outline-none focus:border-[#6B2B12] focus:ring-2 focus:ring-[#FFC43D]/40"
                />
              </div>

              {detailsError && (
                <div
                  role="alert"
                  className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-medium flex items-center gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{detailsError}</span>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: REVIEW & CONFIRM */}
          {step === 'review' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#E6D3B1] bg-[#FFF6DF]/45 overflow-hidden">
                {/* Summary Header */}
                <div className="px-5 py-4 bg-[#FFF6DF] border-b border-[#E6D3B1] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-serif text-base font-bold text-[#6B2B12]">{a.name}</p>
                    <p className="text-xs text-[#6B4A35]">{a.title}</p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2B12]">
                    {selectedType === 'video' ? (
                      <Video className="w-3.5 h-3.5 text-[#85420E]" />
                    ) : (
                      <MessageSquare className="w-3.5 h-3.5 text-[#85420E]" />
                    )}
                    <span>{selectedType === 'video' ? '1-on-1 HD Video Call' : 'Private Text Chat'}</span>
                  </div>
                </div>

                {/* Appointment & Birth Details Grid */}
                <div className="p-5 space-y-4 text-xs">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    <div>
                      <dt className="text-[11px] font-medium text-[#7A5B47]">Scheduled Date</dt>
                      <dd className="text-sm font-semibold text-[#3B180A] mt-0.5 tabular-nums">
                        {selectedDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-[#7A5B47]">Time Window</dt>
                      <dd className="text-sm font-semibold text-[#3B180A] mt-0.5 tabular-nums">
                        {selectedSlot}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-[#7A5B47]">Session Duration</dt>
                      <dd className="text-sm font-semibold text-[#3B180A] mt-0.5 tabular-nums">
                        {selectedDuration} Minutes
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-[#7A5B47]">Client Name</dt>
                      <dd className="text-sm font-semibold text-[#3B180A] mt-0.5">{clientName}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-[#7A5B47]">Birth Record</dt>
                      <dd className="text-sm font-semibold text-[#3B180A] mt-0.5 tabular-nums">
                        {dob} · {tob}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-[#7A5B47]">Place of Birth</dt>
                      <dd className="text-sm font-semibold text-[#3B180A] mt-0.5">{pob}</dd>
                    </div>
                  </dl>

                  <div className="pt-3.5 border-t border-[#E6D3B1]">
                    <p className="text-[11px] font-medium text-[#7A5B47]">Inquiry Summary</p>
                    <p className="text-xs text-[#4E2A17] mt-1 leading-relaxed italic">“{topic}”</p>
                  </div>

                  {/* Fee Breakdown */}
                  <div className="pt-3.5 border-t border-[#E6D3B1] space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#6B4A35] tabular-nums">
                      <span>
                        Base Consultation ({selectedDuration} mins × ₹{ratePerMinute}/min)
                      </span>
                      <span>₹{rawFee.toLocaleString()}</span>
                    </div>
                    {packageSavings > 0 && (
                      <div className="flex items-center justify-between text-xs text-emerald-700 font-medium tabular-nums">
                        <span>Duration Package Savings</span>
                        <span>- ₹{packageSavings.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-[#E6D3B1]/80 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#3B180A]">
                        Total Consultation Fee (Demo)
                      </span>
                      <span className="text-xl font-bold text-[#6B2B12] tabular-nums">
                        ₹{calculatedFee.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Simulation Notice */}
              <div className="p-3.5 bg-[#FFFDF7] border border-[#E6D3B1] rounded-xl text-xs text-[#6B4A35] flex items-start gap-2.5 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#85420E] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#6B2B12]">Demo Mode Notice:</strong> No real payments are
                  processed. This demo appointment will immediately appear in your{' '}
                  <em>My Consultations</em> view with session launch controls.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Anchored Modal Footer */}
        <div className="shrink-0 bg-[#FFF6DF]/70 border-t border-[#E6D3B1] px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
          {step === 'options' ? (
            <>
              <div className="min-w-0">
                <span className="text-[11px] font-medium text-[#7A5B47] block">
                  Estimated Session Total
                </span>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-lg font-bold text-[#6B2B12]">
                    ₹{calculatedFee.toLocaleString()}
                  </span>
                  <span className="text-xs text-[#6B4A35] truncate">
                    {selectedDuration}m · {selectedType === 'video' ? 'Video' : 'Chat'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStep('details')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-xs sm:text-sm font-semibold cursor-pointer shadow-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <span>Continue to Birth Details</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : step === 'details' ? (
            <>
              <button
                type="button"
                onClick={() => setStep('options')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#D8BE92] bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleProceedToReview}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] text-xs sm:text-sm font-semibold cursor-pointer shadow-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <span>Review Order</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('details')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-[#D8BE92] bg-[#FFFDF7] hover:bg-[#FFF6DF] text-[#6B2B12] text-xs sm:text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Details</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirm}
                className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                  isSubmitting
                    ? 'bg-[#D8C6A8] text-[#7A5B47] cursor-not-allowed'
                    : 'bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] cursor-pointer'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{isSubmitting ? 'Booking Demo Session...' : 'Confirm Demo Booking'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
