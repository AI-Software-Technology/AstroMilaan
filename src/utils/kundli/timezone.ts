import tzlookup from 'tz-lookup';
import * as Astronomy from 'astronomy-engine';
import { ResolvedTimeInfo } from './types';

/**
 * Resolves the IANA timezone identifier for geographic coordinates (lat, lng).
 */
export function resolveIanaTimezone(lat: number, lng: number, explicitTz?: string): string {
  if (explicitTz && isValidIanaTimezone(explicitTz)) {
    return explicitTz;
  }
  try {
    const lookedUp = tzlookup(lat, lng);
    if (lookedUp && isValidIanaTimezone(lookedUp)) {
      return lookedUp;
    }
  } catch {
    // Fallback below if coordinates are out of range
  }
  return 'UTC';
}

export function isValidIanaTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Extracts wall-clock date/time parts of a UTC Date when formatted in a target IANA timezone.
 */
function getZonedWallClockParts(utcDate: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = formatter.formatToParts(utcDate);
  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = parseInt(p.value, 10);
    }
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    second: map.second,
  };
}

/**
 * Computes exact UTC offset in minutes for a given UTC instant in an IANA timezone.
 * Positive for east of Greenwich (e.g., Asia/Kolkata = +330), negative for west (e.g., America/New_York = -300 or -240).
 */
export function getUtcOffsetMinutesAtInstant(utcDate: Date, timeZone: string): number {
  const parts = getZonedWallClockParts(utcDate, timeZone);
  const asUtcMs = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const diffMs = asUtcMs - Math.floor(utcDate.getTime() / 1000) * 1000;
  return Math.round(diffMs / 60000);
}

/**
 * Determines whether DST is active at a given instant in an IANA timezone by comparing against Jan 1 and Jul 1 offsets of that year.
 */
function detectDstAtInstant(utcDate: Date, timeZone: string, currentOffsetMin: number): boolean {
  const year = utcDate.getUTCFullYear();
  const janOffset = getUtcOffsetMinutesAtInstant(new Date(Date.UTC(year, 0, 1, 12, 0, 0)), timeZone);
  const julOffset = getUtcOffsetMinutesAtInstant(new Date(Date.UTC(year, 6, 1, 12, 0, 0)), timeZone);
  const standardOffset = Math.min(janOffset, julOffset);
  return currentOffsetMin > standardOffset;
}

