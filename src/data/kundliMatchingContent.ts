/**
 * ASTRO MILAAN — Original Educational Content, Structured Guides & FAQs
 * for the Free Kundli Matching (Kundli Milan) Online Page.
 *
 * All prose is 100% original to ASTRO MILAAN, written with respect for classical
 * Jyotish traditions while maintaining clear, transparent boundaries around
 * traditional interpretation vs. astronomical computation.
 */

export interface AshtakootaSummaryRow {
  koota: string;
  hindi: string;
  maxPoints: number;
  focusArea: string;
  keyBasis: string;
}

export interface KootaGuideItem {
  id: string;
  title: string;
  maxPoints: number;
  summary: string;
  howItWorks: string;
}

export interface DoshaGuideItem {
  id: string;
  title: string;
  category: 'Ashtakoota Dosha' | 'Planetary / Natal Chart Dosha' | 'Separate Chart Consideration';
  overview: string;
  matchingContext: string;
  automatedStatus: string;
}

export interface ScoreBandGuide {
  range: string;
  label: string;
  tone: 'low' | 'moderate' | 'strong' | 'very-strong';
  meaning: string;
  nextStep: string;
}

export interface WhyChooseItem {
  title: string;
  description: string;
}

export interface DifferenceItem {
  title: string;
  description: string;
}

export interface MatchingFaqItem {
  question: string;
  answer: string;
}

export const HOW_IT_WORKS_STEPS: Array<{ step: string; title: string; detail: string }> = [
  {
    step: '01',
    title: 'Enter Both Birth Profiles',
    detail:
      'Provide full name, date of birth, birth time (or select Unknown Birth Time), and birth place for both Groom / Person 1 and Bride / Person 2.',
  },
  {
    step: '02',
    title: 'Resolve Coordinates & Historical Timezone',
    detail:
      'Astro Milaan resolves exact geographic latitude, longitude, and historical IANA timezone offsets—including Daylight Saving Time where applicable—to avoid solar-time drift.',
  },
  {
    step: '03',
    title: 'Compute Sidereal Planetary Longitudes',
    detail:
      'Using our verified VSOP87 astronomical engine and Lahiri (Chitrapaksha) Ayanamsha, both partners’ exact sidereal longitudes for the Sun, Moon, Mars, and other planets are calculated.',
  },
  {
    step: '04',
    title: 'Determine Moon Sign, Nakshatra & Pada',
    detail:
      'From each partner’s natal Moon longitude, the engine derives Janma Rashi (Moon Sign), Janma Nakshatra (lunar mansion), Nakshatra Pada (quarter), and Avakhada attributes.',
  },
  {
    step: '05',
    title: 'Score All Eight Ashtakoota Factors (36 Gunas)',
    detail:
      'Classical North Indian Ashtakoota tables evaluate Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, and Nadi to produce an exact, auditable score out of 36.',
  },
  {
    step: '06',
    title: 'Evaluate Doshas & Documented Cancellations',
    detail:
      'The engine checks Nadi Dosha, Bhakoot Dosha, Gana variance, and separate Lagna (primary) & Moon-chart (secondary) Manglik placements under the 5-house convention, flagging contested cases for astrologer review.',
  },
  {
    step: '07',
    title: 'Review Charts, Dasha & Downloadable Report',
    detail:
      'Examine both partners’ D1 Lagna and D9 Navamsa charts (withheld when birth time is unknown), Vimshottari Dasha periods, and download a formatted Unicode PDF report in English or Hindi + English terms.',
  },
];

