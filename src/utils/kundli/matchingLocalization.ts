/**
 * ASTRO MILAAN — Kundli Matching Localization (English & Hindi + English Terms)
 *
 * Provides authentic Hindi (Devanagari) + classical Jyotish terminology alongside
 * clear English equivalents for both the on-screen report and the Noto Sans Devanagari
 * Unicode PDF generator. Ensures screen and PDF output match identically.
 */

export type MatchingLanguage = 'en' | 'hi';

export interface MatchingUiCopy {
  reportBannerKicker: string;
  reportTitle: string;
  gunaMilanLabel: string;
  scoreBandLabel: string;
  downloadPdf: string;
  generatingPdf: string;
  printReport: string;
  talkToAstrologer: string;
  editDetails: string;
  snapshotStaleNotice: string;
  overallSectionKicker: string;
  groomSummaryTitle: string;
  brideSummaryTitle: string;
  genderLabel: string;
  moonSignLabel: string;
  sunSignLabel: string;
  nakshatraPadaLabel: string;
  ascendantLabel: string;
  ascendantLordLabel: string;
  dashaLabel: string;
  ashtakootaTraitsLabel: string;
  lordLabel: string;
  unavailableTimeUnknown: string;
  approximateDashaNote: string;
  timeUnknownBanner: string;
  kootaSectionKicker: string;
  kootaSectionTitle: string;
  verifiedTotalLabel: string;
  groomShort: string;
  brideShort: string;
  significanceLabel: string;
  doshaSectionKicker: string;
  doshaSectionTitle: string;
  manglikTitle: string;
  manglikSubtitle: string;
  lagnaManglikLabel: string;
  moonManglikLabel: string;
  fromLagnaLabel: string;
  fromMoonLabel: string;
  cancellationsNotedLabel: string;
  nadiCardTitle: string;
  bhakootCardTitle: string;
  ganaCardTitle: string;
  statusLabel: string;
  chartsSectionKicker: string;
  chartsSectionTitle: string;
  d1UnavailableTitle: string;
  d1UnavailableBody: string;
  d1SignOnlyLabel: string;
  d9UnavailableTitle: string;
  d9UnavailableBody: string;
  seventhAndNavamsaTitle: string;
  seventhHouseLabel: string;
  navamsaLabel: string;
  activeDashaLabel: string;
  separateConsiderationsTitle: string;
  kaalSarpLabel: string;
  pitraDoshaLabel: string;
  positiveObsTitle: string;
  factorsReviewTitle: string;
  detailedSummaryTitle: string;
  limitationsTitle: string;
  methodologyNoteTitle: string;
  // PDF-specific headings & table labels
  pdfSection1Title: string;
  pdfSection1Sub: string;
  pdfSection2Title: string;
  pdfSection2Sub: string;
  pdfSection3Title: string;
  pdfSection3Sub: string;
  pdfSection4Title: string;
  pdfSection4Sub: string;
  pdfSection5Title: string;
  pdfSection5Sub: string;
  pdfSection6Title: string;
  pdfSection6Sub: string;
  pdfParamHeader: string;
  pdfKootaHeader: string;
  pdfMaxHeader: string;
  pdfScoreHeader: string;
  pdfRatingHeader: string;
  pdfExplanationHeader: string;
  pdfTotalRowLabel: string;
  pdfCtaTitle: string;
  pdfCtaBody: string;
  pdfFooterLeft: string;
  pdfHeaderLeft: string;
  pdfDisclaimerPrefix: string;
  bandShortLabels: Record<'Below 18' | '18 to 23.5' | '24 to 31.5' | '32 to 36', string>;
}

