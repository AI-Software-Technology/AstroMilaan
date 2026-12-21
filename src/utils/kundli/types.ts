export type Gender = 'male' | 'female' | 'other';

export interface BirthDetails {
  fullName: string;
  gender?: Gender;
  dob: string; // YYYY-MM-DD
  tob: string; // HH:MM (24h)
  timeUnknown: boolean;
  place: string;
  state?: string;
  country?: string;
  lat: number;
  lng: number;
  /** Optional IANA timezone identifier (e.g. 'Asia/Kolkata', 'America/New_York'). Resolved from lat/lng if omitted. */
  timezoneId?: string;
  /** Legacy numeric offset fallback in hours (overridden when IANA timezone resolves historically). */
  timezone: number;
  language: 'en' | 'hi';
  /** Optional reference transit date ISO string (YYYY-MM-DD) for reproducible transit & Sade Sati tests */
  transitDate?: string;
}

export interface ResolvedTimeInfo {
  ianaTimezone: string;
  utcOffsetHours: number;
  utcOffsetFormatted: string;
  isDst: boolean;
  localDateTimeIso: string;
  utcIso: string;
  julianDayUT: number;
  julianDayTT: number;
  deltaTSeconds: number;
  timeResolutionMethod: 'iana-historical' | 'manual-offset-fallback';
  warnings: string[];
}

export interface PlanetPosition {
  name: string;
  hindiName: string;
  sign: string;
  hindiSign: string;
  signIndex: number; // 0 = Aries .. 11 = Pisces
  signLord: string;
  nakshatra: string;
  nakshatraIndex: number; // 0..26
  nakshatraLord: string;
  pada: number;
  degree: string;
  rawDegree: number; // degree within sign 0..30
  siderealLongitude: number; // 0..360 Lahiri
  tropicalLongitude: number; // 0..360 apparent ecliptic of date
  latitude: number; // ecliptic latitude
  speedDegPerDay: number;
  house: number | null; // 1..12 Whole Sign Vedic house, null if timeUnknown
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: 'Exalted' | 'Moolatrikona' | 'Own Sign' | 'Friendly' | 'Neutral' | 'Enemy' | 'Debilitated';
  state: string;
  status: string;
}

export interface PanchangDetails {
  tithi: string;
  tithiNumber: number;
  paksha: 'Shukla' | 'Krishna';
  karana: string;
  yoga: string;
  nakshatra: string;
  nakshatraLord: string;
  pada: number;
  sunrise: string;
  sunset: string;
  vaara: string;
  vaaraLord: string;
  civilWeekday: string;
  ascendantSign?: string;
  ascendantLord?: string;
  approximateDueToUnknownTime?: boolean;
}

export interface AvakhadaDetails {
  varna: string;
  vashya: string;
  yoni: string;
  gana: string;
  nadi: string;
  rashi: string;
  rashiLord: string;
  charan: number;
  tatva: string;
  nameAlphabet: string;
  paya: string;
  yunja: string;
  approximateDueToUnknownTime?: boolean;
}

export interface KpPlanetRow {
  planet: string;
  kpLongitude: number;
  degree: string;
  cusp: number | null; // Placidus house occupied (1..12), null if timeUnknown
  sign: string;
  signLord: string;
  star: string;
  starLord: string;
  subLord: string;
  subSubLord: string;
  isRetrograde: boolean;
}

export interface KpCuspRow {
  cuspNumber: number;
  kpLongitude: number;
  degree: string;
  sign: string;
  signLord: string;
  star: string;
  starLord: string;
  subLord: string;
  subSubLord: string;
}

export interface KpSignificatorRow {
  house: number;
  levelA: string[]; // Planets in star of occupants
  levelB: string[]; // Occupants of house
  levelC: string[]; // Planets in star of cusp lord
  levelD: string[]; // Cusp sign lord
  allSignificators: string[];
}

export interface BhavChalitRow {
  house: number;
  cuspDegree: string;
  cuspSign: string;
  planets: string[];
}

export interface SookshmaPeriod {
  planet: string;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  durationDays: number;
  isCurrent: boolean;
}