export const ASHTAKOOTA_SUMMARY_TABLE: AshtakootaSummaryRow[] = [
  {
    koota: 'Varna',
    hindi: 'वर्ण',
    maxPoints: 1,
    focusArea: 'Inner orientation, values & work-life alignment',
    keyBasis: 'Moon sign Varna grouping (Brahmin, Kshatriya, Vaishya, Shudra)',
  },
  {
    koota: 'Vashya',
    hindi: 'वश्य',
    maxPoints: 2,
    focusArea: 'Mutual understanding, influence & cooperation',
    keyBasis: 'Moon sign Vashya class (Chatushpada, Manava, Jalachara, Vanachara, Keeta)',
  },
  {
    koota: 'Tara (Dina)',
    hindi: 'तारा / दिन',
    maxPoints: 3,
    focusArea: 'Shared rhythm, auspicious timing & day-to-day steadiness',
    keyBasis: 'Bidirectional 9-fold Nakshatra count between both natal Moons',
  },
  {
    koota: 'Yoni',
    hindi: 'योनि',
    maxPoints: 4,
    focusArea: 'Instinctive rapport, affection & physical harmony',
    keyBasis: '14 classical symbolic Yoni archetypes mapped to the 27 Nakshatras',
  },
  {
    koota: 'Graha Maitri',
    hindi: 'ग्रह मैत्री',
    maxPoints: 5,
    focusArea: 'Mental resonance, friendship & communication ease',
    keyBasis: 'Natural planetary friendship (Naisargika Maitri) between both Moon sign lords',
  },
  {
    koota: 'Gana',
    hindi: 'गण',
    maxPoints: 6,
    focusArea: 'Temperament, emotional style & lifestyle alignment',
    keyBasis: 'Threefold Nakshatra temperament: Deva, Manushya, or Rakshasa',
  },
  {
    koota: 'Bhakoot',
    hindi: 'भकूट',
    maxPoints: 7,
    focusArea: 'Long-term emotional flow, family well-being & shared growth',
    keyBasis: 'Relative house axis between both Moon signs (1/7, 2/12, 3/11, 4/10, 5/9, 6/8)',
  },
  {
    koota: 'Nadi',
    hindi: 'नाड़ी',
    maxPoints: 8,
    focusArea: 'Constitutional balance, vitality & lineage continuity',
    keyBasis: 'Threefold Nakshatra Nadi classification: Adi, Madhya, or Antya',
  },
];