const EN_COPY: MatchingUiCopy = {
  reportBannerKicker: 'Kundli Matching Report',
  reportTitle: 'Kundli Matching & Ashtakoota Guna Milan Report',
  gunaMilanLabel: 'Guna Milan',
  scoreBandLabel: 'Score Band',
  downloadPdf: 'Export PDF',
  generatingPdf: 'Exporting PDF...',
  printReport: 'Print Report',
  talkToAstrologer: 'Talk to an Astrologer',
  editDetails: 'Edit Details',
  snapshotStaleNotice:
    'Form inputs were edited after this report was generated. Click "Calculate Kundli Matching" to update the screen report; PDF download always matches the currently displayed report.',
  overallSectionKicker: 'Overall Ashtakoota Guna Milan Result',
  groomSummaryTitle: 'Groom / Person 1 Summary',
  brideSummaryTitle: 'Bride / Person 2 Summary',
  genderLabel: 'Gender',
  moonSignLabel: 'Moon Sign (Rashi)',
  sunSignLabel: 'Sun Sign (Sidereal)',
  nakshatraPadaLabel: 'Nakshatra & Pada',
  ascendantLabel: 'Ascendant (Lagna)',
  ascendantLordLabel: 'Ascendant Lord',
  dashaLabel: 'Active Vimshottari Dasha',
  ashtakootaTraitsLabel: 'Ashtakoota Attributes',
  lordLabel: 'Lord',
  unavailableTimeUnknown: 'Unavailable (Birth Time Unknown)',
  approximateDashaNote: 'Approximate (exact Antardasha requires birth time)',
  timeUnknownBanner:
    'Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. Some time-sensitive calculations may be unavailable.',
  kootaSectionKicker: 'Ashtakoota Guna Milan Breakdown',
  kootaSectionTitle: 'All 8 Koota Compatibility Scores',
  verifiedTotalLabel: 'Verified Total',
  groomShort: 'Groom (Partner 1)',
  brideShort: 'Bride (Partner 2)',
  significanceLabel: 'Significance',
  doshaSectionKicker: 'Dosha & Cancellation Assessment',
  doshaSectionTitle: 'Manglik, Nadi, Bhakoot & Gana Analysis',
  manglikTitle: 'Manglik (Kuja) Dosha Comparison',
  manglikSubtitle:
    'Evaluated under the classical North Indian 5-house convention (Houses 1, 4, 7, 8, and 12) with Lagna Manglik (primary) and Moon-chart Manglik (secondary) shown separately.',
  lagnaManglikLabel: 'Lagna Manglik (Primary)',
  moonManglikLabel: 'Moon-Chart Manglik (Secondary)',
  fromLagnaLabel: 'From Lagna',
  fromMoonLabel: 'From Moon',
  cancellationsNotedLabel: 'Individual Chart Cancellations',
  nadiCardTitle: 'Nadi Compatibility',
  bhakootCardTitle: 'Bhakoot Compatibility',
  ganaCardTitle: 'Gana Compatibility',
  statusLabel: 'Status',
  chartsSectionKicker: 'Graphical Birth Chart Comparison',
  chartsSectionTitle: 'D1 Lagna & D9 Navamsa Charts',
  d1UnavailableTitle: 'D1 Lagna Chart Unavailable',
  d1UnavailableBody:
    'The D1 Lagna / Rashi planetary chart could not be generated from the provided birth details. Verify the birth date, place coordinates, and timezone, then recalculate.',
  d1SignOnlyLabel: 'Sign-Only Rashi (Time Unknown)',
  d9UnavailableTitle: 'D9 Navamsa Unavailable',
  d9UnavailableBody:
    'Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. D9 Moon shifts approximately every 2.2 hours and is withheld when birth time is unknown.',
  seventhAndNavamsaTitle: '7th House, Navamsa (D9) & Dasha',
  seventhHouseLabel: '7th House',
  navamsaLabel: 'Navamsa (D9)',
  activeDashaLabel: 'Active Dasha',
  separateConsiderationsTitle: 'Separate Individual Chart Considerations',
  kaalSarpLabel: 'Kaal Sarp Check (Non-Ashtakoota)',
  pitraDoshaLabel: 'Pitra Dosha Note',
  positiveObsTitle: 'Positive Compatibility Observations',
  factorsReviewTitle: 'Factors Requiring Further Interpretation',
  detailedSummaryTitle: 'Detailed Compatibility Summary',
  limitationsTitle: 'Calculation Scope, Methodology & Limitations',
  methodologyNoteTitle: 'Calculation Convention',
  pdfSection1Title: '1. Birth Details & Vedic Chart Summary',
  pdfSection1Sub:
    'Calculated sidereal parameters using Lahiri Chitrapaksha Ayanamsha and historical IANA timezone rules.',
  pdfSection2Title: '2. Ashtakoota Guna Milan Breakdown (36 Points)',
  pdfSection2Sub:
    'Classical North Indian 8-factor assessment derived from both partners’ natal Moon Sign (Rashi) and Janma Nakshatra.',
  pdfSection3Title: '3. Dosha & Planetary Compatibility Analysis',
  pdfSection3Sub:
    'Separate Lagna & Moon Manglik evaluation alongside Nadi, Bhakoot, and Gana compatibility and documented classical checks.',
  pdfSection4Title: '4. Graphical Birth Charts — D1 Lagna & D9 Navamsa',
  pdfSection4Sub:
    'Rendered directly from calculated sidereal planetary longitudes. D9 Navamsa and Lagna houses are withheld if birth time is unknown.',
  pdfSection5Title: '5. Additional Supported Chart Details & Interpretation',
  pdfSection5Sub:
    'Beyond Ashtakoota: 7th house, Navamsa (D9), Vimshottari Dasha, and separate individual chart checks.',
  pdfSection6Title: '6. Scope, Limitations, Consultation Guidance & Disclaimer',
  pdfSection6Sub:
    'Transparent disclosure of astronomical calculation scope, school conventions, and traditional interpretation limits.',
  pdfParamHeader: 'Parameter',
  pdfKootaHeader: 'Koota',
  pdfMaxHeader: 'Max',
  pdfScoreHeader: 'Score',
  pdfRatingHeader: 'Rating',
  pdfExplanationHeader: 'Explanation & Significance',
  pdfTotalRowLabel: 'Total Ashtakoota Score',
  pdfCtaTitle: 'Need Help Understanding Your Kundli Matching Report?',
  pdfCtaBody:
    'For nuanced evaluation of D9 Navamsa dignity, 7th-house strength, Dasha timing, and Manglik, Nadi, or Bhakoot cancellation rules, consult an experienced Vedic astrologer through ASTRO MILAAN Consultation Services.',
  pdfFooterLeft:
    'ASTRO MILAAN · Traditional Vedic Astrology Guidance · Not medical, legal, or guaranteed advice',
  pdfHeaderLeft: 'ASTRO MILAAN — Kundli Matching Report',
  pdfDisclaimerPrefix: 'Disclaimer',
  bandShortLabels: {
    'Below 18': 'Needs Review',
    '18 to 23.5': 'Workable',
    '24 to 31.5': 'Strong',
    '32 to 36': 'Very High',
  },
};

