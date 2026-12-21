import React, { useEffect, useState } from 'react';
import { Clock, Sunrise, Sunset, Info } from 'lucide-react';
import {
  PanchangVedicClock,
  computeVedicClockAtInstant,
} from '../../../utils/panchang/panchangEngine';

interface VedicClockSectionProps {
  initialClock: PanchangVedicClock;
  timezoneId: string;
  dateStr: string;
  isTodayInLocation: boolean;
}

export const VedicClockSection: React.FC<VedicClockSectionProps> = ({
  initialClock,
  timezoneId,
  dateStr,
  isTodayInLocation,
}) => {
  const [liveClock, setLiveClock] = useState<PanchangVedicClock>(initialClock);

  useEffect(() => {
    setLiveClock(initialClock);
  }, [initialClock]);

  useEffect(() => {
    if (!isTodayInLocation || !initialClock.available || !initialClock.activeSunriseUtc || !initialClock.activeNextSunriseUtc) {
      return;
    }

    const activeSunriseMs = Date.parse(initialClock.activeSunriseUtc);
    const activeSunsetMs = initialClock.activeSunsetUtc ? Date.parse(initialClock.activeSunsetUtc) : null;
    const activeNextSunriseMs = Date.parse(initialClock.activeNextSunriseUtc);

    const tick = () => {
      const nowMs = Date.now();
      if (nowMs >= activeNextSunriseMs) return;
      setLiveClock(
        computeVedicClockAtInstant({
          referenceUtcMs: nowMs,
          activeSunriseMs,
          activeSunsetMs,
          activeNextSunriseMs,
          timezoneId,
          dateStr,
        })
      );
    };

    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [
    isTodayInLocation,
    initialClock.available,
    initialClock.activeSunriseUtc,
    initialClock.activeSunsetUtc,
    initialClock.activeNextSunriseUtc,
    timezoneId,
    dateStr,
  ]);

  const progressPct = liveClock.dayProgressPercent ?? 0;

  return (
    <section
      aria-labelledby="vedic-clock-heading"
      className="rounded-2xl border border-[#E8D4A2] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#EFE0BC]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C5A2B]">
            Surya-to-Surya Timekeeping
          </p>
          <h2 id="vedic-clock-heading" className="text-xl sm:text-2xl font-serif font-bold text-[#6B2B12] mt-0.5 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#B47A1E] shrink-0" />
            Vedic Clock (Ghati · Pala · Vipala)
          </h2>
        </div>
        <p className="text-xs font-medium text-[#7A5433] tabular-nums">
          Convention: <span className="font-semibold text-[#6B2B12]">{liveClock.convention}</span>
        </p>
      </div>

      {!liveClock.available ? (
        <div className="mt-4 rounded-xl border border-[#E8D4A2] bg-[#FFF6DF] p-4 text-sm text-[#6B2B12]">
          <p className="font-semibold">Vedic Clock Unavailable for Selected Coordinates</p>
          <p className="mt-1 text-[#7A5433]">{liveClock.unavailableReason}</p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {/* Primary Ghati / Pala / Vipala Readout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5 rounded-xl border border-[#E8D4A2] bg-[#FFF6DF] p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-[#7A5433]">
                <span className="uppercase tracking-[0.12em] font-semibold">
                  {isTodayInLocation ? 'Current Vedic Time' : 'Vedic Time at Reference'}
                </span>
                <span className="tabular-nums font-medium text-[#6B2B12]">
                  {liveClock.referenceLocalFormatted}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 my-4 text-center">
                <div className="rounded-lg bg-[#FFFDF7] border border-[#E8D4A2] py-3 px-2">
                  <div className="text-2xl sm:text-3xl font-bold text-[#6B2B12] tabular-nums">
                    {String(liveClock.ghati ?? 0).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#8C5A2B] font-semibold mt-0.5">
                    Ghati
                  </div>
                </div>
                <div className="rounded-lg bg-[#FFFDF7] border border-[#E8D4A2] py-3 px-2">
                  <div className="text-2xl sm:text-3xl font-bold text-[#6B2B12] tabular-nums">
                    {String(liveClock.pala ?? 0).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#8C5A2B] font-semibold mt-0.5">
                    Pala
                  </div>
                </div>
                <div className="rounded-lg bg-[#FFFDF7] border border-[#E8D4A2] py-3 px-2">
                  <div className="text-2xl sm:text-3xl font-bold text-[#6B2B12] tabular-nums">
                    {String(liveClock.vipala ?? 0).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.1em] text-[#8C5A2B] font-semibold mt-0.5">
                    Vipala
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#7A5433] pt-2 border-t border-[#E8D4A2]">
                <span>Dinamana (Day Length)</span>
                <span className="font-semibold text-[#6B2B12] tabular-nums">{liveClock.dinamanaFormatted}</span>
              </div>
            </div>

            {/* Day Progress & Solar Milestones */}
            <div className="lg:col-span-7 rounded-xl border border-[#E8D4A2] bg-[#FFFDF7] p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                  <span className="font-semibold text-[#6B2B12]">Daytime Progress (Sunrise to Sunset)</span>
                  <span className="font-bold text-[#6B2B12] tabular-nums">
                    {liveClock.dayProgressPercent !== null ? `${liveClock.dayProgressPercent}%` : '—'}
                  </span>
                </div>
                <div
                  className="h-3 w-full rounded-md bg-[#F3E6C4] overflow-hidden border border-[#E8D4A2]"
                  role="progressbar"
                  aria-valuenow={Math.round(progressPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Daylight progress from sunrise to sunset"
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#E6A320] to-[#FFC43D] transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[#8C5A2B] mt-1.5">
                  <span>Sunrise (0 Gh)</span>
                  <span>Midday</span>
                  <span>Sunset ({liveClock.dinamanaFormatted})</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#EFE0BC]">
                <div className="rounded-lg bg-[#FFF6DF]/70 border border-[#EFE0BC] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">
                    <Sunset className="w-3.5 h-3.5 text-[#B47A1E]" />
                    Time Remaining Until Sunset
                  </div>
                  <div className="text-base sm:text-lg font-bold text-[#6B2B12] tabular-nums mt-1">
                    {liveClock.timeRemainingUntilSunsetFormatted}
                  </div>
                </div>
                <div className="rounded-lg bg-[#FFF6DF]/70 border border-[#EFE0BC] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.1em] font-semibold text-[#8C5A2B]">
                    <Sunrise className="w-3.5 h-3.5 text-[#B47A1E]" />
                    Next Sunrise
                  </div>
                  <div className="text-base sm:text-lg font-bold text-[#6B2B12] tabular-nums mt-1">
                    {liveClock.nextSunriseFormatted}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Clear Vedic Clock Explanation */}
          <div className="rounded-xl border border-[#EFE0BC] bg-[#FFF6DF]/55 p-3.5 text-xs sm:text-sm text-[#5C3A1E] flex items-start gap-2.5 leading-relaxed">
            <Info className="w-4 h-4 text-[#B47A1E] shrink-0 mt-0.5" />
            <p>{liveClock.explanation}</p>
          </div>
        </div>
      )}
    </section>
  );
};
