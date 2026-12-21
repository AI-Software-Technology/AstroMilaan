import React, { useMemo } from 'react';
import { ArrowLeftRight, Calendar, CalendarRange, Clock, RotateCcw } from 'lucide-react';
import { ShubhMuhuratItem } from '../../../utils/panchang/shubhMuhuratEngine';
import {
  calculateMuhuratDateInterval,
  formatCalendarBreakdown,
} from '../../../utils/panchang/muhuratDateInterval';

interface MuhuratDateIntervalCalculatorProps {
  availableMuhurats: ShubhMuhuratItem[];
  startDate: string;
  endDate: string;
  cityLabel: string;
  onChangeStartDate: (date: string) => void;
  onChangeEndDate: (date: string) => void;
  onSwapDates: () => void;
  onResetToSamplePair: () => void;
}

export const MuhuratDateIntervalCalculator: React.FC<MuhuratDateIntervalCalculatorProps> = ({
  availableMuhurats,
  startDate,
  endDate,
  cityLabel,
  onChangeStartDate,
  onChangeEndDate,
  onSwapDates,
  onResetToSamplePair,
}) => {
  // Deduplicate Muhurat options by (date + occasion) while keeping chronological order
  const sortedOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: ShubhMuhuratItem[] = [];
    for (const item of availableMuhurats) {
      const key = `${item.date}|${item.occasion}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push(item);
    }
    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [availableMuhurats]);

  // Unique dates for clean dropdown selection
  const uniqueDateOptions = useMemo(() => {
    const map = new Map<string, ShubhMuhuratItem[]>();
    for (const item of sortedOptions) {
      const existing = map.get(item.date);
      if (existing) existing.push(item);
      else map.set(item.date, [item]);
    }
    return Array.from(map.entries()).map(([date, items]) => ({
      date,
      primary: items[0],
      allOccasions: items.map((i) => i.occasionLabel),
    }));
  }, [sortedOptions]);

  const startMatches = useMemo(
    () => sortedOptions.filter((m) => m.date === startDate),
    [sortedOptions, startDate]
  );
  const endMatches = useMemo(
    () => sortedOptions.filter((m) => m.date === endDate),
    [sortedOptions, endDate]
  );

  const interval = useMemo(
    () => calculateMuhuratDateInterval(startDate, endDate),
    [startDate, endDate]
  );

  const hasQuickPresets = uniqueDateOptions.length >= 2;

  return (
    <section
      id="muhurat-date-interval"
      aria-labelledby="muhurat-date-interval-heading"
      className="scroll-mt-24 print:hidden"
    >
      <div className="rounded-2xl bg-[#FFFDF7] border border-[#E5BE67] shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-[#FFF6DF]/80 border-b border-[#E5BE67]/70 px-5 sm:px-7 py-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#85420E]">
              MUHURAT PLANNING TOOL
            </p>
            <h2
              id="muhurat-date-interval-heading"
              className="mt-1 text-xl sm:text-2xl font-bold text-[#6B2B12]"
            >
              Shubh Muhurat Date Interval Calculator
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#5C4433]">
              Find the exact number of calendar days between any two Shubh Muhurat dates in{' '}
              {cityLabel} to plan ceremonies, bookings, and preparation timelines.
            </p>
          </div>

          {hasQuickPresets && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onResetToSamplePair}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Next Two Muhurats</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const first = uniqueDateOptions[0];
                  const last = uniqueDateOptions[uniqueDateOptions.length - 1];
                  if (first && last) {
                    onChangeStartDate(first.date);
                    onChangeEndDate(last.date);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#E5BE67] bg-white hover:bg-[#FFF6DF] text-[#6B2B12] transition-colors cursor-pointer whitespace-nowrap"
              >
                <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
                <span>First to Last Loaded</span>
              </button>
            </div>
          )}
        </div>

        {/* Interactive Controls + Result Readout */}
        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-start">
            {/* First Date Picker */}
            <div className="lg:col-span-5 space-y-2.5 rounded-xl border border-[#E5BE67]/70 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="interval-start-date-input"
                  className="text-xs font-bold text-[#6B2B12]"
                >
                  First Muhurat Date (From)
                </label>
                {interval && (
                  <span className="text-[11px] font-medium text-[#85420E]">
                    {interval.startWeekday}
                  </span>
                )}
              </div>

              <input
                id="interval-start-date-input"
                type="date"
                value={startDate}
                min="2026-01-01"
                max="2027-12-31"
                onChange={(e) => onChangeStartDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E5BE67] bg-[#FFFDF7] text-sm font-semibold text-[#3A281E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />

              {uniqueDateOptions.length > 0 && (
                <div>
                  <label
                    htmlFor="interval-start-muhurat-select"
                    className="block text-[11px] font-medium text-[#6B5748] mb-1"
                  >
                    Or pick from calculated Muhurat dates
                  </label>
                  <select
                    id="interval-start-muhurat-select"
                    value={uniqueDateOptions.some((o) => o.date === startDate) ? startDate : ''}
                    onChange={(e) => {
                      if (e.target.value) onChangeStartDate(e.target.value);
                    }}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#E5BE67]/75 bg-white text-xs text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    <option value="">Choose a Shubh Muhurat date…</option>
                    {uniqueDateOptions.map((opt) => (
                      <option key={`start-${opt.date}`} value={opt.date}>
                        {opt.primary.civilDateFormatted} — {opt.primary.occasionLabel} (
                        {opt.primary.muhuratStartFormatted}–{opt.primary.muhuratEndFormatted})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {startMatches.length > 0 && (
                <p className="text-[11px] text-[#5C4433] pt-1 border-t border-[#E5BE67]/40 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#85420E] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    <strong className="text-[#6B2B12]">{startMatches[0].occasionLabel}:</strong>{' '}
                    {startMatches[0].muhuratStartFormatted}–{startMatches[0].muhuratEndFormatted} ·{' '}
                    {startMatches[0].tithi}, {startMatches[0].nakshatra}
                  </span>
                </p>
              )}
            </div>

            {/* Swap Button */}
            <div className="lg:col-span-1 flex items-center justify-center lg:pt-10">
              <button
                type="button"
                onClick={onSwapDates}
                aria-label="Swap start and end Muhurat dates"
                title="Swap dates"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 lg:w-11 lg:h-11 lg:p-0 rounded-xl border border-[#E5BE67] bg-[#FFF6DF] hover:bg-[#FFC43D]/40 text-[#6B2B12] transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                <span className="text-xs font-semibold lg:hidden">Swap Dates</span>
              </button>
            </div>

            {/* Second Date Picker */}
            <div className="lg:col-span-5 space-y-2.5 rounded-xl border border-[#E5BE67]/70 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="interval-end-date-input"
                  className="text-xs font-bold text-[#6B2B12]"
                >
                  Second Muhurat Date (To)
                </label>
                {interval && (
                  <span className="text-[11px] font-medium text-[#85420E]">
                    {interval.endWeekday}
                  </span>
                )}
              </div>

              <input
                id="interval-end-date-input"
                type="date"
                value={endDate}
                min="2026-01-01"
                max="2027-12-31"
                onChange={(e) => onChangeEndDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#E5BE67] bg-[#FFFDF7] text-sm font-semibold text-[#3A281E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
              />

              {uniqueDateOptions.length > 0 && (
                <div>
                  <label
                    htmlFor="interval-end-muhurat-select"
                    className="block text-[11px] font-medium text-[#6B5748] mb-1"
                  >
                    Or pick from calculated Muhurat dates
                  </label>
                  <select
                    id="interval-end-muhurat-select"
                    value={uniqueDateOptions.some((o) => o.date === endDate) ? endDate : ''}
                    onChange={(e) => {
                      if (e.target.value) onChangeEndDate(e.target.value);
                    }}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#E5BE67]/75 bg-white text-xs text-[#3A281E] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
                  >
                    <option value="">Choose a Shubh Muhurat date…</option>
                    {uniqueDateOptions.map((opt) => (
                      <option key={`end-${opt.date}`} value={opt.date}>
                        {opt.primary.civilDateFormatted} — {opt.primary.occasionLabel} (
                        {opt.primary.muhuratStartFormatted}–{opt.primary.muhuratEndFormatted})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {endMatches.length > 0 && (
                <p className="text-[11px] text-[#5C4433] pt-1 border-t border-[#E5BE67]/40 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#85420E] shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    <strong className="text-[#6B2B12]">{endMatches[0].occasionLabel}:</strong>{' '}
                    {endMatches[0].muhuratStartFormatted}–{endMatches[0].muhuratEndFormatted} ·{' '}
                    {endMatches[0].tithi}, {endMatches[0].nakshatra}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Calculated Interval Readout */}
          {interval ? (
            <div
              className="rounded-xl bg-[#FFF6DF]/75 border border-[#E5BE67] p-5"
              aria-live="polite"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#85420E]">
                    Exact Days Between Selected Dates
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <p
                      data-testid="muhurat-interval-exact-days"
                      className="text-3xl sm:text-4xl font-bold text-[#6B2B12] tabular-nums"
                    >
                      {interval.exactDays} {interval.exactDays === 1 ? 'Day' : 'Days'}
                    </p>
                    <span className="text-xs sm:text-sm text-[#5C4433]">
                      {interval.isSameDay
                        ? 'Both selected dates fall on the same day.'
                        : interval.isReversed
                          ? `(${interval.endFormatted} is ${interval.exactDays} ${
                              interval.exactDays === 1 ? 'day' : 'days'
                            } earlier than ${interval.startFormatted})`
                          : `from ${interval.startFormatted} to ${interval.endFormatted}`}
                    </span>
                  </div>
                </div>

                {/* Structured secondary breakdown */}
                <dl className="grid grid-cols-3 gap-4 sm:gap-6 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-[#E5BE67]/60 md:pl-6 text-xs">
                  <div>
                    <dt className="text-[#6B5748]">Inclusive Span</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#3A281E] tabular-nums">
                      {interval.inclusiveDays} {interval.inclusiveDays === 1 ? 'day' : 'days'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5748]">Weeks &amp; Days</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#3A281E] tabular-nums">
                      {interval.weeks}w {interval.remainingDaysAfterWeeks}d
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B5748]">Calendar Span</dt>
                    <dd className="mt-0.5 text-sm font-bold text-[#3A281E] tabular-nums">
                      {formatCalendarBreakdown(interval.calendarBreakdown)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#FFF6DF]/45 border border-[#E5BE67]/60 p-4 text-xs sm:text-sm text-[#5C4433] flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-[#85420E] shrink-0" aria-hidden="true" />
              <span>
                Select two valid calendar dates above (or click &ldquo;Compare&rdquo; on any Shubh
                Muhurat card) to calculate the exact day interval.
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
