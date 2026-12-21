import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

const DAYS = ['Today', 'Tomorrow', 'Saturday', 'Sunday', 'Monday'];
const TIMES = [
  '09:00 AM',
  '10:00 AM',
  '11:30 AM',
  '01:00 PM',
  '02:30 PM',
  '04:00 PM',
  '05:30 PM',
  '07:00 PM',
  '08:30 PM'
];

export const AstrologerScheduleView: React.FC = () => {
  const {
    currentAstrologer,
    isAstrologerOnline,
    toggleAstrologerAvailability,
    addScheduleSlot,
    removeScheduleSlot,
    showToast
  } = useApp();

  const [selectedDay, setSelectedDay] = useState(DAYS[0]);
  const [selectedTime, setSelectedTime] = useState(TIMES[2]);
  const [customSlot, setCustomSlot] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const slotText = customSlot.trim() || `${selectedDay} ${selectedTime}`;
    const added = addScheduleSlot(slotText);
    if (!added) {
      setError(`Slot "${slotText}" already exists in your schedule or is invalid.`);
    } else {
      setCustomSlot('');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-neutral-200">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-neutral-900 tracking-tight">
            Availability & Schedule
          </h1>
          <p className="text-xs sm:text-sm text-neutral-600">
            Configure your customer-facing consultation time slots. Slots added here immediately reflect in customer booking calendars.
          </p>
        </div>

        {/* Live sync banner */}
        <span className="text-[11px] px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 self-start sm:self-auto font-medium">
          ✓ Synced with Customer Booking Calendar
        </span>
      </div>

      {/* Instant Availability Switch Card */}
      <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className={`w-3 h-3 rounded-full ${isAstrologerOnline ? 'bg-emerald-500 animate-pulse' : 'bg-neutral-400'}`} />
            <h2 className="font-serif text-lg font-medium text-neutral-900">
              Instant Consultation Mode
            </h2>
          </div>
          <p className="text-xs text-neutral-600 max-w-xl leading-relaxed">
            When toggled <strong>Online</strong>, customers can initiate immediate 2-minute trial calls and instant horary chat queries without waiting for a scheduled booking.
          </p>
        </div>

        <button
          onClick={toggleAstrologerAvailability}
          className={`px-5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer shrink-0 shadow-2xs ${
            isAstrologerOnline
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border-neutral-300'
          }`}
        >
          {isAstrologerOnline ? 'Status: ONLINE (Accepting)' : 'Status: AWAY / OFFLINE'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Active Slots List */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            <h3 className="font-serif text-lg font-medium text-neutral-900">
              Active Customer-Facing Slots ({currentAstrologer.availableSlots.length})
            </h3>
            <span className="text-[11px] text-neutral-400">
              Click '✕' to remove an unavailable slot
            </span>
          </div>

          {currentAstrologer.availableSlots.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs text-neutral-500">
                You have no active time slots configured. Customers will not be able to book scheduled consultations.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentAstrologer.availableSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/70 hover:border-amber-300 transition-colors flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-amber-600">⏰</span>
                    <span className="font-medium text-neutral-900">{slot}</span>
                  </div>

                  <button
                    onClick={() => removeScheduleSlot(slot)}
                    className="p-1 rounded-md text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                    title={`Remove ${slot}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/60 text-xs text-neutral-700 space-y-1">
            <p className="font-semibold text-[#85420E]">Calendar Synchronization Behavior:</p>
            <p className="leading-relaxed">
              When an Astrology customer navigates to your public profile on the customer site and clicks <em>"Book Consultation"</em>, they will see this exact list of appointment options.
            </p>
          </div>
        </div>

        {/* Right: Add New Slot */}
        <div className="bg-white rounded-2xl border border-neutral-200/90 shadow-xs p-6 space-y-4 text-xs">
          <h3 className="font-serif text-lg font-medium text-neutral-900">
            Add New Available Slot
          </h3>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleAddSlot} className="space-y-4">
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Day / Date
              </label>
              <select
                value={selectedDay}
                onChange={e => setSelectedDay(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 outline-hidden focus:border-[#85420E]"
              >
                {DAYS.map(day => (
                  <option key={day} value={day}>{day}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Time Window
              </label>
              <select
                value={selectedTime}
                onChange={e => setSelectedTime(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-300 text-xs bg-white text-neutral-900 outline-hidden focus:border-[#85420E]"
              >
                {TIMES.map(time => (
                  <option key={time} value={time}>{time}</option>
                ))}
              </select>
            </div>

            <div className="pt-1">
              <span className="text-[11px] text-neutral-500 block mb-1">Or enter a custom time slot label:</span>
              <input
                type="text"
                value={customSlot}
                onChange={e => setCustomSlot(e.target.value)}
                placeholder="e.g. Next Tuesday 4:00 PM"
                className="w-full p-2 rounded-lg border border-neutral-300 text-xs text-neutral-900 outline-hidden focus:border-[#85420E]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[#FFC43D] hover:bg-[#eab233] text-[#29252A] font-semibold text-xs transition-colors cursor-pointer shadow-xs"
            >
              + Add Available Slot →
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