export const EIGHT_KOOTAS_DETAIL: KootaGuideItem[] = [
  {
    id: 'varna',
    title: '1. Varna Koota (1 Point)',
    maxPoints: 1,
    summary: 'Reflects spiritual inclination, personal ideals, and ego balance within marriage.',
    howItWorks:
      'Each zodiac sign corresponds to one of four symbolic Varnas—Brahmin (water signs), Kshatriya (fire signs), Vaishya (earth signs), and Shudra (air signs). In classical Guna Milan, full weight is awarded when the groom’s Varna matches or stands equal to or above the bride’s Varna, symbolizing complementary values rather than social hierarchy.',
  },
  {
    id: 'vashya',
    title: '2. Vashya Koota (2 Points)',
    maxPoints: 2,
    summary: 'Evaluates mutual receptivity, magnetic attraction, and how naturally partners cooperate.',
    howItWorks:
      'Signs are grouped into five Vashya categories (Manava, Chatushpada, Jalachara, Vanachara, and Keeta). A classical 5×5 compatibility matrix awards 0, 0.5, 1, or 2 points based on how harmoniously the two partners’ Moon sign categories interact in shared decision-making.',
  },
  {
    id: 'tara',
    title: '3. Tara / Dina Koota (3 Points)',
    maxPoints: 3,
    summary: 'Looks at shared fortune, everyday ease, and mutual support through changing life phases.',
    howItWorks:
      'Tara counts the distance from the bride’s Nakshatra to the groom’s Nakshatra (and symmetrically in reverse), taking modulo 9 across the nine Taras (Janma, Sampat, Vipat, Kshema, Pratyari, Sadhaka, Naidhana (Vadha), Mitra, Ati-Mitra). Both directions auspicious yield 3 points, one direction yields 1.5 points, and neither yields 0.',
  },
  {
    id: 'yoni',
    title: '4. Yoni Koota (4 Points)',
    maxPoints: 4,
    summary: 'Represents natural warmth, instinctive closeness, and relational affection.',
    howItWorks:
      'Every Nakshatra maps to one of fourteen traditional animal archetypes (such as Horse, Elephant, Deer, Lion, or Serpent). Comparing both archetypes in the verified 14×14 symmetric Muhurta Chintamani Yoni matrix yields between 0 and 4 points depending on whether the pair is identical, friendly, neutral, unfriendly, or traditionally opposed.',
  },
  {
    id: 'graha-maitri',
    title: '5. Graha Maitri Koota (5 Points)',
    maxPoints: 5,
    summary: 'Measures intellectual rapport, everyday friendship, and emotional communication.',
    howItWorks:
      'Graha Maitri examines the natural relationship (Friend, Neutral, or Enemy) between the planetary rulers of both partners’ Moon signs. Strong planetary friendship helps couples talk through differences constructively and often softens lower scores in other Kootas.',
  },
  {
    id: 'gana',
    title: '6. Gana Koota (6 Points)',
    maxPoints: 6,
    summary: 'Highlights core temperament—how each partner responds to stress, warmth, and independence.',
    howItWorks:
      'Nakshatras belong to Deva (gentle and idealistic), Manushya (practical and balanced), or Rakshasa (intense, direct, and self-reliant). Under the standard North Indian Groom-row × Bride-column table, matching Ganas earn 6 points, Manushya–Deva earns 6 and Deva–Manushya earns 5, while Rakshasa cross-pairings score 0 or 1 and call for conscious communication.',
  },
  {
    id: 'bhakoot',
    title: '7. Bhakoot Koota (7 Points)',
    maxPoints: 7,
    summary: 'Assesses emotional rhythm, domestic contentment, and shared long-term stability.',
    howItWorks:
      'Bhakoot inspects the relative house axis between the two Moon signs. Axes of 1/1, 1/7, 3/11, and 4/10 receive full 7 points. Axes of 2/12, 5/9, and 6/8 score 0 points and are traditionally termed Bhakoot Dosha. Classical texts (Muhurta Chintamani) specify cancellation checks when both signs share the same lord, mutual natural-friend lords (Graha Maitri 5/5), or supportive Navamsa (D9) lunar lordship when exact birth times are known. Astro Milaan keeps the raw 0/7 score intact and displays cancellations qualitatively.',
  },
  {
    id: 'nadi',
    title: '8. Nadi Koota (8 Points)',
    maxPoints: 8,
    summary: 'Carries the highest weight in Ashtakoota, symbolizing constitutional balance and vitality.',
    howItWorks:
      'Nakshatras are divided into Adi (Vata), Madhya (Pitta), and Antya (Kapha) Nadis. Different Nadis award the full 8 points. Identical Nadis score 0 and flag Nadi Dosha, yet classical scriptures (Muhurta Chintamani) outline exceptions such as same Moon sign with different Nakshatras, same Nakshatra with different Moon signs, or non-Vedha different Padas (when birth times are known; Pada pairs 1–4 and 2–3 form Pada Vedha and are flagged for astrologer review rather than automatically cancelled).',
  },
];