const HI_COPY: MatchingUiCopy = {
  reportBannerKicker: 'कुंडली मिलान रिपोर्ट (Kundli Matching Report)',
  reportTitle: 'कुंडली मिलान एवं अष्टकूट गुण मिलान रिपोर्ट',
  gunaMilanLabel: 'गुण मिलान (Guna Milan)',
  scoreBandLabel: 'स्कोर श्रेणी (Score Band)',
  downloadPdf: 'PDF एक्सपोर्ट करें (Export PDF)',
  generatingPdf: 'PDF एक्सपोर्ट हो रही है...',
  printReport: 'रिपोर्ट प्रिंट करें',
  talkToAstrologer: 'ज्योतिषी से परामर्श करें',
  editDetails: 'विवरण बदलें',
  snapshotStaleNotice:
    'रिपोर्ट बनने के बाद फॉर्म में बदलाव किया गया है। स्क्रीन रिपोर्ट अपडेट करने के लिए "Calculate Kundli Matching" पर क्लिक करें; PDF डाउनलोड हमेशा वर्तमान प्रदर्शित रिपोर्ट के अनुसार बनेगा।',
  overallSectionKicker: 'समग्र अष्टकूट गुण मिलान परिणाम (Ashtakoota Result)',
  groomSummaryTitle: 'वर / व्यक्ति 1 सारांश (Groom Summary)',
  brideSummaryTitle: 'वधू / व्यक्ति 2 सारांश (Bride Summary)',
  genderLabel: 'लिंग (Gender)',
  moonSignLabel: 'चंद्र राशि (Moon Sign)',
  sunSignLabel: 'सूर्य राशि (Sidereal Sun Sign)',
  nakshatraPadaLabel: 'नक्षत्र एवं पाद (Nakshatra & Pada)',
  ascendantLabel: 'लग्न (Ascendant)',
  ascendantLordLabel: 'लग्नेश (Ascendant Lord)',
  dashaLabel: 'वर्तमान विंशोत्तरी दशा (Active Dasha)',
  ashtakootaTraitsLabel: 'अष्टकूट अवकहड़ा विवरण (Ashtakoota Attributes)',
  lordLabel: 'स्वामी',
  unavailableTimeUnknown: 'अनुपलब्ध (जन्म समय अज्ञात)',
  approximateDashaNote: 'अनुमानित (सटीक अंतर्दशा हेतु सही जन्म समय आवश्यक)',
  timeUnknownBanner:
    'सटीक लग्न, भाव (House) और नवांश (D9) विश्लेषण के लिए सही जन्म समय आवश्यक है। अज्ञात जन्म समय के कारण कुछ समय-संवेदनशील गणनाएँ अनुपलब्ध या अनुमानित हैं। (Accurate birth time is required for reliable Lagna, house and Navamsa (D9) interpretation. Some time-sensitive calculations may be unavailable.)',
  kootaSectionKicker: 'अष्टकूट गुण मिलान विवरण (36 गुण)',
  kootaSectionTitle: 'सभी 8 कूटों के अनुकूलता अंक (All 8 Koota Scores)',
  verifiedTotalLabel: 'सत्यापित कुल योग (Verified Total)',
  groomShort: 'वर (Partner 1)',
  brideShort: 'वधू (Partner 2)',
  significanceLabel: 'पारंपरिक महत्व (Significance)',
  doshaSectionKicker: 'दोष एवं परिहार विश्लेषण (Dosha Assessment)',
  doshaSectionTitle: 'मांगलिक, नाड़ी, भकूट एवं गण विश्लेषण',
  manglikTitle: 'मांगलिक (कुज) दोष तुलना (Manglik Comparison)',
  manglikSubtitle:
    'पारंपरिक उत्तर भारतीय 5-भाव नियम (भाव 1, 4, 7, 8, 12) के अनुसार लग्न मांगलिक (प्राथमिक) और चंद्र कुंडली मांगलिक (द्वितीयक) का पृथक विश्लेषण।',
  lagnaManglikLabel: 'लग्न मांगलिक (प्राथमिक / Lagna)',
  moonManglikLabel: 'चंद्र मांगलिक (द्वितीयक / Moon Chart)',
  fromLagnaLabel: 'लग्न से भाव',
  fromMoonLabel: 'चंद्र से भाव',
  cancellationsNotedLabel: 'व्यक्तिगत कुंडली परिहार (Individual Cancellations)',
  nadiCardTitle: 'नाड़ी अनुकूलता (Nadi Compatibility)',
  bhakootCardTitle: 'भकूट अनुकूलता (Bhakoot Compatibility)',
  ganaCardTitle: 'गण अनुकूलता (Gana Compatibility)',
  statusLabel: 'स्थिति (Status)',
  chartsSectionKicker: 'जन्म कुंडली चार्ट तुलना (Birth Charts)',
  chartsSectionTitle: 'D1 लग्न एवं D9 नवांश कुंडली (D1 & D9 Charts)',
  d1UnavailableTitle: 'D1 लग्न चार्ट अनुपलब्ध',
  d1UnavailableBody:
    'प्रदान किए गए जन्म विवरण से D1 लग्न / राशि ग्रह चार्ट निर्मित नहीं हो सका। कृपया जन्म तिथि, स्थान निर्देशांक और टाइमज़ोन जांचकर पुनः गणना करें।',
  d1SignOnlyLabel: 'राशि चार्ट (समय अज्ञात)',
  d9UnavailableTitle: 'D9 नवांश कुंडली अनुपलब्ध',
  d9UnavailableBody:
    'सटीक लग्न, भाव और नवांश (D9) विश्लेषण के लिए सही जन्म समय आवश्यक है। नवांश चंद्र लगभग हर 2.2 घंटे में बदलता है, इसलिए अज्ञात समय होने पर D9 चार्ट प्रदर्शित नहीं किया जाता।',
  seventhAndNavamsaTitle: 'सप्तम भाव, नवांश (D9) एवं विंशोत्तरी दशा',
  seventhHouseLabel: 'सप्तम भाव (7th House)',
  navamsaLabel: 'नवांश (D9)',
  activeDashaLabel: 'वर्तमान दशा (Active Dasha)',
  separateConsiderationsTitle: 'पृथक व्यक्तिगत कुंडली विचार (Separate Chart Checks)',
  kaalSarpLabel: 'कालसर्प जांच (अष्टकूट से पृथक)',
  pitraDoshaLabel: 'पितृ दोष टिप्पणी (Pitra Dosha Note)',
  positiveObsTitle: 'सकारात्मक अनुकूलता बिंदु (Positive Observations)',
  factorsReviewTitle: 'विशेष ध्यान एवं ज्योतिषीय समीक्षा योग्य बिंदु',
  detailedSummaryTitle: 'विस्तृत अनुकूलता सारांश (Detailed Summary)',
  limitationsTitle: 'गणना पद्धति, सीमाएँ एवं अस्वीकरण (Scope & Limitations)',
  methodologyNoteTitle: 'गणना पद्धति (Methodology)',
  pdfSection1Title: '1. जन्म विवरण एवं वैदिक कुंडली सारांश (Birth & Vedic Summary)',
  pdfSection1Sub:
    'लाहिड़ी (चित्रापक्ष) अयनांश और ऐतिहासिक IANA टाइमज़ोन नियमों से गणना किए गए निरयण (Sidereal) मान।',
  pdfSection2Title: '2. अष्टकूट गुण मिलान विवरण (36 गुण / Ashtakoota Breakdown)',
  pdfSection2Sub:
    'दोनों जन्म कुंडलियों की चंद्र राशि (Rashi) एवं जन्म नक्षत्र पर आधारित पारंपरिक उत्तर भारतीय अष्टकूट गणना।',
  pdfSection3Title: '3. दोष एवं ग्रह अनुकूलता विश्लेषण (Dosha Analysis)',
  pdfSection3Sub:
    'पृथक लग्न व चंद्र मांगलिक जांच सहित नाड़ी, भकूट एवं गण विश्लेषण तथा शास्त्रीय परिहार नियम।',
  pdfSection4Title: '4. जन्म कुंडली चार्ट — D1 लग्न एवं D9 नवांश (Birth Charts)',
  pdfSection4Sub:
    'वास्तविक निरयण ग्रह अंशों से निर्मित वेक्टर चार्ट। जन्म समय अज्ञात होने पर लग्न भाव व D9 चार्ट प्रदर्शित नहीं किए जाते।',
  pdfSection5Title: '5. अतिरिक्त कुंडली कारक एवं व्याख्या (Additional Chart Details)',
  pdfSection5Sub:
    'अष्टकूट के अतिरिक्त सप्तम भाव, नवांश (D9), विंशोत्तरी दशा और पृथक कुंडली विचार।',
  pdfSection6Title: '6. सीमाएँ, परामर्श मार्गदर्शन एवं अस्वीकरण (Limitations & Disclaimer)',
  pdfSection6Sub:
    'खगोलीय गणना दायरे, पारंपरिक मतभेदों और ज्योतिषीय व्याख्या की स्पष्ट जानकारी।',
  pdfParamHeader: 'विवरण (Parameter)',
  pdfKootaHeader: 'कूट (Koota)',
  pdfMaxHeader: 'अधिकतम',
  pdfScoreHeader: 'प्राप्तांक',
  pdfRatingHeader: 'स्तर',
  pdfExplanationHeader: 'व्याख्या एवं महत्व (Explanation)',
  pdfTotalRowLabel: 'कुल अष्टकूट योग (Total)',
  pdfCtaTitle: 'क्या आप अपनी कुंडली मिलान रिपोर्ट को विस्तार से समझना चाहते हैं?',
  pdfCtaBody:
    'D9 नवांश बल, सप्तम भाव स्थिति, दशा मिलान और मांगलिक, नाड़ी या भकूट परिहार के गहन विश्लेषण हेतु ASTRO MILAAN के अनुभवी वैदिक ज्योतिषियों से परामर्श लें।',
  pdfFooterLeft:
    'ASTRO MILAAN · पारंपरिक वैदिक ज्योतिष मार्गदर्शन · चिकित्सा, कानूनी या गारंटीकृत सलाह नहीं',
  pdfHeaderLeft: 'ASTRO MILAAN — कुंडली मिलान रिपोर्ट (Kundli Matching)',
  pdfDisclaimerPrefix: 'अस्वीकरण (Disclaimer)',
  bandShortLabels: {
    'Below 18': 'समीक्षा आवश्यक',
    '18 to 23.5': 'स्वीकार्य (Workable)',
    '24 to 31.5': 'उत्तम (Strong)',
    '32 to 36': 'अत्युत्तम (Very High)',
  },
};

