import React, { useEffect } from 'react';
import {
  Calendar,
  Clock,
  ExternalLink,
  FileDown,
  Info,
  Loader2,
  MapPin,
  Share2,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { ShubhMuhuratItem, ShubhMuhuratReport } from '../../../utils/panchang/shubhMuhuratEngine';
import { SHUBH_MUHURAT_OCCASION_PROFILES } from '../../../data/shubhMuhuratContent';

interface ShubhMuhuratDetailModalProps {
  item: ShubhMuhuratItem | null;
  location: ShubhMuhuratReport['location'];
  onClose: () => void;
  onViewPanchang: (date: string) => void;
  onShare: (item: ShubhMuhuratItem) => void;
  onExportPdf: (item: ShubhMuhuratItem) => void;
  isExportingPdf?: boolean;
  onTalkToAstrologer: () => void;
}

export const ShubhMuhuratDetailModal: React.FC<ShubhMuhuratDetailModalProps> = ({
  item,
  location,
  onClose,
  onViewPanchang,
  onShare,
  onExportPdf,
  isExportingPdf = false,
  onTalkToAstrologer,
}) => {
  useEffect(() => {
    if (!item) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const profile = SHUBH_MUHURAT_OCCASION_PROFILES.find((p) => p.id === item.occasion);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="muhurat-detail-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl my-auto rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FFF6DF] border-b border-[#E5BE67]/70 px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-[#85420E]">
              {item.occasionLabel}
              {profile ? ` · ${profile.sanskritName}` : ''}
            </p>
            <h2
              id="muhurat-detail-modal-title"
              className="mt-1 text-xl sm:text-2xl font-bold text-[#6B2B12] leading-snug"
            >
              {item.civilDateFormatted}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#6B5748] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#85420E] shrink-0" aria-hidden="true" />
                {[location.city, location.state, location.country].filter(Boolean).join(', ')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {location.lat.toFixed(2)}°N, {location.lng.toFixed(2)}°E ({location.timezoneId})
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Muhurat details"
            className="p-2 rounded-lg text-[#6B2B12] hover:bg-[#FFC43D]/30 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">
          {/* Primary Auspicious Window */}
          <div className="rounded-xl bg-[#FFF6DF]/75 border border-[#E5BE67] p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#85420E]">Auspicious Muhurat Window</p>
                <p className="mt-1 text-xl sm:text-2xl font-bold text-[#6B2B12] tabular-nums">
                  {item.muhuratStartFormatted} – {item.muhuratEndFormatted}
                </p>
                <p className="mt-1 text-xs text-[#6B5748] tabular-nums">
                  Duration: {item.durationFormatted}
                  {item.overlapsAbhijit && item.abhijitMuhuratFormatted
                    ? ` · Includes Abhijit Muhurat (${item.abhijitMuhuratFormatted})`
                    : ''}
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-[#3A281E] tabular-nums pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E5BE67]/50">
                <div>
                  <span className="inline-flex items-center gap-1 text-[#85420E] font-medium">
                    <Sunrise className="w-3.5 h-3.5" aria-hidden="true" />
                    Sunrise
                  </span>
                  <p className="font-semibold mt-0.5">{item.sunriseFormatted}</p>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 text-[#85420E] font-medium">
                    <Sunset className="w-3.5 h-3.5" aria-hidden="true" />
                    Sunset
                  </span>
                  <p className="font-semibold mt-0.5">{item.sunsetFormatted}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Complete Panchang Elements */}
          <div>
            <h3 className="text-sm font-bold text-[#6B2B12] mb-3">
              Panchang Elements Active During This Muhurat
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg border border-[#E5BE67]/60 bg-white p-3">
                <dt className="text-xs text-[#6B5748]">Tithi &amp; Paksha</dt>
                <dd className="mt-0.5 font-semibold text-[#3A281E]">{item.tithi}</dd>
                <dd className="text-xs text-[#6B5748] tabular-nums">
                  {item.paksha} · Ends {item.tithiEndFormatted}
                </dd>
              </div>
              <div className="rounded-lg border border-[#E5BE67]/60 bg-white p-3">
                <dt className="text-xs text-[#6B5748]">Nakshatra</dt>
                <dd className="mt-0.5 font-semibold text-[#3A281E]">{item.nakshatra}</dd>
                <dd className="text-xs text-[#6B5748] tabular-nums">
                  Ends {item.nakshatraEndFormatted}
                </dd>
              </div>
              <div className="rounded-lg border border-[#E5BE67]/60 bg-white p-3">
                <dt className="text-xs text-[#6B5748]">Vaar (Hindu Weekday)</dt>
                <dd className="mt-0.5 font-semibold text-[#3A281E]">
                  {item.hinduVaar} ({item.weekday})
                </dd>
                <dd className="text-xs text-[#6B5748]">Ruling Planet: {item.hinduVaarLord}</dd>
              </div>
              <div className="rounded-lg border border-[#E5BE67]/60 bg-white p-3">
                <dt className="text-xs text-[#6B5748]">Yoga</dt>
                <dd className="mt-0.5 font-semibold text-[#3A281E]">{item.yoga}</dd>
                <dd className="text-xs text-[#6B5748]">Luni-solar combination</dd>
              </div>
              <div className="rounded-lg border border-[#E5BE67]/60 bg-white p-3">
                <dt className="text-xs text-[#6B5748]">Karana</dt>
                <dd className="mt-0.5 font-semibold text-[#3A281E]">{item.karana}</dd>
                <dd className="text-xs text-[#6B5748]">Half-Tithi division</dd>
              </div>
              <div className="rounded-lg border border-[#E5BE67]/60 bg-white p-3">
                <dt className="text-xs text-[#6B5748]">Hindu Maas &amp; Samvat</dt>
                <dd className="mt-0.5 font-semibold text-[#3A281E]">{item.hinduMaas}</dd>
                <dd className="text-xs text-[#6B5748] tabular-nums">
                  Vikram Samvat {item.vikramSamvat} · {item.ayan}
                </dd>
              </div>
            </dl>
          </div>

          {/* Excluded Inauspicious Timings */}
          <div>
            <h3 className="text-sm font-bold text-[#6B2B12] mb-2.5">
              Inauspicious Timings Automatically Excluded on {item.date}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {item.inauspiciousExclusions.map((ex) => (
                <div
                  key={`${ex.name}-${ex.startUtc}`}
                  className="rounded-lg border border-[#E5BE67]/50 bg-[#FFFDF7] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#6B2B12]">{ex.name}</span>
                    <span className="font-semibold text-[#85420E] tabular-nums">
                      {ex.startFormatted} – {ex.endFormatted}
                    </span>
                  </div>
                  <p className="mt-1 text-[#6B5748]">{ex.reason}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Suitability Explanation & Traditional Guidance */}
          <div className="space-y-3 text-sm text-[#3A281E] leading-relaxed">
            <div>
              <h3 className="text-sm font-bold text-[#6B2B12] mb-1">
                Why This Period Is Considered Suitable
              </h3>
              <p className="text-[#4A3728]">{item.suitabilityReason}</p>
            </div>
            {profile && (
              <div>
                <h3 className="text-sm font-bold text-[#6B2B12] mb-1">Traditional Guidance</h3>
                <p className="text-[#4A3728]">{profile.traditionalGuidance}</p>
              </div>
            )}
          </div>

          {/* Explicit Distinction: General Panchang-Based vs Personalised Kundali-Based Muhurat */}
          <div className="rounded-xl border border-[#E5BE67] bg-[#FFF6DF]/55 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
              <div className="text-xs sm:text-sm text-[#3A281E] space-y-2">
                <p className="font-bold text-[#6B2B12]">
                  General Panchang-Based vs. Personalised Kundali-Based Muhurat
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-white/80 border border-[#E5BE67]/50 p-3">
                    <p className="font-semibold text-[#6B2B12]">1. General Panchang-Based Muhurat</p>
                    <p className="mt-1 text-xs text-[#4A3728] leading-relaxed">
                      Calculated dynamically for {location.city} using astronomical sunrise/sunset,
                      Tithi, Nakshatra, Vaar, Yoga, Karana, lunar month, planetary visibility, and
                      Rahu Kaal / Yamaganda / Gulika / Bhadra exclusions.
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/80 border border-[#E5BE67]/50 p-3">
                    <p className="font-semibold text-[#6B2B12]">2. Personalised Kundali-Based Muhurat</p>
                    <p className="mt-1 text-xs text-[#4A3728] leading-relaxed">
                      {item.personalisedNote}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#6B5748]">
                  Note: General Panchang calculations offer traditional cultural guidance and do not
                  guarantee specific life outcomes.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-[#E5BE67]/60 bg-[#FFF6DF]/60 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onExportPdf(item)}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-[#6B2B12] bg-[#6B2B12] hover:bg-[#52200D] disabled:opacity-60 text-[#FFFDF7] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Preparing PDF…</span>
                </>
              ) : (
                <>
                  <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export PDF</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onViewPanchang(item.date)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#85420E]/30 bg-white text-[#6B2B12] hover:bg-[#FFF6DF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              View Full Panchang
            </button>
            <button
              type="button"
              onClick={() => onShare(item)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#85420E]/30 bg-white text-[#6B2B12] hover:bg-[#FFF6DF] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              Share Muhurat
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onTalkToAstrologer();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#FFC43D] hover:bg-[#f2b429] text-[#3D1A0D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            Consult Astrologer for Personalised Muhurat
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
