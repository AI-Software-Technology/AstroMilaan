/**
 * ASTRO MILAAN — Shubh Muhurat Date Interval Calculator Utility
 *
 * Pure, DST-safe calendar interval calculator operating strictly on civil YYYY-MM-DD dates
 * in UTC midnight coordinates so daylight saving transitions never cause off-by-one-day drift.
 */

export interface MuhuratCalendarBreakdown {
  years: number;
  months: number;
  days: number;
}

export interface MuhuratDateIntervalResult {
  startDate: string;
  endDate: string;
  earlierDate: string;
  laterDate: string;
  isReversed: boolean;
  isSameDay: boolean;
  /** Signed difference in exact days: endDate - startDate */
  signedDays: number;
  /** Exact non-negative number of calendar days between the two dates */
  exactDays: number;
  /** Inclusive count of calendar days (exactDays + 1) */
  inclusiveDays: number;
  /** Whole weeks inside exactDays */
  weeks: number;
  /** Remaining days after whole weeks (0..6) */
  remainingDaysAfterWeeks: number;
  /** Exact calendar breakdown (years, months, days) from earlierDate to laterDate */
  calendarBreakdown: MuhuratCalendarBreakdown;
  startWeekday: string;
  endWeekday: string;
  startFormatted: string;
  endFormatted: string;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

interface ParsedIsoDate {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  utcMs: number;
  weekday: string;
  formatted: string;
}

export function parseStrictIsoDate(dateStr: string): ParsedIsoDate | null {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (!Number.isInteger(year) || year < 1900 || year > 2199) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;

  const utcMs = Date.UTC(year, month - 1, day);
  const dt = new Date(utcMs);

  // Guard against calendar rollover (e.g., 2026-02-30 -> March 2)
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }

  const weekday = WEEKDAY_NAMES[dt.getUTCDay()];
  const formatted = `${weekday.slice(0, 3)}, ${String(day).padStart(2, '0')} ${MONTH_SHORT_NAMES[month - 1]} ${year}`;

  return { year, month, day, utcMs, weekday, formatted };
}

function daysInUtcMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

function computeCalendarBreakdown(
  earlier: ParsedIsoDate,
  later: ParsedIsoDate
): MuhuratCalendarBreakdown {
  let years = later.year - earlier.year;
  let months = later.month - earlier.month;
  let days = later.day - earlier.day;

  if (days < 0) {
    // Borrow days from the month immediately preceding `later`
    const prevMonthYear = later.month === 1 ? later.year - 1 : later.year;
    const prevMonth = later.month === 1 ? 12 : later.month - 1;
    days += daysInUtcMonth(prevMonthYear, prevMonth);
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days };
}

/**
 * Calculates the exact number of calendar days and human-readable breakdowns
 * between any two valid ISO dates (YYYY-MM-DD).
 */
export function calculateMuhuratDateInterval(
  startDate: string,
  endDate: string
): MuhuratDateIntervalResult | null {
  const start = parseStrictIsoDate(startDate);
  const end = parseStrictIsoDate(endDate);
  if (!start || !end) return null;

  const signedDays = Math.round((end.utcMs - start.utcMs) / 86_400_000);
  const isReversed = signedDays < 0;
  const isSameDay = signedDays === 0;
  const exactDays = Math.abs(signedDays);
  const inclusiveDays = exactDays + 1;

  const earlier = isReversed ? end : start;
  const later = isReversed ? start : end;

  const weeks = Math.floor(exactDays / 7);
  const remainingDaysAfterWeeks = exactDays % 7;
  const calendarBreakdown = computeCalendarBreakdown(earlier, later);

  return {
    startDate: startDate.trim(),
    endDate: endDate.trim(),
    earlierDate: isReversed ? endDate.trim() : startDate.trim(),
    laterDate: isReversed ? startDate.trim() : endDate.trim(),
    isReversed,
    isSameDay,
    signedDays,
    exactDays,
    inclusiveDays,
    weeks,
    remainingDaysAfterWeeks,
    calendarBreakdown,
    startWeekday: start.weekday,
    endWeekday: end.weekday,
    startFormatted: start.formatted,
    endFormatted: end.formatted,
  };
}

export function formatCalendarBreakdown(b: MuhuratCalendarBreakdown): string {
  const parts: string[] = [];
  if (b.years > 0) parts.push(`${b.years} ${b.years === 1 ? 'year' : 'years'}`);
  if (b.months > 0) parts.push(`${b.months} ${b.months === 1 ? 'month' : 'months'}`);
  if (b.days > 0 || parts.length === 0) {
    parts.push(`${b.days} ${b.days === 1 ? 'day' : 'days'}`);
  }
  return parts.join(', ');
}