export interface PratyantarPeriod {
  planet: string;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  durationDays: number;
  isCurrent: boolean;
  sookshmas: SookshmaPeriod[];
}

export interface AntardashaPeriod {
  planet: string;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  durationDays: number;
  isCurrent: boolean;
  pratyantars: PratyantarPeriod[];
}

export interface MahadashaPeriod {
  planet: string;
  hindiPlanet: string;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  isCurrent: boolean;
  durationYears: number;
  antardashas: AntardashaPeriod[];
}

export interface YoginiAntardashaPeriod {
  yogini: string;
  rulingPlanet: string;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  isCurrent: boolean;
}

export interface YoginiPeriod {
  yogini: string;
  hindiName: string;
  rulingPlanet: string;
  durationYears: number;
  startDate: string;
  endDate: string;
  startIso: string;
  endIso: string;
  isCurrent: boolean;
  antardashas: YoginiAntardashaPeriod[];
}

export interface ShadbalaRow {
  planet: string;
  sthaanaBala: number;
  kaalaBala: number;
  digBala: number;
  cheshtaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalShadbala: number;
  rupas: number;
  requiredRupas: number;
  ratio: number;
  ranking: number;
  ishtaPhala: number;
}

export interface BhavbalaRow {
  house: number;
  sign: string;
  lord: string;
  bhavadhipatiBala: number;
  bhavaDigBala: number;
  bhavaDrishtiBala: number;
  totalVirupas: number;
  bhavaBalaRupas: number;
  ratio: number;
  ranking: number;
}

export interface DivisionalChartEntry {
  code: string;
  name: string;
  purpose: string;
  ascendantSignIndex: number | null; // 0..11, null when timeUnknown
  ascendantSign: string | null;
  /** Sign-based placements (0 = Aries .. 11 = Pisces) -> planet names */
  signMap: Record<number, string[]>;
  /** House-based placements (1..12 relative to divisional Ascendant); empty if timeUnknown */
  houseMap: Record<number, string[]>;
  planetSigns: Record<string, { sign: string; signIndex: number; house: number | null }>;
  ascendantUnavailableReason?: string;
}

export interface YogaResult {
  name: string;
  hindiName: string;
  detectionRule: string;
  relevantPlanets: string[];
  relevantSignsOrHouses: string[];
  present: boolean;
  status: 'Present' | 'Not Present' | 'Conditional' | 'Inconclusive';
  description: string;
  effect: string;
}

export interface DoshaResult {
  name: string;
  hindiName: string;
  status: 'Present' | 'Not Present' | 'Conditional' | 'Inconclusive';
  calculationBasis: string;
  relevantPositions: string[];
  cancellationFactors: string[];
  description: string;
}

export interface RudrakshaRemedy {
  mukhi: string;
  rulingPlanet: string;
  traditionalBasis: string;
  howToWear: string;
  mantra: string;
  precautions: string;
}

export interface GemstoneRemedy {
  category: 'Life Stone' | 'Lucky Gemstone' | 'Fortune Stone';
  gemstone: string;
  hindiName: string;
  rulingPlanet: string;
  houseRuled: number | null;
  available: boolean;
  traditionalReason: string;
  wearingMethod: string;
  caution: string;
}

export interface FreeReportSections {
  disclaimer: string;
  general: {
    ascendantPredictions: string;
    planetaryPredictions: { planet: string; placement: string; interpretation: string }[];
    personality: string;
    career: string;
    finance: string;
    marriageAndRelationships: string;
    education: string;
    family: string;
    generalWellBeing: string;
    dashaPredictions: string;
    yogaCombinations: string;
  };
  remedies: {
    rudraksha: RudrakshaRemedy;
    gemstones: GemstoneRemedy[];
    unavailableNote?: string;
  };
  dosha: DoshaResult[];
}

export interface UnknownTimeLimitations {
  isTimeUnknown: boolean;
  moonSignChangesDuringDay: boolean;
  moonSignRange: string[];
  moonNakshatraChangesDuringDay: boolean;
  moonNakshatraRange: string[];
  unavailableFeatures: string[];
  explanation: string;
}

