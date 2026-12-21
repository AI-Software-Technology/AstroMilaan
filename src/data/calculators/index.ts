import { CalculatorPageMeta } from './calculatorTypes';
import { CALCULATORS_CONTENT_PART_1 } from './calculatorsContentPart1';
import { CALCULATORS_CONTENT_PART_2 } from './calculatorsContentPart2';

export * from './calculatorTypes';

export const ALL_CALCULATORS_META: CalculatorPageMeta[] = [
  ...CALCULATORS_CONTENT_PART_1,
  ...CALCULATORS_CONTENT_PART_2,
];

export const CALCULATORS_META_MAP: Record<string, CalculatorPageMeta> = Object.fromEntries(
  ALL_CALCULATORS_META.map(item => [item.slug, item])
);

export function getCalculatorMetaBySlug(slug: string): CalculatorPageMeta | undefined {
  return CALCULATORS_META_MAP[slug];
}

export interface CoreAstrologyServiceLink {
  id: string;
  title: string;
  subtitle: string;
  targetType: 'subpage' | 'compatibility' | 'tarot' | 'horoscope';
  targetSlug: string;
}

export const ASTRO_MILAAN_CORE_SERVICES: CoreAstrologyServiceLink[] = [
  {
    id: 'free-kundli',
    title: 'Free Janam Kundli',
    subtitle: 'Full 16-divisional Vedic birth chart, KP system, Ashtakvarga, and Export PDF report.',
    targetType: 'subpage',
    targetSlug: 'free-kundli',
  },
  {
    id: 'kundli-matching',
    title: 'Kundli Matching (36-Guna)',
    subtitle: 'Authentic Ashtakoota Guna Milan and Manglik verification for marriage harmony.',
    targetType: 'subpage',
    targetSlug: 'kundli-matching',
  },
  {
    id: 'today-panchang',
    title: 'Today Panchang',
    subtitle: 'Live city-based Tithi, Nakshatra, Yoga, Karana, Rahu Kaal, and sunrise timings.',
    targetType: 'subpage',
    targetSlug: 'today-panchang',
  },
  {
    id: 'shubh-muhurat',
    title: 'Shubh Muhurat 2026–27',
    subtitle: 'Auspicious dates and PDF export for marriage, Griha Pravesh, and milestones.',
    targetType: 'subpage',
    targetSlug: 'shubh-muhurat',
  },
  {
    id: 'zodiac-compatibility',
    title: 'Zodiac Compatibility',
    subtitle: 'Explore all 144 sun-sign compatibility pairings and elemental dynamics.',
    targetType: 'compatibility',
    targetSlug: '/compatibility',
  },
  {
    id: 'tarot-reading',
    title: 'Free Tarot Readings',
    subtitle: 'Mindful One-Card, Three-Card, Love, and Yes/No Tarot spreads.',
    targetType: 'tarot',
    targetSlug: '/tarot',
  },
];
