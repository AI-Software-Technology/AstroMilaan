import { ZodiacSignSlug } from './index';

export interface PersonFormInput {
  fullName: string;
  dateOfBirth: string; // YYYY-MM-DD or DD/MM/YYYY
  timeOfBirth?: string; // HH:mm or HH:MM AM/PM
  zodiacSign?: ZodiacSignSlug | '';
}

export type ZodiacElement = 'Fire' | 'Earth' | 'Air' | 'Water';
export type ZodiacModality = 'Cardinal' | 'Fixed' | 'Mutable';

export interface ZodiacExtendedMeta {
  slug: ZodiacSignSlug;
  name: string;
  glyph: string;
  element: ZodiacElement;
  modality: ZodiacModality;
  startMonth: number; // 1-12
  startDay: number;
  endMonth: number;
  endDay: number;
}

export interface CompatibilityDimensionScore {
  key: 'loveEnergy' | 'communication' | 'emotionalBond';
  title: string;
  score: number;
  explanation: string;
  iconUrl: string;
}

export interface PersonCalculatedProfile {
  name: string;
  dob: string;
  time?: string;
  sign: ZodiacSignSlug;
  signName: string;
  glyph: string;
  element: ZodiacElement;
  modality: ZodiacModality;
  lifePathNumber: number;
  nameNumber: number;
  timeMinutes?: number;
}

export interface CompatibilityResult {
  overallScore: number;
  headline: string;
  summary: string;
  person1: PersonCalculatedProfile;
  person2: PersonCalculatedProfile;
  breakdown: {
    loveEnergy: CompatibilityDimensionScore;
    communication: CompatibilityDimensionScore;
    emotionalBond: CompatibilityDimensionScore;
  };
  weightsUsed: {
    zodiac: number;
    birthDate: number;
    name: number;
    birthTime?: number;
  };
  calculatedAt: string;
}

export interface FormValidationErrors {
  person1Name?: string;
  person1Dob?: string;
  person2Name?: string;
  person2Dob?: string;
  general?: string;
}

export interface SignMismatchWarning {
  personIndex: 1 | 2;
  personName: string;
  derivedSign: ZodiacSignSlug;
  selectedSign: ZodiacSignSlug;
}