export interface CalculationMetadata {
  engineName: string;
  engineVersion: string;
  ephemerisLibrary: string;
  ephemerisLicense: string;
  ephemerisModel: string;
  nodeConvention: 'Mean Node (IAU/Meeus Ch. 47)';
  ayanamsha: string;
  lahiriAyanamshaDeg: number;
  kpAyanamsha: string;
  kpAyanamshaDeg: number;
  vedicHouseSystem: string;
  kpHouseSystem: string;
  dashaYearLengthDays: number;
  calculatedAt: string;
  ianaTimezone: string;
  timeZoneUsed: number;
  utcIso: string;
  julianDay: number;
  julianDayTT: number;
  transitDateUsed: string;
  calculationAccuracyTolerance: string;
}

export interface CanonicalKundliReport {
  id: string;
  generatedAt: string;
  birthDetails: BirthDetails;
  details: BirthDetails; // Backward-compatibility alias
  timeInfo: ResolvedTimeInfo;
  unknownTimeLimitations: UnknownTimeLimitations;
  panchang: PanchangDetails;
  avakhada: AvakhadaDetails;
  planetaryPositions: PlanetPosition[];
  transitPositions: PlanetPosition[];
  ascendant: {
    available: boolean;
    sign: string;
    hindiSign: string;
    signIndex: number | null;
    degree: string;
    siderealLongitude: number | null;
    lord: string;
    nakshatra: string;
    pada: number | null;
  };
  moonSign: string;
  sunSign: string;
  /** House-based (1..12) D1 chart when birth time known; empty when timeUnknown */
  d1Chart: Record<number, string[]>;
  /** House-based (1..12) D9 chart when birth time known; empty when timeUnknown */
  d9Chart: Record<number, string[]>;
  /** Backward-compatible map of divisional code -> house map (1..12) */
  divisionalCharts: Record<string, Record<number, string[]>>;
  /** Complete structured D1-D60 divisional chart dataset (both sign-based and house-based) */
  divisionalChartDetails: Record<string, DivisionalChartEntry>;
  /** SAV bindus keyed by sign (1=Aries..12=Pisces) AND house-indexed when Lagna known */
  savBindus: Record<number, number>;
  savTotal: number;
  savBySign: Record<number, number>; // 0=Aries..11=Pisces
  bavBindus: Record<string, Record<number, number>>;
  bavTotals: Record<string, number>;
  ashtakvargaMeta: {
    convention: string;
    includesLagna: boolean;
    note?: string;
  };
  kpRulingPlanets: {
    available: boolean;
    ascSignLord: string;
    ascStarLord: string;
    ascSubLord: string;
    moonSignLord: string;
    moonStarLord: string;
    moonSubLord: string;
    dayLord: string;
    note?: string;
  };
  kpPlanets: KpPlanetRow[];
  kpCusps: KpCuspRow[];
  kpSignificators: KpSignificatorRow[];
  bhavChalit: BhavChalitRow[];
  kpUnavailableReason?: string;
  currentMahadasha: string;
  currentAntardasha: string;
  mahadashas: MahadashaPeriod[];
  yoginiDashas: YoginiPeriod[];
  dasha: {
    currentMahadasha: string;
    currentAntardasha: string;
    dashaBalanceAtBirth: string;
    mahadashas: MahadashaPeriod[];
    yoginiDashas: YoginiPeriod[];
    approximateDueToUnknownTime: boolean;
    note?: string;
  };
  shadbala: ShadbalaRow[];
  bavbala: BhavbalaRow[];
  strengthUnavailableReason?: string;
  yogas: YogaResult[];
  doshas: DoshaResult[];
  freeReport: FreeReportSections;
  // Backward-compatible flat fields derived from freeReport
  predictions: {
    personality: string;
    career: string;
    finance: string;
    relationships: string;
    health: string;
    spirituality: string;
  };
  housePredictions: {
    house: number;
    title: string;
    summary: string;
  }[];
  remedies: {
    gemstone: string;
    rudraksha: string;
    mantra: string;
    charity: string;
  };
  metadata: CalculationMetadata;
}

export type KundliReport = CanonicalKundliReport;
