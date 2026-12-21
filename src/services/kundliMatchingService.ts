/**
 * ASTRO MILAAN — Kundli Matching Service
 *
 * Maps Groom & Bride birth data to verified 36-point Ashtakoota Guna Milan scores,
 * separate Lagna & Moon Manglik statuses, Nadi & Bhakoot compatibility, and structured
 * card-display models. Reuses the canonical `calculateKundliMatching` engine and
 * `/api/kundli/cities` search.
 */

import {
  calculateKundliMatching,
  KundliMatchingReport,
  KootaItem,
  KootaCompatibilityLevel,
  ScoreBandKey,
  PartnerSummary,
  ManglikComparison,
  PartnerManglikDetail,
  NadiDoshaAnalysis,
  BhakootDoshaAnalysis,
  GanaCompatibilityAnalysis,
  SupportedChartComparison,
} from '../utils/kundli/matchingEngine';
import { BirthDetails } from '../utils/kundli/types';

export type {
  KundliMatchingReport,
  KootaItem,
  KootaCompatibilityLevel,
  ScoreBandKey,
  PartnerSummary,
  ManglikComparison,
  PartnerManglikDetail,
  NadiDoshaAnalysis,
  BhakootDoshaAnalysis,
  GanaCompatibilityAnalysis,
  SupportedChartComparison,
};

export type StatusTone = 'positive' | 'moderate' | 'caution' | 'alert';

export interface MatchingCityOption {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  source?: string;
}

export interface PartnerBirthInput {
  fullName: string;
  gender: 'male' | 'female' | 'other';
  dob: string;
  tob: string;
  timeUnknown: boolean;
  country: string;
  state: string;
  place: string;
  lat: string;
  lng: string;
  timezoneId: string;
}

export interface PartnerValidationErrors {
  fullName?: string;
  dob?: string;
  tob?: string;
  place?: string;
  lat?: string;
  lng?: string;
  timezoneId?: string;
}

export interface KootaScoreCardModel {
  id: KootaItem['id'];
  name: string;
  hindiName: string;
  obtainedPoints: number;
  maxPoints: number;
  percentage: number;
  groomValue: string;
  brideValue: string;
  compatibilityResult: KootaCompatibilityLevel;
  tone: StatusTone;
  explanation: string;
  traditionalSignificance: string;
  uncertainDueToTime?: boolean;
}

export interface ManglikStatusCardModel {
  houseConvention: string;
  overallStatus: ManglikComparison['overallStatus'];
  tone: StatusTone;
  groom: PartnerManglikDetail;
  bride: PartnerManglikDetail;
  summary: string;
  moonChartComparisonNote: string;
  cancellationRulesEvaluated: string[];
}

export interface NadiCompatibilityCardModel {
  doshaStatus: NadiDoshaAnalysis['doshaStatus'];
  tone: StatusTone;
  groomNadi: string;
  brideNadi: string;
  obtainedPoints: number;
  maxPoints: 8;
  isSameNadi: boolean;
  cancellationRulesApplied: string[];
  explanation: string;
}

export interface KundliMatchingCardViewModels {
  totalScore: number;
  maxScore: 36;
  percentage: number;
  scoreBand: ScoreBandKey;
  scoreBandTitle: string;
  scoreBandDescription: string;
  kootaCards: KootaScoreCardModel[];
  manglikCard: ManglikStatusCardModel;
  nadiCard: NadiCompatibilityCardModel;
}

export const DEFAULT_GROOM_INPUT: PartnerBirthInput = {
  fullName: '',
  gender: 'male',
  dob: '',
  tob: '',
  timeUnknown: false,
  country: 'India',
  state: 'Delhi',
  place: 'New Delhi',
  lat: '28.6139',
  lng: '77.2090',
  timezoneId: 'Asia/Kolkata',
};

export const DEFAULT_BRIDE_INPUT: PartnerBirthInput = {
  fullName: '',
  gender: 'female',
  dob: '',
  tob: '',
  timeUnknown: false,
  country: 'India',
  state: 'Maharashtra',
  place: 'Mumbai',
  lat: '19.0760',
  lng: '72.8777',
  timezoneId: 'Asia/Kolkata',
};

function isValidStrictDate(dob: string): { valid: boolean; message?: string } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!match) return { valid: false, message: 'Please select a valid date of birth (YYYY-MM-DD).' };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1850 || year > 2100) {
    return { valid: false, message: 'Birth year must be between 1850 and 2100.' };
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return { valid: false, message: 'Please enter a valid calendar month and day.' };
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return { valid: false, message: `Date "${dob}" does not exist on the calendar.` };
  }
  return { valid: true };
}

