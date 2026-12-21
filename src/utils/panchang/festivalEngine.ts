/**
 * ASTRO MILAAN — Automatic Hindu Festival & Vrat Calculation Engine
 *
 * Dynamically calculates upcoming Hindu festivals, vrats, and solar Sankrantis
 * from astronomical Tithi, Paksha, Lunar Month (Purnimanta & Amanta), and sidereal
 * Sun ingress rules — zero hardcoded annual date tables and zero Gregorian-only holidays.
 */

import * as Astronomy from 'astronomy-engine';
import { normalize360 } from '../kundli/ephemeris';
import { ZODIAC_SIGNS } from '../kundli/vedic';
import { resolveIanaTimezone, isValidIanaTimezone } from '../kundli/timezone';
import {
  getLocalDateStringInZone,
  getLocalMidnightUtcMs,
  shiftDateString,
  isValidIsoDate,
  getSunMoonLongitudes,
  computeHinduCalendarDetails,
  getTithiName,
} from './panchangEngine';
import { DEFAULT_PANCHANG_CITY } from '../../data/panchangCities';

export type FestivalCategory = 'Major Festival' | 'Vrat & Fast' | 'Lunar Observance' | 'Solar Sankranti';

export interface UpcomingFestival {
  id: string;
  name: string;
  date: string;
  dateFormatted: string;
  weekday: string;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  tithi: string;
  lunarMonthPurnimanta: string;
  lunarMonthAmanta: string;
  daysRemaining: number;
  category: FestivalCategory;
  conventionNote: string;
}

