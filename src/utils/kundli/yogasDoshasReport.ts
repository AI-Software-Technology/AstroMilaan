/**
 * ASTRO MILAAN - Genuine Rule-Based Yogas, Doshas, Remedies & Personalized Free Report
 * Every Yoga, Dosha, remedy, and narrative section is computed directly from the chart's
 * actual planetary signs, houses, dignities, transits, and active Dasha periods.
 */
import { normalize360 } from './ephemeris';
import { ZODIAC_SIGNS } from './vedic';
import {
  DivisionalChartEntry,
  DoshaResult,
  FreeReportSections,
  GemstoneRemedy,
  PlanetPosition,
  RudrakshaRemedy,
  YogaResult,
} from './types';

function houseDistance(fromSign: number, toSign: number): number {
  return ((toSign - fromSign + 12) % 12) + 1;
}

/**
 * Evaluates classical Vedic Yogas strictly from actual planetary positions and houses.
 */
export function detectYogas(
  planets: PlanetPosition[],
  ascSignIndex: number | null,
  timeUnknown: boolean
): YogaResult[] {
  const byName = new Map(planets.map(p => [p.name, p]));
  const sun = byName.get('Sun')!;
  const moon = byName.get('Moon')!;
  const mars = byName.get('Mars')!;
  const mercury = byName.get('Mercury')!;
  const jupiter = byName.get('Jupiter')!;
  const venus = byName.get('Venus')!;
  const saturn = byName.get('Saturn')!;

  const yogas: YogaResult[] = [];

  // 1. Gajakesari Yoga: Jupiter in 1, 4, 7, or 10 from Moon
  const jupFromMoon = houseDistance(moon.signIndex, jupiter.signIndex);
  const gajaBase = [1, 4, 7, 10].includes(jupFromMoon);
  const gajaAfflicted = jupiter.dignity === 'Debilitated' || jupiter.isCombust;
  yogas.push({
    name: 'Gajakesari Yoga',
    hindiName: 'गजकेसरी योग',
    detectionRule: 'Jupiter placed in a Kendra (1st, 4th, 7th, or 10th sign) from the natal Moon, unafflicted by debilitation or combustion.',
    relevantPlanets: ['Moon', 'Jupiter'],
    relevantSignsOrHouses: [
      `Moon in ${moon.sign}${moon.house ? ` (House ${moon.house})` : ''}`,
      `Jupiter in ${jupiter.sign}${jupiter.house ? ` (House ${jupiter.house})` : ''} — ${jupFromMoon}th from Moon`,
    ],
    present: gajaBase && !gajaAfflicted,
    status: !gajaBase ? 'Not Present' : gajaAfflicted ? 'Conditional' : 'Present',
    description: gajaBase
      ? `Jupiter is in the ${jupFromMoon}th sign from Moon (${jupiter.sign} vs ${moon.sign})${gajaAfflicted ? ', though modified by Jupiter’s dignity/combustion' : ''}.`
      : `Jupiter is in the ${jupFromMoon}th sign from Moon, which is not a Kendra (1, 4, 7, or 10).`,
    effect: gajaBase && !gajaAfflicted
      ? 'Traditionally associated with sound judgment, ethical outlook, learning, and social goodwill.'
      : gajaBase
      ? 'Partially formed; classical texts note reduced expression when Jupiter is debilitated or combust.'
      : 'Not active in this birth chart.',
  });

  // 2. Budha-Aditya Yoga: Sun & Mercury in same sign
  const budhaSameSign = sun.signIndex === mercury.signIndex;
  const budhaCombust = mercury.isCombust;
  yogas.push({
    name: 'Budha-Aditya Yoga',
    hindiName: 'बुध-आदित्य योग',
    detectionRule: 'Sun and Mercury occupying the same zodiac sign (most expressive when Mercury is not deeply combust).',
    relevantPlanets: ['Sun', 'Mercury'],
    relevantSignsOrHouses: [
      `Sun in ${sun.sign} (${sun.degree})`,
      `Mercury in ${mercury.sign} (${mercury.degree})`,
    ],
    present: budhaSameSign && !budhaCombust,
    status: !budhaSameSign ? 'Not Present' : budhaCombust ? 'Conditional' : 'Present',
    description: budhaSameSign
      ? `Sun and Mercury share ${sun.sign}${budhaCombust ? ' (Mercury is combust near Sun, reducing classical strength)' : ' with healthy angular separation'}.`
      : `Sun is in ${sun.sign} while Mercury is in ${mercury.sign}.`,
    effect: budhaSameSign
      ? 'Traditionally linked to analytical clarity, communication aptitude, and structured problem-solving.'
      : 'Not active in this birth chart.',
  });

  // 3. Chandra-Mangal Yoga: Moon & Mars conjunct or in mutual 7th
  const marsFromMoon = houseDistance(moon.signIndex, mars.signIndex);
  const chandraMangal = marsFromMoon === 1 || marsFromMoon === 7;
  yogas.push({
    name: 'Chandra-Mangal Yoga',
    hindiName: 'चंद्र-मंगल योग',
    detectionRule: 'Moon and Mars either conjunct in the same sign or mutually opposing (7th sign from each other).',
    relevantPlanets: ['Moon', 'Mars'],
    relevantSignsOrHouses: [
      `Moon in ${moon.sign}`,
      `Mars in ${mars.sign} (${marsFromMoon}th from Moon)`,
    ],
    present: chandraMangal,
    status: chandraMangal ? 'Present' : 'Not Present',
    description: chandraMangal
      ? `Moon (${moon.sign}) and Mars (${mars.sign}) are in ${marsFromMoon === 1 ? 'conjunction' : 'mutual 7th opposition'}.`
      : `Moon (${moon.sign}) and Mars (${mars.sign}) are separated by ${marsFromMoon} signs.`,
    effect: chandraMangal
      ? 'Traditionally associated with commercial drive, enterprising spirit, and decisive resourcefulness.'
      : 'Not active in this birth chart.',
  });

  // 4. Pancha Mahapurusha Yogas (require Ascendant Kendras 1, 4, 7, 10 + Own/Exalted sign)
  const mahapurushaChecks = [
    { name: 'Ruchaka Yoga', hi: 'रुचक योग', planet: mars, trait: 'courage, discipline, and leadership' },
    { name: 'Bhadra Yoga', hi: 'भद्र योग', planet: mercury, trait: 'intellect, eloquence, and analytical acumen' },
    { name: 'Hamsa Yoga', hi: 'हंस योग', planet: jupiter, trait: 'wisdom, integrity, and philosophical insight' },
    { name: 'Malavya Yoga', hi: 'मालव्य योग', planet: venus, trait: 'artistic sensibility, harmony, and diplomacy' },
    { name: 'Sasa Yoga', hi: 'शश योग', planet: saturn, trait: 'perseverance, administrative steadiness, and responsibility' },
  ];

  for (const check of mahapurushaChecks) {
    const p = check.planet;
    const isStrongSign = ['Exalted', 'Moolatrikona', 'Own Sign'].includes(p.dignity);
    const inKendra = !timeUnknown && p.house !== null && [1, 4, 7, 10].includes(p.house);
    const status: YogaResult['status'] = timeUnknown
      ? (isStrongSign ? 'Inconclusive' : 'Not Present')
      : (isStrongSign && inKendra ? 'Present' : 'Not Present');

    yogas.push({
      name: check.name,
      hindiName: check.hi,
      detectionRule: `${p.name} in its own, Moolatrikona, or exaltation sign AND placed in a Kendra (1st, 4th, 7th, or 10th house from Lagna).`,
      relevantPlanets: [p.name],
      relevantSignsOrHouses: [
        `${p.name} in ${p.sign} (${p.dignity})${p.house ? `, House ${p.house}` : ', House unknown'}`,
      ],
      present: status === 'Present',
      status,
      description:
        status === 'Present'
          ? `${p.name} is ${p.dignity} in ${p.sign} in Kendra House ${p.house}.`
          : status === 'Inconclusive'
          ? `${p.name} is ${p.dignity} in ${p.sign}, but Kendra house placement cannot be verified without exact birth time.`
          : `${p.name} is in ${p.sign} (${p.dignity})${p.house ? ` in House ${p.house}` : ''}, not fulfilling both dignity and Kendra conditions.`,
      effect:
        status === 'Present'
          ? `One of the five Pancha Mahapurusha Yogas; traditionally linked to ${check.trait}.`
          : 'Not confirmed in this birth chart.',
    });
  }

  // 5. Kemadruma Yoga: No classical planet (excluding Sun, Rahu, Ketu) in 2nd or 12th from Moon
  const nonLumina = [mars, mercury, jupiter, venus, saturn];
  const adjacentToMoon = nonLumina.filter(p => {
    const d = houseDistance(moon.signIndex, p.signIndex);
    return d === 2 || d === 12;
  });
  const conjunctMoon = nonLumina.filter(p => p.signIndex === moon.signIndex);
  const planetInMoonKendra = nonLumina.some(p => [1, 4, 7, 10].includes(houseDistance(moon.signIndex, p.signIndex)));
  const kemaRaw = adjacentToMoon.length === 0 && conjunctMoon.length === 0;
  const kemaCancelled = kemaRaw && planetInMoonKendra;

  yogas.push({
    name: 'Kemadruma Yoga',
    hindiName: 'केमद्रुम योग',
    detectionRule: 'No planet among Mars, Mercury, Jupiter, Venus, or Saturn occupying the 2nd, 12th, or same sign as Moon (cancelled when planets occupy Kendras from Moon).',
    relevantPlanets: ['Moon', ...adjacentToMoon.map(p => p.name)],
    relevantSignsOrHouses: [`Moon in ${moon.sign}`],
    present: kemaRaw && !kemaCancelled,
    status: !kemaRaw ? 'Not Present' : kemaCancelled ? 'Conditional' : 'Present',
    description: !kemaRaw
      ? `Moon in ${moon.sign} is supported by adjacent/conjunct planetary placement (${[...adjacentToMoon, ...conjunctMoon].map(p => p.name).join(', ')}).`
      : kemaCancelled
      ? `2nd and 12th signs from Moon are empty, but classical cancellation applies because planets occupy Kendras from Moon.`
      : `2nd and 12th signs from Moon contain no classical planets and no Kendra cancellation applies.`,
    effect:
      kemaRaw && !kemaCancelled
        ? 'Traditionally interpreted as fostering self-reliance and periodic emotional introspection.'
        : kemaCancelled
        ? 'Classical cancellation (Kemadruma Bhanga) mitigates isolating tendencies.'
        : 'Not active in this birth chart.',
  });

  // 6. Viparita Raja Yoga: Lord of 6th, 8th, or 12th placed in 6th, 8th, or 12th
  if (!timeUnknown && ascSignIndex !== null) {
    const dusthanaHouses = [6, 8, 12];
    const matchingLords: string[] = [];
    for (const h of dusthanaHouses) {
      const signIdx = (ascSignIndex + h - 1) % 12;
      const lordName = ZODIAC_SIGNS[signIdx].lord;
      const lordPlanet = byName.get(lordName);
      if (lordPlanet && lordPlanet.house !== null && dusthanaHouses.includes(lordPlanet.house)) {
        matchingLords.push(`${lordName} (Lord of H${h} in H${lordPlanet.house})`);
      }
    }
    const hasViparita = matchingLords.length > 0;
    yogas.push({
      name: 'Viparita Raja Yoga',
      hindiName: 'विपरीत राज योग',
      detectionRule: 'Lord of the 6th, 8th, or 12th house placed within the 6th, 8th, or 12th house.',
      relevantPlanets: matchingLords.map(m => m.split(' ')[0]),
      relevantSignsOrHouses: hasViparita ? matchingLords : ['None of H6/H8/H12 lords occupy H6/H8/H12'],
      present: hasViparita,
      status: hasViparita ? 'Present' : 'Not Present',
      description: hasViparita
        ? `Formed by ${matchingLords.join('; ')}.`
        : 'None of the 6th, 8th, or 12th house lords occupy another dusthana house.',
      effect: hasViparita
        ? 'Traditionally associated with resilience and turning challenging circumstances into constructive gains.'
        : 'Not active in this birth chart.',
    });
  }

  return yogas;
}