export const DOSHAS_GUIDE: DoshaGuideItem[] = [
  {
    id: 'manglik-dosha',
    title: 'Manglik Dosha (Kuja Dosha)',
    category: 'Planetary / Natal Chart Dosha',
    overview:
      'Evaluated outside the 36-point Ashtakoota score under the classical North Indian Parashari 5-house convention: Mars in the 1st, 4th, 7th, 8th, or 12th house from Lagna (primary), with Moon-chart Mars placement evaluated separately as a secondary reference. (House 2, used in certain regional 6-house schools, is not counted as a primary trigger here, though noted if Mars occupies House 2.)',
    matchingContext:
      'Traditional astrologers compare both charts side-by-side—distinguishing both-active Manglik balance, documented individual natal cancellations (own/exalted sign or benefic Jupiter aspect), and mixed/one-sided cases that require human astrologer review rather than automatic cancellation.',
    automatedStatus:
      'Lagna Manglik (primary) and Moon-chart Manglik (secondary) are computed separately; Lagna confirmation requires exact birth times for both partners.',
  },
  {
    id: 'nadi-dosha',
    title: 'Nadi Dosha',
    category: 'Ashtakoota Dosha',
    overview:
      'Occurs inside Ashtakoota when both partners share the same Nadi (Adi–Adi, Madhya–Madhya, or Antya–Antya), resulting in 0 out of 8 points for Nadi Koota.',
    matchingContext:
      'Classical authorities evaluate specific Nadi cancellation (Bhanga) rules—including different Nakshatras within the same Moon sign, different Moon signs within the same Nakshatra, or non-Vedha different Padas (verified only when exact birth times are provided; Pada Vedha pairs 1–4 and 2–3 are flagged for astrologer review).',
    automatedStatus: 'Calculated automatically with Muhurta Chintamani cancellation and Pada Vedha safeguards.',
  },
  {
    id: 'bhakoot-dosha',
    title: 'Bhakoot Dosha',
    category: 'Ashtakoota Dosha',
    overview:
      'Arises inside Ashtakoota when the two partners’ Moon signs fall in a 2/12 (Dwirdwadasha), 5/9 (Navapanchama), or 6/8 (Shadashtaka) relationship, awarding 0 out of 7 points.',
    matchingContext:
      'Bhakoot Dosha is traditionally regarded as mitigated when both Moon signs share the same ruler, when their lords are mutual natural friends (Graha Maitri 5/5), or when Navamsa (D9) Moon lords are friends (checked only when exact birth times are known). Raw 0/7 points remain unchanged in the numeric sum.',
    automatedStatus: 'Calculated automatically with exact Rashi axis, raw-score transparency, and time-safe cancellation checks.',
  },
  {
    id: 'gana-dosha',
    title: 'Gana Dosha',
    category: 'Ashtakoota Dosha',
    overview:
      'Occurs when two Nakshatra Ganas—most notably Deva and Rakshasa or certain Manushya and Rakshasa combinations—produce a 0 or 1 out of 6 score in Gana Koota.',
    matchingContext:
      'Rather than indicating incompatibility by itself, Gana variance highlights differing communication speeds and emotional styles. Strong Graha Maitri, favorable 7th-house planets, and mutual respect routinely bridge Gana differences.',
    automatedStatus: 'Calculated automatically within the 8-Koota breakdown and dedicated Gana section.',
  },
  {
    id: 'kaal-sarp-dosha',
    title: 'Kaal Sarp Dosha (Separate Natal Chart Check)',
    category: 'Separate Chart Consideration',
    overview:
      'Kaal Sarp Yoga/Dosha is not part of the 36-point Ashtakoota system. It is an individual natal-chart configuration checked by seeing whether all seven visible planets (Sun through Saturn) fall on one side of the Rahu–Ketu axis.',
    matchingContext:
      'In marriage review, astrologers treat Kaal Sarp strictly as an individual birth-chart observation rather than a Guna Milan penalty, weighing planetary strength and Dasha timing instead of alarming labels.',
    automatedStatus: 'Checked separately per individual chart using our existing Free Kundli engine and clearly separated from Guna Milan.',
  },
  {
    id: 'pitra-dosha',
    title: 'Pitra Dosha (Traditional Ancestral Chart Consideration)',
    category: 'Separate Chart Consideration',
    overview:
      'Pitra Dosha is a traditional individual natal-chart concept involving the Sun, Moon, 9th house, 9th lord, Saturn, and Rahu/Ketu—it is not part of Ashtakoota Guna Milan.',
    matchingContext:
      'Because different Jyotish lineages apply substantially different criteria to define Pitra Dosha, automated yes/no badges can be misleading. Astro Milaan does not fabricate an automated Pitra Dosha score and recommends human astrologer review if families specifically wish to study 9th-house or ancestral chart yogas.',
    automatedStatus: 'Educational reference only; not automatically scored—reviewable with a Vedic astrologer.',
  },
];

export const SCORE_BANDS_GUIDE: ScoreBandGuide[] = [
  {
    range: 'Below 18 / 36',
    label: 'Needs Deeper Chart Review',
    tone: 'low',
    meaning:
      'Indicates notable differences across several lunar Ashtakoota parameters. Traditionally, families look closely at why points were deducted—especially Nadi, Bhakoot, or Graha Maitri—before deciding.',
    nextStep:
      'Do not treat a score below 18 as a final rejection. Check Dosha cancellations, 7th-house dignity, Navamsa (D9) alignment, and consult a qualified Vedic astrologer.',
  },
  {
    range: '18 to 23.5 / 36',
    label: 'Workable & Average Compatibility',
    tone: 'moderate',
    meaning:
      'Historically considered the traditional baseline threshold (18 Gunas) for moving forward while paying mindful attention to specific Kootas that scored lower.',
    nextStep:
      'Review Manglik alignment, Graha Maitri (mental rapport), and individual Dasha periods to understand day-to-day strengths and growth areas.',
  },
  {
    range: '24 to 31.5 / 36',
    label: 'Strong Traditional Compatibility',
    tone: 'strong',
    meaning:
      'Signals well-rounded alignment across emotional temperament, mental friendship, and household rhythm within the classical Ashtakoota framework.',
    nextStep:
      'Still review both partners’ D1 and D9 charts, 7th-house strength, and Manglik status so important non-Ashtakoota details are not overlooked.',
  },
  {
    range: '32 to 36 / 36',
    label: 'Exceptionally High Guna Alignment',
    tone: 'very-strong',
    meaning:
      'Reflects rare, high mathematical harmony across almost all eight Kootas based on natal Moon signs and Nakshatras.',
    nextStep:
      'Even with a high Guna score, balanced marriage decisions still benefit from examining individual charts, Dasha periods, shared values, and real-world communication.',
  },
];

