import React from 'react';
import {
  BadgeCheck,
  CalendarClock,
  Globe,
  MessageCircle,
  Phone,
  Star,
  Video,
} from 'lucide-react';
import { Astrologer, ConsultationModeFilter } from '../../types';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../common/ImageWithFallback';

export type EffectiveConsultationMode = ConsultationModeFilter | 'video';

interface AstrologerCardProps {
  astrologer: Astrologer;
  preferredMode?: EffectiveConsultationMode;
}

export const AstrologerCard: React.FC<AstrologerCardProps> = ({
  astrologer,
  preferredMode = 'all',
}) => {
  const { setSelectedAstrologer, startPaidConsultation, openBookSessionModal, isCheckingWalletEligibility } = useApp();

  const expertiseList: string[] = astrologer.expertise || (astrologer as any).specialties || [];
  const languagesList: string[] = astrologer.languages || ['English', 'Hindi'];
  const chatRate = astrologer.chatRatePerMinute ?? 40;
  const videoRate = astrologer.videoRatePerMinute ?? 60;
  const audioRate = astrologer.audioRatePerMinute ?? Math.round((chatRate + videoRate) / 2);
  const availabilityStatus = astrologer.availabilityStatus || (astrologer.isOnline ? 'online' : 'offline');
  const isAvailableNow = availabilityStatus === 'online';

  const defaultBookingType: 'chat' | 'video' = preferredMode === 'chat' ? 'chat' : 'video';
  const bookButtonLabel =
    preferredMode === 'chat'
      ? 'Book Chat Session'
      : preferredMode === 'call'
        ? 'Book Call Session'
        : preferredMode === 'video'
          ? 'Book Video Session'
          : 'Book Chat Session';

  const isChatPrimary = preferredMode === 'all' || preferredMode === 'chat';
  const isCallPrimary = preferredMode === 'call';
  const isVideoPrimary = preferredMode === 'video';

  const primaryBtnClasses =
    'bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] border border-[#6B2B12] shadow-xs';
  const secondaryBtnClasses =
    'bg-[#FFFDF7] hover:bg-[#FFF0C2] text-[#6B2B12] border border-[#DFB658]';

  return (
    <article className="group rounded-2xl border border-[#E5BE67] bg-[#FFFDF7] p-4 sm:p-5 flex flex-col justify-between shadow-xs hover:shadow-md hover:border-[#D99A26] hover:-translate-y-0.5 transition-all duration-200">
      <div>
        {/* Top Profile Header: Portrait + Specialty + Rating + Identity */}
        <div className="flex items-start gap-3.5 mb-3">
          <button
            type="button"
            onClick={() => setSelectedAstrologer(astrologer)}
            className="relative w-[68px] h-[68px] rounded-xl overflow-hidden shrink-0 border border-[#E5BE67] bg-[#FFF6DF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            aria-label={`View full profile of ${astrologer.name}`}
          >
            <ImageWithFallback
              src={astrologer.photoUrl}
              alt={astrologer.name}
              fallbackTitle={astrologer.name}
              fallbackCategory="Astrologer Portrait"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <span
              className={`absolute bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none whitespace-nowrap shadow-xs ${
                availabilityStatus === 'online'
                  ? 'bg-emerald-600 text-white'
                  : availabilityStatus === 'busy'
                    ? 'bg-amber-600 text-white'
                    : 'bg-[#6B5748]/90 text-[#FFFDF7]'
              }`}
            >
              {availabilityStatus === 'online'
                ? 'Online'
                : availabilityStatus === 'busy'
                  ? 'Busy'
                  : 'Offline'}
            </span>
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#9A5B13] truncate">
                {astrologer.specialtyTag}
              </span>
              <div className="flex items-center gap-1 text-xs font-bold text-[#6B2B12] tabular-nums shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#FFC43D] text-[#D99A26]" aria-hidden="true" />
                <span>{astrologer.rating}</span>
                <span className="text-[11px] text-[#6B5748] font-normal">
                  ({astrologer.reviewsCount})
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 mt-0.5">
              <button
                type="button"
                onClick={() => setSelectedAstrologer(astrologer)}
                className="font-serif text-[16px] font-bold text-[#6B2B12] hover:text-[#85420E] truncate text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                {astrologer.name}
              </button>
              {astrologer.isDemoProfile ? (
                <span
                  title="Development & Preview Demo Profile"
                  className="px-1.5 py-0.5 rounded bg-[#FFF6DF] border border-[#D99B26] text-[#6B2B12] text-[9.5px] font-bold uppercase tracking-wide shrink-0"
                >
                  Demo
                </span>
              ) : (
                <BadgeCheck
                  className="w-4 h-4 text-[#2563EB] shrink-0"
                  aria-label="Verified Astrologer"
                />
              )}
            </div>

            <p className="text-xs text-[#6B5748] truncate">{astrologer.title}</p>

            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-[#523A2B] tabular-nums">
              <span>{astrologer.experienceYears ?? 5}+ Yrs Exp</span>
              <span className="text-[#C7AE83]" aria-hidden="true">
                ·
              </span>
              <span>{(astrologer.consultationsCount ?? 500).toLocaleString()}+ Consults</span>
            </div>
          </div>
        </div>

        {/* Specialties Metadata (Clean unboxed editorial text) */}
        {expertiseList.length > 0 && (
          <p className="text-[11.5px] font-medium text-[#523A2B] truncate mb-2">
            {expertiseList.slice(0, 3).join(' · ')}
          </p>
        )}

        {/* Languages */}
        <div className="flex items-center gap-1.5 text-[11.5px] text-[#6B5748] mb-3.5">
          <Globe className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
          <span className="truncate">{languagesList.join(', ')}</span>
        </div>

        {/* Transparent 3-Mode Per-Minute Rates */}
        <div className="grid grid-cols-3 divide-x divide-[#EFE0BC] rounded-xl bg-[#FFF6DF]/75 border border-[#EFE0BC] py-2 mb-3.5">
          <div
            className={`px-1.5 text-center transition-colors ${
              isChatPrimary && preferredMode === 'chat' ? 'bg-[#FFF0C2]/90 rounded-l-lg' : ''
            }`}
          >
            <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#6B5748]">
              <MessageCircle className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
              Chat
            </span>
            <span className="block text-xs font-bold text-[#6B2B12] tabular-nums mt-0.5">
              ₹{chatRate}/min
            </span>
          </div>

          <div
            className={`px-1.5 text-center transition-colors ${
              isCallPrimary ? 'bg-[#FFF0C2]/90' : ''
            }`}
          >
            <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#6B5748]">
              <Phone className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
              Audio Call
            </span>
            <span className="block text-xs font-bold text-[#6B2B12] tabular-nums mt-0.5">
              ₹{audioRate}/min
            </span>
          </div>

          <div
            className={`px-1.5 text-center transition-colors ${
              isVideoPrimary ? 'bg-[#FFF0C2]/90 rounded-r-lg' : ''
            }`}
          >
            <span className="inline-flex items-center justify-center gap-1 text-[10px] font-semibold text-[#6B5748]">
              <Video className="w-3 h-3 text-[#9A5B13]" aria-hidden="true" />
              Video Call
            </span>
            <span className="block text-xs font-bold text-[#6B2B12] tabular-nums mt-0.5">
              ₹{videoRate}/min
            </span>
          </div>
        </div>
      </div>

      {/* Consultation Action Buttons */}
      <div className="space-y-2 pt-0.5">
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={!isAvailableNow || isCheckingWalletEligibility}
            onClick={() => void startPaidConsultation(astrologer, 'chat')}
            className={`py-2 px-1 rounded-lg text-[10.5px] xl:text-[11px] font-bold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
              !isAvailableNow
                ? 'bg-[#EFE7D5] text-[#7D6A58] border border-[#E2D5B8] cursor-not-allowed'
                : isChatPrimary
                  ? `${primaryBtnClasses} cursor-pointer`
                  : `${secondaryBtnClasses} cursor-pointer`
            }`}
            title={
              isAvailableNow
                ? `Start Chat consultation (₹${chatRate}/min)`
                : `${astrologer.name} is currently ${availabilityStatus}`
            }
          >
            <MessageCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Chat Now</span>
          </button>

          <button
            type="button"
            disabled={!isAvailableNow || isCheckingWalletEligibility}
            onClick={() => void startPaidConsultation(astrologer, 'audio')}
            className={`py-2 px-1 rounded-lg text-[10.5px] xl:text-[11px] font-bold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
              !isAvailableNow
                ? 'bg-[#EFE7D5] text-[#7D6A58] border border-[#E2D5B8] cursor-not-allowed'
                : isCallPrimary
                  ? `${primaryBtnClasses} cursor-pointer`
                  : `${secondaryBtnClasses} cursor-pointer`
            }`}
            title={
              isAvailableNow
                ? `Start Audio Call consultation (₹${audioRate}/min)`
                : `${astrologer.name} is currently ${availabilityStatus}`
            }
          >
            <Phone className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Call Now</span>
          </button>

          <button
            type="button"
            disabled={!isAvailableNow || isCheckingWalletEligibility}
            onClick={() => void startPaidConsultation(astrologer, 'video')}
            className={`py-2 px-1 rounded-lg text-[10.5px] xl:text-[11px] font-bold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
              !isAvailableNow
                ? 'bg-[#EFE7D5] text-[#7D6A58] border border-[#E2D5B8] cursor-not-allowed'
                : isVideoPrimary
                  ? `${primaryBtnClasses} cursor-pointer`
                  : `${secondaryBtnClasses} cursor-pointer`
            }`}
            title={
              isAvailableNow
                ? `Start Video Call consultation (₹${videoRate}/min)`
                : `${astrologer.name} is currently ${availabilityStatus}`
            }
          >
            <Video className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Video Call</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedAstrologer(astrologer)}
            className="py-2 px-2 rounded-lg border border-[#E2C88D] bg-white hover:bg-[#FFF6DF] text-[#523A2B] text-[11.5px] font-semibold transition-colors cursor-pointer text-center whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
          >
            View Full Profile
          </button>

          <button
            type="button"
            onClick={() => openBookSessionModal(astrologer, defaultBookingType)}
            className="py-2 px-2 rounded-lg border border-[#E5BE67] bg-[#FFF1CC] hover:bg-[#FFE394] text-[#6B2B12] text-[11.5px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
          >
            <CalendarClock className="w-3.5 h-3.5 text-[#9A5B13] shrink-0" aria-hidden="true" />
            <span className="truncate">{bookButtonLabel}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