/**
 * Evaluates Manglik Dosha, Kaal Sarp Dosha, and Transit Sade Sati strictly from real coordinates.
 */
export function detectDoshas(
  planets: PlanetPosition[],
  transitPlanets: PlanetPosition[],
  ascSignIndex: number | null,
  timeUnknown: boolean,
  transitDateUsed: string
): DoshaResult[] {
  const byName = new Map(planets.map(p => [p.name, p]));
  const mars = byName.get('Mars')!;
  const moon = byName.get('Moon')!;
  const jupiter = byName.get('Jupiter')!;
  const rahu = byName.get('Rahu')!;
  const ketu = byName.get('Ketu')!;

  const doshas: DoshaResult[] = [];

  // 1. MANGLIK (KUJA) DOSHA
  const manglikHouses = [1, 4, 7, 8, 12]; // Standard North Indian Parashari convention (2nd noted if applicable)
  const marsFromMoon = houseDistance(moon.signIndex, mars.signIndex);
  const marsInMoonManglik = manglikHouses.includes(marsFromMoon);

  if (timeUnknown || ascSignIndex === null || mars.house === null) {
    doshas.push({
      name: 'Manglik Dosha (Kuja Dosha)',
      hindiName: 'मांगलिक दोष',
      status: 'Inconclusive',
      calculationBasis: 'Evaluates Mars placement in Houses 1, 4, 7, 8, or 12 from Lagna (primary) and from Moon.',
      relevantPositions: [
        `Mars in ${mars.sign} (${mars.degree})`,
        `Mars is in the ${marsFromMoon}th sign from Moon (${moon.sign})`,
        'Lagna house unavailable (birth time unknown)',
      ],
      cancellationFactors: [
        marsInMoonManglik
          ? `Moon-chart indicator present (Mars in ${marsFromMoon}th from Moon), but primary Lagna Manglik status requires exact birth time.`
          : 'No Manglik indicator from Moon chart; Lagna confirmation requires exact birth time.',
      ],
      description:
        'Manglik Dosha cannot be conclusively determined without an exact birth time because Lagna house placement is primary in classical Vedic astrology.',
    });
  } else {
    const marsInLagnaManglik = manglikHouses.includes(mars.house);
    const cancellations: string[] = [];

    if (marsInLagnaManglik) {
      if (['Own Sign', 'Exalted', 'Moolatrikona'].includes(mars.dignity)) {
        cancellations.push(`Mars is ${mars.dignity} in ${mars.sign}, a widely cited classical cancellation factor.`);
      }
      if (
        (mars.house === 1 && mars.sign === 'Aries') ||
        (mars.house === 4 && mars.sign === 'Scorpio') ||
        (mars.house === 7 && (mars.sign === 'Capricorn' || mars.sign === 'Cancer')) ||
        (mars.house === 8 && mars.sign === 'Cancer') ||
        (mars.house === 12 && mars.sign === 'Sagittarius')
      ) {
        cancellations.push(`Specific sign-house exception applies (Mars in ${mars.sign} in House ${mars.house}).`);
      }
      const jupToMars = houseDistance(jupiter.signIndex, mars.signIndex);
      if ([1, 5, 7, 9].includes(jupToMars)) {
        cancellations.push(`Benefic Jupiter (${jupiter.sign}) conjuncts or casts a full aspect onto Mars.`);
      }
    }

    const status: DoshaResult['status'] = !marsInLagnaManglik
      ? 'Not Present'
      : cancellations.length > 0
      ? 'Conditional'
      : 'Present';

    doshas.push({
      name: 'Manglik Dosha (Kuja Dosha)',
      hindiName: 'मांगलिक दोष',
      status,
      calculationBasis: 'Parashari convention checking Mars in Houses 1, 4, 7, 8, or 12 from Lagna, cross-checked with Moon chart and classical cancellation rules.',
      relevantPositions: [
        `Mars in ${mars.sign} (${mars.degree}), House ${mars.house} from Lagna (${mars.dignity})`,
        `Mars in ${marsFromMoon}th sign from Moon (${moon.sign})`,
      ],
      cancellationFactors:
        cancellations.length > 0
          ? cancellations
          : marsInLagnaManglik
          ? ['No automatic sign-based or Jupiter-aspect cancellation detected in the natal chart.']
          : ['Not applicable (Mars is outside Manglik houses 1, 4, 7, 8, and 12 from Lagna).'],
      description:
        status === 'Not Present'
          ? `Mars occupies House ${mars.house} (${mars.sign}), which is outside the classical Manglik houses (1, 4, 7, 8, 12) from Lagna.`
          : status === 'Conditional'
          ? `Mars is placed in House ${mars.house} (${mars.sign}), triggering a Manglik indicator, but traditional mitigating/cancellation factors are present.`
          : `Mars occupies House ${mars.house} (${mars.sign}) from Lagna without standard sign or Jupiter-aspect cancellations. In traditional matchmaking, comparative partner-chart balance is reviewed rather than treating this as an absolute barrier.`,
    });
  }

  // 2. KAAL SARP DOSHA (Exact sidereal longitudinal hemisphere check against Rahu–Ketu axis)
  const classical7 = planets.filter(p => !['Rahu', 'Ketu'].includes(p.name));
  const rahuLon = rahu.siderealLongitude;
  const ketuLon = ketu.siderealLongitude;

  // Arc 1: Rahu -> Ketu going forward (0..180 deg from Rahu)
  // Arc 2: Ketu -> Rahu going forward (180..360 deg from Rahu)
  const inRahuToKetu = classical7.filter(p => {
    const diff = normalize360(p.siderealLongitude - rahuLon);
    return diff > 0 && diff < 180;
  });
  const inKetuToRahu = classical7.filter(p => {
    const diff = normalize360(p.siderealLongitude - rahuLon);
    return diff > 180 && diff < 360;
  });

  const allHemisphere1 = inRahuToKetu.length === 7;
  const allHemisphere2 = inKetuToRahu.length === 7;
  const kaalSarpPresent = allHemisphere1 || allHemisphere2;

  const kaalSarpTypes: Record<number, string> = {
    1: 'Anant', 2: 'Kulik', 3: 'Vasuki', 4: 'Shankhpal', 5: 'Padma', 6: 'Mahapadma',
    7: 'Takshak', 8: 'Karkotak', 9: 'Shankhchud', 10: 'Ghatak', 11: 'Vishdhar', 12: 'Sheshnag',
  };
  const ksType = rahu.house ? `${kaalSarpTypes[rahu.house]} Kaal Sarp` : 'Hemisphere Axis Pattern';

  // Check if any planet is conjunct Rahu or Ketu within 5 degrees (partial/borderline cancellation)
  const nearAxis = classical7.filter(p => {
    const dRahu = Math.min(normalize360(p.siderealLongitude - rahuLon), normalize360(rahuLon - p.siderealLongitude));
    const dKetu = Math.min(normalize360(p.siderealLongitude - ketuLon), normalize360(ketuLon - p.siderealLongitude));
    return dRahu <= 5 || dKetu <= 5;
  });

  const ksStatus: DoshaResult['status'] = !kaalSarpPresent
    ? 'Not Present'
    : nearAxis.length > 0
    ? 'Conditional'
    : 'Present';

  doshas.push({
    name: 'Kaal Sarp Dosha',
    hindiName: 'कालसर्प दोष',
    status: ksStatus,
    calculationBasis: 'Checks whether all seven classical planets (Sun through Saturn) lie strictly on one side of the Rahu–Ketu sidereal longitudinal axis.',
    relevantPositions: [
      `Rahu at ${rahu.sign} ${rahu.degree} (${rahuLon.toFixed(2)}°)${rahu.house ? `, House ${rahu.house}` : ''}`,
      `Ketu at ${ketu.sign} ${ketu.degree} (${ketuLon.toFixed(2)}°)${ketu.house ? `, House ${ketu.house}` : ''}`,
      `Rahu→Ketu arc: ${inRahuToKetu.map(p => p.name).join(', ') || 'None'} (${inRahuToKetu.length})`,
      `Ketu→Rahu arc: ${inKetuToRahu.map(p => p.name).join(', ') || 'None'} (${inKetuToRahu.length})`,
    ],
    cancellationFactors:
      ksStatus === 'Not Present'
        ? ['Planets occupy both sides of the Rahu–Ketu axis, breaking any unilateral hemmed configuration.']
        : nearAxis.length > 0
        ? [`Close conjunction within 5° of the nodal axis (${nearAxis.map(p => p.name).join(', ')}) creates a borderline/partial condition.`]
        : ['All seven planets fall strictly within one longitudinal hemisphere of the nodal axis.'],
    description:
      ksStatus === 'Not Present'
        ? `Not present: ${inRahuToKetu.length} planet(s) lie between Rahu and Ketu and ${inKetuToRahu.length} lie between Ketu and Rahu.`
        : `All seven classical planets fall on the ${allHemisphere1 ? 'Rahu-to-Ketu' : 'Ketu-to-Rahu'} side (${ksType}). Note that Kaal Sarp is a later interpretive tradition rather than a universal classical BPHS rule.`,
  });

  // 3. SADE SATI (Genuine Saturn Transit relative to Natal Moon Sign)
  const transitSaturn = transitPlanets.find(p => p.name === 'Saturn')!;
  const satFromNatalMoon = houseDistance(moon.signIndex, transitSaturn.signIndex);
  let sadeSatiStatus: DoshaResult['status'] = 'Not Present';
  let phaseLabel = 'Inactive';

  if (satFromNatalMoon === 12) {
    sadeSatiStatus = 'Present';
    phaseLabel = 'First Phase (Rising / Udaya — Saturn transiting 12th sign from Natal Moon)';
  } else if (satFromNatalMoon === 1) {
    sadeSatiStatus = 'Present';
    phaseLabel = 'Second Phase (Peak / Shikhar — Saturn transiting Natal Moon sign)';
  } else if (satFromNatalMoon === 2) {
    sadeSatiStatus = 'Present';
    phaseLabel = 'Third Phase (Setting / Asta — Saturn transiting 2nd sign from Natal Moon)';
  } else if (satFromNatalMoon === 4 || satFromNatalMoon === 8) {
    sadeSatiStatus = 'Conditional';
    phaseLabel = `Small Panoti / Dhaiya (Saturn transiting ${satFromNatalMoon}th sign from Natal Moon — not full Sade Sati)`;
  }

  doshas.push({
    name: 'Shani Sade Sati',
    hindiName: 'शनि साढ़ेसाती',
    status: sadeSatiStatus,
    calculationBasis: `Compares sidereal Saturn transit position on ${transitDateUsed} against the native’s natal Moon sign (${moon.sign}). Active when Saturn transits the 12th, 1st, or 2nd sign from natal Moon.`,
    relevantPositions: [
      `Natal Moon Sign: ${moon.sign} (${moon.degree})`,
      `Transit Saturn (${transitDateUsed}): ${transitSaturn.sign} (${transitSaturn.degree})${transitSaturn.isRetrograde ? ' [Retrograde]' : ''}`,
      `Transit Distance from Natal Moon: ${satFromNatalMoon}th sign`,
    ],
    cancellationFactors:
      sadeSatiStatus === 'Present'
        ? [
            ['Own Sign', 'Exalted', 'Moolatrikona'].includes(byName.get('Saturn')!.dignity)
              ? `Natal Saturn is ${byName.get('Saturn')!.dignity} in ${byName.get('Saturn')!.sign}, traditionally regarded as moderating Sade Sati intensity.`
              : 'Traditional texts emphasize discipline, patience, and ethical steadiness during Saturn transits.',
          ]
        : [`Saturn is currently in the ${satFromNatalMoon}th sign from natal Moon, outside the 12th/1st/2nd Sade Sati window.`],
    description:
      sadeSatiStatus === 'Present'
        ? `Currently active: ${phaseLabel}.`
        : sadeSatiStatus === 'Conditional'
        ? `${phaseLabel}. Full 7.5-year Sade Sati is not active.`
        : `Sade Sati is not active on ${transitDateUsed}. Transit Saturn in ${transitSaturn.sign} is in the ${satFromNatalMoon}th sign from your natal Moon in ${moon.sign}.`,
  });

  return doshas;
}