function isValidStrictTime(tob: string): { valid: boolean; message?: string } {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(tob);
  if (!match) {
    return { valid: false, message: 'Enter birth time (HH:MM) or select Unknown Birth Time.' };
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] !== undefined ? Number(match[3]) : 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return { valid: false, message: 'Birth time must be between 00:00 and 23:59.' };
  }
  return { valid: true };
}

function isValidTimezoneIdentifier(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function validatePartnerBirthInput(form: PartnerBirthInput): PartnerValidationErrors {
  const errors: PartnerValidationErrors = {};

  if (!form.fullName.trim()) {
    errors.fullName = 'Please enter full name.';
  } else if (form.fullName.trim().length < 2) {
    errors.fullName = 'Name must be at least 2 characters.';
  }

  const dobCheck = isValidStrictDate(form.dob.trim());
  if (!dobCheck.valid) {
    errors.dob = dobCheck.message;
  }

  if (!form.timeUnknown) {
    const tobCheck = isValidStrictTime(form.tob.trim());
    if (!tobCheck.valid) {
      errors.tob = tobCheck.message;
    }
  }

  if (!form.place.trim()) {
    errors.place = 'Please choose or enter birth city.';
  }

  const latNum = Number(form.lat);
  if (!form.lat.trim() || !Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
    errors.lat = 'Latitude must be between -90 and 90.';
  }

  const lngNum = Number(form.lng);
  if (!form.lng.trim() || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
    errors.lng = 'Longitude must be between -180 and 180.';
  }

  const tzTrimmed = form.timezoneId.trim();
  if (tzTrimmed && !isValidTimezoneIdentifier(tzTrimmed)) {
    errors.timezoneId = 'Enter a valid IANA timezone (e.g. Asia/Kolkata, Europe/London).';
  }

  return errors;
}

export function isPartnerInputValid(form: PartnerBirthInput): boolean {
  return Object.keys(validatePartnerBirthInput(form)).length === 0;
}

export function toBirthDetailsPayload(
  form: PartnerBirthInput,
  language: 'en' | 'hi' = 'en'
): BirthDetails {
  const strictUnknown = form.timeUnknown === true;
  return {
    fullName: form.fullName.trim(),
    gender: form.gender,
    dob: form.dob.trim(),
    tob: strictUnknown ? '12:00' : form.tob.trim(),
    timeUnknown: strictUnknown,
    place: form.place.trim(),
    state: form.state.trim() || undefined,
    country: form.country.trim() || undefined,
    lat: Number(form.lat),
    lng: Number(form.lng),
    timezone: 0,
    timezoneId: form.timezoneId.trim() || undefined,
    language,
  };
}

/**
 * Pure local mapping from Groom & Bride birth data to the 36-point Ashtakoota Guna Milan report.
 */
export function mapBirthDataToAshtakoota(
  groom: PartnerBirthInput,
  bride: PartnerBirthInput,
  language: 'en' | 'hi' = 'en'
): KundliMatchingReport {
  const groomErrors = validatePartnerBirthInput(groom);
  const brideErrors = validatePartnerBirthInput(bride);
  if (Object.keys(groomErrors).length > 0 || Object.keys(brideErrors).length > 0) {
    throw new Error('Please provide valid birth details for both Groom and Bride.');
  }
  return calculateKundliMatching(
    toBirthDetailsPayload(groom, language),
    toBirthDetailsPayload(bride, language),
    language
  );
}

function summarizeChartDiagnostic(
  chart: KundliMatchingReport['groomCharts']['D1'] | null | undefined,
  timeUnknown: boolean,
  chartLabel: 'D1' | 'D9'
) {
  if (!chart) {
    return {
      present: false,
      valid: false,
      code: chartLabel,
      reason:
        chartLabel === 'D9' && timeUnknown
          ? 'Withheld intentionally: timeUnknown=true (D9 requires exact birth time)'
          : 'Chart object missing from response',
    };
  }
  const signMapKeys = chart.signMap ? Object.keys(chart.signMap).length : 0;
  const houseMapKeys = chart.houseMap ? Object.keys(chart.houseMap).length : 0;
  const signPlanets = chart.signMap
    ? Object.values(chart.signMap).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0)
    : 0;
  const housePlanets = chart.houseMap
    ? Object.values(chart.houseMap).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0)
    : 0;
  return {
    present: true,
    valid: signMapKeys === 12 && houseMapKeys === 12 && signPlanets > 0,
    code: chart.code,
    ascendantSign: chart.ascendantSign,
    ascendantSignIndex: chart.ascendantSignIndex,
    signMapKeys,
    houseMapKeys,
    signPlanets,
    housePlanets,
  };
}

