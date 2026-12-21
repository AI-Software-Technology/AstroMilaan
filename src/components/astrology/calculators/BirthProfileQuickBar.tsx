import React from 'react';
import { BookmarkPlus, Check, Settings2, Star, UserCheck, Users } from 'lucide-react';
import { useBirthProfiles } from '../../../context/BirthProfilesContext';
import {
  BirthProfileDraftInput,
  RELATION_LABELS,
  SavedBirthProfile,
  formatProfileShortDate,
} from '../../../utils/calculators/birthProfiles';

interface SingleProfileQuickBarProps {
  mode: 'single';
  selectedProfileId?: string | null;
  onSelectProfile: (profile: SavedBirthProfile) => void;
  /** Optional current form values so the user can save them in 1 click */
  currentDraft?: Partial<BirthProfileDraftInput> | null;
  /** Short helper copy tailored to the calculator (e.g., "Fills DOB, time & city") */
  helperHint?: string;
}

interface PairProfileQuickBarProps {
  mode: 'pair';
  firstLabel?: string;
  secondLabel?: string;
  onSelectFirst: (profile: SavedBirthProfile) => void;
  onSelectSecond: (profile: SavedBirthProfile) => void;
  helperHint?: string;
}

export type BirthProfileQuickBarProps = SingleProfileQuickBarProps | PairProfileQuickBarProps;

export const BirthProfileQuickBar: React.FC<BirthProfileQuickBarProps> = (props) => {
  const { profiles, activeProfileId, setActiveProfileId, openManager } = useBirthProfiles();

  if (props.mode === 'pair') {
    const firstLabel = props.firstLabel || 'Person 1';
    const secondLabel = props.secondLabel || 'Person 2';

    return (
      <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#6B2B12]">
            <Users className="w-3.5 h-3.5 text-[#9A5B13]" />
            <span>Saved Birth Profiles — Quick Autofill</span>
            {props.helperHint && (
              <span className="hidden sm:inline font-normal text-[#7A543E]">
                · {props.helperHint}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => openManager()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FFF6DF] border border-[#DFC7A0] text-[11px] font-semibold text-[#6B2B12] transition-colors cursor-pointer"
          >
            {profiles.length > 0 ? (
              <>
                <Settings2 className="w-3.5 h-3.5 text-[#9A5B13]" /> Manage ({profiles.length})
              </>
            ) : (
              <>
                <BookmarkPlus className="w-3.5 h-3.5 text-[#9A5B13]" /> Add Profile
              </>
            )}
          </button>
        </div>

        {profiles.length === 0 ? (
          <p className="text-xs text-[#6B442A]">
            Save birth profiles for yourself, your partner, or friends to autofill compatibility calculators in one click.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center gap-2 text-xs text-[#6B2B12]">
              <span className="font-semibold shrink-0 w-20">{firstLabel}:</span>
              <select
                defaultValue=""
                aria-label={`Autofill ${firstLabel} from saved birth profiles`}
                onChange={(e) => {
                  const found = profiles.find((p) => p.id === e.target.value);
                  if (found) props.onSelectFirst(found);
                  e.target.value = '';
                }}
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#DFC7A0] bg-white text-xs text-[#3B2314] focus:outline-none focus:ring-2 focus:ring-[#D99A26]"
              >
                <option value="">Choose saved profile…</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.fullName} ({formatProfileShortDate(p.dob)})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[#6B2B12]">
              <span className="font-semibold shrink-0 w-20">{secondLabel}:</span>
              <select
                defaultValue=""
                aria-label={`Autofill ${secondLabel} from saved birth profiles`}
                onChange={(e) => {
                  const found = profiles.find((p) => p.id === e.target.value);
                  if (found) props.onSelectSecond(found);
                  e.target.value = '';
                }}
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#DFC7A0] bg-white text-xs text-[#3B2314] focus:outline-none focus:ring-2 focus:ring-[#D99A26]"
              >
                <option value="">Choose saved profile…</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} — {p.fullName} ({formatProfileShortDate(p.dob)})
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </div>
    );
  }

  // Single-person autofill bar
  const currentSelectedId = props.selectedProfileId !== undefined ? props.selectedProfileId : activeProfileId;

  return (
    <div className="rounded-xl bg-[#FFF6DF]/70 border border-[#EED7A1] px-4 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#6B2B12]">
          <UserCheck className="w-3.5 h-3.5 text-[#9A5B13]" />
          <span>Saved Birth Profiles</span>
          {props.helperHint && (
            <span className="hidden sm:inline font-normal text-[#7A543E]">· {props.helperHint}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {props.currentDraft && props.currentDraft.dob && (
            <button
              type="button"
              onClick={() => openManager(props.currentDraft ?? undefined)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FFF6DF] hover:bg-[#FBECC8] border border-[#DFC7A0] text-[11px] font-semibold text-[#6B2B12] transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[#9A5B13]" /> Save Current
            </button>
          )}
          <button
            type="button"
            onClick={() => openManager()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FFF6DF] border border-[#DFC7A0] text-[11px] font-semibold text-[#6B2B12] transition-colors cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#9A5B13]" />
            {profiles.length > 0 ? `Manage (${profiles.length})` : 'Add Profile'}
          </button>
        </div>
      </div>

      {profiles.length === 0 ? (
        <p className="text-xs text-[#6B442A]">
          Save your birth details once to autofill all Vedic, Dasha, Sade Sati, and Numerology calculators in a single click.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {profiles.map((p) => {
            const isSelected = currentSelectedId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActiveProfileId(p.id);
                  props.onSelectProfile(p);
                }}
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#6B2B12] text-[#FFFDF7] border-[#6B2B12] shadow-xs'
                    : 'bg-[#FFFDF7] hover:bg-[#FFF0C2] text-[#6B2B12] border-[#E5BE67]'
                }`}
              >
                {isSelected ? (
                  <Check className="w-3.5 h-3.5 text-[#FFC43D] shrink-0" />
                ) : p.isDefault ? (
                  <Star className="w-3 h-3 text-[#D99A26] shrink-0" />
                ) : null}
                <div className="leading-tight">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <span>{p.label}</span>
                    <span
                      className={`text-[10px] font-medium ${
                        isSelected ? 'text-[#FCEFD7]/80' : 'text-[#8B5A2B]'
                      }`}
                    >
                      ({RELATION_LABELS[p.relation]})
                    </span>
                  </div>
                  <div
                    className={`text-[10px] tabular-nums ${
                      isSelected ? 'text-[#FCEFD7]/85' : 'text-[#7A543E]'
                    }`}
                  >
                    {p.fullName} · {formatProfileShortDate(p.dob)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