const RUDRAKSHA_BY_PLANET: Record<string, RudrakshaRemedy> = {
  Sun: {
    mukhi: '12 Mukhi (or 1 Mukhi) Rudraksha',
    rulingPlanet: 'Sun (Surya)',
    traditionalBasis: 'Associated with Solar vitality, clarity of purpose, and leadership in traditional Shiva Purana lore.',
    howToWear: 'Traditionally worn on a Sunday morning after bathing, strung in red silk or gold/silver capping.',
    mantra: 'Om Kraum Sraum Raum Namah',
    precautions: 'Remove before sleeping or bathing with harsh soaps; wear strictly as a personal spiritual practice.',
  },
  Moon: {
    mukhi: '2 Mukhi Rudraksha',
    rulingPlanet: 'Moon (Chandra)',
    traditionalBasis: 'Traditionally linked to Lunar emotional poise, harmony in partnerships, and mental calm.',
    howToWear: 'Traditionally worn on a Monday morning in white thread or silver capping.',
    mantra: 'Om Namah',
    precautions: 'Keep clean and dry; traditional spiritual symbol rather than medical or psychological treatment.',
  },
  Mars: {
    mukhi: '3 Mukhi Rudraksha',
    rulingPlanet: 'Mars (Mangal)',
    traditionalBasis: 'Associated with constructive energy, confidence, and transforming restlessness into focused action.',
    howToWear: 'Traditionally worn on a Tuesday morning in red silk thread.',
    mantra: 'Om Kleem Namah',
    precautions: 'Verify authenticity of natural beads; avoid wearing during strenuous physical contact sports.',
  },
  Mercury: {
    mukhi: '4 Mukhi Rudraksha',
    rulingPlanet: 'Mercury (Budha)',
    traditionalBasis: 'Traditionally associated with intellectual clarity, study, articulation, and creative synthesis.',
    howToWear: 'Traditionally worn on a Wednesday morning in yellow or green silk thread.',
    mantra: 'Om Hreem Namah',
    precautions: 'Keep clean with mild oil occasionally; intended for mindful focus and cultural devotion.',
  },
  Jupiter: {
    mukhi: '5 Mukhi Rudraksha',
    rulingPlanet: 'Jupiter (Guru)',
    traditionalBasis: 'Widely considered the most universally balanced Rudraksha, linked to wisdom, serenity, and ethical reflection.',
    howToWear: 'Traditionally worn on a Thursday morning in yellow thread or gold/silver setting.',
    mantra: 'Om Hreem Namah',
    precautions: 'Suitable for most individuals; maintain simple personal cleanliness when wearing.',
  },
  Venus: {
    mukhi: '6 Mukhi Rudraksha',
    rulingPlanet: 'Venus (Shukra)',
    traditionalBasis: 'Traditionally connected with artistic grace, balanced relationships, and grounded composure.',
    howToWear: 'Traditionally worn on a Friday morning in white silk thread or silver.',
    mantra: 'Om Hreem Hum Namah',
    precautions: 'Source certified natural beads; treat as a traditional devotional aid.',
  },
  Saturn: {
    mukhi: '7 Mukhi Rudraksha',
    rulingPlanet: 'Saturn (Shani)',
    traditionalBasis: 'Associated in traditional texts with patience, steady effort, and resilience during demanding cycles.',
    howToWear: 'Traditionally worn on a Saturday morning in black or dark blue silk thread.',
    mantra: 'Om Hum Namah',
    precautions: 'Ensure genuine natural clefts; view as a contemplative reminder of perseverance.',
  },
};