/**
 * Primary server-backed calculation via POST /api/kundli-matching/calculate.
 */
export async function calculateKundliMatchingReport(
  groom: PartnerBirthInput,
  bride: PartnerBirthInput,
  language: 'en' | 'hi' = 'en'
): Promise<KundliMatchingReport> {
  const groomPayload = toBirthDetailsPayload(groom, language);
  const bridePayload = toBirthDetailsPayload(bride, language);

  console.info('[KundliMatchingService] Dispatching /api/kundli-matching/calculate', {
    language,
    groom: {
      dob: groomPayload.dob,
      tob: groomPayload.tob,
      timeUnknown: groomPayload.timeUnknown,
      lat: groomPayload.lat,
      lng: groomPayload.lng,
      timezoneId: groomPayload.timezoneId,
    },
    bride: {
      dob: bridePayload.dob,
      tob: bridePayload.tob,
      timeUnknown: bridePayload.timeUnknown,
      lat: bridePayload.lat,
      lng: bridePayload.lng,
      timezoneId: bridePayload.timezoneId,
    },
  });

  const response = await fetch('/api/kundli-matching/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      groom: groomPayload,
      bride: bridePayload,
      language,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('[KundliMatchingService] /calculate error response', {
      status: response.status,
      error: data?.error,
    });
    throw new Error(data?.error || 'Unable to compute Kundli Matching at this time.');
  }

  const report = data.report as KundliMatchingReport;
  console.info('[KundliMatchingService] Received /calculate chart payload verification', {
    totalScore: report?.totalScore,
    groomTimeUnknown: report?.groom?.timeUnknown,
    groomD9Available: report?.groom?.d9Available,
    groomD1: summarizeChartDiagnostic(report?.groomCharts?.D1, Boolean(report?.groom?.timeUnknown), 'D1'),
    groomD9: summarizeChartDiagnostic(report?.groomCharts?.D9, Boolean(report?.groom?.timeUnknown), 'D9'),
    brideTimeUnknown: report?.bride?.timeUnknown,
    brideD9Available: report?.bride?.d9Available,
    brideD1: summarizeChartDiagnostic(report?.brideCharts?.D1, Boolean(report?.bride?.timeUnknown), 'D1'),
    brideD9: summarizeChartDiagnostic(report?.brideCharts?.D9, Boolean(report?.bride?.timeUnknown), 'D9'),
  });

  return report;
}

/**
 * Generates and downloads the Unicode Kundli Matching PDF via POST /api/kundli-matching/pdf.
 */
export async function fetchKundliMatchingPdf(
  groom: PartnerBirthInput,
  bride: PartnerBirthInput,
  options: {
    language?: 'en' | 'hi';
    chartStyle?: 'north' | 'south';
    transitDate?: string;
    generatedAt?: string;
  } = {}
): Promise<{ blob: Blob; filename: string }> {
  const language = options.language ?? 'en';
  const chartStyle = options.chartStyle ?? 'north';
  const groomPayload = toBirthDetailsPayload(groom, language);
  const bridePayload = toBirthDetailsPayload(bride, language);

  console.info('[KundliMatchingService] Dispatching /api/kundli-matching/pdf', {
    language,
    chartStyle,
    transitDate: options.transitDate,
    generatedAt: options.generatedAt,
    groom: {
      dob: groomPayload.dob,
      tob: groomPayload.tob,
      timeUnknown: groomPayload.timeUnknown,
      lat: groomPayload.lat,
      lng: groomPayload.lng,
      timezoneId: groomPayload.timezoneId,
    },
    bride: {
      dob: bridePayload.dob,
      tob: bridePayload.tob,
      timeUnknown: bridePayload.timeUnknown,
      lat: bridePayload.lat,
      lng: bridePayload.lng,
      timezoneId: bridePayload.timezoneId,
    },
  });

  const response = await fetch('/api/kundli-matching/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      groom: groomPayload,
      bride: bridePayload,
      language,
      chartStyle,
      ...(options.transitDate ? { transitDate: options.transitDate } : {}),
      ...(options.generatedAt ? { generatedAt: options.generatedAt } : {}),
    }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    console.error('[KundliMatchingService] /pdf error response', {
      status: response.status,
      error: errData?.error,
    });
    throw new Error(errData?.error || 'Failed to generate Kundli Matching PDF report.');
  }

  const blob = await response.blob();
  console.info('[KundliMatchingService] Received binary PDF blob', {
    sizeBytes: blob.size,
    type: blob.type,
    chartStyle,
    language,
  });
  const gSafe = groom.fullName.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28) || 'Groom';
  const bSafe = bride.fullName.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28) || 'Bride';
  return {
    blob,
    filename: `AstroMilaan_Kundli_Matching_${gSafe}_${bSafe}.pdf`,
  };
}