export function getMatchingUiCopy(language: MatchingLanguage): MatchingUiCopy {
  return language === 'hi' ? HI_COPY : EN_COPY;
}

export function localizeKootaLevel(
  level: 'Excellent' | 'Good' | 'Average' | 'Low',
  language: MatchingLanguage
): string {
  if (language === 'en') return level;
  switch (level) {
    case 'Excellent':
      return 'उत्तम (Excellent)';
    case 'Good':
      return 'अच्छा (Good)';
    case 'Average':
      return 'मध्यम (Average)';
    case 'Low':
      return 'कम (Low)';
  }
}

export function localizeDoshaStatus(status: string, language: MatchingLanguage): string {
  if (language === 'en') return status;
  const map: Record<string, string> = {
    'Not Present': 'अनुपस्थित (Not Present)',
    'Present': 'उपस्थित (Present)',
    'Conditional': 'सशर्त / परिहार युक्त (Conditional)',
    'Inconclusive': 'अनिर्णायक (Inconclusive)',
    'Cancellation Indicated': 'परिहार संकेतित (Cancellation Indicated)',
    'Requires Astrologer Review': 'ज्योतिषीय समीक्षा आवश्यक (Astrologer Review)',
    'Compatible': 'अनुकूल (Compatible)',
    'Balanced (Both Active Manglik)': 'संतुलित — दोनों सक्रिय मांगलिक (Balanced)',
    'Mitigated': 'आंशिक परिहार (Mitigated)',
    'Mismatch Noted': 'असमानता चिह्नित (Mismatch Noted)',
    'Mild Variance': 'सामान्य अंतर (Mild Variance)',
    'Gana Dosha Indicated': 'गण दोष संकेतित (Gana Dosha)',
    'Uncertain (Time Unknown)': 'अनिश्चित — जन्म समय अज्ञात',
  };
  return map[status] ?? status;
}

export function localizeGender(gender: string, language: MatchingLanguage): string {
  const g = gender.toLowerCase();
  if (language === 'en') {
    if (g === 'male') return 'Male';
    if (g === 'female') return 'Female';
    return 'Other';
  }
  if (g === 'male') return 'पुरुष (Male)';
  if (g === 'female') return 'स्त्री (Female)';
  return 'अन्य (Other)';
}

export function localizeScoreBandLabel(
  band: 'Below 18' | '18 to 23.5' | '24 to 31.5' | '32 to 36',
  language: MatchingLanguage
): string {
  if (language === 'en') return band;
  switch (band) {
    case 'Below 18':
      return '18 से कम (Below 18)';
    case '18 to 23.5':
      return '18 से 23.5';
    case '24 to 31.5':
      return '24 से 31.5';
    case '32 to 36':
      return '32 से 36';
  }
}