const GEMSTONE_BY_PLANET: Record<string, { name: string; hindi: string; metal: string; finger: string; day: string }> = {
  Sun: { name: 'Ruby', hindi: 'माणिक्य (Manikya)', metal: 'Gold or Copper', finger: 'Ring finger (right hand)', day: 'Sunday morning' },
  Moon: { name: 'Natural Pearl', hindi: 'मोती (Moti)', metal: 'Silver', finger: 'Little finger (right hand)', day: 'Monday morning' },
  Mars: { name: 'Red Coral', hindi: 'मूंगा (Moonga)', metal: 'Gold or Copper', finger: 'Ring finger (right hand)', day: 'Tuesday morning' },
  Mercury: { name: 'Emerald', hindi: 'पन्ना (Panna)', metal: 'Gold or Silver', finger: 'Little finger (right hand)', day: 'Wednesday morning' },
  Jupiter: { name: 'Yellow Sapphire', hindi: 'पुखराज (Pukhraj)', metal: 'Gold', finger: 'Index finger (right hand)', day: 'Thursday morning' },
  Venus: { name: 'Diamond / White Sapphire', hindi: 'हीरा / सफेद पुखराज', metal: 'Platinum or Silver', finger: 'Middle or Ring finger', day: 'Friday morning' },
  Saturn: { name: 'Blue Sapphire (with strict trial)', hindi: 'नीलम (Neelam)', metal: 'Silver or Panchdhatu', finger: 'Middle finger (right hand)', day: 'Saturday evening' },
};