export const WHY_CHOOSE_ASTRO_MILAAN: WhyChooseItem[] = [
  {
    title: 'Verified Sidereal Ephemeris Calculation',
    description:
      'Powered by the same VSOP87 astronomical engine and Lahiri Chitrapaksha Ayanamsha used in Astro Milaan’s Free Kundli module—zero static placeholders.',
  },
  {
    title: 'Complete 36-Point Ashtakoota Transparency',
    description:
      'Displays all eight Kootas with exact Groom and Bride attributes, classical max/obtained scores, and an audited total that always equals the sum of all Kootas.',
  },
  {
    title: 'Honest Dosha & Cancellation Checks',
    description:
      'Evaluates Manglik, Nadi, Bhakoot, and Gana factors alongside widely recognized classical cancellation conditions rather than fear-based alerts.',
  },
  {
    title: 'Historical Timezone & DST Accuracy',
    description:
      'Uses IANA timezone resolution and geocoded city coordinates so births across India and worldwide account properly for historical offsets and Daylight Saving Time.',
  },
  {
    title: 'Respectful Handling of Unknown Birth Time',
    description:
      'If either partner does not know their exact birth time, Astro Milaan never invents an Ascendant or 7th house—clearly flagging time-dependent metrics instead.',
  },
  {
    title: 'North & South Indian Chart Styles',
    description:
      'View both partners’ D1 Lagna and D9 Navamsa charts side-by-side in either North Indian diamond or South Indian fixed-sign grid formats.',
  },
  {
    title: 'Clear, Jargon-Free Explanations',
    description:
      'Every score band, Koota, and Dosha card pairs traditional Vedic terminology with calm, practical English (with Hindi/Devanagari script support).',
  },
  {
    title: 'Downloadable Unicode PDF Report',
    description:
      'Generate a clean, multi-page PDF matching your on-screen results—complete with embedded Unicode fonts and vector D1/D9 charts for sharing with family or astrologers.',
  },
  {
    title: 'Privacy-First Stateless Matching',
    description:
      'Guest Kundli Matching runs on demand without saving personal birth dates, names, or birth times into database tables.',
  },
  {
    title: 'Direct Access to Vedic Astrologers',
    description:
      'When your charts show nuanced cancellations, low scores, or important timing questions, transition directly into Astro Milaan’s Consultation Directory.',
  },
];

export const HOW_ASTRO_MILAAN_DIFFERENT: DifferenceItem[] = [
  {
    title: 'Authentic Calculation Engine',
    description:
      'Instead of rough lookup approximations or name-only guesses, every match computes true astronomical longitudes for both birth dates, times, and geographic locations.',
  },
  {
    title: 'Clear Compatibility Breakdown',
    description:
      'Rather than giving only a single number out of 36, each of the eight Kootas explains the exact Groom and Bride trait, why points were awarded, and what it signifies.',
  },
  {
    title: 'Beyond Just a Raw Score',
    description:
      'Highlights D1 Lagna and D9 Navamsa charts, 7th-house lords, active Vimshottari Dasha periods, and Manglik comparisons alongside Guna Milan so you see the broader picture.',
  },
  {
    title: 'Honest Limitation Transparency',
    description:
      'Explicitly tells you what is astronomically calculated, what becomes provisional when birth time is unknown, and which traditional concepts require human astrologer review.',
  },
  {
    title: 'Balanced, Calm Interpretation',
    description:
      'Presents Doshas like Manglik, Nadi, or Bhakoot responsibly—highlighting classical cancellation checks and avoiding superstition, fear-mongering, or guaranteed claims.',
  },
  {
    title: 'Easy Navigation & Readable Layout',
    description:
      'Designed around warm cream, gold, and maroon visual clarity with scannable tables, structured summaries, and print-friendly typography on desktop and mobile.',
  },
  {
    title: 'Direct Path to Astrologer Consultation',
    description:
      'Integrates seamlessly with Astro Milaan’s existing Consultation Directory so couples and families can request personalized human chart interpretation anytime.',
  },
  {
    title: 'Dedicated PDF & Print Experience',
    description:
      'Produces a genuinely formatted PDF with embedded Noto Sans & Devanagari fonts and vector Kundli charts that mirror your on-screen compatibility report.',
  },
];