/**
 * Shared city search backed by the existing Free Kundli geocoder & IANA timezone endpoint.
 */
export async function searchMatchingCities(
  query: string,
  signal?: AbortSignal
): Promise<MatchingCityOption[]> {
  const res = await fetch(`/api/kundli/cities?q=${encodeURIComponent(query.trim())}`, {
    signal,
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.cities) ? (data.cities as MatchingCityOption[]) : [];
}

function kootaLevelToTone(level: KootaCompatibilityLevel): StatusTone {
  switch (level) {
    case 'Excellent':
      return 'positive';
    case 'Good':
      return 'moderate';
    case 'Average':
      return 'caution';
    case 'Low':
      return 'alert';
  }
}

/**
 * Maps a canonical KundliMatchingReport to structured card view models for
 * all 8 Kootas, Manglik status, and Nadi compatibility.
 */
export function buildMatchingCardViewModels(
  report: KundliMatchingReport
): KundliMatchingCardViewModels {
  const kootaCards: KootaScoreCardModel[] = report.kootas.map(k => ({
    id: k.id,
    name: k.name,
    hindiName: k.hindiName,
    obtainedPoints: k.obtainedPoints,
    maxPoints: k.maxPoints,
    percentage: Math.round((k.obtainedPoints / k.maxPoints) * 100),
    groomValue: k.groomValue,
    brideValue: k.brideValue,
    compatibilityResult: k.compatibilityResult,
    tone: kootaLevelToTone(k.compatibilityResult),
    explanation: k.explanation,
    traditionalSignificance: k.traditionalSignificance,
    uncertainDueToTime: k.uncertainDueToTime,
  }));

  const manglikTone: StatusTone =
    report.manglikAnalysis.overallStatus === 'Compatible' ||
    report.manglikAnalysis.overallStatus === 'Balanced (Both Active Manglik)'
      ? 'positive'
      : report.manglikAnalysis.overallStatus === 'Mismatch Noted'
        ? 'alert'
        : 'caution';

  const nadiTone: StatusTone =
    report.nadiAnalysis.doshaStatus === 'Not Present'
      ? 'positive'
      : report.nadiAnalysis.doshaStatus === 'Cancellation Indicated' ||
          report.nadiAnalysis.doshaStatus === 'Requires Astrologer Review'
        ? 'caution'
        : 'alert';

  return {
    totalScore: report.totalScore,
    maxScore: report.maxScore,
    percentage: report.percentage,
    scoreBand: report.scoreBand,
    scoreBandTitle: report.scoreBandTitle,
    scoreBandDescription: report.scoreBandDescription,
    kootaCards,
    manglikCard: {
      houseConvention: report.manglikAnalysis.houseConvention,
      overallStatus: report.manglikAnalysis.overallStatus,
      tone: manglikTone,
      groom: report.manglikAnalysis.groom,
      bride: report.manglikAnalysis.bride,
      summary: report.manglikAnalysis.summary,
      moonChartComparisonNote: report.manglikAnalysis.moonChartComparisonNote,
      cancellationRulesEvaluated: report.manglikAnalysis.cancellationRulesEvaluated,
    },
    nadiCard: {
      doshaStatus: report.nadiAnalysis.doshaStatus,
      tone: nadiTone,
      groomNadi: report.nadiAnalysis.groomNadi,
      brideNadi: report.nadiAnalysis.brideNadi,
      obtainedPoints: report.nadiAnalysis.obtainedPoints,
      maxPoints: report.nadiAnalysis.maxPoints,
      isSameNadi: report.nadiAnalysis.isSameNadi,
      cancellationRulesApplied: report.nadiAnalysis.cancellationRulesApplied,
      explanation: report.nadiAnalysis.explanation,
    },
  };
}