const ASCENDANT_TRAITS: Record<string, string> = {
  Aries: 'initiative, forthright energy, and a strong drive to pioneer independent endeavors',
  Taurus: 'steadiness, practical artistry, loyalty, and appreciation for tangible security',
  Gemini: 'intellectual curiosity, versatility, communicative agility, and keen adaptability',
  Cancer: 'emotional depth, protective intuition, strong ties to home, and nurturing instincts',
  Leo: 'dignity, creative leadership, generosity, and principled self-expression',
  Virgo: 'analytical precision, methodical craftsmanship, service orientation, and discernment',
  Libra: 'diplomacy, aesthetic balance, collaborative fairness, and relational awareness',
  Scorpio: 'quiet intensity, investigative depth, resilience, and transformative determination',
  Sagittarius: 'philosophical vision, optimism, candor, and pursuit of higher knowledge',
  Capricorn: 'disciplined ambition, patience, structural organization, and enduring responsibility',
  Aquarius: 'original thinking, humanitarian perspective, independent ideals, and systems-level insight',
  Pisces: 'imagination, empathy, contemplative receptivity, and intuitive synthesis',
};

/**
 * Generates the complete 3-section Free Report (A. General, B. Remedies, C. Dosha)
 * directly derived from the actual calculated chart, D9 Navamsa, Yogas, Doshas, and current Dasha.
 */