export interface UpcomingFestivalsResponse {
  fromDate: string;
  daysScanned: number;
  location: {
    city: string;
    lat: number;
    lng: number;
    timezoneId: string;
  };
  regionalConvention: string;
  festivals: UpcomingFestival[];
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const SANKRANTI_NAMES: Record<number, string> = {
  0: 'Mesha Sankranti (Solar New Year)',
  1: 'Vrishabha Sankranti',
  2: 'Mithuna Sankranti',
  3: 'Karka Sankranti',
  4: 'Simha Sankranti',
  5: 'Kanya Sankranti',
  6: 'Tula Sankranti',
  7: 'Vrishchika Sankranti',
  8: 'Dhanu Sankranti',
  9: 'Makar Sankranti',
  10: 'Kumbha Sankranti',
  11: 'Meena Sankranti',
};

interface LunarFestivalRule {
  /** Purnimanta month name (standard North Indian Panchang) */
  purnimantaMaas: string;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  /** 1..15 within the Paksha (15 = Purnima in Shukla, Amavasya in Krishna) */
  tithiInPaksha: number;
  name: string;
  category: FestivalCategory;
  /** Prefer evening/pradosh or nishita evaluation for specific observances */
  evalMode?: 'udaya' | 'pradosh' | 'nishita';
  conventionNote?: string;
}

const ANNUAL_LUNAR_FESTIVAL_RULES: LunarFestivalRule[] = [
  // Chaitra
  { purnimantaMaas: 'Chaitra', paksha: 'Shukla Paksha', tithiInPaksha: 1, name: 'Chaitra Navaratri / Ugadi / Gudi Padwa', category: 'Major Festival' },
  { purnimantaMaas: 'Chaitra', paksha: 'Shukla Paksha', tithiInPaksha: 9, name: 'Rama Navami', category: 'Major Festival' },
  { purnimantaMaas: 'Chaitra', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Hanuman Jayanti', category: 'Major Festival' },
  // Vaishakha
  { purnimantaMaas: 'Vaishakha', paksha: 'Shukla Paksha', tithiInPaksha: 3, name: 'Akshaya Tritiya', category: 'Major Festival' },
  { purnimantaMaas: 'Vaishakha', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Buddha Purnima', category: 'Major Festival' },
  // Jyeshtha
  { purnimantaMaas: 'Jyeshtha', paksha: 'Shukla Paksha', tithiInPaksha: 10, name: 'Ganga Dussehra', category: 'Major Festival' },
  { purnimantaMaas: 'Jyeshtha', paksha: 'Shukla Paksha', tithiInPaksha: 11, name: 'Nirjala Ekadashi', category: 'Vrat & Fast' },
  // Ashadha
  { purnimantaMaas: 'Ashadha', paksha: 'Shukla Paksha', tithiInPaksha: 11, name: 'Devshayani Ekadashi', category: 'Vrat & Fast' },
  { purnimantaMaas: 'Ashadha', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Guru Purnima', category: 'Major Festival' },
  // Shravana
  { purnimantaMaas: 'Shravana', paksha: 'Shukla Paksha', tithiInPaksha: 5, name: 'Nag Panchami', category: 'Major Festival' },
  { purnimantaMaas: 'Shravana', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Raksha Bandhan', category: 'Major Festival' },
  // Bhadrapada
  { purnimantaMaas: 'Bhadrapada', paksha: 'Krishna Paksha', tithiInPaksha: 8, name: 'Krishna Janmashtami', category: 'Major Festival', evalMode: 'nishita', conventionNote: 'Evaluated at Nishita (midnight) per Drik Panchang (Purnimanta Bhadrapada / Amanta Shravana).' },
  { purnimantaMaas: 'Bhadrapada', paksha: 'Shukla Paksha', tithiInPaksha: 3, name: 'Hartalika Teej', category: 'Vrat & Fast' },
  { purnimantaMaas: 'Bhadrapada', paksha: 'Shukla Paksha', tithiInPaksha: 4, name: 'Ganesh Chaturthi', category: 'Major Festival' },
  { purnimantaMaas: 'Bhadrapada', paksha: 'Shukla Paksha', tithiInPaksha: 14, name: 'Anant Chaturdashi', category: 'Major Festival' },
  // Ashwin
  { purnimantaMaas: 'Ashwin', paksha: 'Krishna Paksha', tithiInPaksha: 15, name: 'Sarva Pitru Amavasya', category: 'Lunar Observance' },
  { purnimantaMaas: 'Ashwin', paksha: 'Shukla Paksha', tithiInPaksha: 1, name: 'Sharad Navaratri Begins', category: 'Major Festival' },
  { purnimantaMaas: 'Ashwin', paksha: 'Shukla Paksha', tithiInPaksha: 8, name: 'Durga Ashtami', category: 'Major Festival' },
  { purnimantaMaas: 'Ashwin', paksha: 'Shukla Paksha', tithiInPaksha: 9, name: 'Maha Navami', category: 'Major Festival' },
  { purnimantaMaas: 'Ashwin', paksha: 'Shukla Paksha', tithiInPaksha: 10, name: 'Vijayadashami (Dussehra)', category: 'Major Festival' },
  { purnimantaMaas: 'Ashwin', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Sharad Purnima', category: 'Major Festival' },
  // Kartika
  { purnimantaMaas: 'Kartika', paksha: 'Krishna Paksha', tithiInPaksha: 4, name: 'Karwa Chauth', category: 'Vrat & Fast', evalMode: 'pradosh' },
  { purnimantaMaas: 'Kartika', paksha: 'Krishna Paksha', tithiInPaksha: 13, name: 'Dhanteras', category: 'Major Festival', evalMode: 'pradosh' },
  { purnimantaMaas: 'Kartika', paksha: 'Krishna Paksha', tithiInPaksha: 15, name: 'Diwali (Lakshmi Puja)', category: 'Major Festival', evalMode: 'pradosh', conventionNote: 'Evaluated at Pradosh Kaal on Kartika Amavasya (Purnimanta) / Ashwin Amavasya (Amanta).' },
  { purnimantaMaas: 'Kartika', paksha: 'Shukla Paksha', tithiInPaksha: 1, name: 'Govardhan Puja', category: 'Major Festival' },
  { purnimantaMaas: 'Kartika', paksha: 'Shukla Paksha', tithiInPaksha: 2, name: 'Bhai Dooj', category: 'Major Festival' },
  { purnimantaMaas: 'Kartika', paksha: 'Shukla Paksha', tithiInPaksha: 6, name: 'Chhath Puja', category: 'Major Festival' },
  { purnimantaMaas: 'Kartika', paksha: 'Shukla Paksha', tithiInPaksha: 11, name: 'Devutthana Ekadashi', category: 'Vrat & Fast' },
  { purnimantaMaas: 'Kartika', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Kartika Purnima (Dev Deepawali)', category: 'Major Festival' },
  // Margashirsha
  { purnimantaMaas: 'Margashirsha', paksha: 'Shukla Paksha', tithiInPaksha: 11, name: 'Mokshada Ekadashi (Gita Jayanti)', category: 'Vrat & Fast' },
  // Magha
  { purnimantaMaas: 'Magha', paksha: 'Krishna Paksha', tithiInPaksha: 15, name: 'Mauni Amavasya', category: 'Lunar Observance' },
  { purnimantaMaas: 'Magha', paksha: 'Shukla Paksha', tithiInPaksha: 5, name: 'Vasant Panchami', category: 'Major Festival' },
  { purnimantaMaas: 'Magha', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Magha Purnima', category: 'Lunar Observance' },
  // Phalguna
  { purnimantaMaas: 'Phalguna', paksha: 'Krishna Paksha', tithiInPaksha: 14, name: 'Maha Shivaratri', category: 'Major Festival', evalMode: 'nishita', conventionNote: 'Evaluated at Nishita (midnight) on Phalguna Krishna Chaturdashi (Purnimanta) / Magha Krishna Chaturdashi (Amanta).' },
  { purnimantaMaas: 'Phalguna', paksha: 'Shukla Paksha', tithiInPaksha: 15, name: 'Holika Dahan & Phalguna Purnima', category: 'Major Festival', evalMode: 'pradosh' },
  { purnimantaMaas: 'Chaitra', paksha: 'Krishna Paksha', tithiInPaksha: 1, name: 'Holi (Rangwali Holi / Dhulandi)', category: 'Major Festival' },
];

function getSunriseOrFallbackMs(dateStr: string, lat: number, lng: number, timezoneId: string): {
  sunriseMs: number;
  sunsetMs: number;
  nextSunriseMs: number;
  dayStartMs: number;
  dayEndMs: number;
  usedPolarFallback: boolean;
} {
  const dayStartMs = getLocalMidnightUtcMs(dateStr, timezoneId);
  const nextDateStr = shiftDateString(dateStr, 1);
  const dayEndMs = getLocalMidnightUtcMs(nextDateStr, timezoneId);
  const nextDayEndMs = getLocalMidnightUtcMs(shiftDateString(dateStr, 2), timezoneId);
  const observer = new Astronomy.Observer(lat, lng, 0);
  const searchDays = (dayEndMs - dayStartMs) / 86_400_000 + 0.05;
  const nextSearchDays = (nextDayEndMs - dayEndMs) / 86_400_000 + 0.05;
  const sr = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, new Date(dayStartMs), searchDays);
  const ss = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, new Date(dayStartMs), searchDays);
  const nextSr = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, new Date(dayEndMs), nextSearchDays);

  const hasSr = !!(sr && sr.date.getTime() >= dayStartMs && sr.date.getTime() < dayEndMs);
  const hasSs = !!(ss && ss.date.getTime() >= dayStartMs && ss.date.getTime() < dayEndMs);
  const hasNextSr = !!(nextSr && nextSr.date.getTime() >= dayEndMs && nextSr.date.getTime() < nextDayEndMs);

  const sunriseMs = hasSr ? sr!.date.getTime() : dayStartMs + 6 * 3600_000;
  const sunsetMs = hasSs ? ss!.date.getTime() : dayStartMs + 18 * 3600_000;
  const nextSunriseMs = hasNextSr ? nextSr!.date.getTime() : dayEndMs + 6 * 3600_000;

  return {
    sunriseMs,
    sunsetMs,
    nextSunriseMs,
    dayStartMs,
    dayEndMs,
    usedPolarFallback: !hasSr || !hasSs,
  };
}

function getTithiAtInstant(utcMs: number): {
  tithiIndex: number;
  tithiInPaksha: number;
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  tithiName: string;
  sunSignIndex: number;
} {
  const { siderealSun, siderealMoon } = getSunMoonLongitudes(utcMs);
  const angle = normalize360(siderealMoon - siderealSun);
  const tithiIndex = Math.floor(angle / 12) % 30;
  return {
    tithiIndex,
    tithiInPaksha: (tithiIndex % 15) + 1,
    paksha: tithiIndex < 15 ? 'Shukla Paksha' : 'Krishna Paksha',
    tithiName: getTithiName(tithiIndex),
    sunSignIndex: Math.floor(siderealSun / 30) % 12,
  };
}

function formatShortDate(dateStr: string, timezoneId: string): string {
  const noonUtc = getLocalMidnightUtcMs(dateStr, timezoneId) + 12 * 3600_000;
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezoneId,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(noonUtc));
}

/**
 * Automatically computes upcoming Hindu festivals, vrats, and Sankrantis
 * starting from `fromDate` over the requested scan window (default 65 days, max 180 days).
 */
export function computeUpcomingFestivals(params: {
  fromDate?: string;
  days?: number;
  city?: string;
  lat?: number;
  lng?: number;
  timezoneId?: string;
  limit?: number;
}): UpcomingFestivalsResponse {
  const lat = typeof params.lat === 'number' && Number.isFinite(params.lat) ? params.lat : DEFAULT_PANCHANG_CITY.lat;
  const lng = typeof params.lng === 'number' && Number.isFinite(params.lng) ? params.lng : DEFAULT_PANCHANG_CITY.lng;
  const timezoneId =
    params.timezoneId && isValidIanaTimezone(params.timezoneId)
      ? params.timezoneId
      : resolveIanaTimezone(lat, lng, params.timezoneId);

  const city = (params.city || DEFAULT_PANCHANG_CITY.name).trim();
  const fromDate =
    params.fromDate && isValidIsoDate(params.fromDate)
      ? params.fromDate
      : getLocalDateStringInZone(new Date(), timezoneId);

  const days = Math.max(15, Math.min(180, Math.floor(params.days ?? 65)));
  const limit = Math.max(5, Math.min(100, Math.floor(params.limit ?? 24)));

  const festivals: UpcomingFestival[] = [];
  const emittedKeys = new Set<string>();

  const addFestival = (item: UpcomingFestival) => {
    const dedupeKey = `${item.name}|${item.lunarMonthPurnimanta}|${item.paksha}`;
    // Prevent emitting the same festival twice on consecutive days if a Tithi spans two sunrises
    if (emittedKeys.has(dedupeKey)) return;
    emittedKeys.add(dedupeKey);
    festivals.push(item);
  };

  for (let offset = 0; offset <= days; offset++) {
    const dateStr = shiftDateString(fromDate, offset);
    const [y, m, d] = dateStr.split('-').map(Number);
    const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    const dateFormatted = formatShortDate(dateStr, timezoneId);

    const { sunriseMs, sunsetMs, nextSunriseMs, dayStartMs, dayEndMs, usedPolarFallback } =
      getSunriseOrFallbackMs(dateStr, lat, lng, timezoneId);
    const polarSuffix = usedPolarFallback
      ? ' (Polar latitude: 06:00/18:00 local reference used because sunrise/sunset does not occur.)'
      : '';

    // Pradosh window: ~2h 24m after sunset (sample early & late Pradosh)
    const pradoshEarlyMs = sunsetMs + 45 * 60_000;
    const pradoshLateMs = sunsetMs + 105 * 60_000;
    // Nishita Kaal: centered on true local solar midnight (midpoint of sunset and next sunrise)
    const nishitaMs = Math.round((sunsetMs + nextSunriseMs) / 2);

    const udaya = getTithiAtInstant(sunriseMs);
    const nextDayUdaya = getTithiAtInstant(nextSunriseMs);
    const pradoshEarly = getTithiAtInstant(pradoshEarlyMs);
    const pradoshLate = getTithiAtInstant(pradoshLateMs);
    const nishita = getTithiAtInstant(nishitaMs);

    const calUdaya = computeHinduCalendarDetails(sunriseMs, dateStr, udaya.tithiIndex);
    const calPradoshEarly = computeHinduCalendarDetails(pradoshEarlyMs, dateStr, pradoshEarly.tithiIndex);
    const calPradoshLate =
      pradoshLate.tithiIndex === pradoshEarly.tithiIndex
        ? calPradoshEarly
        : computeHinduCalendarDetails(pradoshLateMs, dateStr, pradoshLate.tithiIndex);
    const calNishita = computeHinduCalendarDetails(nishitaMs, dateStr, nishita.tithiIndex);

    // Detect Kshaya Tithi (a Tithi that begins after today's sunrise and ends before tomorrow's sunrise)
    const isKshayaNext = (nextDayUdaya.tithiIndex - udaya.tithiIndex + 30) % 30 === 2;
    let kshayaSample: ReturnType<typeof getTithiAtInstant> | null = null;
    let calKshaya: ReturnType<typeof computeHinduCalendarDetails> | null = null;
    if (isKshayaNext) {
      const targetIdx = (udaya.tithiIndex + 1) % 30;
      const probeFractions = [0.5, 0.35, 0.65, 0.25, 0.75, 0.15, 0.85];
      for (const frac of probeFractions) {
        const probeMs = Math.round(sunriseMs + (nextSunriseMs - sunriseMs) * frac);
        const probe = getTithiAtInstant(probeMs);
        if (probe.tithiIndex === targetIdx) {
          kshayaSample = probe;
          calKshaya = computeHinduCalendarDetails(probeMs, dateStr, probe.tithiIndex);
          break;
        }
      }
    }

    const udayaCandidates: Array<{
      sample: ReturnType<typeof getTithiAtInstant>;
      cal: ReturnType<typeof computeHinduCalendarDetails>;
      isKshaya: boolean;
    }> = [{ sample: udaya, cal: calUdaya, isKshaya: false }];
    if (kshayaSample && calKshaya) {
      udayaCandidates.push({ sample: kshayaSample, cal: calKshaya, isKshaya: true });
    }

    const pradoshCandidates =
      pradoshLate.tithiIndex === pradoshEarly.tithiIndex
        ? [{ sample: pradoshEarly, cal: calPradoshEarly }]
        : [
            { sample: pradoshEarly, cal: calPradoshEarly },
            { sample: pradoshLate, cal: calPradoshLate },
          ];

    // 1. Check Major Annual Lunar Festivals (skipped in Adhika Masa per traditional Dharma Shastra rules)
    for (const rule of ANNUAL_LUNAR_FESTIVAL_RULES) {
      const candidates =
        rule.evalMode === 'pradosh'
          ? pradoshCandidates.map((c) => ({ ...c, isKshaya: false }))
          : rule.evalMode === 'nishita'
            ? [{ sample: nishita, cal: calNishita, isKshaya: false }]
            : udayaCandidates;

      for (const { sample, cal, isKshaya } of candidates) {
        if (cal.isAdhikaMaas) continue;
        if (
          cal.purnimantaMaas === rule.purnimantaMaas &&
          sample.paksha === rule.paksha &&
          sample.tithiInPaksha === rule.tithiInPaksha
        ) {
          const baseNote =
            rule.conventionNote ||
            `Purnimanta ${cal.purnimantaMaas} (Amanta ${cal.amantaMaas}), Drik Panchang rules.`;
          const kshayaNote = isKshaya
            ? ' Kshaya Tithi (begins after sunrise and ends before next sunrise).'
            : '';
          addFestival({
            id: `${dateStr}-${rule.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            name: rule.name,
            date: dateStr,
            dateFormatted,
            weekday,
            paksha: sample.paksha,
            tithi: sample.tithiName,
            lunarMonthPurnimanta: cal.purnimantaMaas,
            lunarMonthAmanta: cal.amantaMaas,
            daysRemaining: offset,
            category: rule.category,
            conventionNote: `${baseNote}${kshayaNote}${polarSuffix}`,
          });
          break;
        }
      }
    }

    // 2. Recurring Monthly Vrats & Lunar Observances
    // Ekadashi (Udaya Tithi 11, including Kshaya Ekadashi)
    for (const { sample, cal, isKshaya } of udayaCandidates) {
      if (sample.tithiInPaksha === 11) {
        const ekadashiName = `${cal.purnimantaMaas} ${sample.paksha === 'Shukla Paksha' ? 'Shukla' : 'Krishna'} Ekadashi`;
        const alreadyNamed = festivals.some((f) => f.date === dateStr && f.name.includes('Ekadashi'));
        if (!alreadyNamed) {
          addFestival({
            id: `${dateStr}-ekadashi`,
            name: ekadashiName,
            date: dateStr,
            dateFormatted,
            weekday,
            paksha: sample.paksha,
            tithi: sample.tithiName,
            lunarMonthPurnimanta: cal.purnimantaMaas,
            lunarMonthAmanta: cal.amantaMaas,
            daysRemaining: offset,
            category: 'Vrat & Fast',
            conventionNote: `Observed on ${isKshaya ? 'Kshaya' : 'Udaya'} Ekadashi Tithi per Smarta Drik Panchang convention.${polarSuffix}`,
          });
        }
      }
    }

    // Pradosh Vrat (Trayodashi prevailing during evening Pradosh Kaal)
    for (const { sample, cal } of pradoshCandidates) {
      if (sample.tithiInPaksha === 13) {
        addFestival({
          id: `${dateStr}-pradosh-${sample.paksha === 'Shukla Paksha' ? 'shukla' : 'krishna'}`,
          name: `Pradosh Vrat (${sample.paksha === 'Shukla Paksha' ? 'Shukla' : 'Krishna'})`,
          date: dateStr,
          dateFormatted,
          weekday,
          paksha: sample.paksha,
          tithi: sample.tithiName,
          lunarMonthPurnimanta: cal.purnimantaMaas,
          lunarMonthAmanta: cal.amantaMaas,
          daysRemaining: offset,
          category: 'Vrat & Fast',
          conventionNote: `Observed when Trayodashi Tithi prevails during evening Pradosh Kaal.${polarSuffix}`,
        });
        break;
      }
    }

    // Masik Shivaratri (Krishna Chaturdashi at local solar Nishita, excluding Maha Shivaratri)
    if (nishita.paksha === 'Krishna Paksha' && nishita.tithiInPaksha === 14) {
      const isMaha = festivals.some((f) => f.date === dateStr && f.name === 'Maha Shivaratri');
      if (!isMaha) {
        addFestival({
          id: `${dateStr}-masik-shivaratri`,
          name: 'Masik Shivaratri',
          date: dateStr,
          dateFormatted,
          weekday,
          paksha: nishita.paksha,
          tithi: nishita.tithiName,
          lunarMonthPurnimanta: calNishita.purnimantaMaas,
          lunarMonthAmanta: calNishita.amantaMaas,
          daysRemaining: offset,
          category: 'Vrat & Fast',
          conventionNote: `Observed on Krishna Chaturdashi during local solar Nishita Kaal.${polarSuffix}`,
        });
      }
    }

    // Sankashti Chaturthi (Krishna Chaturthi in evening)
    for (const { sample, cal } of pradoshCandidates) {
      if (sample.paksha === 'Krishna Paksha' && sample.tithiInPaksha === 4) {
        const isKarwa = festivals.some((f) => f.date === dateStr && f.name === 'Karwa Chauth');
        if (!isKarwa) {
          addFestival({
            id: `${dateStr}-sankashti-chaturthi`,
            name: 'Sankashti Chaturthi',
            date: dateStr,
            dateFormatted,
            weekday,
            paksha: sample.paksha,
            tithi: sample.tithiName,
            lunarMonthPurnimanta: cal.purnimantaMaas,
            lunarMonthAmanta: cal.amantaMaas,
            daysRemaining: offset,
            category: 'Vrat & Fast',
            conventionNote: `Observed on Krishna Paksha Chaturthi during moonrise/evening.${polarSuffix}`,
          });
        }
        break;
      }
    }

    // Purnima (Shukla 15) & Amavasya (Krishna 15), including Kshaya Tithi cases
    for (const { sample, cal, isKshaya } of udayaCandidates) {
      if (sample.paksha === 'Shukla Paksha' && sample.tithiInPaksha === 15) {
        const alreadyMajor = festivals.some((f) => f.date === dateStr && f.tithi === 'Purnima');
        if (!alreadyMajor) {
          addFestival({
            id: `${dateStr}-purnima`,
            name: `${cal.purnimantaMaas} Purnima`,
            date: dateStr,
            dateFormatted,
            weekday,
            paksha: sample.paksha,
            tithi: sample.tithiName,
            lunarMonthPurnimanta: cal.purnimantaMaas,
            lunarMonthAmanta: cal.amantaMaas,
            daysRemaining: offset,
            category: 'Lunar Observance',
            conventionNote: `Full Moon observance in both Purnimanta and Amanta calendars.${isKshaya ? ' Kshaya Tithi.' : ''}${polarSuffix}`,
          });
        }
      }

      if (sample.paksha === 'Krishna Paksha' && sample.tithiInPaksha === 15) {
        const alreadyMajor = festivals.some((f) => f.date === dateStr && f.tithi === 'Amavasya');
        if (!alreadyMajor) {
          addFestival({
            id: `${dateStr}-amavasya`,
            name: `${cal.purnimantaMaas} Amavasya`,
            date: dateStr,
            dateFormatted,
            weekday,
            paksha: sample.paksha,
            tithi: sample.tithiName,
            lunarMonthPurnimanta: cal.purnimantaMaas,
            lunarMonthAmanta: cal.amantaMaas,
            daysRemaining: offset,
            category: 'Lunar Observance',
            conventionNote: `New Moon day (Purnimanta ${cal.purnimantaMaas} / Amanta ${cal.amantaMaas}).${isKshaya ? ' Kshaya Tithi.' : ''}${polarSuffix}`,
          });
        }
      }
    }

    // 3. Solar Sankranti (sidereal Sun changes Rashi during this local civil day)
    const startSunSign = Math.floor(getSunMoonLongitudes(dayStartMs).siderealSun / 30) % 12;
    const endSunSign = Math.floor(getSunMoonLongitudes(dayEndMs - 1000).siderealSun / 30) % 12;
    if (startSunSign !== endSunSign) {
      const sankrantiName = SANKRANTI_NAMES[endSunSign] || `${ZODIAC_SIGNS[endSunSign].hi} Sankranti`;
      addFestival({
        id: `${dateStr}-sankranti-${endSunSign}`,
        name: sankrantiName,
        date: dateStr,
        dateFormatted,
        weekday,
        paksha: udaya.paksha,
        tithi: udaya.tithiName,
        lunarMonthPurnimanta: calUdaya.purnimantaMaas,
        lunarMonthAmanta: calUdaya.amantaMaas,
        daysRemaining: offset,
        category: endSunSign === 9 ? 'Major Festival' : 'Solar Sankranti',
        conventionNote: `Sidereal Sun enters ${ZODIAC_SIGNS[endSunSign].hi} (${ZODIAC_SIGNS[endSunSign].en}) under Lahiri Ayanamsha.`,
      });
    }
  }

  // Sort chronologically, prioritizing major festivals when two fall on the same date
  const priorityWeight: Record<FestivalCategory, number> = {
    'Major Festival': 0,
    'Solar Sankranti': 1,
    'Vrat & Fast': 2,
    'Lunar Observance': 3,
  };

  festivals.sort((a, b) => {
    if (a.daysRemaining !== b.daysRemaining) return a.daysRemaining - b.daysRemaining;
    return priorityWeight[a.category] - priorityWeight[b.category];
  });

  return {
    fromDate,
    daysScanned: days,
    location: {
      city,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      timezoneId,
    },
    regionalConvention:
      'North Indian Purnimanta (Drik Ganita / Lahiri Chitrapaksha); Amanta month also listed for regional clarity.',
    festivals: festivals.slice(0, limit),
  };
}