export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  return `UTC${sign}${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Converts a local birth date (YYYY-MM-DD) and local time (HH:MM) in an IANA timezone
 * into the exact historical UTC Date, accurately handling DST transitions, historical offsets
 * (e.g., India 1942-1945 wartime DST, US/Europe DST switches), midnight & date boundaries.
 */
export function resolveHistoricalBirthTime(
  dob: string,
  tob: string,
  lat: number,
  lng: number,
  explicitTimezoneId?: string,
  manualOffsetFallbackHours?: number
): { utcDate: Date; timeInfo: ResolvedTimeInfo } {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!dateMatch) {
    throw new Error(`Invalid date of birth format "${dob}". Expected YYYY-MM-DD.`);
  }
  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10);
  const day = parseInt(dateMatch[3], 10);

  // Validate calendar date strictly (e.g., rejects Feb 30 or Feb 29 on non-leap years)
  const calendarCheck = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${dob}".`);
  }
  if (year < 1800 || year > 2200) {
    throw new Error(`Birth year ${year} is outside the supported astronomical range (1800–2200).`);
  }

  const timeMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(tob.trim());
  if (!timeMatch) {
    throw new Error(`Invalid time of birth format "${tob}". Expected HH:MM.`);
  }
  const hour = parseInt(timeMatch[1], 10);
  const minute = parseInt(timeMatch[2], 10);
  const second = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    throw new Error(`Invalid time of birth "${tob}". Hours must be 00-23 and minutes 00-59.`);
  }

  const warnings: string[] = [];
  const ianaTz = resolveIanaTimezone(lat, lng, explicitTimezoneId);
  let method: 'iana-historical' | 'manual-offset-fallback' = 'iana-historical';

  // Start with a naive UTC guess equal to the wall-clock components
  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  let utcDate: Date;
  let offsetMinutes: number;

  if (ianaTz !== 'UTC' || explicitTimezoneId === 'UTC' || (Math.abs(lng) <= 7.5 && Math.abs(lat) <= 90)) {
    // Iterative fixed-point conversion from local wall time to UTC (handles DST spring-forward & fall-back)
    let guessMs = naiveUtcMs;
    let offset1 = getUtcOffsetMinutesAtInstant(new Date(guessMs), ianaTz);
    let candidate1Ms = naiveUtcMs - offset1 * 60000;
    let offset2 = getUtcOffsetMinutesAtInstant(new Date(candidate1Ms), ianaTz);
    let candidate2Ms = naiveUtcMs - offset2 * 60000;
    let offset3 = getUtcOffsetMinutesAtInstant(new Date(candidate2Ms), ianaTz);

    if (offset2 === offset3) {
      utcDate = new Date(candidate2Ms);
      offsetMinutes = offset2;
    } else {
      // Spring-forward gap (non-existent local time during DST jump)
      utcDate = new Date(candidate2Ms);
      offsetMinutes = offset3;
      warnings.push(
        `Local time ${dob} ${tob} falls within a Daylight Saving Time spring-forward transition in ${ianaTz}; adjusted to the post-transition instant.`
      );
    }

    // Detect fall-back ambiguity (two UTC instants map to the same local wall-clock time)
    const oneHourLaterMs = utcDate.getTime() + 3600000;
    const partsLater = getZonedWallClockParts(new Date(oneHourLaterMs), ianaTz);
    if (
      partsLater.year === year &&
      partsLater.month === month &&
      partsLater.day === day &&
      partsLater.hour === hour &&
      partsLater.minute === minute
    ) {
      warnings.push(
        `Local time ${dob} ${tob} occurs twice during a Daylight Saving Time fall-back transition in ${ianaTz}; the earlier (DST) occurrence was used.`
      );
    }
  } else if (typeof manualOffsetFallbackHours === 'number' && !Number.isNaN(manualOffsetFallbackHours)) {
    method = 'manual-offset-fallback';
    offsetMinutes = Math.round(manualOffsetFallbackHours * 60);
    utcDate = new Date(naiveUtcMs - offsetMinutes * 60000);
    warnings.push('Used manual UTC offset fallback because IANA timezone could not be resolved.');
  } else {
    offsetMinutes = 0;
    utcDate = new Date(naiveUtcMs);
  }

  const astroTime = Astronomy.MakeTime(utcDate);
  // AstroTime.ut is days since J2000.0 (2000-01-01T12:00:00Z = JD 2451545.0)
  const jdUT = 2451545.0 + astroTime.ut;
  const jdTT = 2451545.0 + astroTime.tt;
  const deltaTSeconds = (astroTime.tt - astroTime.ut) * 86400;
  const isDst = method === 'iana-historical' ? detectDstAtInstant(utcDate, ianaTz, offsetMinutes) : false;

  const pad2 = (n: number) => n.toString().padStart(2, '0');
  const localDateTimeIso = `${year}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:${pad2(minute)}:${pad2(second)}${formatUtcOffset(offsetMinutes).replace('UTC', '')}`;

  return {
    utcDate,
    timeInfo: {
      ianaTimezone: ianaTz,
      utcOffsetHours: Number((offsetMinutes / 60).toFixed(4)),
      utcOffsetFormatted: formatUtcOffset(offsetMinutes),
      isDst,
      localDateTimeIso,
      utcIso: utcDate.toISOString(),
      julianDayUT: Number(jdUT.toFixed(8)),
      julianDayTT: Number(jdTT.toFixed(8)),
      deltaTSeconds: Number(deltaTSeconds.toFixed(3)),
      timeResolutionMethod: method,
      warnings,
    },
  };
}

/**
 * Formats a UTC Date into local HH:MM AM/PM in the specified IANA timezone.
 */
export function formatLocalTimeInZone(utcDate: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(utcDate);
  } catch {
    return utcDate.toISOString().slice(11, 16) + ' UTC';
  }
}

/**
 * Gets the local weekday index (0 = Sunday .. 6 = Saturday) for a UTC Date in an IANA timezone.
 */
export function getLocalWeekdayIndex(utcDate: Date, timeZone: string): number {
  const name = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(utcDate);
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[name] ?? utcDate.getUTCDay();
}