export function buildFreeReport(
  planets: PlanetPosition[],
  ascSignIndex: number | null,
  d9Chart: DivisionalChartEntry,
  yogas: YogaResult[],
  doshas: DoshaResult[],
  currentMahadasha: string,
  currentAntardasha: string,
  timeUnknown: boolean
): {
  freeReport: FreeReportSections;
  housePredictions: { house: number; title: string; summary: string }[];
} {
  const byName = new Map(planets.map(p => [p.name, p]));
  const sun = byName.get('Sun')!;
  const moon = byName.get('Moon')!;
  const mars = byName.get('Mars')!;
  const mercury = byName.get('Mercury')!;
  const jupiter = byName.get('Jupiter')!;
  const venus = byName.get('Venus')!;
  const saturn = byName.get('Saturn')!;

  const ascSign = ascSignIndex !== null ? ZODIAC_SIGNS[ascSignIndex] : null;
  const lagnaLord = ascSign ? byName.get(ascSign.lord)! : null;

  const houseLord = (houseNum: number) => {
    if (ascSignIndex === null) return null;
    const sign = ZODIAC_SIGNS[(ascSignIndex + houseNum - 1) % 12];
    return { sign, planet: byName.get(sign.lord)! };
  };

  const planetsInHouse = (houseNum: number) =>
    timeUnknown ? [] : planets.filter(p => p.house === houseNum);

  // A. GENERAL PREDICTIONS
  const ascendantPredictions =
    !timeUnknown && ascSign && lagnaLord
      ? `Your Ascendant (Lagna) is ${ascSign.en} (${ascSign.hi}), ruled by ${ascSign.lord}. In traditional Vedic astrology, ${ascSign.en} rising is associated with ${ASCENDANT_TRAITS[ascSign.en]}. Your Lagna lord ${lagnaLord.name} is placed in ${lagnaLord.sign} in House ${lagnaLord.house} (${lagnaLord.dignity}${lagnaLord.isRetrograde ? ', Retrograde' : ''}), which channels your primary life focus toward ${houseTheme(lagnaLord.house!)}.`
      : `Ascendant (Lagna) prediction is unavailable because exact birth time was not provided. Birth-date planetary insights below are anchored on your Moon sign (${moon.sign}) and Sun sign (${sun.sign}).`;

  const planetaryPredictions = planets.map(p => {
    const houseClause = p.house !== null ? ` in House ${p.house} (${houseTheme(p.house)})` : ' (house unknown without birth time)';
    const retroClause = p.isRetrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? ' Retrograde motion traditionally turns its themes inward for deeper review.' : '';
    const combustClause = p.isCombust ? ' Close proximity to the Sun (combustion) traditionally moderates its overt expression.' : '';
    return {
      planet: `${p.name} (${p.hindiName})`,
      placement: `${p.sign} ${p.degree} • ${p.nakshatra} Pada ${p.pada} • ${p.dignity}${p.house ? ` • House ${p.house}` : ''}`,
      interpretation: `${p.name} is positioned in ${p.sign} (${p.dignity})${houseClause}, occupying ${p.nakshatra} Nakshatra (ruled by ${p.nakshatraLord}).${retroClause}${combustClause}`,
    };
  });

  const personality = !timeUnknown && ascSign
    ? `Combining ${ascSign.en} Ascendant with Moon in ${moon.sign} (${moon.nakshatra} Nakshatra) and Sun in ${sun.sign}, your chart blends ${ASCENDANT_TRAITS[ascSign.en]} with the emotional temperament of ${moon.sign} (ruled by ${moon.signLord}).`
    : `With Moon in ${moon.sign} (${moon.nakshatra} Nakshatra) and Sun in ${sun.sign} (${sun.nakshatra}), traditional Jyotish associates your temperament with ${ASCENDANT_TRAITS[moon.sign]} alongside ${sun.sign} core motivations.`;

  const h10 = houseLord(10);
  const h10Occupants = planetsInHouse(10);
  const career = h10
    ? `Your 10th house of career falls in ${h10.sign.en}, ruled by ${h10.planet.name} (placed in ${h10.planet.sign}, House ${h10.planet.house}, ${h10.planet.dignity}). ${
        h10Occupants.length > 0
          ? `Planets occupying the 10th house (${h10Occupants.map(p => `${p.name} in ${p.sign}`).join(', ')}) directly influence your professional style.`
          : `With no natal planets directly in the 10th house, career expression is primarily guided by ${h10.planet.name} and Saturn in ${saturn.sign} (House ${saturn.house}).`
      }`
    : `Without an exact birth time, 10th-house career cusps are unavailable. General vocational inclinations are traditionally read from Saturn in ${saturn.sign} (${saturn.dignity}), Sun in ${sun.sign}, and Mercury in ${mercury.sign}.`;

  const h2 = houseLord(2);
  const h11 = houseLord(11);
  const finance = h2 && h11
    ? `Financial foundations are evaluated through the 2nd house (${h2.sign.en}, lord ${h2.planet.name} in House ${h2.planet.house}, ${h2.planet.dignity}) and 11th house of gains (${h11.sign.en}, lord ${h11.planet.name} in House ${h11.planet.house}, ${h11.planet.dignity}), alongside Jupiter in ${jupiter.sign} (House ${jupiter.house}).`
    : `Financial houses (2nd and 11th) depend on birth time. On a sign level, traditional significators Jupiter in ${jupiter.sign} (${jupiter.dignity}) and Venus in ${venus.sign} (${venus.dignity}) indicate your general approach to resources and stewardship.`;

  const h7 = houseLord(7);
  const h7Occupants = planetsInHouse(7);
  const venusD9 = d9Chart.planetSigns['Venus']?.sign || venus.sign;
  const marriageAndRelationships = h7
    ? `Partnership dynamics are governed by the 7th house in ${h7.sign.en}, ruled by ${h7.planet.name} (placed in ${h7.planet.sign}, House ${h7.planet.house}, ${h7.planet.dignity}). ${
        h7Occupants.length > 0 ? `Occupants in the 7th house (${h7Occupants.map(p => p.name).join(', ')}) add prominent relationship themes. ` : ''
      }Venus sits in ${venus.sign} in D1 and ${venusD9} in the D9 Navamsa chart.`
    : `7th-house partnership placement requires birth time. On a planetary level, Venus in ${venus.sign} (${venus.dignity}) and Jupiter in ${jupiter.sign} (${jupiter.dignity}) describe general relationship values in Vedic tradition.`;

  const h4 = houseLord(4);
  const h5 = houseLord(5);
  const education = h4 && h5
    ? `Learning and intellectual focus are linked to the 4th house (${h4.sign.en}, lord ${h4.planet.name} in House ${h4.planet.house}) and 5th house (${h5.sign.en}, lord ${h5.planet.name} in House ${h5.planet.house}), supported by Mercury in ${mercury.sign} (${mercury.dignity}) and Jupiter in ${jupiter.sign}.`
    : `Mercury in ${mercury.sign} (${mercury.dignity}${mercury.isRetrograde ? ', Retrograde' : ''}) and Jupiter in ${jupiter.sign} (${jupiter.dignity}) serve as the primary traditional indicators for learning style and analytical depth.`;

  const family = h2 && h4
    ? `Family lineage and domestic environment relate to the 2nd house (${h2.sign.en}, lord ${h2.planet.name} in House ${h2.planet.house}) and 4th house (${h4.sign.en}, lord ${h4.planet.name} in House ${h4.planet.house}), together with Moon in ${moon.sign} (House ${moon.house}).`
    : `Moon in ${moon.sign} (${moon.dignity}) and Venus in ${venus.sign} reflect emotional grounding and domestic harmony in sign-level traditional analysis.`;

  const h6 = houseLord(6);
  const generalWellBeing = !timeUnknown && lagnaLord && h6
    ? `Traditional Jyotish reviews vitality through the Lagna lord ${lagnaLord.name} (${lagnaLord.dignity} in House ${lagnaLord.house}), Sun in ${sun.sign} (House ${sun.house}), and the 6th house (${h6.sign.en}, lord ${h6.planet.name} in House ${h6.planet.house}). This reflects traditional symbolic themes only and is never a substitute for medical advice.`
    : `Sun in ${sun.sign} (${sun.dignity}) and Moon in ${moon.sign} (${moon.dignity}) represent traditional vitality and rhythm indicators. Astrological notes are purely cultural/traditional and not medical guidance.`;

  const dashaPredictions = !timeUnknown
    ? `You are currently navigating the ${currentMahadasha} Mahadasha and ${currentAntardasha} Antardasha. ${currentMahadasha} occupies ${byName.get(currentMahadasha)?.sign} (House ${byName.get(currentMahadasha)?.house}, ${byName.get(currentMahadasha)?.dignity}), while ${currentAntardasha} occupies ${byName.get(currentAntardasha)?.sign} (House ${byName.get(currentAntardasha)?.house}), bringing those houses’ themes into focus during this cycle.`
    : `Because exact birth time is unknown, Dasha balance is approximate (anchored to noon on the birth date): estimated cycle is ${currentMahadasha} Mahadasha / ${currentAntardasha} Antardasha. Exact sub-period dates require a verified birth time.`;

  const activeYogas = yogas.filter(y => y.present);
  const conditionalYogas = yogas.filter(y => y.status === 'Conditional');
  const yogaCombinations =
    activeYogas.length > 0
      ? `Active classical Yogas detected from your chart: ${activeYogas.map(y => y.name).join(', ')}.${
          conditionalYogas.length > 0 ? ` Conditional/partial combinations: ${conditionalYogas.map(y => y.name).join(', ')}.` : ''
        }`
      : `None of the major checked classical Yogas met all strict planetary conditions in this chart.${
          conditionalYogas.length > 0 ? ` Conditional combinations noted: ${conditionalYogas.map(y => y.name).join(', ')}.` : ''
        }`;

  // B. REMEDIES (Strictly rule-based; gemstones withheld if timeUnknown)
  const primaryRuler = ascSign ? ascSign.lord : moon.signLord;
  const rudraksha = RUDRAKSHA_BY_PLANET[primaryRuler] || RUDRAKSHA_BY_PLANET.Jupiter;

  const gemstones: GemstoneRemedy[] = [];
  let remediesUnavailableNote: string | undefined;

  if (timeUnknown || ascSignIndex === null) {
    remediesUnavailableNote =
      'Gemstone recommendations (Life Stone, Lucky Stone, Fortune Stone) strictly depend on the 1st, 5th, and 9th Trikona house lords from your exact Ascendant (Lagna). Because birth time is unknown, gemstones are not prescribed to prevent recommending an unsuitable planetary stone.';
    (['Life Stone', 'Lucky Gemstone', 'Fortune Stone'] as const).forEach((cat, idx) => {
      gemstones.push({
        category: cat,
        gemstone: 'Unavailable (Requires Exact Birth Time)',
        hindiName: 'अनुपलब्ध',
        rulingPlanet: 'Pending Ascendant Verification',
        houseRuled: [1, 5, 9][idx],
        available: false,
        traditionalReason: 'Trikona house lordship cannot be established without an accurate birth time.',
        wearingMethod: 'Do not wear planetary gemstones without verified Lagna and astrologer review.',
        caution: 'Wearing a gemstone for a functional malefic planet is discouraged in Vedic tradition.',
      });
    });
  } else {
    const trikonaDefs: { category: GemstoneRemedy['category']; house: number }[] = [
      { category: 'Life Stone', house: 1 },
      { category: 'Lucky Gemstone', house: 5 },
      { category: 'Fortune Stone', house: 9 },
    ];

    for (const td of trikonaDefs) {
      const sign = ZODIAC_SIGNS[(ascSignIndex + td.house - 1) % 12];
      const lordName = sign.lord;
      const lordPl = byName.get(lordName)!;
      const gem = GEMSTONE_BY_PLANET[lordName];
      const inDusthana = lordPl.house !== null && [6, 8, 12].includes(lordPl.house);
      const isDebil = lordPl.dignity === 'Debilitated';

      gemstones.push({
        category: td.category,
        gemstone: `${gem.name} (${gem.hindi})`,
        hindiName: gem.hindi,
        rulingPlanet: lordName,
        houseRuled: td.house,
        available: true,
        traditionalReason: `${lordName} rules your ${td.house}${td.house === 1 ? 'st' : td.house === 5 ? 'th' : 'th'} Trikona house (${sign.en}) and is placed in ${lordPl.sign} (House ${lordPl.house}, ${lordPl.dignity}).`,
        wearingMethod: `Traditionally set in ${gem.metal}, worn on the ${gem.finger} on ${gem.day} after consulting a qualified Vedic scholar.`,
        caution:
          inDusthana || isDebil || lordName === 'Saturn'
            ? `Caution: ${lordName} is ${isDebil ? 'debilitated' : inDusthana ? `placed in dusthana House ${lordPl.house}` : 'a slow karmic planet (Saturn)'}; perform a supervised trial and full chart review before wearing.`
            : 'Consult a qualified Vedic astrologer to verify Dasha timing, planetary strength, and personal suitability before wearing.',
      });
    }
  }

  // House-by-house summaries derived from actual chart (or honest unknown-time note)
  const housePredictions = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    if (timeUnknown || ascSignIndex === null) {
      return {
        house: h,
        title: `House ${h} — ${houseTheme(h)}`,
        summary: 'Exact house sign and planetary occupancy require a verified birth time.',
      };
    }
    const sign = ZODIAC_SIGNS[(ascSignIndex + idx) % 12];
    const lordPl = byName.get(sign.lord)!;
    const occ = planetsInHouse(h);
    return {
      house: h,
      title: `House ${h} (${sign.en}) — ${houseTheme(h)}`,
      summary: `Ruled by ${lordPl.name} (placed in ${lordPl.sign}, House ${lordPl.house}, ${lordPl.dignity}). ${
        occ.length > 0
          ? `Occupied by ${occ.map(p => `${p.name} (${p.dignity})`).join(', ')}.`
          : 'No natal planets occupy this house; outcomes follow its lord and aspects.'
      }`,
    };
  });

  return {
    freeReport: {
      disclaimer:
        'Important Notice: Astronomical planetary positions, cusps, and transits in this report are computed from validated celestial ephemeris models. All astrological interpretations, Yogas, Doshas, and traditional remedies represent cultural and traditional Vedic Jyotish beliefs—not scientifically established predictions, guaranteed life outcomes, or medical, legal, or financial advice.',
      general: {
        ascendantPredictions,
        planetaryPredictions,
        personality,
        career,
        finance,
        marriageAndRelationships,
        education,
        family,
        generalWellBeing,
        dashaPredictions,
        yogaCombinations,
      },
      remedies: {
        rudraksha,
        gemstones,
        unavailableNote: remediesUnavailableNote,
      },
      dosha: doshas,
    },
    housePredictions,
  };
}

function houseTheme(house: number): string {
  const themes: Record<number, string> = {
    1: 'Self, Vitality & Core Disposition',
    2: 'Wealth, Speech & Family Lineage',
    3: 'Courage, Siblings & Communication',
    4: 'Home, Mother & Emotional Foundations',
    5: 'Intellect, Creativity & Progeny',
    6: 'Service, Daily Routines & Resilience',
    7: 'Partnerships, Marriage & Collaboration',
    8: 'Transformation, Research & Longevity',
    9: 'Dharma, Higher Learning & Fortune',
    10: 'Career, Public Standing & Responsibility',
    11: 'Gains, Networks & Long-Term Aspirations',
    12: 'Contemplation, Foreign Ties & Release',
  };
  return themes[house] || 'Life Domain';
}