export const KUNDLI_MATCHING_FAQS: MatchingFaqItem[] = [
  {
    question: 'What is Kundli Matching?',
    answer:
      'Kundli Matching (also known as Kundli Milan, Patrika Milan, or Horoscope Matching) is a traditional Vedic astrology practice that compares the natal birth charts of two prospective marriage partners. It evaluates emotional rapport, communication, temperament, and long-term compatibility through the 36-point Ashtakoota Guna Milan system along with planetary factors such as Manglik placement, the 7th house, and the Navamsa (D9) chart.',
  },
  {
    question: 'What is a good Kundli Matching score out of 36?',
    answer:
      'Traditionally, a score of 18 or more out of 36 is considered the baseline threshold in North Indian Ashtakoota matching. Scores from 18 to 23.5 indicate workable compatibility, 24 to 31.5 indicate strong alignment, and 32 to 36 represent exceptionally high Guna agreement. However, classical astrologers never rely on the numeric score alone—they also weigh Dosha cancellations, 7th-house strength, Navamsa (D9) charts, and Dasha periods.',
  },
  {
    question: 'Is 18 Gunas enough for marriage?',
    answer:
      'In classical North Indian tradition, 18 Gunas is regarded as the minimum acceptable benchmark, provided there are no uncancelled major concerns and both individual charts show healthy relationship indicators. Many marriages fall in the 18 to 23.5 range when mental friendship (Graha Maitri), 7th-house strength, and mutual understanding are strong. Remember that Kundli Matching is a traditional cultural assessment rather than a scientific guarantee.',
  },
  {
    question: 'Can Kundli Matching be done without birth time?',
    answer:
      'A provisional lunar Ashtakoota score can still be calculated using date and place of birth if you check "Unknown Birth Time", because Moon sign and Nakshatra depend primarily on the birth date. However, if the Moon crosses a sign, Nakshatra, Pada, or 15° Vashya boundary during that day, affected Kootas are flagged as uncertain. In addition, Ascendant (Lagna), 7th house, D9 Navamsa chart and D9 Moon, D9 Bhakoot cancellation, Pada-based Nadi cancellation, definitive Lagna Manglik, and exact Antardasha timing are withheld until an accurate birth time is confirmed.',
  },
  {
    question: 'Is Kundli Matching by date of birth better than by name?',
    answer:
      'Yes. Matching strictly by birth date, birth time, and birth place uses actual astronomical longitudes to find each partner’s true natal Moon sign, Nakshatra, Pada, Ascendant, and planetary placements. Name-based matching guesses a Moon sign from the first letter of a spoken name, which often differs from a person’s actual Janma Rashi and cannot evaluate Mars placement, the 7th house, or Navamsa charts.',
  },
  {
    question: 'What is Ashtakoota Guna Milan?',
    answer:
      'Ashtakoota ("eight categories") Guna Milan is the classical North Indian system that assigns 36 total points across eight lunar compatibility factors: Varna (1), Vashya (2), Tara (3), Yoni (4), Graha Maitri (5), Gana (6), Bhakoot (7), and Nadi (8). Each factor is computed strictly from both partners’ natal Moon signs and Janma Nakshatras.',
  },
  {
    question: 'What happens if Nadi Dosha is present?',
    answer:
      'Nadi Dosha arises when both partners have the same Nadi (Adi, Madhya, or Antya), yielding 0 out of 8 points in Nadi Koota. Classical Vedic texts (Muhurta Chintamani) check documented exceptions—such as both partners sharing the same Moon sign in different Nakshatras, sharing the same Nakshatra in different Moon signs, or having non-Vedha different Padas when exact birth times are known. Pada pairs 1–4 and 2–3 involve Pada Vedha and are flagged for human astrologer review rather than automatically cancelled.',
  },
  {
    question: 'What is Bhakoot Dosha?',
    answer:
      'Bhakoot Dosha occurs when the two partners’ Moon signs stand in a 2/12, 5/9, or 6/8 house relationship, resulting in 0 out of 7 points for Bhakoot Koota. Classical astrology recognizes important cancellations when both Moon signs are ruled by the same planet, when their planetary lords are mutual natural friends (Graha Maitri 5/5), or when Navamsa (D9) Moon lords are friends (evaluated only when exact birth times are provided). Astro Milaan retains the raw 0/7 score in the numeric sum and displays cancellations separately.',
  },
  {
    question: 'What is Manglik Dosha in marriage matching?',
    answer:
      'Under the classical North Indian Parashari 5-house convention used by Astro Milaan, Manglik (Kuja) Dosha is evaluated when Mars occupies the 1st, 4th, 7th, 8th, or 12th house from Lagna (primary), with Moon-chart Mars placement reported separately as a secondary check. (Some regional 6-house traditions also include House 2, which Astro Milaan notes separately if Mars occupies House 2.) Matching both charts distinguishes both-active Manglik balance, documented individual natal cancellations (own/exalted Mars or Jupiter aspect), and mixed or one-sided cases that require human astrologer review rather than automatic cancellation.',
  },
  {
    question: 'Does Kundli Matching matter in love marriage?',
    answer:
      'Couples in love marriages often use Kundli Matching not to seek permission, but to gain perspective on communication styles, temperament differences, emotional rhythms, and upcoming Dasha periods. When approached constructively, chart comparison helps partners understand potential friction areas and prepare for long-term shared life together.',
  },
  {
    question: 'What if our Kundli Matching score is low?',
    answer:
      'A score below 18 does not automatically mean a relationship cannot thrive. First inspect which Kootas lost points and whether classical Nadi or Bhakoot cancellations apply. Next review both individual birth charts—especially the 7th house, 7th lord, Venus/Jupiter strength, D9 Navamsa, and active Dashas—ideally with a qualified Vedic astrologer for balanced, human guidance.',
  },
  {
    question: 'Does a high Kundli score guarantee a happy marriage?',
    answer:
      'No. Vedic astrology provides traditional symbolic insight, not scientific proof or guaranteed life outcomes. Even a high Guna Milan score of 30+ cannot replace mutual respect, honest communication, shared values, and conscious effort—and individual chart factors beyond Ashtakoota also matter.',
  },
  {
    question: 'What is the difference between North Indian and South Indian Kundli Matching?',
    answer:
      'North Indian matching primarily relies on the 36-point Ashtakoota Guna Milan system (eight Kootas), while South Indian traditions commonly use the 10-factor Dashakoota (Dasha Porutham) framework—evaluating factors such as Dina, Gana, Mahendra, Stree Deergha, Yoni, Rashi, Rashi Adhipati, Vasya, Rajju, and Vedha. Astro Milaan currently calculates the complete 36-point Ashtakoota system and renders both North Indian diamond and South Indian grid charts.',
  },
  {
    question: 'Why are the 7th house and Navamsa chart important?',
    answer:
      'Ashtakoota examines only the Moon’s position, whereas the 7th house (and its planetary lord) in the D1 Lagna chart represents partnership dynamics, commitment, and spouse traits. The D9 Navamsa chart is the primary divisional chart for marriage durability and inner planetary dignity—helping confirm whether promises seen in the D1 chart strengthen over time.',
  },
  {
    question: 'Can I consult an astrologer after checking my Kundli Matching report?',
    answer:
      'Yes. At any time—either from your generated Kundli Matching result or directly from this page—you can open Astro Milaan’s Consultation Directory to browse and connect with Vedic astrologers for a personalized reading of your charts, Dosha cancellations, and marriage timing.',
  },
];
