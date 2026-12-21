import React, { useState } from 'react';
import { AlertCircle, Calculator, Calendar, ChevronDown, ChevronUp, Info, Sparkles, User } from 'lucide-react';
import {
  NumerologySystemId,
  validateNumerologyInputs,
} from '../../../utils/numerology/numerologyEngine';
import { PYTHAGOREAN_TABLE_ROWS } from '../../../utils/numerology/pythagorean';
import { CHALDEAN_TABLE_ROWS } from '../../../utils/numerology/chaldean';

interface NumerologyCalculatorProps {
  fullName: string;
  dateOfBirth: string;
  system: NumerologySystemId;
  onChangeFullName: (val: string) => void;
  onChangeDateOfBirth: (val: string) => void;
  onChangeSystem: (sys: NumerologySystemId) => void;
  onSubmitCalculate: () => void;
  onLoadWorkedExample: () => void;
  validationErrors: { fullName?: string; dateOfBirth?: string };
}

export const NumerologyCalculator: React.FC<NumerologyCalculatorProps> = ({
  fullName,
  dateOfBirth,
  system,
  onChangeFullName,
  onChangeDateOfBirth,
  onChangeSystem,
  onSubmitCalculate,
  onLoadWorkedExample,
  validationErrors,
}) => {
  const [showMappingTable, setShowMappingTable] = useState<boolean>(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitCalculate();
  };

  const activeRows = system === 'pythagorean' ? PYTHAGOREAN_TABLE_ROWS : CHALDEAN_TABLE_ROWS;

  return (
    <div className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-[#FFF6DF]/85 border-b border-[#E5BE67]/70 px-5 sm:px-7 py-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#85420E]">
            FREE INSTANT NUMEROLOGY CALCULATOR
          </p>
          <h2
            id="numerology-calculator-heading"
            className="mt-1 text-2xl sm:text-3xl font-bold text-[#6B2B12]"
          >
            Calculate Your Core Numerology Numbers
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#5C4433]">
            Enter your full name and date of birth to compute your Mulank, Bhagyank (Life Path),
            Destiny, Soul Urge, Personality, and Master Numbers — no sign-in required.
          </p>
        </div>
        <button
          type="button"
          onClick={onLoadWorkedExample}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto print:hidden"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#85420E]" aria-hidden="true" />
          <span>Try Worked Example (15-12-1998)</span>
        </button>
      </div>

      {/* Clear Distinction Banner: Birth-Date vs Name Calculations */}
      <div className="px-5 sm:px-7 pt-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-[#FFF6DF]/55 border border-[#E5BE67]/65 p-3.5 flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#6B2B12]">Birth-Date Numbers (Fixed at Birth)</p>
              <p className="mt-0.5 text-[#5C4433] leading-relaxed">
                <strong>Mulank (Birth Number)</strong>, <strong>Bhagyank (Life Path)</strong>, and{' '}
                <strong>Sun Number</strong> are derived strictly from your calendar Date of Birth.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-[#FFF6DF]/55 border border-[#E5BE67]/65 p-3.5 flex items-start gap-2.5">
            <User className="w-4 h-4 text-[#85420E] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold text-[#6B2B12]">Name-Based Numbers (Alphabet Mapping)</p>
              <p className="mt-0.5 text-[#5C4433] leading-relaxed">
                <strong>Destiny (Expression)</strong>, <strong>Soul Urge (Vowels)</strong>, and{' '}
                <strong>Personality (Consonants)</strong> are computed from your Full Name using the
                selected system.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Calculator Form */}
      <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-7 space-y-5 print:hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Full Name */}
          <div className="md:col-span-5">
            <label
              htmlFor="numerology-full-name"
              className="block text-xs font-bold text-[#6B2B12] mb-1.5"
            >
              Full Name <span className="text-[#85420E]">*</span>
            </label>
            <input
              id="numerology-full-name"
              type="text"
              value={fullName}
              onChange={(e) => onChangeFullName(e.target.value)}
              placeholder="e.g., Aarav Sharma"
              autoComplete="name"
              aria-invalid={Boolean(validationErrors.fullName)}
              className={`w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-[#3A281E] placeholder:text-[#8E7A69] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                validationErrors.fullName ? 'border-red-400' : 'border-[#E5BE67]'
              }`}
            />
            {validationErrors.fullName ? (
              <p role="alert" className="mt-1.5 text-xs text-red-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{validationErrors.fullName}</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#6B5748]">
                Used for Destiny, Soul Urge &amp; Personality numbers (spaces &amp; punctuation handled
                automatically).
              </p>
            )}
          </div>

          {/* Date of Birth */}
          <div className="md:col-span-3">
            <label
              htmlFor="numerology-dob"
              className="block text-xs font-bold text-[#6B2B12] mb-1.5"
            >
              Date of Birth <span className="text-[#85420E]">*</span>
            </label>
            <input
              id="numerology-dob"
              type="date"
              value={dateOfBirth}
              min="1900-01-01"
              max="2100-12-31"
              onChange={(e) => onChangeDateOfBirth(e.target.value)}
              aria-invalid={Boolean(validationErrors.dateOfBirth)}
              className={`w-full h-11 px-3 rounded-xl border bg-white text-sm text-[#3A281E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
                validationErrors.dateOfBirth ? 'border-red-400' : 'border-[#E5BE67]'
              }`}
            />
            {validationErrors.dateOfBirth ? (
              <p role="alert" className="mt-1.5 text-xs text-red-700 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{validationErrors.dateOfBirth}</span>
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#6B5748]">
                Used for Mulank, Life Path &amp; Sun Number.
              </p>
            )}
          </div>

          {/* Numerology System Selector */}
          <div className="md:col-span-4">
            <span className="block text-xs font-bold text-[#6B2B12] mb-1.5">
              Numerology System
            </span>
            <div
              role="radiogroup"
              aria-label="Select Numerology System"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#FFF6DF] border border-[#E5BE67]"
            >
              <button
                type="button"
                role="radio"
                aria-checked={system === 'pythagorean'}
                onClick={() => onChangeSystem('pythagorean')}
                className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  system === 'pythagorean'
                    ? 'bg-[#6B2B12] text-[#FFFDF7] shadow-2xs'
                    : 'text-[#6B2B12] hover:bg-[#FFC43D]/30'
                }`}
              >
                Pythagorean
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={system === 'chaldean'}
                onClick={() => onChangeSystem('chaldean')}
                className={`h-9 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  system === 'chaldean'
                    ? 'bg-[#6B2B12] text-[#FFFDF7] shadow-2xs'
                    : 'text-[#6B2B12] hover:bg-[#FFC43D]/30'
                }`}
              >
                Chaldean
              </button>
            </div>
            <p className="mt-1 text-[11px] text-[#6B5748]">
              {system === 'pythagorean'
                ? '1–9 letter cycle · Preserves Master Numbers 11, 22, 33'
                : '1–8 vibration table · Preserves compound totals + root 1–9'}
            </p>
          </div>
        </div>

        {/* Submit & Privacy Strip */}
        <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B5748]">
            <span className="inline-flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#85420E]" aria-hidden="true" />
              Calculated locally in your browser — your name &amp; DOB are never stored.
            </span>
            <button
              type="button"
              onClick={() => setShowMappingTable((prev) => !prev)}
              className="inline-flex items-center gap-1 font-semibold text-[#85420E] hover:underline cursor-pointer"
            >
              <span>
                {showMappingTable ? 'Hide' : 'View'}{' '}
                {system === 'pythagorean' ? 'Pythagorean' : 'Chaldean'} Alphabet Table
              </span>
              {showMappingTable ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-[#6B2B12] hover:bg-[#54210D] text-[#FFFDF7] shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Calculator className="w-4 h-4 text-[#FFC43D]" aria-hidden="true" />
            <span>Calculate My Numerology</span>
          </button>
        </div>

        {/* Collapsible Transparent Alphabet Mapping Table */}
        {showMappingTable && (
          <div className="rounded-xl border border-[#E5BE67]/80 bg-white p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#6B2B12]">
                {system === 'pythagorean'
                  ? 'Pythagorean Alphabet-to-Number Chart (1–9)'
                  : 'Chaldean Alphabet-to-Number Chart (1–8; 9 Sacred)'}
              </p>
              <span className="text-[11px] text-[#6B5748]">
                {system === 'pythagorean'
                  ? 'Sequential 9-digit cycle'
                  : 'Sound-vibration mapping (no letter assigned to 9)'}
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 text-center">
              {activeRows.map((row) => (
                <div
                  key={row.number}
                  className="rounded-lg border border-[#E5BE67]/60 bg-[#FFFDF7] px-2 py-2"
                >
                  <p className="text-sm font-bold text-[#6B2B12] tabular-nums">{row.number}</p>
                  <p className="mt-0.5 text-xs font-medium text-[#4A3728] tracking-wide">
                    {row.letters.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

export { validateNumerologyInputs };
