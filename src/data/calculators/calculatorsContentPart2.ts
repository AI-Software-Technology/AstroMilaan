import { CalculatorPageMeta } from './calculatorTypes';

export const CALCULATORS_CONTENT_PART_2: CalculatorPageMeta[] = [
  // 13. FLAMES CALCULATOR
  {
    slug: 'flames-calculator',
    name: 'Flames Calculator',
    h1: 'FLAMES Calculator – Classic Name Relationship Game & Step-by-Step Trace',
    seoTitle: 'FLAMES Calculator Free – Friends, Love, Affection, Marriage, Enemies, Siblings | ASTRO MILAAN',
    seoDescription:
      'Play the classic FLAMES Calculator online! Enter two names to see exact common-letter cancellation, circular elimination steps, and your FLAMES category.',
    categoryLabel: 'Classic Name Game',
    methodologyLabel: 'Authentic Letter-Cancellation & Circular FLAMES Elimination · Entertainment',
    heroImage: '/images/calc-flames-calculator.webp',
    heroAlt: 'Six ornate antique gold medallions inscribed F L A M E S arranged in a sweeping heart arc over deep crimson brocade',
    subtitle: 'Enter two names to watch common letters cancel out and reveal your classic FLAMES bond—Friends, Love, Affection, Marriage, Enemies, or Siblings.',
    introShort:
      'FLAMES is a beloved nostalgic pen-and-paper name game enjoyed across generations. Enter your name and your partner’s or crush’s name to see the exact letter cancellation, unmatched letter count, step-by-step circular elimination, and playful meaning behind your final FLAMES letter.',
    introExpanded:
      'Instead of hiding the mechanics behind a mysterious black box, ASTRO MILAAN shows every single step transparently: which letters matched and cancelled out one-for-one, how many unique letters remained, and the exact five elimination rounds across F–L–A–M–E–S until one final letter remains. It is pure, deterministic fun designed to spark smiles and nostalgic conversation.',
    aboutTitle: 'About the FLAMES Calculator',
    aboutParagraphs: [
      'FLAMES stands for Friends (F), Love (L), Affection (A), Marriage (M), Enemies (E), and Siblings (S). Originally played in school notebooks across India and around the world, it relies on a crisp mathematical counting algorithm.',
      'Our digital FLAMES Calculator executes the authentic circular elimination method instantaneously and visualizes every step cleanly on mobile and desktop.',
    ],
    howItWorksTitle: 'How Does the FLAMES Algorithm Work?',
    howItWorksParagraphs: [
      'Step 1: Both names are normalized to alphabetic letters (ignoring spaces and punctuation). Any letter appearing in both names is struck off one-for-one.',
      'Step 2: All remaining unmatched letters are counted (N). Starting with the 6-letter circle [F, L, A, M, E, S], we count N steps around the circle, strike off that letter, and continue counting from the next position until only 1 letter survives.',
    ],
    interpretationTitle: 'The Six FLAMES Categories',
    interpretationItems: [
      { title: 'F (Friends) & A (Affection)', description: 'Celebrate easygoing loyalty, laughter, tender fondness, and genuine care between two personalities.' },
      { title: 'L (Love) & M (Marriage)', description: 'Highlight romantic spark, heartfelt chemistry, and long-term partnership potential.' },
      { title: 'E (Enemies)', description: 'In playful FLAMES tradition, points to spirited teasing, witty banter, and lively contrasting viewpoints.' },
      { title: 'S (Siblings)', description: 'Symbolizes comforting family-like closeness, honesty, and lifelong protective kinship.' },
    ],
    howToUseSteps: [
      'Type Your Name in the first field.',
      'Type Your Partner’s or Friend’s Name in the second field.',
      'Click "Run FLAMES" to see the cancelled letters, remaining count, 5-round elimination trace, and final outcome.',
      'Use "Reset" to try nicknames, full names, or other playful combinations.',
    ],
    benefitsTitle: 'Why Try ASTRO MILAAN’s FLAMES Calculator',
    benefitsList: [
      'Follows the authentic circular pen-and-paper elimination algorithm faithfully.',
      'Shows every cancelled letter and every elimination round transparently.',
      'Handles edge cases cleanly—including identical or anagram names (0 remaining letters).',
      '100% browser-side, private, and free entertainment.',
    ],
    limitationsNote:
      'Entertainment disclaimer: FLAMES is strictly a nostalgic word game for fun and lighthearted amusement—never base real relationship decisions on a letter-counting game.',
    relatedSlugs: ['love-calculator', 'friendship-calculator', 'name-compatibility-calculator', 'numerology-calculator'],
    faqs: [
      { question: 'What does FLAMES stand for?', answer: 'FLAMES is an acronym for Friends, Love, Affection, Marriage, Enemies, and Siblings.' },
      { question: 'Is the FLAMES Calculator real or just for fun?', answer: 'It is strictly a fun, nostalgic name game. While the counting algorithm is 100% authentic and consistent, it is meant purely for entertainment.' },
      { question: 'What happens if both names have the exact same letters?', answer: 'When every letter cancels out leaving 0 unmatched letters, our calculator notes the exact mirror match and follows traditional convention by returning S (Siblings / Twin Kinship).' },
      { question: 'Do spaces or capital letters affect my FLAMES result?', answer: 'No. The calculator strips spaces, numbers, and symbols and treats uppercase and lowercase letters identically.' },
      { question: 'Should I use first names or full names in FLAMES?', answer: 'First names are the classic notebook way to play, though trying full names often yields a fun alternate result!' },
      { question: 'Are the names I enter stored anywhere?', answer: 'Never. Everything runs instantaneously inside your browser with zero data retention.' },
    ],
  },

  // 14. LUCKY VEHICLE NUMBER CALCULATOR
  {
    slug: 'lucky-vehicle-number-calculator',
    name: 'Lucky Vehicle Number Calculator',
    h1: 'Lucky Vehicle Number Calculator – Car & Bike Registration Numerology',
    seoTitle: 'Lucky Vehicle Number Calculator – Car & Bike Plate Numerology | ASTRO MILAAN',
    seoDescription:
      'Analyze your car or bike registration number using traditional numerology. View digit sum, single-digit or Master Number reduction, planetary ruler, and Mulank harmony.',
    categoryLabel: 'Everyday Numerology',
    methodologyLabel: 'Registration Digit Reduction · Optional Master Numbers & Owner Mulank Check',
    heroImage: '/images/calc-lucky-vehicle-number-calculator.webp',
    heroAlt: 'Stylized heritage brass steering mandala wheel framed above an auspicious golden vehicle registration crest',
    subtitle: 'Check the numerological vibration, planetary association, and optional birth-day harmony of your car or bike number plate.',
    introShort:
      'Many vehicle owners in India enjoy checking the single-digit or Master Number total of their car or two-wheeler registration plate before choosing a fancy number or performing a vehicle puja. Enter any registration plate format (e.g., MH 12 AB 1234) to inspect its digit breakdown and traditional numerological theme.',
    introExpanded:
      'ASTRO MILAAN extracts all digits from your vehicle registration cleanly, displays every step of the addition chain, lets you choose whether to preserve Pythagorean Master Numbers (11, 22, 33), and even compares your vehicle root number against your optional Birth Date (Mulank) for an added layer of personalized cultural reflection.',
    aboutTitle: 'About the Lucky Vehicle Number Calculator',
    aboutParagraphs: [
      'In Indian numerology and Vastu traditions, numbers 1 through 9 each resonate with a classical planet (1 Sun, 2 Moon, 3 Jupiter, 4 Rahu, 5 Mercury, 6 Venus, 7 Ketu, 8 Saturn, 9 Mars).',
      'Whether you are evaluating an existing vehicle plate or shortlisting RTO fancy numbers, this calculator presents a transparent digit breakdown and grounded interpretation without superstition.',
    ],
    howItWorksTitle: 'How Is Vehicle Number Numerology Calculated?',
    howItWorksParagraphs: [
      'We normalize your entered registration string, extract its numeric digits (for example, MH-12-AB-1234 → 1 + 2 + 1 + 2 + 3 + 4 = 13 → 1 + 3 = 4), and reduce step-by-step to a single root digit 1–9 (or preserve 11, 22, 33 if Master Number mode is enabled).',
      'If you also enter your Date of Birth, we compute your Mulank (birth day root) and check traditional planetary friendship between your Mulank and your vehicle number.',
    ],
    interpretationTitle: 'Vehicle Number Planetary Vibrations',
    interpretationItems: [
      { title: 'Numbers 1, 3, 5 & 9 (Dynamic & Energetic)', description: 'Traditionally linked to Sun, Jupiter, Mercury, and Mars—associated with confident commuting, business travel, and lively road trips.' },
      { title: 'Numbers 2 & 6 (Comfort & Family Harmony)', description: 'Linked to Moon and Venus—traditionally favored for smooth family rides, comfort, and pleasant aesthetics.' },
      { title: 'Numbers 4, 7 & 8 (Structure & Endurance)', description: 'Linked to Rahu, Ketu, and Saturn—traditionally associated with durability, steady routine commutes, and long-haul reliability.' },
      { title: 'Master Numbers 11, 22, 33', description: 'Preserved optionally when the digit total lands directly on 11, 22, or 33 before single-digit reduction.' },
    ],
    howToUseSteps: [
      'Enter your full vehicle registration number (e.g., DL 01 CA 4567) or the last 4 digits (e.g., 4567).',
      'Choose whether to preserve Master Numbers (11, 22, 33) or reduce strictly to 1–9.',
      'Optionally enter your Date of Birth to check harmony with your Mulank.',
      'Click "Analyze Vehicle Number" to view the reduction steps, planetary ruler, and interpretation.',
    ],
    benefitsTitle: 'Why Use Our Vehicle Number Calculator',
    benefitsList: [
      'Accepts Indian and international alphanumeric plates effortlessly.',
      'Shows transparent digit-by-digit addition and reduction steps.',
      'Optional owner Mulank comparison for personalized numerology context.',
      'Honest, grounded guidance—zero fear-based warnings about any number.',
    ],
    limitationsNote:
      'Traditional numerological interpretation only. No vehicle number guarantees safety or luck—regular servicing, seatbelts/helmets, and attentive driving are what truly protect every journey.',
    relatedSlugs: ['mobile-number-numerology-calculator', 'mulank-calculator', 'numerology-calculator', 'destiny-number-calculator'],
    faqs: [
      { question: 'Should I enter the full RTO plate or only the last 4 digits?', answer: 'You can enter either! Some numerologists evaluate the entire numeric portion (state district code + 4-digit series), while others focus strictly on the last 4 unique digits. Try both to compare.' },
      { question: 'Is any vehicle number considered "unlucky" or dangerous?', answer: 'No. In ASTRO MILAAN’s non-superstitious approach, every number 1–9 carries constructive qualities—for example, Saturn’s 8 signifies durability and endurance rather than misfortune.' },
      { question: 'Do state or series letters (like MH or AB) count?', answer: 'Our primary calculation follows the widely used digit-sum convention so results are immediately clear and verifiable from the plate numbers.' },
      { question: 'What does the optional Date of Birth check do?', answer: 'It calculates your Mulank (birth day reduced to 1–9) and checks whether your Mulank’s ruling planet and your vehicle number’s ruling planet are traditionally friendly, neutral, or contrasting.' },
      { question: 'Can I check auspicious timings for buying or taking delivery of a new vehicle?', answer: 'Yes! Visit our Shubh Muhurat 2026–27 page for authentic Vehicle Purchase Muhurat dates and timings.' },
      { question: 'Do you store my vehicle registration number?', answer: 'No. Everything is computed locally in your browser with zero server storage.' },
    ],
  },

  // 15. FRIENDSHIP CALCULATOR
  {
    slug: 'friendship-calculator',
    name: 'Friendship Calculator',
    h1: 'Friendship Calculator – Check Platonic Rapport & Bonding Score',
    seoTitle: 'Friendship Calculator Free – Name & Birth Date Camaraderie Score | ASTRO MILAAN',
    seoDescription:
      'Measure friendship rapport, communication, trust, and shared loyalty with ASTRO MILAAN’s deterministic Friendship Calculator using names and optional birth dates.',
    categoryLabel: 'Friendship & Social Harmony',
    methodologyLabel: 'Pythagorean Name Resonance + Optional Mulank Harmony · Entertainment',
    heroImage: '/images/calc-friendship-calculator.webp',
    heroAlt: 'Two interlocking golden laurel rings joined by a glowing amber harmony star over a warm deep brown starfield',
    subtitle: 'Explore camaraderie, communication flow, trust, and shared strengths between two friends.',
    introShort:
      'Great friendships enrich every season of life—bringing laughter, candid perspective, and dependable loyalty. Enter your name and your friend’s name (plus optional birth dates for a Mulank harmony layer) to uncover your deterministic friendship compatibility score and bonding insights.',
    introExpanded:
      'ASTRO MILAAN’s Friendship Calculator combines Pythagorean Expression, Soul Urge, and Personality harmony with optional birth-day Mulank alignment. The result is a consistent, transparent score accompanied by Communication, Trust, and Loyalty sub-scores plus thoughtful strengths and communication tips.',
    aboutTitle: 'About the Friendship Calculator',
    aboutParagraphs: [
      'Designed specifically around platonic camaraderie rather than romance, the Friendship Calculator highlights how two people converse, support each other’s goals, and navigate differing habits.',
      'Adding both friends’ dates of birth is completely optional, giving an extra Mulank planetary-friendship dimension when available.',
    ],
    howItWorksTitle: 'How Does the Friendship Calculator Work?',
    howItWorksParagraphs: [
      'Both names are evaluated through Pythagorean numerology to derive Expression, Soul Urge, and Personality roots, which are scored against the classical 1–9 numerological harmony matrix.',
      'When both birth dates are provided, we also compute each friend’s Mulank (1–9) and blend that birth-day compatibility into the final camaraderie score.',
    ],
    interpretationTitle: 'Understanding Your Friendship Score',
    interpretationItems: [
      { title: '88% – 98% · Kindred Spirits & Lifelong Allies', description: 'Signals effortless humor, strong mutual trust, and natural alignment on core values.' },
      { title: '76% – 87% · Vibrant & Supportive Friendship', description: 'Reflects uplifting encouragement, lively chats, and dependable presence during key milestones.' },
      { title: '66% – 75% · Steady & Dependable Companions', description: 'Suggests a grounded, practical friendship that deepens steadily through shared experiences.' },
      { title: '54% – 65% · Complementary Opposites', description: 'Brings two distinct viewpoints together—great for honest perspective and creative balance.' },
    ],
    howToUseSteps: [
      'Enter Your Name and Your Friend’s Name.',
      'Optionally add Your Date of Birth and Your Friend’s Date of Birth for an extra Mulank resonance layer.',
      'Click "Calculate Friendship" to explore your overall score, communication/trust/bonding bars, strengths, and tips.',
    ],
    benefitsTitle: 'Highlights of the Friendship Calculator',
    benefitsList: [
      'Deterministic, repeatable scores—never arbitrary random numbers.',
      'Optional DOB enhancement without forcing you to know your friend’s birth year.',
      'Breaks down Communication, Trust, and Bonding clearly.',
      'Private, browser-only calculation with zero saved data.',
    ],
    limitationsNote:
      'Meant for lighthearted reflection and celebrating friendship. Real camaraderie is built through presence, honesty, and showing up for one another.',
    relatedSlugs: ['love-calculator', 'flames-calculator', 'name-compatibility-calculator', 'mulank-calculator'],
    faqs: [
      { question: 'Do I have to enter birth dates for the Friendship Calculator?', answer: 'No! Birth dates are completely optional. Name-only mode works immediately, and adding both birth dates simply adds a Mulank birth-day harmony layer.' },
      { question: 'Is the score random or consistent?', answer: 'It is 100% deterministic—entering the same two names (and optional dates) always produces the exact same score.' },
      { question: 'Does entering my friend’s name first change the score?', answer: 'No, our harmony matrix is order-invariant so both orders yield the exact same result.' },
      { question: 'How does this differ from the Love Calculator?', answer: 'The Friendship Calculator emphasizes platonic camaraderie, conversation flow, and loyalty, and supports optional birth-date Mulank resonance.' },
      { question: 'Can contrasting scores still make great best friends?', answer: 'Definitely! Many lifelong best friends have complementary temperaments that balance each other out.' },
      { question: 'Are our names or birth dates stored?', answer: 'Never. Everything calculates locally inside your browser.' },
    ],
  },

  // 16. KAAL SARP DOSH CALCULATOR
  {
    slug: 'kaal-sarp-dosh-calculator',
    name: 'Kaal Sarp Dosh Calculator',
    h1: 'Kaal Sarp Dosh Calculator – Rahu–Ketu Axis & 12-Type Verification',
    seoTitle: 'Kaal Sarp Dosh Calculator – Exact Rahu-Ketu Axis Check | ASTRO MILAAN',
    seoDescription:
      'Check accurately whether Kaal Sarp Dosh is present in your birth chart using true Lahiri planetary longitudes along the Rahu–Ketu axis, with 12-type classification.',
    categoryLabel: 'Vedic Nodal Axis Analysis',
    methodologyLabel: 'Exact Sidereal Rahu–Ketu Hemisphere Check · All 7 Classical Planets',
    heroImage: '/images/calc-kaal-sarp-dosh-calculator.webp',
    heroAlt: 'Ornate golden Rahu-Ketu nodal axis dividing a deep starlit ecliptic wheel with seven luminous planetary orbs along one hemisphere',
    subtitle: 'Verify whether all seven classical planets lie within one hemisphere of the Rahu–Ketu axis and identify the exact type when present.',
    introShort:
      'Kaal Sarp Yoga (or Dosh) occurs strictly when all seven classical Vedic planets—Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn—fall on one side of the 180° Rahu–Ketu nodal axis. ASTRO MILAAN checks exact astronomical sidereal longitudes so you receive an honest, verifiable verdict—never labeling every chart unnecessarily.',
    introExpanded:
      'Because Rahu and Ketu sit exactly 180° apart, any single planet lying on the opposite side of the axis breaks a full Kaal Sarp formation. Our calculator displays every planet’s exact sidereal longitude and hemisphere arc (Rahu→Ketu vs. Ketu→Rahu), identifies close nodal conjunctions within 5° as partial/borderline, names the exact classical type (Anant through Sheshnag) when present, and provides calm, non-superstitious context.',
    aboutTitle: 'About the Kaal Sarp Dosh Calculator',
    aboutParagraphs: [
      'Kaal Sarp is a modern Indian astrological convention examining unilateral planetary clustering between the lunar nodes Rahu (North Node) and Ketu (South Node).',
      'Rather than creating anxiety, ASTRO MILAAN shows exact astronomical proof of where every planet sits relative to Rahu and Ketu and reminds seekers that many acclaimed leaders, scientists, and artists hold unilateral charts.',
    ],
    howItWorksTitle: 'How Is Kaal Sarp Dosh Evaluated?',
    howItWorksParagraphs: [
      'We compute exact Lahiri sidereal longitudes for Rahu, Ketu, and all seven classical planets (Sun through Saturn) via our VSOP87/ELP-2000 engine.',
      'For each of the seven planets, we measure its forward angular offset from Rahu (0°–180° = Rahu→Ketu arc; 180°–360° = Ketu→Rahu arc). Only if all seven planets fall strictly in one arc is Kaal Sarp flagged, and Rahu’s Lagna house then determines which of the 12 named types applies.',
    ],
    interpretationTitle: 'Understanding Your Nodal Axis Verdict',
    interpretationItems: [
      { title: 'Not Present', description: 'Classical planets occupy both hemispheres of the Rahu–Ketu axis, so Kaal Sarp does not form.' },
      { title: 'Borderline / Partial', description: 'All seven planets share one hemisphere, but one or more planets sit within 5° of Rahu or Ketu.' },
      { title: 'Present (12 Named Types)', description: 'All seven planets sit strictly on one side—classified from Anant (H1–H7) through Sheshnag (H12–H6) based on Rahu’s house.' },
      { title: 'Balanced Non-Fearful Context', description: 'Kaal Sarp is not a classical BPHS curse; unilateral charts often reflect intense focus and determined drive.' },
    ],
    howToUseSteps: [
      'Enter your Date of Birth, Birth Time, and Birth City.',
      'Click "Check Kaal Sarp Dosh" to inspect exact planetary longitudes and hemisphere counts.',
      'Review your visual D1 chart and planet-by-planet arc breakdown table.',
    ],
    benefitsTitle: 'Why Verify Kaal Sarp Astronomically',
    benefitsList: [
      'Computes exact degree-level hemisphere placement—never falsely labels split charts as Kaal Sarp.',
      'Identifies all 12 named types accurately when Rahu’s house is known.',
      'Lists every planet’s exact sidereal longitude for complete transparency.',
      'Grounded, non-superstitious interpretation aligned with ASTRO MILAAN’s ethical charter.',
    ],
    limitationsNote:
      'If birth time is unknown, hemisphere presence can still be verified astronomically (except when the Moon crosses Rahu/Ketu that day), though identifying the house-based type (e.g., Anant vs. Takshak) requires exact birth time.',
    relatedSlugs: ['mangal-dosha-calculator', 'shani-sade-sati-calculator', 'birth-natal-chart-calculator', 'transit-chart-calculator'],
    faqs: [
      { question: 'What actually causes Kaal Sarp Dosh in a Kundli?', answer: 'It occurs only when all seven visible classical planets (Sun, Moon, Mars, Mercury, Jupiter, Venus, and Saturn) fall completely on one 180° side of the Rahu–Ketu nodal axis.' },
      { question: 'If even one planet is outside the Rahu–Ketu arc, do I have Kaal Sarp?', answer: 'No. If even one of the seven classical planets lies in the opposite hemisphere, full Kaal Sarp Dosh is not present.' },
      { question: 'How many types of Kaal Sarp are there?', answer: 'There are 12 named types corresponding to which house (1 through 12) Rahu occupies: Anant, Kulik, Vasuki, Shankhpal, Padma, Mahapadma, Takshak, Karkotak, Shankhchud, Ghatak, Vishdhar, and Sheshnag.' },
      { question: 'Is Kaal Sarp mentioned in Brihat Parashara Hora Shastra (BPHS)?', answer: 'No—Kaal Sarp is a later interpretive tradition rather than a classical BPHS rule, which is why thoughtful Vedic scholars view it constructively rather than fearfully.' },
      { question: 'Do you use Mean Node or True Node for Rahu and Ketu?', answer: 'Our canonical Kundli engine uses the standard IAU/Meeus Mean Node convention consistently across all ASTRO MILAAN Vedic tools.' },
      { question: 'Does having Kaal Sarp prevent success?', answer: 'Not at all. Unilateral nodal charts often channel strong concentration, perseverance, and distinct life focus.' },
    ],
  },

  // 17. ISHTA DEVATA CALCULATOR
  {
    slug: 'ishta-devata-calculator',
    name: 'Ishta Devata Calculator',
    h1: 'Ishta Devata Calculator – Jaimini Karakamsa Guiding Deity Finder',
    seoTitle: 'Ishta Devata Calculator – Find Your Guiding Deity via D9 Karakamsa | ASTRO MILAAN',
    seoDescription:
      'Discover your Ishta Devata using classical Jaimini Sutras: D1 Atmakaraka, D9 Navamsa Karakamsa sign, 12th house from Karakamsa, and guiding deity traditions.',
    categoryLabel: 'Jaimini Spiritual Astrology',
    methodologyLabel: 'Jaimini D1 Atmakaraka → D9 Karakamsa → 12th House Significator',
    heroImage: '/images/calc-ishta-devata-calculator.webp',
    heroAlt: 'Serene traditional brass diya oil lamp beside golden lotus blossoms, rudraksha beads, and hammered copper kalash in warm temple light',
    subtitle: 'Trace your Atmakaraka into the D9 Navamsa Karakamsa and 12th house to discover your Jaimini Ishta Devata.',
    introShort:
      'In Jaimini Vedic astrology, your Ishta Devata ("cherished guiding deity") symbolizes the spiritual archetype that brings inner clarity, peace, and dharmic alignment. ASTRO MILAAN walks transparently through every step—from your D1 Atmakaraka to its D9 Navamsa Karakamsa sign and the 12th house from Karakamsa.',
    introExpanded:
      'Rather than giving a vague guess based solely on Sun Sign or weekday, authentic Ishta Devata computation requires both the D1 Rashi chart and the D9 Navamsa divisional chart. Because the Navamsa division is sensitive to exact planetary degrees (3°20′ per Navamsa), our engine uses true Lahiri sidereal longitudes to trace the exact Jaimini chain and display your D9 chart alongside contemplative spiritual context.',
    aboutTitle: 'About the Ishta Devata Calculator',
    aboutParagraphs: [
      'Ishta Devata literally translates to "the revered form of the Divine most resonant with one’s soul." In Maharishi Jaimini’s framework, the 12th house from Karakamsa signifies liberation (Moksha), inner surrender, and spiritual grace.',
      'Our calculator presents the guiding planetary significator, classical deity forms associated with that planet, serene mantra reflections, and transparent notes on regional lineage variations.',
    ],
    howItWorksTitle: 'How Is Ishta Devata Calculated (Jaimini Method)?',
    howItWorksParagraphs: [
      'Step 1: Compute exact D1 sidereal longitudes for the 7 classical planets (Sun–Saturn) and select the highest-degree planet as your Atmakaraka (AK).',
      'Step 2: Locate the zodiac sign occupied by your Atmakaraka in the D9 Navamsa chart—this sign is your Karakamsa. Step 3: Inspect the 12th sign from Karakamsa in D9; the strongest planet occupying that sign (or its sign lord if empty) points to your Ishta Devata.',
    ],
    interpretationTitle: 'Planetary Links to Classical Deities',
    interpretationItems: [
      { title: 'Sun & Saturn · Shiva / Rama / Narayana', description: 'Embody steady dharma, fearless integrity, humility, and compassionate service.' },
      { title: 'Moon & Venus · Parvati / Krishna / Mahalakshmi', description: 'Embody heartfelt devotion, emotional nourishment, grace, and harmonious beauty.' },
      { title: 'Mercury & Jupiter · Lord Vishnu / Dakshinamurthy', description: 'Embody wisdom, sacred study, ethical generosity, and serene clarity.' },
      { title: 'Mars, Rahu & Ketu · Hanuman / Durga / Ganesha', description: 'Embody protective courage, dispelling illusion, and removing inner obstacles.' },
    ],
    howToUseSteps: [
      'Enter your Date of Birth, exact Birth Time, and Birth City.',
      'Click "Find Ishta Devata" to trace your 4-step Jaimini chain (AK → D9 Karakamsa → 12th Sign → Guiding Planet).',
      'Inspect your D9 Navamsa chart and contemplative deity guidance below.',
    ],
    benefitsTitle: 'Highlights of Our Jaimini Ishta Devata Tool',
    benefitsList: [
      'Follows the genuine D1 → D9 Karakamsa → 12th-house Jaimini Sutras chain step by step.',
      'Renders your complete D9 Navamsa chart for visual verification.',
      'Respects personal faith and family Kula Devata traditions without dogma.',
      'Explains transparently how occupied vs. unoccupied 12th signs are resolved.',
    ],
    limitationsNote:
      'Because Navamsa divisions span 3°20′, an accurate birth time is especially helpful if the Moon is your Atmakaraka. Different Jyotish lineages also honor personal heartfelt devotion above any chart formula.',
    relatedSlugs: ['atmakaraka-darakaraka-calculator', 'birth-natal-chart-calculator', 'nakshatra-calculator', 'dasha-calculator'],
    faqs: [
      { question: 'What is Karakamsa in Jaimini astrology?', answer: 'Karakamsa is the zodiac sign that your Atmakaraka (highest-degree planet in D1) occupies inside the D9 Navamsa divisional chart.' },
      { question: 'Why is the 12th house from Karakamsa used for Ishta Devata?', answer: 'In Vedic astrology, the 12th house governs spiritual release (Moksha), surrender, and quiet grace, making the 12th sign from the soul’s Navamsa (Karakamsa) the key indicator of spiritual guidance.' },
      { question: 'What if no planet occupies the 12th sign from my Karakamsa?', answer: 'Per Jaimini Sutras, when the 12th sign from Karakamsa is empty in D9, the traditional Vedic lord of that sign becomes the guiding planet for your Ishta Devata.' },
      { question: 'What if more than one planet sits in the 12th sign from Karakamsa?', answer: 'When multiple planets occupy that sign in D9, classical Jaimini convention selects the strongest significator (highest longitudinal degree), while showing all occupying planets transparently.' },
      { question: 'Should I stop worshipping my family deity if the calculator shows a different deity?', answer: 'Never! Traditional Hindu spirituality honors Kula Devata (family deity) and heartfelt personal devotion deeply; Jaimini Ishta Devata is simply an enriching contemplative insight.' },
      { question: 'Does birth time accuracy affect Ishta Devata?', answer: 'Usually only when the Moon is your Atmakaraka or near a 3°20′ Navamsa boundary, since slower planets take hours or days to cross a Navamsa division.' },
    ],
  },

  // 18. LO SHU GRID CALCULATOR
  {
    slug: 'lo-shu-grid-calculator',
    name: 'Lo Shu Grid Calculator',
    h1: 'Lo Shu Grid Calculator – 3×3 Sacred Square, Planes & Missing Numbers',
    seoTitle: 'Lo Shu Grid Calculator Free – 3×3 Magic Square & Raj Yoga Planes | ASTRO MILAAN',
    seoDescription:
      'Generate your interactive 3×3 Lo Shu Grid from your date of birth. Inspect present, repeated, and missing numbers plus all 8 Mental, Emotional, Practical & Raj Yoga planes.',
    categoryLabel: 'Chinese & Vedic Grid Numerology',
    methodologyLabel: '3×3 Lo Shu Magic Square (4-9-2 / 3-5-7 / 8-1-6) · All 8 Planes',
    heroImage: '/images/calc-lo-shu-grid-calculator.webp',
    heroAlt: 'Illuminated imperial gold 3x3 Lo Shu sacred magic square displaying 4-9-2, 3-5-7, and 8-1-6 with glowing Golden and Silver diagonal planes',
    subtitle: 'Map your birth date digits into the ancient 3×3 Lo Shu square to explore complete planes, repeated strengths, and missing-number insights.',
    introShort:
      'The Lo Shu Grid is an ancient 3×3 magic square (where every row, column, and diagonal sums to 15) used worldwide in Chinese and Indian numerology to visualize personality strengths, Mental/Emotional/Practical planes, and growth areas from your Date of Birth.',
    introExpanded:
      'By placing each non-zero digit of your birth date (DDMMYYYY) into its fixed house in the 3×3 square—4-9-2 on top, 3-5-7 across the middle, and 8-1-6 along the base—you immediately see which planes are complete (including the famous Golden 4-5-6 and Silver 2-5-8 diagonal planes), which numbers repeat for amplified focus, and which missing numbers invite mindful daily habits. ASTRO MILAAN also lets you toggle pure DOB digits vs. including your Driver (Mulank) & Conductor (Destiny) numbers.',
    aboutTitle: 'About the Lo Shu Grid Calculator',
    aboutParagraphs: [
      'Originating in ancient Chinese cosmological lore and widely embraced in modern Indian numerology, the Lo Shu square arranges digits 1 to 9 into a balanced 3×3 geometric mandala.',
      'Our interactive grid highlights every populated cell, shows digit repetition counts cleanly, and evaluates all 8 horizontal, vertical, and diagonal planes automatically.',
    ],
    howItWorksTitle: 'How Is a Lo Shu Grid Built?',
    howItWorksParagraphs: [
      'All non-zero digits from your full Date of Birth (DD-MM-YYYY) are extracted and mapped into their fixed positions: top row [4, 9, 2], middle row [3, 5, 7], bottom row [8, 1, 6]. Zeroes are excluded in standard Lo Shu practice.',
      'Optionally, you can toggle "Include Driver (Mulank) & Conductor (Destiny)" to view the extended modern Indian Lo Shu convention alongside the classic pure-DOB grid.',
    ],
    interpretationTitle: 'The Eight Lo Shu Planes',
    interpretationItems: [
      { title: 'Horizontal · Mental (4-9-2), Emotional (3-5-7), Practical (8-1-6)', description: 'Map intellectual clarity, heartfelt empathy, and grounded real-world execution.' },
      { title: 'Vertical · Thought (4-3-8), Will (9-5-1), Action (2-7-6)', description: 'Map visionary planning, inner determination, and decisive follow-through.' },
      { title: 'Diagonal · Golden Raj Yoga (4-5-6) & Silver (2-5-8)', description: 'Highlight classical synergy between structure, balance, prosperity, and lasting stability.' },
      { title: 'Missing & Repeated Numbers', description: 'Repeated digits show concentrated traits; missing digits simply highlight habits you can cultivate consciously.' },
    ],
    howToUseSteps: [
      'Select your Date of Birth.',
      'Choose Pure Birth-Date Digits (classic) or toggle on Driver & Conductor Digits (extended Indian Lo Shu style).',
      'Click "Build Lo Shu Grid" to view your interactive 3×3 square, complete/partial planes, and missing-number reflections.',
    ],
    benefitsTitle: 'Highlights of Our Lo Shu Grid Tool',
    benefitsList: [
      'Crisp interactive 3×3 sacred square with clear repetition markers and highlighted complete planes.',
      'Evaluates all 8 horizontal, vertical, and diagonal planes automatically.',
      'Constructive, practical habit suggestions for missing numbers—zero superstition or fear.',
      'Instant toggle between Pure DOB and Driver/Conductor conventions.',
    ],
    limitationsNote:
      'Missing numbers in a Lo Shu Grid are completely normal—since a birth date only has 8 digits (including zeroes), nearly everyone has missing numbers. View them as gentle self-development cues.',
    relatedSlugs: ['numerology-calculator', 'mulank-calculator', 'destiny-number-calculator', 'name-compatibility-calculator'],
    faqs: [
      { question: 'Why is 0 not placed in the Lo Shu Grid?', answer: 'The Lo Shu square contains exactly nine cells for digits 1 through 9. Zeroes in a birth date are omitted when populating the 3×3 grid.' },
      { question: 'What is the Golden Plane (4-5-6) in Lo Shu Grid?', answer: 'When digits 4, 5, and 6 are all present, they complete the top-left to bottom-right diagonal—traditionally called the Golden Plane or Raj Yoga arrow symbolizing organization, adaptability, and harmony.' },
      { question: 'Is it bad to have missing numbers in my Lo Shu Grid?', answer: 'Not at all! Almost every human birth date has 2 to 5 missing digits. Missing numbers simply indicate areas where conscious habits and teamwork help you shine.' },
      { question: 'What are Driver and Conductor numbers in Lo Shu?', answer: 'Driver is your Mulank (birth day reduced to 1–9) and Conductor is your Bhagyank/Destiny number (full birth date reduced to 1–9). Many modern numerologists add them to see additional completed planes.' },
      { question: 'What does a repeated number (like 111 or 99) mean?', answer: 'Repeated digits emphasize that number’s natural energy—for instance, multiple 1s amplify communication and independence, while multiple 9s amplify idealism and energy.' },
      { question: 'Does every row, column, and diagonal of the Lo Shu square really add to 15?', answer: 'Yes! 4+9+2=15, 3+5+7=15, 8+1+6=15, 4+3+8=15, 9+5+1=15, 2+7+6=15, 4+5+6=15, and 2+5+8=15.' },
    ],
  },

  // 19. TRANSIT CHART CALCULATOR
  {
    slug: 'transit-chart-calculator',
    name: 'Transit Chart Calculator',
    h1: 'Transit Chart (Gochar) Calculator – Live Planets vs. Natal Chart',
    seoTitle: 'Transit Chart (Gochar) Calculator – Real Sidereal Planetary Transits | ASTRO MILAAN',
    seoDescription:
      'Compare real-time or custom-date sidereal planetary transits (Gochar) against your Natal Lagna and Moon Sign with visual charts and house-by-house analysis.',
    categoryLabel: 'Vedic Gochar & Transits',
    methodologyLabel: 'Real VSOP87 Natal vs. Transit Longitudes · Lagna & Moon Gochar',
    heroImage: '/images/calc-transit-chart-calculator.webp',
    heroAlt: 'Dual concentric astronomical chart wheels linking inner natal planets with outer golden Gochar transit trajectories',
    subtitle: 'Overlay real astronomical transits (Gochar) for today or any chosen date onto your Natal Lagna and Moon chart.',
    introShort:
      'While your Natal Chart is permanent, planets continue orbiting every day—activating different houses of your chart in a rhythm Vedic astrology calls Gochar (transits). Enter your birth details and pick any Transit Date to compare live planetary positions house-by-house from both your Natal Lagna and Natal Moon.',
    introExpanded:
      'Slow-moving outer planets like Saturn (2.5 years/sign), Rahu–Ketu (1.5 years/sign), and Jupiter (1 year/sign) shape major seasonal chapters, while Sun, Moon, Mars, Mercury, and Venus illuminate monthly and daily momentum. ASTRO MILAAN calculates both your Natal D1 chart and your selected Transit Chart side-by-side from true VSOP87 sidereal longitudes, flagging retrograde states, dignities, and classical Gochar favorability from your natal Moon.',
    aboutTitle: 'About the Transit Chart (Gochar) Calculator',
    aboutParagraphs: [
      'Gochar literally means "that which moves like a cow grazing across fields"—describing how transiting planets awaken themes across the twelve houses of your birth chart.',
      'Our Transit Chart Calculator renders your Natal D1 chart right beside your Transit Gochar chart (in North or South Indian style) plus a comprehensive 9-planet comparison table.',
    ],
    howItWorksTitle: 'How Does Transit (Gochar) Calculation Work?',
    howItWorksParagraphs: [
      'We calculate your Natal planetary longitudes, Ascendant, and Moon Sign from your birth details using Lahiri Ayanamsa.',
      'Next, we compute real sidereal longitudes for all 9 Navagrahas on your chosen Transit Date and measure each transiting planet’s exact house offset from both your Natal Lagna and your Natal Moon Sign, flagging classical supportive and reflective Gochar houses.',
    ],
    interpretationTitle: 'Reading Your Gochar Transit Report',
    interpretationItems: [
      { title: 'House from Natal Moon (Classical Gochar)', description: 'Traditional Vedic transit timing prioritizes how planets move relative to your Janma Rashi (Moon Sign).' },
      { title: 'House from Natal Lagna', description: 'Shows which tangible life domains (career, home, finances, partnerships) receive direct transit activation.' },
      { title: 'Jupiter & Saturn Slow Transits', description: 'Carry the broadest multi-month impact—especially when harmonized with your current Vimshottari Dasha.' },
      { title: 'Retrograde Transit Markers', description: 'Highlights transiting planets currently in Vakra (retrograde) motion inviting review and refinement.' },
    ],
    howToUseSteps: [
      'Enter your Date of Birth, Birth Time, and Birth City.',
      'Select your desired Transit Date (defaults to today—or test any past or future milestone date!).',
      'Click "Calculate Transit Chart" to inspect side-by-side Natal & Transit charts and the full 9-planet Gochar table.',
    ],
    benefitsTitle: 'Highlights of ASTRO MILAAN’s Transit Calculator',
    benefitsList: [
      'Compares real astronomical natal vs. transit coordinates for any past, present, or future date.',
      'Displays both Natal Lagna house and Natal Moon Gochar house for every planet.',
      'Side-by-side North/South Indian Natal and Gochar SVG chart visualizations.',
      'Clear, balanced Gochar tone indicators without sensationalism.',
    ],
    limitationsNote:
      'In classical Jyotish, transits manifest most strongly for planets already activated by your running Vimshottari Mahadasha or Antardasha.',
    relatedSlugs: ['dasha-calculator', 'shani-sade-sati-calculator', 'birth-natal-chart-calculator', 'rashi-calculator'],
    faqs: [
      { question: 'What is Gochar in Vedic astrology?', answer: 'Gochar refers to the ongoing real-time movement of planets through the sidereal zodiac as measured against your natal Moon Sign and Ascendant.' },
      { question: 'Which transiting planets matter most for long-term planning?', answer: 'Saturn, Jupiter, Rahu, and Ketu move slowly and stay in each sign for 1 to 2.5 years, shaping major seasonal themes, while faster planets influence shorter weeks and days.' },
      { question: 'Should I read transits from my Moon Sign or my Rising Sign?', answer: 'Classical Jyotish reads Gochar primarily from the Moon Sign (emotional experience) while cross-checking the Rising Sign (Lagna) for concrete life houses. Our table shows both side by side.' },
      { question: 'Can I check transits for a future date like an upcoming wedding or interview?', answer: 'Yes! Simply pick any future date in the Transit Date picker to inspect the exact sidereal planetary placements on that day.' },
      { question: 'Why is a planet marked Retrograde in my Transit Chart?', answer: 'Retrograde (Vakra) indicates apparent backward motion from Earth’s perspective on the selected transit date—a natural period for revisiting and polishing existing plans.' },
      { question: 'How do transits work together with Vimshottari Dasha?', answer: 'Dasha sets the overarching chapter, while transits act like seasonal weather triggering specific moments within that chapter.' },
    ],
  },

  // 20. NAME COMPATIBILITY CALCULATOR
  {
    slug: 'name-compatibility-calculator',
    name: 'Name Compatibility Calculator',
    h1: 'Name Compatibility Calculator – Pythagorean & Chaldean Resonance',
    seoTitle: 'Name Compatibility Calculator – Pythagorean & Chaldean Matching | ASTRO MILAAN',
    seoDescription:
      'Compare two names using Pythagorean (1–9) and Chaldean (1–8) numerology. Check Expression, Soul Urge, Personality numbers, and detailed harmony insights.',
    categoryLabel: 'Dual-System Name Numerology',
    methodologyLabel: 'Pythagorean (1–9) & Chaldean (1–8) Expression, Soul Urge & Personality',
    heroImage: '/images/calc-name-compatibility-calculator.webp',
    heroAlt: 'Two antique golden calligraphy parchment medallions linked by luminous harmonic resonance waves over deep maroon backdrop',
    subtitle: 'Compare two names across Expression, Soul Urge, and Personality numbers with instant Pythagorean & Chaldean switching.',
    introShort:
      'Every spoken name carries a distinct numerological cadence. Enter any two names—for romantic partners, business co-founders, friends, or brand pairings—to calculate both names’ Expression, Soul Urge, and Personality numbers side by side under Pythagorean or Chaldean numerology.',
    introExpanded:
      'Unlike simple love-percentage widgets, our Name Compatibility Calculator leverages ASTRO MILAAN’s full Pythagorean (1–9) and Chaldean (1–8) numerology engines. You can inspect each person’s exact compound total, reduced root, vowel-based inner motivation (Soul Urge), consonant-based outward demeanor (Personality), and how each layer harmonizes.',
    aboutTitle: 'About the Name Compatibility Calculator',
    aboutParagraphs: [
      'Name Compatibility evaluates how two alphabetic vibrations complement one another across goals (Expression), emotional motivation (Soul Urge), and social style (Personality).',
      'With one-click switching between Pythagorean and Chaldean systems, you can compare Western sequential numerology alongside ancient Babylonian/Vedic phonetic numerology effortlessly.',
    ],
    howItWorksTitle: 'How Does Name Compatibility Work?',
    howItWorksParagraphs: [
      'Each name is converted into numerical values using either the Pythagorean table (A=1..I=9, J=1..R=9, S=1..Z=8) or the Chaldean phonetic table (values 1–8).',
      'We compute three separate numbers for each person—Expression (all letters), Soul Urge (vowels), and Personality (consonants)—and compare each pair against the classical 1–9 planetary harmony matrix to derive individual and overall harmony scores.',
    ],
    interpretationTitle: 'Three Layers of Name Harmony',
    interpretationItems: [
      { title: 'Expression / Destiny Harmony (45% Weight)', description: 'Measures shared goals, practical direction, and overall life rhythm between both names.' },
      { title: 'Soul Urge Harmony (35% Weight)', description: 'Derived strictly from vowels; measures emotional understanding and unspoken desires.' },
      { title: 'Personality Harmony (20% Weight)', description: 'Derived strictly from consonants; reflects outward social style and first impressions.' },
      { title: 'Pythagorean vs. Chaldean Switch', description: 'Compare both classical frameworks instantly without re-typing either name.' },
    ],
    howToUseSteps: [
      'Enter the First Person’s Name and Second Person’s Name.',
      'Choose Pythagorean (1–9) or Chaldean (1–8) numerology.',
      'Click "Compare Names" to view both numerology cards, harmony percentages, and detailed compatibility commentary.',
    ],
    benefitsTitle: 'Practical Ways to Use Name Compatibility',
    benefitsList: [
      'Works for couples, friendships, creative collaborators, and business partnerships.',
      'Shows exact Expression, Soul Urge, and Personality numbers for both names transparently.',
      'Instant switching between Pythagorean and Chaldean calculation systems.',
      '100% private client-side calculation with zero stored names.',
    ],
    limitationsNote:
      'Name numerology is a traditional symbolic tool for reflection. Successful partnerships always rely on communication, fairness, and shared effort.',
    relatedSlugs: ['numerology-calculator', 'love-calculator', 'friendship-calculator', 'flames-calculator'],
    faqs: [
      { question: 'How is Name Compatibility different from the Love Calculator?', answer: 'Name Compatibility provides a structured dual-system (Pythagorean & Chaldean) breakdown of Expression, Soul Urge, and Personality numbers suitable for romance, friendships, or business partnerships.' },
      { question: 'Which system is better—Pythagorean or Chaldean?', answer: 'Pythagorean is the most popular modern system worldwide, while Chaldean is prized in Indian name-numerology traditions for its phonetic compound totals. Comparing both gives the richest view.' },
      { question: 'Should I include middle or last names?', answer: 'Use the exact names both people regularly go by—or test full legal names to compare lifelong baseline resonance.' },
      { question: 'Can I test a person’s name against a business or brand name?', answer: 'Yes! Enter your name in the first field and a brand or studio name in the second field to inspect Expression harmony.' },
      { question: 'Why do vowels and consonants get scored separately?', answer: 'In classical numerology, vowels carry the inner emotional voice (Soul Urge), while consonants carry the outer social armor (Personality).' },
      { question: 'Does the order of the two names change the harmony score?', answer: 'No. Both pairings produce identical harmony scores.' },
    ],
  },

  // 21. MULANK CALCULATOR
  {
    slug: 'mulank-calculator',
    name: 'Mulank Calculator',
    h1: 'Mulank Calculator – Find Your Vedic Birth / Psychic Number (1–9)',
    seoTitle: 'Mulank Calculator – Vedic Birth Day Number (1–9) & Ruling Planet | ASTRO MILAAN',
    seoDescription:
      'Calculate your Mulank (Psychic / Driver Number 1–9) from your birth day. Discover your ruling Vedic planet, core personality traits, strengths, career, and relationships.',
    categoryLabel: 'Vedic Anka Shastra',
    methodologyLabel: 'Birth Day Single-Digit Reduction (1–9) · Vedic Planetary Rulership',
    heroImage: '/images/calc-mulank-calculator.webp',
    heroAlt: 'Radiant golden Surya root medallion encircled by nine lotus petals representing Vedic Mulank numbers one through nine',
    subtitle: 'Discover your Mulank (Psychic / Driver Number 1–9), ruling Graha, innate strengths, career path, and relationship style.',
    introShort:
      'In Indian Vedic numerology (Anka Shastra), your Mulank—also called your Psychic Number or Driver Number—is calculated strictly from the calendar day you were born (1 to 31), reduced to a single root digit between 1 and 9. Find your Mulank and ruling planet instantly.',
    introExpanded:
      'While your full birth date forms your Bhagyank (Destiny Number), your Mulank reveals your natural temperament, instinctive decisions, and how you view yourself from early life onward. Each Mulank (1–9) aligns with one of the nine Vedic planets (Sun through Mars), illuminating personality strengths, mindful growth edges, compatible numbers, and career tendencies.',
    aboutTitle: 'About the Mulank Calculator',
    aboutParagraphs: [
      'Mulank comes from the Sanskrit words "Mula" (root/foundation) and "Anka" (number). It focuses purely on the day of the month you were born—so anyone born on the 6th, 15th, or 24th shares Mulank 6 (ruled by Venus).',
      'Our Mulank Calculator displays the exact digit reduction chain alongside a rich profile covering ruling planet, strengths, challenges, career affinities, relationships, and friendly numbers.',
    ],
    howItWorksTitle: 'How Is Mulank Calculated?',
    howItWorksParagraphs: [
      'Take only the calendar day of your birth (1–31). If it is already a single digit (1–9), that is your Mulank.',
      'If your birth day has two digits (10–31), sum the two digits repeatedly until you reach a single digit between 1 and 9 (for example, 29 → 2 + 9 = 11 → 1 + 1 = 2). Unlike Western Life Path, traditional Vedic Mulank always reduces to 1–9.',
    ],
    interpretationTitle: 'The 9 Mulank Planetary Rulers',
    interpretationItems: [
      { title: 'Mulank 1 (Sun), 2 (Moon) & 3 (Jupiter)', description: 'Embody pioneering leadership (1), gentle empathy and intuition (2), and creative wisdom (3).' },
      { title: 'Mulank 4 (Rahu), 5 (Mercury) & 6 (Venus)', description: 'Embody practical originality (4), quick adaptability and commerce (5), and harmony/aesthetics (6).' },
      { title: 'Mulank 7 (Ketu), 8 (Saturn) & 9 (Mars)', description: 'Embody deep research and introspection (7), disciplined perseverance (8), and courageous service (9).' },
      { title: 'Mulank vs. Bhagyank', description: 'Mulank reflects your inner driver and self-image; pair it with our Destiny Number (Bhagyank) Calculator to see your full life-path picture.' },
    ],
    howToUseSteps: [
      'Select your Date of Birth using the date picker.',
      'Click "Calculate Mulank" to see your birth day reduction, Mulank 1–9, and ruling Vedic planet.',
      'Explore your strengths, career affinities, relationship style, and compatible numbers.',
    ],
    benefitsTitle: 'Why Explore Your Mulank',
    benefitsList: [
      'Instant, crystal-clear reduction from your exact calendar day of birth.',
      'Maps directly to classical Vedic planetary rulerships (Navagrahas).',
      'Helps distinguish your innate Driver energy (Mulank) from your long-term Conductor path (Bhagyank).',
      'Links seamlessly to our full Numerology and Lo Shu Grid calculators.',
    ],
    limitationsNote:
      'Mulank captures broad archetypal tendencies shared by people born on similar day-roots; personal upbringing, effort, and choices always shape individual character.',
    relatedSlugs: ['destiny-number-calculator', 'numerology-calculator', 'lo-shu-grid-calculator', 'lucky-vehicle-number-calculator'],
    faqs: [
      { question: 'How is Mulank calculated if I was born on the 19th or 28th?', answer: 'Sum the day digits until a single digit remains: 19 → 1 + 9 = 10 → 1 + 0 = 1 (Mulank 1). Similarly, 28 → 2 + 8 = 10 → 1 (Mulank 1).' },
      { question: 'What is the difference between Mulank and Bhagyank (Destiny Number)?', answer: 'Mulank uses ONLY the birth day (1–31), reflecting innate personality and early-life instincts; Bhagyank sums the entire birth date (day + month + year), reflecting overarching life direction.' },
      { question: 'Does Mulank ever stay as Master Number 11 or 22?', answer: 'In traditional Vedic Anka Shastra, Mulank always reduces to a single planetary root 1–9 (so the 11th reduces to Mulank 2, Moon, and the 22nd reduces to Mulank 4, Rahu).' },
      { question: 'Which planet rules Mulank 8?', answer: 'Mulank 8 (born on the 8th, 17th, or 26th) is ruled by Shani (Saturn), associated with patience, ethics, endurance, and executive discipline.' },
      { question: 'Are two people born on the 3rd and 21st identical in Mulank?', answer: 'Both share Mulank 3 (Jupiter), though the 21st blends subtle undertones of 2 (Moon) and 1 (Sun) before reaching 3.' },
      { question: 'How does Mulank help in choosing a Lo Shu Grid or vehicle number?', answer: 'Your Mulank serves as the Driver Number in extended Lo Shu analysis and can be compared against vehicle or mobile root numbers for planetary friendship.' },
    ],
  },

  // 22. DESTINY NUMBER CALCULATOR
  {
    slug: 'destiny-number-calculator',
    name: 'Destiny Number Calculator',
    h1: 'Destiny Number (Bhagyank) Calculator – Full Birth Date Life Path',
    seoTitle: 'Destiny Number (Bhagyank / Life Path) Calculator – Master Numbers 11/22/33 | ASTRO MILAAN',
    seoDescription:
      'Calculate your Destiny Number (Bhagyank / Life Path) from your full date of birth with step-by-step digit addition, Master Numbers 11, 22, 33, and Mulank comparison.',
    categoryLabel: 'Life Path & Bhagyank',
    methodologyLabel: 'Full DOB Digit Sum · Master Numbers 11/22/33 Option + Mulank Comparison',
    heroImage: '/images/calc-destiny-number-calculator.webp',
    heroAlt: 'Winding golden celestial constellation path ascending toward a radiant eight-pointed Polaris star over burgundy parchment',
    subtitle: 'Sum your complete date of birth to uncover your Bhagyank (Destiny / Life Path Number), Master Number potential, and long-term calling.',
    introShort:
      'Your Destiny Number—known in Indian numerology as Bhagyank (Conductor Number) and in Western numerology as Life Path Number—combines every digit of your Day, Month, and Year of birth. Calculate your Destiny Number with complete step-by-step math and optional Master Number (11, 22, 33) preservation.',
    introExpanded:
      'While your Mulank (birth day) illuminates your immediate temperament, your Destiny Number (Bhagyank) describes the wider road ahead—career evolution, enduring life lessons, and how opportunities unfold especially after your mid-twenties. ASTRO MILAAN clearly shows the exact formula (DD + MM + YYYY), preserves Master Numbers 11, 22, and 33 whenever enabled, and compares your Destiny Number side-by-side against your Mulank.',
    aboutTitle: 'About the Destiny Number (Bhagyank) Calculator',
    aboutParagraphs: [
      'Bhagyank merges "Bhagya" (fortune/path) and "Anka" (number). Because it incorporates your full birth date, it captures the generational and lifelong context of your journey.',
      'Our calculator lets you toggle between Pythagorean Master Number mode (preserving 11, 22, 33) and classical Vedic single-digit Bhagyank mode (1–9) in a single click.',
    ],
    howItWorksTitle: 'How Is Destiny Number (Bhagyank) Calculated?',
    howItWorksParagraphs: [
      'Every single digit of your birth date (DD, MM, YYYY) is summed together to obtain your compound total (for example, 15-12-1998 → 1+5+1+2+1+9+9+8 = 36 → 3+6 = 9).',
      'If Master Number preservation is enabled and an intermediate sum lands on 11, 22, or 33, that Master Number is highlighted alongside its underlying base root (2, 4, or 6).',
    ],
    interpretationTitle: 'Understanding Your Destiny Number',
    interpretationItems: [
      { title: 'Core Destiny Numbers 1–9', description: 'Each root aligns with a classic archetype and planetary rhythm guiding long-term vocation and growth.' },
      { title: 'Master Numbers 11, 22 & 33', description: 'Signify heightened intuitive vision (11), master architectural building (22), or compassionate teaching (33).' },
      { title: 'Compound Total Transparency', description: 'Shows the exact double-digit sum before final reduction so you can trace every step.' },
      { title: 'Side-by-Side Mulank Comparison', description: 'Clearly contrasts your full-DOB Destiny Number with your birth-day Mulank so the two are never confused.' },
    ],
    howToUseSteps: [
      'Select your complete Date of Birth.',
      'Choose whether to preserve Master Numbers (11, 22, 33) or reduce strictly to single digits 1–9.',
      'Click "Calculate Destiny Number" to inspect your formula chain, Bhagyank archetype, Master Number insights, and Mulank comparison.',
    ],
    benefitsTitle: 'Highlights of Our Destiny Number Calculator',
    benefitsList: [
      'Transparent digit-by-digit addition formula with zero guesswork.',
      'Clearly distinguishes Destiny Number (Bhagyank / Life Path) from Mulank (birth day).',
      'Supports both Pythagorean Master Number preservation and Vedic 1–9 Bhagyank.',
      'Instant, private browser calculation with detailed career and life-path commentary.',
    ],
    limitationsNote:
      'In Western numerology, "Destiny Number" sometimes refers to your full-name Expression number while full DOB is called Life Path; in Indian numerology, full DOB is called Destiny/Bhagyank. Explore our main Numerology Calculator to view both name and birth numbers together.',
    relatedSlugs: ['mulank-calculator', 'numerology-calculator', 'lo-shu-grid-calculator', 'age-calculator'],
    faqs: [
      { question: 'How is Destiny Number different from Mulank?', answer: 'Mulank uses only your birth day (e.g., 15 → 6), whereas Destiny Number (Bhagyank) sums all digits of your full day, month, and year of birth (e.g., 15-12-1998 → 36 → 9).' },
      { question: 'What if my Destiny Number adds up to 11, 22, or 33?', answer: 'With Master Number mode enabled, 11, 22, and 33 are preserved and explained in full alongside their base single-digit roots (2, 4, and 6).' },
      { question: 'Is Destiny Number the same as Life Path Number?', answer: 'In Indian Vedic numerology, full-DOB Destiny Number (Bhagyank) is identical to Western Life Path Number. For full-name Destiny/Expression, use our comprehensive Numerology Calculator.' },
      { question: 'Which becomes stronger with age—Mulank or Destiny Number?', answer: 'Traditional numerologists note that Mulank shapes early-life instincts, while Destiny Number (Bhagyank) increasingly guides long-term career and life direction from your late twenties onward.' },
      { question: 'Does my birth time change my Destiny Number?', answer: 'No. Destiny Number depends strictly on your Gregorian calendar date of birth.' },
      { question: 'Can two people with the same Destiny Number have different Mulanks?', answer: 'Yes! That combination of Mulank (Driver) + Destiny Number (Conductor) gives each individual a distinctive two-number signature.' },
    ],
  },

  // 23. AGE CALCULATOR
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    h1: 'Age Calculator – Exact Chronological Years, Months, Days & Next Birthday',
    seoTitle: 'Age Calculator Online – Exact Years, Months, Days & Birthday Countdown | ASTRO MILAAN',
    seoDescription:
      'Calculate your exact chronological age in years, months, days, weeks, and total days lived—with accurate leap-year handling and next birthday countdown.',
    categoryLabel: 'Date & Chronology Utility',
    methodologyLabel: 'Exact Civil Gregorian Calendar Math · Leap-Year & Month-End Verified',
    heroImage: '/images/calc-age-calculator.webp',
    heroAlt: 'Ornate antique brass hourglass centered within a golden twelve-month seasonal solar dial over warm burgundy backdrop',
    subtitle: 'Find your exact age in years, months, and days, total days lived, birth weekday, and exact countdown to your next birthday.',
    introShort:
      'Need your exact chronological age for official forms, astrological milestones, or birthday planning? Enter your Date of Birth—and optionally change the "Calculate Age As Of" date—to compute exact years, months, days, total days lived, total weeks, and your next birthday countdown with strict leap-year precision.',
    introExpanded:
      'Approximating age by dividing days by 365.25 produces off-by-one errors across variable month lengths (28, 29, 30, and 31 days) and leap years. ASTRO MILAAN uses exact civil Gregorian calendar borrowing rules, handles February 29 leap-day birthdays gracefully, and strictly validates inputs to reject impossible dates or future birth dates.',
    aboutTitle: 'About the Age Calculator',
    aboutParagraphs: [
      'Our Age Calculator computes both human-readable calendar age (Years · Months · Days) and cumulative totals (Total Months, Total Weeks, Total Days, Total Hours) between any Date of Birth and any target reference date.',
      'It also identifies the exact day of the week you were born and counts down the exact number of days remaining until your upcoming birthday.',
    ],
    howItWorksTitle: 'How Does Exact Civil Age Calculation Work?',
    howItWorksParagraphs: [
      'We subtract birth year, month, and day from the target date using civil calendar borrowing—borrowing the exact number of days in the preceding calendar month (28, 29, 30, or 31) whenever the target day is smaller than the birth day.',
      'Total elapsed days are computed via exact UTC epoch day counts (zero daylight-saving drift), and leap-day birthdays (Feb 29) cleanly celebrate on Feb 28 in non-leap years and Feb 29 in leap years.',
    ],
    interpretationTitle: 'Everything Shown in Your Age Breakdown',
    interpretationItems: [
      { title: 'Exact Years, Months & Days', description: 'Precise chronological age formatted clearly for official applications, school records, and milestones.' },
      { title: 'Total Days, Weeks & Months Lived', description: 'Cumulative time counters computed cleanly across all intervening leap years.' },
      { title: 'Birth Weekday', description: 'Discover whether you were born on a Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, or Saturday.' },
      { title: 'Next Birthday Countdown', description: 'Exact date, weekday, and remaining days until your next birthday—with a special alert if today is your birthday!' },
    ],
    howToUseSteps: [
      'Enter your Date of Birth.',
      'Leave "Calculate Age As Of" set to today’s date—or pick any past or future reference date.',
      'Click "Calculate Age" to view your complete age breakdown and birthday countdown.',
    ],
    benefitsTitle: 'Why Use ASTRO MILAAN’s Age Calculator',
    benefitsList: [
      '100% accurate Gregorian calendar math across leap years and 28/29/30/31-day months.',
      'Supports custom "As Of" dates for checking eligibility deadlines or historical ages.',
      'Gracefully handles Feb 29 leap-day birthdays and blocks future birth dates.',
      'Zero ads, zero sign-in, instant mobile-friendly results.',
    ],
    limitationsNote:
      'Follows standard international civil chronological age (starting at 0 years on birth date), rather than traditional East Asian lunar-year age reckoning.',
    relatedSlugs: ['mulank-calculator', 'destiny-number-calculator', 'sun-sign-calculator', 'moon-phase-calculator'],
    faqs: [
      { question: 'How does the Age Calculator handle leap years?', answer: 'It uses exact UTC Gregorian calendar arithmetic, accounting for every 366-day leap year (divisible by 4, excluding centuries not divisible by 400) when counting total days and borrowing month lengths.' },
      { question: 'What happens if someone was born on February 29?', answer: 'Our calculator handles Feb 29 natively—showing their next birthday on Feb 29 during leap years and Feb 28 during common years.' },
      { question: 'Can I calculate my age on a past or future date?', answer: 'Yes! Simply change the "Calculate Age As Of" date picker to any date on or after your Date of Birth.' },
      { question: 'Why does the calculator reject a future Date of Birth?', answer: 'Because chronological age cannot be negative—if the birth date is after the target reference date, the form alerts you immediately.' },
      { question: 'How are Total Weeks and Remaining Days computed?', answer: 'Total Days is divided by 7 to give complete weeks plus the exact remainder days (0–6).' },
      { question: 'Is my birth date stored anywhere?', answer: 'No. Everything computes locally in your browser.' },
    ],
  },

  // 24. MOBILE NUMBER NUMEROLOGY CALCULATOR
  {
    slug: 'mobile-number-numerology-calculator',
    name: 'Mobile Number Numerology Calculator',
    h1: 'Mobile Number Numerology Calculator – Privacy-First Digit Vibration',
    seoTitle: 'Mobile Number Numerology Calculator – Private Digit Sum & Meaning | ASTRO MILAAN',
    seoDescription:
      'Analyze your mobile number’s numerological digit sum, Master Number option, dominant digit, and planetary theme—100% browser-side, masked, and never stored.',
    categoryLabel: 'Privacy-First Everyday Numerology',
    methodologyLabel: 'Browser-Only Digit Reduction · Masked Display · Zero Logging or Storage',
    heroImage: '/images/calc-mobile-number-numerology-calculator.webp',
    heroAlt: 'Ornate antique gold geometric smartphone dial pad radiating subtle golden acoustic waves over deep burgundy starlight',
    subtitle: 'Check your mobile number’s Pythagorean & Vedic digit vibration privately—masked on screen and never stored or transmitted.',
    introShort:
      'Your mobile phone number is one of the numeric sequences you share most frequently in work and personal life. Enter your mobile digits to inspect its compound sum, single-digit or Master Number reduction, ruling planetary theme, and dominant digit—computed strictly in your browser with automatic privacy masking.',
    introExpanded:
      'Privacy comes first on ASTRO MILAAN: your mobile number is NEVER sent to any server, NEVER logged, and NEVER saved in localStorage or cookies. Even in your on-screen result card, your digits are automatically masked (for example, ******4321) so your number stays protected while you explore its traditional Pythagorean and Vedic planetary symbolism.',
    aboutTitle: 'About the Mobile Number Numerology Calculator',
    aboutParagraphs: [
      'In modern numerology, phone numbers are examined for communication tone—for instance, Mercury’s 5 is traditionally linked to brisk networking and commerce, Jupiter’s 3 to expressive creativity, and Venus’s 6 to warm hospitality.',
      'Our privacy-first calculator strips spaces, hyphens, or country-code prefixes cleanly, validates 7 to 15 digits, and presents transparent reduction steps without ever exaggerating claims of luck or wealth.',
    ],
    howItWorksTitle: 'How Does Mobile Number Numerology Work?',
    howItWorksParagraphs: [
      'All numeric digits in your entered phone number are added together to obtain a compound total, which is then reduced step-by-step to a single root 1–9 (or preserved as 11, 22, or 33 when Master Number mode is enabled).',
      'We also identify your most frequently occurring digit and map the resulting root number to its classical Vedic planetary ruler and communication theme.',
    ],
    interpretationTitle: 'Communication Themes by Mobile Root Number',
    interpretationItems: [
      { title: 'Numbers 1, 3 & 5 (Outreach, Expression & Commerce)', description: 'Traditionally resonant with leadership, media, consulting, sales, and energetic networking.' },
      { title: 'Numbers 2, 6 & 9 (Care, Hospitality & Service)', description: 'Traditionally resonant with diplomacy, family connection, wellness, counseling, and philanthropy.' },
      { title: 'Numbers 4, 7 & 8 (Operations, Research & Enterprise)', description: 'Traditionally resonant with engineering, technology, research, finance, and disciplined management.' },
      { title: 'Strict Privacy Masking', description: 'Your submitted digits stay strictly in volatile browser state, masked in output as ******XXXX, and cleared instantly on Reset.' },
    ],
    howToUseSteps: [
      'Enter your 10-digit mobile number (7 to 15 digits supported; spaces, dashes, or + are ignored automatically).',
      'Choose whether to preserve Master Numbers (11, 22, 33) or reduce strictly to 1–9.',
      'Click "Analyze Mobile Number" to view your masked summary, digit reduction chain, and traditional communication theme.',
      'Click "Reset" when finished to clear the input field immediately.',
    ],
    benefitsTitle: 'Built for Privacy & Transparent Reflection',
    benefitsList: [
      '100% browser-only calculation—your phone number never leaves your device.',
      'Automatic result masking (e.g., ******4321) prevents shoulder-surfing or accidental screenshots.',
      'Clear step-by-step reduction and dominant digit breakdown.',
      'Honest non-guarantee disclaimer aligned with ASTRO MILAAN’s ethical charter.',
    ],
    limitationsNote:
      'Privacy & Disclaimer: Your mobile number is never stored, logged, or sent to any server. Traditional numerology is offered solely for personal reflection and does not guarantee luck, wealth, or life outcomes.',
    relatedSlugs: ['lucky-vehicle-number-calculator', 'numerology-calculator', 'mulank-calculator', 'destiny-number-calculator'],
    faqs: [
      { question: 'Is my mobile number saved, logged, or sent to a server?', answer: 'Never. All calculations run strictly inside your browser’s memory, your number is masked in the result display, and zero network requests or storage writes are performed.' },
      { question: 'Should I include my country code (like +91) or just my 10-digit number?', answer: 'Most numerologists analyze the 10-digit local mobile number you dial and share daily, though you can test with or without a country code to compare.' },
      { question: 'Can a mobile number guarantee financial luck or business success?', answer: 'No. Numerology is a traditional symbolic perspective for reflection—real success comes from integrity, skill, service, and consistent effort.' },
      { question: 'What does "Dominant Digit" mean?', answer: 'It simply highlights which digit (0–9) repeats most often inside your phone number.' },
      { question: 'What if my digit total lands on 11, 22, or 33?', answer: 'When Master Number mode is enabled, 11, 22, and 33 are preserved and explained alongside their base single-digit root (2, 4, or 6).' },
      { question: 'Should I change my long-time phone number if it is a different number?', answer: 'Never feel pressured to change a working phone number. Every single number 1–9 carries positive professional and personal qualities.' },
    ],
  },
];
