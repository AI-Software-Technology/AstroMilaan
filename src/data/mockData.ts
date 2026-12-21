import { 
  MatrimonialProfile, 
  Product, 
  CustomerUser, 
  ConnectionMembership, 
  CallingPackage, 
  CallLog,
  Astrologer,
  ConsultationRecord,
  LiveStreamSession,
  AstrologyPackage,
  PartnerConversation,
  AstrologerConversation,
  ReelItem,
  SuccessStory,
  Order,
  AstrologerUser,
  AstrologerNotification,
  AstrologerEarningRecord
} from '../types';

export const INITIAL_FREE_REQUEST_ALLOWANCE = 6;

const BASE_URL = (typeof import.meta !== 'undefined' && (import.meta as any).env?.BASE_URL) || '/';
const ASSET_PREFIX = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;

export const ASSETS = {
  // Matrimonial Imagery
  matrimonialHero: `${ASSET_PREFIX}images/matrimonial_hero_1792255714608.jpg`,
  matrimonialStory: `${ASSET_PREFIX}images/matrimonial_story_milestone_1792326519331.jpg`,
  portraitFemale1: `${ASSET_PREFIX}images/match_portrait_female_1792255716765.jpg`,
  portraitFemale2: `${ASSET_PREFIX}images/portrait_female_creative_1792326518357.jpg`,
  portraitMale1: `${ASSET_PREFIX}images/match_portrait_male_1792255717550.jpg`,
  portraitMale2: `${ASSET_PREFIX}images/portrait_male_entrepreneur_1792326519829.jpg`,
  giftRosesJewelry: `${ASSET_PREFIX}images/gift_roses_jewelry_1792255735319.jpg`,
  giftLuxuryHamper: `${ASSET_PREFIX}images/gift_luxury_hamper_1792329767527.jpg`,
  matrimonialReelAdvice: `${ASSET_PREFIX}images/matrimonial_reel_advice_1792329766197.jpg`,

  // Astrology Imagery
  astrologyHero: `${ASSET_PREFIX}images/astrology_hero_1792255716207.jpg`,
  astrologerPortraitVedic: `${ASSET_PREFIX}images/astrologer_portrait_vedic_1792255854757.jpg`,
  astrologerPortraitFemale: `${ASSET_PREFIX}images/astrologer_portrait_female_1792327360297.jpg`,
  astroConsultStudy: `${ASSET_PREFIX}images/astro_consult_study_1792327374963.jpg`,
  astroLiveSession: `${ASSET_PREFIX}images/astro_live_session_1792327391575.jpg`,
  astroGemstone: `${ASSET_PREFIX}images/astro_gemstone_plate_1792255854529.jpg`,
  astroBracelet: `${ASSET_PREFIX}images/astro_bracelet_1792327406188.jpg`,
  astroPendant: `${ASSET_PREFIX}images/astro_pendant_1792327421504.jpg`,
  astroReelGuidance: `${ASSET_PREFIX}images/astro_reel_guidance_1792329767494.jpg`,

  // Logos (Official static assets included in public/images, with zero-network SVG fallback)
  matrimonialLogo: `${ASSET_PREFIX}images/matrimonial_logo.png`,
  matrimonialLogoRemote: `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="48" viewBox="0 0 180 48"><rect width="180" height="48" rx="10" fill="#FFF5F8" stroke="#FBCFE8"/><text x="90" y="30" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="bold" fill="#BB0647">Matrimonial</text></svg>')}`,
  astrologyLogo: `${ASSET_PREFIX}images/astrology_logo.png`,
  astrologyLogoRemote: `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="48" viewBox="0 0 180 48"><rect width="180" height="48" rx="10" fill="#FFFDF7" stroke="#FDE68A"/><text x="90" y="30" text-anchor="middle" font-family="Georgia,serif" font-size="18" font-weight="bold" fill="#85420E">Astrology</text></svg>')}`,

  // Landing Hero Artwork (Local static assets in public/images)
  astroMilaanEmblem: `${ASSET_PREFIX}images/astro_milaan_emblem.png`,
  astroMilaanZodiacWheel: `${ASSET_PREFIX}images/astro_milaan_zodiac_wheel.png`,
  landingCouplePortrait: `${ASSET_PREFIX}images/landing_couple_portrait.png`,
  landingAstrologyPortrait: `${ASSET_PREFIX}images/landing_astrology_portrait.png`,

  // Horoscope Page Artwork & Featured Astrologer/Store Portraits (Local static assets in public/images)
  horoscopeSunMoonHero: `${ASSET_PREFIX}images/horoscope_sun_moon_hero.png`,
  horoscopeAriesArt: `${ASSET_PREFIX}images/horoscope_aries_art.png`,
  horoscopeTalkScholar: `${ASSET_PREFIX}images/horoscope_talk_scholar.png`,
  astroMeeraSharma: `${ASSET_PREFIX}images/astro_meera_sharma.jpg`,
  astroAcharyaRohan: `${ASSET_PREFIX}images/astro_acharya_rohan.jpg`,
  astroPanditKavya: `${ASSET_PREFIX}images/astro_pandit_kavya.jpg`,
  astroSwamiDevanand: `${ASSET_PREFIX}images/astro_swami_devanand.jpg`,
  prodRoseQuartzBracelet: `${ASSET_PREFIX}images/prod_rose_quartz_bracelet.jpg`,
  prodRudrakshaMala: `${ASSET_PREFIX}images/prod_rudraksha_mala.jpg`,
  prodAmethystPendant: `${ASSET_PREFIX}images/prod_amethyst_pendant.jpg`,
  prodSandalwoodIncense: `${ASSET_PREFIX}images/prod_sandalwood_incense.jpg`,
};

/**
 * Helper to normalize any legacy /src/assets/images/ or external hotlink URLs
 * from localStorage or SQLite into base-path-safe /images/ URLs.
 */
export function resolveAssetUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/src/assets/images/')) {
    return `${ASSET_PREFIX}images/${trimmed.slice('/src/assets/images/'.length)}`;
  }
  if (trimmed.startsWith('src/assets/images/')) {
    return `${ASSET_PREFIX}images/${trimmed.slice('src/assets/images/'.length)}`;
  }
  if (trimmed.startsWith('/images/') && ASSET_PREFIX !== '/') {
    return `${ASSET_PREFIX}images/${trimmed.slice('/images/'.length)}`;
  }
  if (trimmed.includes('i.ibb.co') && trimmed.toLowerCase().includes('matrimonial')) {
    return `${ASSET_PREFIX}images/matrimonial_logo.png`;
  }
  if (trimmed.includes('i.ibb.co') && trimmed.toLowerCase().includes('astro')) {
    return `${ASSET_PREFIX}images/astrology_logo.png`;
  }
  return trimmed;
}

export const INITIAL_USER: CustomerUser = {
  id: 'usr_demo_001',
  fullName: 'Arjun Mehra',
  email: 'arjun.mehra@example.com',
  phone: '+91 98200 45892',
  avatarUrl: ASSETS.portraitMale1,
  city: 'Mumbai, Maharashtra',
  country: 'India',
  role: 'member',
  occupation: 'Senior Technology Architect',
  education: 'Master of Science (Computer Science)',
  bio: 'Passionate about architecture, weekend road cycling, and mindful living. Value balance, clear communication, and intellectual curiosity.',
  
  // Matrimonial Specific
  matrimonialProfileCompletedPercent: 82,
  identityVerification: {
    status: 'pending_review',
    submittedAt: '2026-10-15',
    documentType: 'Aadhaar (Demo Simulation)',
    issuingCountry: 'India',
    notes: 'Demo review in progress. No real personal records are stored.'
  },
  connectionMembership: {
    tier: 'Free Discovery',
    price: 0,
    validityMonths: 1,
    requestAllowance: INITIAL_FREE_REQUEST_ALLOWANCE,
    requestsUsed: 2,
    benefits: [
      `${INITIAL_FREE_REQUEST_ALLOWANCE} Complimentary Connection Requests`,
      'Mutual contact reveal on mutual acceptance',
      'Encrypted partner chat & calling access',
      'Identity verification demo badge'
    ],
    expiresAt: '2026-11-18'
  },
  partnerCallingMinutesRemaining: 45,
  partnerPreferences: {
    ageRange: [26, 32],
    heightRange: ["5'2\"", "5'9\""],
    religions: ['Hindu', 'Any'],
    educationLevels: ['Master’s Degree', 'Bachelor’s Degree'],
    occupations: ['Tech & Engineering', 'Creative & Design', 'Medicine & Healthcare'],
    locations: ['Mumbai', 'Bengaluru', 'Delhi NCR', 'Pune'],
    diet: ['Vegetarian', 'Eggetarian'],
    manglik: 'Does not matter'
  },

  // Astrology Specific
  astrologyConsultationMinutesRemaining: 30,
  astrologyActivePackage: 'Welcome Consultation Bundle (Demo)',
  birthDetails: {
    dob: '1995-08-24',
    time: '06:45 AM',
    place: 'Mumbai, Maharashtra, India',
    rashi: 'Simha (Leo)',
    nakshatra: 'Purva Phalguni'
  },

  // Shared
  walletBalance: 2450,
  savedAddresses: [
    {
      id: 'addr_1',
      name: 'Arjun Mehra (Home)',
      street: '402 Sunset Heights, Pali Hill, Bandra West',
      city: 'Mumbai',
      postalCode: '400050',
      country: 'India',
      phone: '+91 98200 45892',
      isDefault: true
    },
    {
      id: 'addr_2',
      name: 'Office Address',
      street: 'Unit 804, Tech Park One, BKC',
      city: 'Mumbai',
      postalCode: '400051',
      country: 'India',
      phone: '+91 98200 45892',
      isDefault: false
    }
  ]
};

export const INITIAL_PROFILES: MatrimonialProfile[] = [
  {
    id: 'prof_f_01',
    name: 'Ananya Deshmukh',
    age: 28,
    gender: 'female',
    photoUrl: ASSETS.portraitFemale1,
    gallery: [
      ASSETS.portraitFemale1,
      ASSETS.portraitFemale2,
      ASSETS.matrimonialStory
    ],
    occupation: 'Senior UX Architect',
    company: 'Fintech Studio Global',
    education: 'M.Des Interaction Design',
    university: 'National Institute of Design (NID)',
    location: 'Mumbai, Maharashtra',
    height: "5'6\"",
    religion: 'Hindu',
    community: 'Maratha',
    motherTongue: 'Marathi',
    diet: 'Vegetarian',
    annualIncome: '₹28 - 32 Lakhs',
    manglik: 'Non-Manglik',
    bio: 'Passionate about human-centered design, ceramic pottery on slow weekends, and discovering historic heritage libraries. Looking for a thoughtful, grounded partner who values emotional intelligence, good literature, and mutual ambition.',
    interests: ['Classical Music', 'Ceramics & Clay', 'Trekking', 'Specialty Coffee', 'Architecture'],
    verifiedStatus: 'demo_verified',
    isShortlisted: true,
    connectionStatus: 'accepted',
    compatibilityPoints: [
      'Shared emphasis on progressive family values and creative pursuits',
      'Complementary lifestyle preferences and vegetarian diet',
      'Both located in Mumbai metropolitan area'
    ],
    simulatedMatchPercent: 94
  },
  {
    id: 'prof_f_02',
    name: 'Priyanka Sen',
    age: 29,
    gender: 'female',
    photoUrl: ASSETS.portraitFemale2,
    gallery: [
      ASSETS.portraitFemale2,
      ASSETS.portraitFemale1
    ],
    occupation: 'Clinical Research Scientist',
    company: 'National Biopharma Institute',
    education: 'Ph.D. Molecular Biology',
    university: 'Indian Institute of Science (IISc)',
    location: 'Bengaluru, Karnataka',
    height: "5'4\"",
    religion: 'Hindu',
    community: 'Kayastha',
    motherTongue: 'Bengali',
    diet: 'Eggetarian',
    annualIncome: '₹24 - 28 Lakhs',
    manglik: 'Non-Manglik',
    bio: 'Bridging curious laboratory science and classical Kathak dance. Believes in kind daily gestures, continuous learning, and shared laughter over homemade filter coffee.',
    interests: ['Classical Dance', 'Badminton', 'Science Podcasts', 'Baking', 'Travel Writing'],
    verifiedStatus: 'demo_verified',
    isShortlisted: false,
    connectionStatus: 'request_received',
    compatibilityPoints: [
      'High intellectual harmony & collaborative life perspective',
      'Flexible relocation mindset for career growth'
    ],
    simulatedMatchPercent: 88
  },
  {
    id: 'prof_m_01',
    name: 'Kabir Singhania',
    age: 31,
    gender: 'male',
    photoUrl: ASSETS.portraitMale2,
    gallery: [
      ASSETS.portraitMale2,
      ASSETS.matrimonialStory
    ],
    occupation: 'VP of Product Engineering',
    company: 'SaaS Enterprise Solutions',
    education: 'B.Tech & M.S. Computer Science',
    university: 'IIT Bombay & Stanford University',
    location: 'Delhi NCR, India',
    height: "5'11\"",
    religion: 'Hindu',
    community: 'Brahmin',
    motherTongue: 'Hindi',
    diet: 'Vegetarian',
    annualIncome: '₹45 - 55 Lakhs',
    manglik: 'Non-Manglik',
    bio: 'Tech entrepreneur at heart, avid long-distance cyclist, and amateur film photographer. Seeking an equal partner with independent ambitions and a warm outlook on life.',
    interests: ['Cycling', 'Film Photography', 'Venture Capital', 'Jazz', 'Alpine Hiking'],
    verifiedStatus: 'demo_verified',
    isShortlisted: true,
    connectionStatus: 'request_sent',
    compatibilityPoints: [
      'Shared educational pedigree & global outlook',
      'Aligned family background and lifestyle pace'
    ],
    simulatedMatchPercent: 91
  },
  {
    id: 'prof_f_03',
    name: 'Dr. Tanya Vohra',
    age: 30,
    gender: 'female',
    photoUrl: ASSETS.portraitFemale1,
    gallery: [ASSETS.portraitFemale1],
    occupation: 'Pediatric Neurologist',
    company: 'Fortis Memorial Hospital',
    education: 'MD Pediatrics, DM Neurology',
    university: 'AIIMS New Delhi',
    location: 'Gurugram, Haryana',
    height: "5'5\"",
    religion: 'Sikh',
    community: 'Khatri',
    motherTongue: 'Punjabi',
    diet: 'Vegetarian',
    annualIncome: '₹35 - 40 Lakhs',
    manglik: 'Does not matter',
    bio: 'Dedicated to pediatric healing, weekend gardening, and acoustic guitar. Warm-hearted, grounded, and looking for someone who values balance and deep family ties.',
    interests: ['Gardening', 'Guitar', 'Marathon Running', 'Mindfulness', 'Cooking'],
    verifiedStatus: 'demo_verified',
    isShortlisted: false,
    connectionStatus: 'none',
    compatibilityPoints: [
      'Strong resonance on life ethics and empathy',
      'Both appreciate outdoor health and cultural arts'
    ],
    simulatedMatchPercent: 86
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  // Partner Gifts (Matrimonial section)
  {
    id: 'gift_01',
    storeType: 'gifts',
    name: 'Eternal Rose Keepsake & 18K Solitaire Ring',
    category: 'Preserved Roses & Rings',
    price: 6499,
    originalPrice: 7999,
    photoUrl: ASSETS.giftRosesJewelry,
    description: 'A romantic presentation of deep velvet crimson preservation roses alongside an authentic 18K rose gold-plated solitaire keepsake ring. Hand-finished in a satin luxury casket.',
    rating: 4.95,
    reviewsCount: 128,
    inStock: true,
    isBestseller: true,
    customizable: true,
    customizationPlaceholder: 'Engrave initials or custom message (max 25 chars)',
    options: ['Ring Size 6 (US)', 'Ring Size 7 (US)', 'Ring Size 8 (US)'],
    specifications: {
      'Materials': '18K Rose Gold electroplate on 925 Sterling Silver, Grade A Zirconia',
      'Box Dimensions': '20cm x 20cm x 12cm satin gift casket',
      'Preserved Roses': 'Real Ecuadorian long-lasting roses (lasts 12+ months)',
      'Packaging': 'Deluxe magnetic closure box with silk ribbon and handwritten note card'
    }
  },
  {
    id: 'gift_02',
    storeType: 'gifts',
    name: 'Velvet Midnight Rose Bouquet & Belgian Truffles',
    category: 'Bouquets & Chocolates',
    price: 3800,
    originalPrice: 4500,
    photoUrl: ASSETS.giftRosesJewelry,
    description: 'Twenty-four hand-picked Ecuadorian crimson roses presented in a water-reservoir velvet gift vase, accompanied by a luxury box of artisanal Belgian dark ganache truffles.',
    rating: 4.9,
    reviewsCount: 84,
    inStock: true,
    isBestseller: true,
    customizable: true,
    customizationPlaceholder: 'Add your personalized heartfelt card message',
    options: ['Standard 24 Roses', 'Grand 36 Roses (+₹1,200)'],
    specifications: {
      'Floral Content': '24 Premium Grade-A Red Velvet Roses with Eucalyptus Sprigs',
      'Confectionery': 'Box of 12 Assorted Belgian Dark and Milk Ganache Truffles',
      'Card Delivery': 'Embossed metallic gold foiled envelope'
    }
  },
  {
    id: 'gift_03',
    storeType: 'gifts',
    name: 'Artisan Dual-Heart Gold Pendant',
    category: 'Pendants & Jewelry',
    price: 9200,
    originalPrice: 10800,
    photoUrl: ASSETS.giftRosesJewelry,
    description: 'An understated 18K yellow gold entwined dual-heart pendant on an adjustable Italian diamond-cut link chain. Symbolizing companionship and shared purpose.',
    rating: 4.88,
    reviewsCount: 65,
    inStock: true,
    customizable: true,
    customizationPlaceholder: 'Engrave up to 2 initials on reverse',
    options: ['16-inch Chain', '18-inch Chain'],
    specifications: {
      'Metal': '925 Hallmarked Silver with heavy 18K Yellow Gold vermeil',
      'Chain Style': 'Italian 1.1mm Diamond-Cut Cable Chain',
      'Certification': 'Certificate of Authenticity included'
    }
  },
  {
    id: 'gift_04',
    storeType: 'gifts',
    name: 'Artisan Belgian Truffle Hamper & Scented Candle',
    category: 'Gourmet Chocolates & Hampers',
    price: 4950,
    originalPrice: 5800,
    photoUrl: ASSETS.giftLuxuryHamper,
    description: 'An exquisite hand-crafted celebration hamper featuring 9 assorted grand cru Belgian chocolate pralines, an organic soy wax scented candle (Bergamot & Amber), and silk ribbon presentation box.',
    rating: 4.96,
    reviewsCount: 112,
    inStock: true,
    isBestseller: true,
    customizable: true,
    customizationPlaceholder: 'Add custom calligraphy message for recipient',
    options: ['Classic Gold Gift Box', 'Burgundy Velvet Deluxe (+₹650)'],
    specifications: {
      'Confectionery': '9 Artisan Single-Origin Belgian Chocolate Pralines',
      'Candle': 'Hand-poured 100% Soy Wax, Bergamot & Amber Essential Oils (50hr burn)',
      'Packaging': 'Keepsake embossed rigid casket with gold foil crest'
    }
  },

  // Astrology Store Products (15 clearly labelled demo products with zodiac sign affinities)
  {
    id: 'astro_prod_05',
    storeType: 'astrology',
    name: 'Rose Quartz Bracelet',
    category: 'Astrological Bracelets',
    price: 1299,
    originalPrice: 1599,
    photoUrl: ASSETS.prodRoseQuartzBracelet,
    description: 'Hand-strung natural Madagascar Rose Quartz crystal bead bracelet for emotional warmth, heart-chakra harmony, and gentle self-care.',
    rating: 4.94,
    reviewsCount: 164,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['aries', 'taurus', 'libra', 'cancer'],
    options: ['Standard Comfort Fit (7.0 in)', 'Petite Fit (6.5 in)', 'Large Fit (7.5 in)'],
    energizationNote: 'Cleansed with sound bowls and Vedic Venus (Shukra) mantra.',
    authenticityCertificate: 'Demo Certified Natural Quartz Specimen',
    disclaimer: 'Demo store item for spiritual mindfulness and reflective practice.',
    specifications: {
      'Subtitle': 'Love & Harmony',
      'Tags': 'Love, Heart, All Signs',
      'Bead Diameter': '8 mm natural polished Rose Quartz',
      'Zodiac Affinity': 'Aries, Taurus, Libra & Cancer',
      'Category': 'Love & Harmony Crystal'
    }
  },
  {
    id: 'astro_prod_06',
    storeType: 'astrology',
    name: 'Rudraksha Mala',
    category: 'Rudraksha & Malas',
    price: 1799,
    originalPrice: 2150,
    photoUrl: ASSETS.prodRudrakshaMala,
    description: 'Traditional 108+1 bead Panchmukhi (5-Mukhi) Rudraksha japa mala knotted with sacred saffron-gold thread and tassel for daily meditation and pranayama.',
    rating: 4.97,
    reviewsCount: 218,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['aries', 'leo', 'sagittarius', 'scorpio'],
    options: ['7mm Prayer Beads (108+1)', '8mm Collector Beads (108+1)'],
    energizationNote: 'Sanctified with Panchamrit and Om Namah Shivaya japa.',
    authenticityCertificate: 'Demo Botanical Authenticity Card Included',
    disclaimer: 'Demo store item designed for meditation and spiritual focus.',
    specifications: {
      'Subtitle': 'Spiritual Growth',
      'Tags': 'Spiritual, Meditation, All Signs',
      'Bead Count': '108 + 1 Guru Bead',
      'Zodiac Affinity': 'Aries, Leo, Sagittarius & Scorpio',
      'Category': 'Meditation & Protection'
    }
  },
  {
    id: 'astro_prod_07',
    storeType: 'astrology',
    name: 'Amethyst Pendant',
    category: 'Pendants & Yantras',
    price: 2499,
    originalPrice: 2999,
    photoUrl: ASSETS.prodAmethystPendant,
    description: 'Faceted deep-violet natural Amethyst drop pendant set in warm gold-vermeil bezel with chain. Favored for calm focus, intuitive clarity, and Saturn harmony.',
    rating: 4.91,
    reviewsCount: 129,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['aries', 'capricorn', 'aquarius', 'pisces'],
    options: ['With 18-inch Gold Vermeil Chain', 'Pendant Only'],
    energizationNote: 'Charged under full moon light with Shani & Guru peace chants.',
    authenticityCertificate: 'Demo Gemological Inspection Card',
    disclaimer: 'Demo store item for contemplative and aesthetic wear.',
    specifications: {
      'Subtitle': 'Calm & Clarity',
      'Tags': 'Peace, Wellbeing, All Signs',
      'Gemstone': 'Natural Brazilian Amethyst (Faceted Drop)',
      'Zodiac Affinity': 'Aries, Capricorn, Aquarius & Pisces',
      'Category': 'Clarity & Calm Pendant'
    }
  },
  {
    id: 'astro_prod_08',
    storeType: 'astrology',
    name: 'Sandalwood Incense Kit',
    category: 'Spiritual Wellness',
    price: 899,
    originalPrice: 1199,
    photoUrl: ASSETS.prodSandalwoodIncense,
    description: 'Artisanal Mysore sandalwood (Chandan) dhoop cones, hand-rolled incense sticks, and a carved brass lotus holder for morning prayers and evening space clearing.',
    rating: 4.95,
    reviewsCount: 310,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['aries', 'gemini', 'virgo', 'pisces'],
    options: ['40 Sticks + Brass Holder + 12 Cones', 'Refill Pack (80 Sticks)'],
    energizationNote: 'Crafted with pure sandalwood dust, honey resin, and sacred herbs.',
    authenticityCertificate: 'Demo 100% Charcoal-Free Botanical Guarantee',
    disclaimer: 'Demo store item for aromatic tranquility and home ambiance.',
    specifications: {
      'Subtitle': 'Positive Energy',
      'Tags': 'Home, Purification, All Signs',
      'Contents': '40 Hand-rolled Sticks, 12 Cones, Brass Lotus Stand',
      'Zodiac Affinity': 'Aries, Gemini, Virgo & Pisces',
      'Category': 'Sacred Space & Ritual'
    }
  },
  {
    id: 'astro_prod_09',
    storeType: 'astrology',
    name: 'Zodiac Crystal Set',
    category: 'Gemstones',
    price: 1899,
    originalPrice: 2399,
    photoUrl: ASSETS.astroGemstone,
    description: 'Curated velvet keepsake box of 6 tumbled planetary crystals—Red Jasper, Citrine, Tiger Eye, Green Aventurine, Clear Quartz, and Lapis Lazuli—with zodiac guide.',
    rating: 4.93,
    reviewsCount: 145,
    inStock: true,
    zodiacSigns: ['aries', 'leo', 'libra', 'sagittarius'],
    options: ['Fire & Air Signs Edition', 'Earth & Water Signs Edition', 'All-12 Signs Master Set'],
    energizationNote: 'Cleansed with Himalayan rock salt and solar-lunar alignment.',
    authenticityCertificate: 'Demo Mineralogical Reference Booklet Included',
    disclaimer: 'Demo store item for study, desk display, and mindfulness.',
    specifications: {
      'Stones Included': '6 Natural Tumbled Crystals + Wooden Display Tray',
      'Zodiac Affinity': 'All 12 Rashi Signs (Customizable)',
      'Category': 'Zodiac Harmony Box'
    }
  },
  {
    id: 'astro_prod_10',
    storeType: 'astrology',
    name: 'Meditation Beads (Tulsi & Sphatik Mala)',
    category: 'Rudraksha & Malas',
    price: 999,
    originalPrice: 1299,
    photoUrl: ASSETS.astroBracelet,
    description: 'Cooling natural Himalayan Sphatik (clear quartz) alternating with sacred Vrindavan Tulsi beads for serene mantra meditation and emotional equilibrium.',
    rating: 4.90,
    reviewsCount: 87,
    inStock: true,
    zodiacSigns: ['cancer', 'virgo', 'scorpio', 'pisces'],
    options: ['108 Bead Full Mala', '54 Bead TravelSumarni'],
    energizationNote: 'Purified with Gangajal and Gayatri Mantra.',
    authenticityCertificate: 'Demo Natural Crystal & Sacred Wood Certificate',
    disclaimer: 'Demo store item for spiritual mindfulness.',
    specifications: {
      'Material': 'Natural Clear Quartz (Sphatik) & Sacred Tulsi Wood',
      'Zodiac Affinity': 'Cancer, Virgo, Scorpio & Pisces',
      'Category': 'Mantra & Wellbeing'
    }
  },
  {
    id: 'astro_prod_11',
    storeType: 'astrology',
    name: 'Astrology Journal & Panchang Planner',
    category: 'Spiritual Wellness',
    price: 749,
    originalPrice: 999,
    photoUrl: ASSETS.astroConsultStudy,
    description: 'Gold-foil linen-bound Vedic reflection journal featuring daily Tithi & Nakshatra trackers, Moon phase reflection prompts, and personal transit notes.',
    rating: 4.96,
    reviewsCount: 176,
    inStock: true,
    zodiacSigns: ['gemini', 'virgo', 'capricorn', 'aquarius'],
    options: ['Warm Cream & Gold Edition', 'Royal Amber Edition'],
    energizationNote: 'Designed with senior Jyotish scholars for mindful daily reflection.',
    authenticityCertificate: 'Demo Archival 120 GSM Acid-Free Paper',
    disclaimer: 'Demo store stationery product for personal journaling.',
    specifications: {
      'Pages': '240 Guided Pages with Ribbon Bookmark',
      'Zodiac Affinity': 'Gemini, Virgo, Capricorn & Aquarius',
      'Category': 'Self-Reflection & Study'
    }
  },
  {
    id: 'astro_prod_12',
    storeType: 'astrology',
    name: 'Red Carnelian Vitality Bracelet (Mars Remedy)',
    category: 'Astrological Bracelets',
    price: 1099,
    originalPrice: 1450,
    photoUrl: ASSETS.prodRoseQuartzBracelet,
    description: 'Warm sunset-orange Carnelian agate beads traditionally associated with Mars (Mangal) to support courage, decisive focus, and grounded vitality.',
    rating: 4.89,
    reviewsCount: 74,
    inStock: true,
    zodiacSigns: ['aries', 'scorpio', 'leo'],
    options: ['Standard 8mm Beads', 'Bold 10mm Beads'],
    energizationNote: 'Energized on Tuesday morning with Mangal Beej Mantra.',
    authenticityCertificate: 'Demo Natural Agate Certificate',
    disclaimer: 'Demo store item for symbolic vitality and focus.',
    specifications: {
      'Gemstone': 'Natural Unheated Red-Orange Carnelian',
      'Zodiac Affinity': 'Aries, Scorpio & Leo',
      'Category': 'Courage & Initiative'
    }
  },
  {
    id: 'astro_prod_13',
    storeType: 'astrology',
    name: 'Golden Citrine Abundance Cluster & Brass Stand',
    category: 'Gemstones',
    price: 2199,
    originalPrice: 2799,
    photoUrl: ASSETS.astroGemstone,
    description: 'Radiant honey-gold natural Citrine crystal cluster mounted on a brushed brass desk stand. Associated with Jupiter (Brihaspati) for optimism and workspace clarity.',
    rating: 4.94,
    reviewsCount: 103,
    inStock: true,
    zodiacSigns: ['sagittarius', 'leo', 'taurus', 'gemini'],
    options: ['Medium Desk Cluster (180g)', 'Large Study Cluster (320g)'],
    energizationNote: 'Energized on Thursday during Shubh Hora.',
    authenticityCertificate: 'Demo Mineral Specimen Card',
    disclaimer: 'Demo store item for Vastu desk decor and contemplation.',
    specifications: {
      'Weight': 'Approx. 180–220 grams natural cluster',
      'Zodiac Affinity': 'Sagittarius, Leo, Taurus & Gemini',
      'Category': 'Prosperity & Study Vastu'
    }
  },
  {
    id: 'astro_prod_14',
    storeType: 'astrology',
    name: 'Vedic Copper Surya Yantra Wall Plate',
    category: 'Pendants & Yantras',
    price: 1650,
    originalPrice: 2100,
    photoUrl: ASSETS.astroPendant,
    description: 'Heavy-gauge pure copper Surya & Navagraha Yantra precision-embossed with sacred Sanskrit mantras for eastern wall placement in home or study.',
    rating: 4.93,
    reviewsCount: 92,
    inStock: true,
    zodiacSigns: ['leo', 'aries', 'capricorn', 'sagittarius'],
    options: ['6x6 inch Pure Copper Plate', '8x8 inch Framed Temple Edition'],
    energizationNote: 'Sanctified with Aditya Hridaya Stotra recitation.',
    authenticityCertificate: 'Demo 99.5% Pure Electrolytic Copper',
    disclaimer: 'Demo store item for traditional Vastu and prayer room decor.',
    specifications: {
      'Dimensions': '6 in x 6 in (15 cm x 15 cm)',
      'Zodiac Affinity': 'Leo, Aries, Capricorn & Sagittarius',
      'Category': 'Yantras & Vastu'
    }
  },
  {
    id: 'astro_prod_15',
    storeType: 'astrology',
    name: 'Seven Chakra Healing Stone Anklet & Wrist Mala',
    category: 'Astrological Bracelets',
    price: 949,
    originalPrice: 1299,
    photoUrl: ASSETS.astroBracelet,
    description: 'Balanced combination of seven natural semi-precious stones aligned with the seven energy centers, finished with warm brass spacers.',
    rating: 4.88,
    reviewsCount: 118,
    inStock: true,
    zodiacSigns: ['libra', 'aquarius', 'cancer', 'taurus'],
    options: ['Wrist Bracelet', 'Adjustable Anklet'],
    energizationNote: 'Sound-cleansed with Tibetan singing bowls.',
    authenticityCertificate: 'Demo Multi-Gemstone Authenticity Card',
    disclaimer: 'Demo store item for holistic mindfulness.',
    specifications: {
      'Stones': 'Amethyst, Lapis, Turquoise, Aventurine, Tiger Eye, Carnelian, Jasper',
      'Zodiac Affinity': 'Libra, Aquarius, Cancer & Taurus',
      'Category': 'Wellbeing & Balance'
    }
  },
  {
    id: 'astro_prod_01',
    storeType: 'astrology',
    name: 'Certified Natural Ceylon Yellow Sapphire (Pukhraj)',
    category: 'Gemstones',
    price: 24500,
    originalPrice: 28000,
    photoUrl: ASSETS.astroGemstone,
    description: 'Authentic 4.25 Carat natural unheated Ceylon yellow sapphire with exceptional vitreous luster and clarity. Accompanied by government-recognized gemological lab certificate.',
    rating: 4.98,
    reviewsCount: 142,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['sagittarius', 'pisces', 'aries', 'cancer'],
    options: ['Loose Gemstone with Lab Certificate', 'Set in 22K Gold Pendant (+₹8,500)', 'Set in Panchdhatu Ring (+₹4,200)'],
    energizationNote: 'Energized at Sri Brihaspati temple with Vedic sankalpa before dispatch.',
    authenticityCertificate: 'Govt. Accredited Gemological Institute (GTL) Card Included',
    disclaimer: 'Astrological gemstones are sacred traditional objects. Individual experiences and transit alignments vary.',
    specifications: {
      'Weight': '4.25 Carats / 4.72 Ratti',
      'Origin': 'Ratnapura, Sri Lanka (Ceylon)',
      'Treatment': '100% Natural, Unheated, Untreated',
      'Clarity': 'Eye Clean (VVS Grade)',
      'Associated Planet': 'Brihaspati (Jupiter)'
    }
  },
  {
    id: 'astro_prod_02',
    storeType: 'astrology',
    name: 'Handcrafted 5-Mukhi Rudraksha & 18K Gold Bracelet',
    category: 'Rudraksha & Malas',
    price: 3850,
    originalPrice: 4500,
    photoUrl: ASSETS.astroBracelet,
    description: 'Auspicious authentic 5-Mukhi Indonesian Rudraksha beads interlaced with 18K yellow gold-electroplated spacer spheres and an adjustable lobster clasp. For serenity, focus, and mindful balance.',
    rating: 4.92,
    reviewsCount: 96,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['taurus', 'leo', 'scorpio', 'aquarius'],
    options: ['Medium Wrist (6.5 - 7.5 in)', 'Large Wrist (7.5 - 8.5 in)'],
    energizationNote: 'Purified with sacred Gangajal and chanted with Om Namah Shivaya 108 times.',
    authenticityCertificate: 'Certified Natural Organic Botanical Bead Specimen',
    disclaimer: 'Traditional sacred adornment designed for mindfulness and contemplative practices.',
    specifications: {
      'Bead Size': '8.5 mm authentic 5-Mukhi beads',
      'Metal Accents': '18K Yellow Gold vermeil over brass core',
      'Origin': 'Java, Indonesia',
      'Clasp': 'Heavy duty adjustable lobster claw'
    }
  },
  {
    id: 'astro_prod_03',
    storeType: 'astrology',
    name: 'Sacred 22K Gold-Plated Sri Yantra Pendant',
    category: 'Pendants & Yantras',
    price: 5400,
    originalPrice: 6200,
    photoUrl: ASSETS.astroPendant,
    description: 'Exquisitely engraved 22K gold-plated sacred geometric Sri Yantra pendant displaying 9 interlocking triangles representing cosmic harmony and material prosperity.',
    rating: 4.96,
    reviewsCount: 88,
    inStock: true,
    isBestseller: true,
    zodiacSigns: ['taurus', 'libra', 'capricorn', 'pisces'],
    options: ['18-inch Gold Cable Chain', '20-inch Gold Rope Chain (+₹800)'],
    energizationNote: 'Energized on Friday during Shukla Paksha with Sri Suktam recitation.',
    authenticityCertificate: 'Laser-Etched Geometric Proportions & Metal Purity Certificate',
    disclaimer: 'Geometric Yantras serve as focal anchors for meditation and traditional contemplation.',
    specifications: {
      'Dimensions': '32mm x 28mm',
      'Metal': '22K Gold Electroplating over 925 Sterling Silver',
      'Thickness': '1.8 mm reinforced plate',
      'Symbolism': 'Tripura Sundari / Divine Cosmic Energy'
    }
  },
  {
    id: 'astro_prod_04',
    storeType: 'astrology',
    name: 'Certified Zambian Emerald (Panna) Ring Stone',
    category: 'Gemstones',
    price: 18200,
    originalPrice: 21000,
    photoUrl: ASSETS.astroGemstone,
    description: 'Rich vivid green 3.6 Carat natural Zambian emerald with natural feather inclusions. Traditional gemstone for communication, business intellect, and Mercury transits.',
    rating: 4.89,
    reviewsCount: 54,
    inStock: true,
    zodiacSigns: ['gemini', 'virgo', 'taurus', 'libra'],
    options: ['Loose Gemstone', 'Set in 925 Silver Ring (+₹2,500)', 'Set in 18K Gold Ring (+₹9,000)'],
    energizationNote: 'Energized on Wednesday with Budha Beej mantra.',
    authenticityCertificate: 'International Gemological Certificate Included',
    disclaimer: 'Gemological stones are natural minerals with traditional remedial associations.',
    specifications: {
      'Weight': '3.60 Carats / 4.0 Ratti',
      'Cut': 'Classic Emerald Octagon Cut',
      'Origin': 'Kafubu, Zambia',
      'Associated Planet': 'Budha (Mercury)'
    }
  }
];

export const INITIAL_ASTROLOGERS: Astrologer[] = ([
  {
    id: 'astro_demo_shivajeet',
    name: 'Acharya Shivajeet',
    title: 'Vedic, Numerology & Face Reading Specialist',
    photoUrl: ASSETS.astroAcharyaRohan,
    expertise: ['Vedic', 'Numerology', 'Face Reading', 'Remedies', 'Predictions'],
    languages: ['English', 'Hindi'],
    experienceYears: 6,
    rating: 4.9,
    reviewsCount: 340,
    consultationsCount: 10200,
    totalConsultationMinutes: 104500,
    isOnline: true,
    availabilityStatus: 'online',
    avgConnectionSeconds: 12,
    isCelebrity: true,
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    qualifications: ['Jyotish Acharya (Demo)', 'Vedic Numerology & Samudrika Shastra'],
    chatRatePerMinute: 38,
    audioRatePerMinute: 45,
    videoRatePerMinute: 60,
    specialtyTag: 'Vedic & Numerology',
    bio: 'Compassionate and intuitive Vedic astrologer specializing in Kundli synthesis, numerology, face reading, and practical life remedies. Guides seekers with calm clarity across love, marriage, career, finances, and personal growth.',
    availableSlots: ['Today 11:00 AM', 'Today 2:30 PM', 'Today 6:00 PM', 'Tomorrow 10:30 AM'],
    packages: [
      {
        id: 'pkg_shiv_15',
        name: '15-Min Vedic & Numerology Clarity Chat',
        durationMinutes: 15,
        price: 540,
        type: 'chat',
        description: 'Focused natal chart, numerology grid, and upcoming transit guidance.',
        savings: 'Popular Choice'
      },
      {
        id: 'pkg_shiv_30',
        name: '30-Min In-Depth Video Consultation',
        durationMinutes: 30,
        price: 1650,
        type: 'video',
        description: 'Detailed face-to-face video reading covering Dasha periods and simple remedies.',
        savings: 'Save ₹150'
      }
    ]
  },
  {
    id: 'astro_05',
    name: 'Dr. Meera Sharma',
    title: 'Vedic Astrology',
    photoUrl: ASSETS.astroMeeraSharma,
    expertise: ['Vedic Astrology', 'Kundli', 'Love', 'Marital Harmony'],
    languages: ['Hindi', 'English'],
    experienceYears: 12,
    rating: 4.9,
    reviewsCount: 420,
    consultationsCount: 2050,
    isOnline: true,
    availabilityStatus: 'online',
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    chatRatePerMinute: 99,
    audioRatePerMinute: 85,
    videoRatePerMinute: 129,
    specialtyTag: 'Vedic Astrology',
    bio: 'Ph.D. in Jyotish Shastra specializing in natal Kundli synthesis, synastry compatibility, and relationship communication timelines. Known for warm, empathetic guidance.',
    availableSlots: ['Today 11:00 AM', 'Today 3:00 PM', 'Today 6:30 PM', 'Tomorrow 10:30 AM'],
    packages: [
      {
        id: 'pkg_meera_15',
        name: '15-Min Love & Kundli Clarity Chat',
        durationMinutes: 15,
        price: 375,
        type: 'chat',
        description: 'Focused birth chart and relationship transit consultation.'
      },
      {
        id: 'pkg_meera_30',
        name: '30-Min Comprehensive Call Session',
        durationMinutes: 30,
        price: 900,
        type: 'video',
        description: 'In-depth voice/video consultation covering dasha timelines and remedies.',
        savings: 'Popular Choice'
      }
    ]
  },
  {
    id: 'astro_06',
    name: 'Acharya Rohan',
    title: 'Career & Finance',
    photoUrl: ASSETS.astroAcharyaRohan,
    expertise: ['Career & Finance', 'KP Astrology', 'Business Timing'],
    languages: ['Hindi', 'English', 'Marathi'],
    experienceYears: 9,
    rating: 4.8,
    reviewsCount: 315,
    consultationsCount: 980,
    isOnline: true,
    availabilityStatus: 'online',
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    chatRatePerMinute: 79,
    audioRatePerMinute: 79,
    videoRatePerMinute: 109,
    specialtyTag: 'Career & Finance',
    bio: 'Specialist in Krishnamurti Padhdhati (KP) sub-lord precision for career transitions, leadership promotions, startup launches, and financial planning cycles.',
    availableSlots: ['Today 12:30 PM', 'Today 4:30 PM', 'Tomorrow 11:00 AM'],
    packages: [
      {
        id: 'pkg_rohan_15',
        name: '15-Min Career & Finance Query',
        durationMinutes: 15,
        price: 300,
        type: 'chat',
        description: 'Pinpoint favorable windows for job change or financial decisions.'
      },
      {
        id: 'pkg_rohan_30',
        name: '30-Min KP Horary & Natal Call',
        durationMinutes: 30,
        price: 840,
        type: 'video',
        description: 'Complete 10th and 11th house cusp analysis with practical action steps.'
      }
    ]
  },
  {
    id: 'astro_07',
    name: 'Pandit Kavya',
    title: 'Love & Relationships',
    photoUrl: ASSETS.astroPanditKavya,
    expertise: ['Love & Relationships', 'Tarot', 'Numerology'],
    languages: ['English', 'Hindi'],
    experienceYears: 7,
    rating: 4.9,
    reviewsCount: 290,
    consultationsCount: 2100,
    isOnline: false,
    availabilityStatus: 'busy',
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    chatRatePerMinute: 89,
    audioRatePerMinute: 89,
    videoRatePerMinute: 119,
    specialtyTag: 'Love & Relationships',
    bio: 'Integrates intuitive Tarot spreads with Chaldean and Vedic numerology to help clients navigate relationship crossroads, name vibrations, and emotional wellbeing.',
    availableSlots: ['Today 5:00 PM', 'Today 8:00 PM', 'Tomorrow 12:00 PM'],
    packages: [
      {
        id: 'pkg_kavya_15',
        name: '15-Min Tarot & Numerology Spread',
        durationMinutes: 15,
        price: 330,
        type: 'chat',
        description: 'Focused card spread and personal year number guidance.'
      },
      {
        id: 'pkg_kavya_30',
        name: '30-Min Relationship & Life Path Call',
        durationMinutes: 30,
        price: 780,
        type: 'video',
        description: 'Comprehensive relationship synastry and numerology consultation.'
      }
    ]
  },
  {
    id: 'astro_08',
    name: 'Swami Devanand',
    title: 'Spiritual Guidance',
    photoUrl: ASSETS.astroSwamiDevanand,
    expertise: ['Spiritual Guidance', 'Panchang', 'Vastu', 'Remedies'],
    languages: ['Hindi', 'Sanskrit'],
    experienceYears: 15,
    rating: 4.8,
    reviewsCount: 510,
    consultationsCount: 1500,
    isOnline: true,
    availabilityStatus: 'online',
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    chatRatePerMinute: 25,
    audioRatePerMinute: 35,
    videoRatePerMinute: 50,
    specialtyTag: 'Spiritual Guidance',
    bio: 'Traditional scholar trained in Kashi Panchang computation, Shubh Muhurat selection, non-demolition Vastu harmonization, and gentle Vedic mantra remedies.',
    availableSlots: ['Today 10:30 AM', 'Today 2:30 PM', 'Today 6:00 PM'],
    packages: [
      {
        id: 'pkg_dev_15',
        name: '15-Min Shubh Muhurat & Remedy Chat',
        durationMinutes: 15,
        price: 450,
        type: 'chat',
        description: 'Auspicious timing check and personalized sattvic remedy guidance.'
      },
      {
        id: 'pkg_dev_30',
        name: '30-Min Vastu & Natal Remedy Call',
        durationMinutes: 30,
        price: 1050,
        type: 'video',
        description: 'Detailed home/workspace Vastu alignment and planetary peace counsel.'
      }
    ]
  },
  {
    id: 'astro_01',
    name: 'Acharya Vidyadhar Shastri',
    title: 'Senior Vedic Astrologer & Jyotish Acharya',
    photoUrl: ASSETS.astrologerPortraitVedic,
    expertise: ['Vedic Kundli', 'Marital Compatibility', 'Career & Business Transits', 'Dasha Remedial'],
    languages: ['Hindi', 'Sanskrit', 'English'],
    experienceYears: 32,
    rating: 4.98,
    reviewsCount: 680,
    consultationsCount: 5420,
    isOnline: true,
    availabilityStatus: 'online',
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    chatRatePerMinute: 45,
    audioRatePerMinute: 55,
    videoRatePerMinute: 65,
    specialtyTag: 'Vedic Master',
    bio: 'Gold medalist from Sampurnanand Sanskrit Vishwavidyalaya, Varanasi. Over three decades of guidance in traditional Parashari principles, Panchang computation, and compassionate life counsel. Known for gentle, rational interpretations devoid of fear.',
    availableSlots: ['Today 11:30 AM', 'Today 2:00 PM', 'Today 5:30 PM', 'Tomorrow 10:00 AM'],
    packages: [
      {
        id: 'pkg_vid_15',
        name: 'Quick Question & Dasha Insight',
        durationMinutes: 15,
        price: 650,
        type: 'chat',
        description: 'Single specific dilemma or question with current planetary transit review.',
        savings: 'Save ₹50'
      },
      {
        id: 'pkg_vid_30',
        name: 'Comprehensive Natal Kundli Review',
        durationMinutes: 30,
        price: 1200,
        type: 'video',
        description: '30-minute face-to-face video analyzing 12 houses, Mahadasha timing, and practical remedies.',
        savings: 'Popular Choice'
      },
      {
        id: 'pkg_vid_60',
        name: 'Annual Transit & Life Milestone Blueprint',
        durationMinutes: 60,
        price: 2200,
        type: 'video',
        description: 'Complete 1-hour in-depth consultation with personalized digital chart summary PDF.',
        savings: 'Best Value'
      }
    ]
  },
  {
    id: 'astro_02',
    name: 'Dr. Meenakshi Sundaram',
    title: 'Jyotish Ratna & KP System Specialist',
    photoUrl: ASSETS.astrologerPortraitFemale,
    expertise: ['KP Astrology', 'Prashna Kundli (Horary)', 'Timing of Events', 'Relationship Harmony'],
    languages: ['English', 'Tamil', 'Hindi'],
    experienceYears: 22,
    rating: 4.96,
    reviewsCount: 490,
    consultationsCount: 3890,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 40,
    videoRatePerMinute: 60,
    specialtyTag: 'KP Precision',
    bio: 'Former university professor of statistics who turned to Krishnamurti Padhdhati (KP) astrology to understand sub-lord precision. Specializes in pinpointing event timing, relocation decisions, and harmonizing relationship communication.',
    availableSlots: ['Today 12:15 PM', 'Today 4:00 PM', 'Tomorrow 11:00 AM'],
    packages: [
      {
        id: 'pkg_mee_15',
        name: 'KP Horary / Instant Query',
        durationMinutes: 15,
        price: 550,
        type: 'chat',
        description: 'Direct answer to one pressing situation using sub-lord horary method.'
      },
      {
        id: 'pkg_mee_30',
        name: 'Deep Dive Compatibility & Event Timing',
        durationMinutes: 30,
        price: 1100,
        type: 'video',
        description: 'Comprehensive video discussion on relationship dynamics and timeline predictions.'
      }
    ]
  },
  {
    id: 'astro_03',
    name: 'Sarita Sharma',
    title: 'Vedic Scholar & Intuitive Tarot Master',
    photoUrl: ASSETS.astrologerPortraitFemale,
    expertise: ['Tarot Symbolism', 'Chaldean Numerology', 'Life Path Coaching', 'Aura & Chakra Balance'],
    languages: ['English', 'Hindi', 'Punjabi'],
    experienceYears: 16,
    rating: 4.94,
    reviewsCount: 375,
    consultationsCount: 2750,
    isOnline: false,
    availabilityStatus: 'offline',
    isDemoProfile: true,
    verificationBadge: 'Demo Profile',
    chatRatePerMinute: 35,
    audioRatePerMinute: 42,
    videoRatePerMinute: 50,
    specialtyTag: 'Modern Intuitive',
    bio: 'Blends ancient Vedic philosophical wisdom with modern archetypal Tarot and Chaldean numerology. Her sessions provide clarity, psychological empowerment, and actionable self-reflection.',
    availableSlots: ['Tomorrow 2:30 PM', 'Tomorrow 6:00 PM', 'Friday 11:00 AM'],
    packages: [
      {
        id: 'pkg_sar_15',
        name: 'Celtic Cross Tarot Reading',
        durationMinutes: 15,
        price: 499,
        type: 'chat',
        description: 'Card layout uncovering hidden influences and upcoming 3-month trends.'
      },
      {
        id: 'pkg_sar_30',
        name: 'Numerology & Tarot Life Compass',
        durationMinutes: 30,
        price: 950,
        type: 'video',
        description: 'Full name vibration analysis and video Tarot spread for clarity.'
      }
    ]
  },
  {
    id: 'astro_04',
    name: 'Pandit Rajeshwar Jha',
    title: 'Vastu & Gemology Consultant',
    photoUrl: ASSETS.astrologerPortraitVedic,
    expertise: ['Gemstone Selection', 'Vastu Shastra', 'Remedial Astrology', 'Muhurta (Auspicious Timings)'],
    languages: ['Hindi', 'Bengali', 'English'],
    experienceYears: 26,
    rating: 4.92,
    reviewsCount: 410,
    consultationsCount: 4110,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 38,
    videoRatePerMinute: 55,
    specialtyTag: 'Remedies & Vastu',
    bio: 'Author of three monographs on non-destructive Vastu remedies and gemstone purity testing. Offers pragmatic advice to align home/office spaces and select astrological gems that fit personal natal charts.',
    availableSlots: ['Today 3:30 PM', 'Today 6:45 PM', 'Tomorrow 1:00 PM'],
    packages: [
      {
        id: 'pkg_raj_15',
        name: 'Gemstone Suitability Check',
        durationMinutes: 15,
        price: 520,
        type: 'chat',
        description: 'Determine which gemstone harmonizes with your ascendant and Dasha.'
      },
      {
        id: 'pkg_raj_30',
        name: 'Vastu Energy & Space Consultation',
        durationMinutes: 30,
        price: 1050,
        type: 'video',
        description: 'Review home layout or floorplan video for directional harmony.'
      }
    ]
  },
  {
    id: 'astro_09',
    name: 'Acharya Devव्रत Mishra',
    title: 'Nadi Jyotish & Dashamsha Career Specialist',
    photoUrl: ASSETS.astroAcharyaRohan,
    expertise: ['Nadi Astrology', 'Career D10 Chart', 'Foreign Settlement', 'Dasha Timing'],
    languages: ['Hindi', 'English', 'Gujarati'],
    experienceYears: 14,
    rating: 4.91,
    reviewsCount: 265,
    consultationsCount: 2190,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 28,
    videoRatePerMinute: 36,
    specialtyTag: 'Nadi & Career',
    bio: 'Specializes in Bhrigu-Nadi progressions and Dashamsha (D-10) divisional charts to provide accurate guidance on career pivots, overseas opportunities, and leadership growth.',
    availableSlots: ['Today 1:15 PM', 'Today 5:15 PM', 'Tomorrow 11:30 AM'],
    packages: [
      {
        id: 'pkg_devm_15',
        name: '15-Min Career D10 Snapshot',
        durationMinutes: 15,
        price: 420,
        type: 'chat',
        description: 'Focused review of your 10th house and upcoming transit window.'
      }
    ]
  },
  {
    id: 'astro_10',
    name: 'Dr. Anjali Deshpande',
    title: 'Ashtakoot Matching & Family Harmony Advisor',
    photoUrl: ASSETS.astroMeeraSharma,
    expertise: ['Kundli Matching', 'Mangal Dosha', 'Marriage Timing', 'Relationship Peace'],
    languages: ['English', 'Hindi', 'Marathi'],
    experienceYears: 18,
    rating: 4.95,
    reviewsCount: 388,
    consultationsCount: 3410,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 32,
    videoRatePerMinute: 42,
    specialtyTag: 'Kundli Matching',
    bio: 'Trusted advisor for Navamsha (D-9) marital compatibility, constructive Mangal Dosha evaluation without fear-mongering, and post-marriage communication harmony.',
    availableSlots: ['Today 2:00 PM', 'Today 6:00 PM', 'Tomorrow 10:00 AM'],
    packages: [
      {
        id: 'pkg_anj_15',
        name: '15-Min Compatibility & Navamsha Check',
        durationMinutes: 15,
        price: 480,
        type: 'chat',
        description: 'Balanced compatibility assessment for couples and families.'
      }
    ]
  },
  {
    id: 'astro_11',
    name: 'Guruji Siddharth Nair',
    title: 'Kerala Prashna Marga & Nakshatra Scholar',
    photoUrl: ASSETS.astroSwamiDevanand,
    expertise: ['Prashna Marga', 'Nakshatra Analysis', 'Health & Wellbeing', 'Spiritual Growth'],
    languages: ['English', 'Malayalam', 'Hindi'],
    experienceYears: 21,
    rating: 4.97,
    reviewsCount: 445,
    consultationsCount: 3980,
    isOnline: false,
    availabilityStatus: 'busy',
    chatRatePerMinute: 34,
    videoRatePerMinute: 45,
    specialtyTag: 'Prashna & Nakshatra',
    bio: 'Trained in the traditional Kerala Ashtamangala Prashna lineage, offering deep insight into lunar mansions (Nakshatras), emotional resilience, and holistic life balance.',
    availableSlots: ['Today 7:00 PM', 'Tomorrow 9:30 AM', 'Tomorrow 4:00 PM'],
    packages: [
      {
        id: 'pkg_sid_15',
        name: '15-Min Nakshatra & Prashna Inquiry',
        durationMinutes: 15,
        price: 510,
        type: 'chat',
        description: 'Deep lunar mansion reading for your current life question.'
      }
    ]
  },
  {
    id: 'astro_12',
    name: 'Vidushi Nandini Iyer',
    title: 'Jaimini Sutras & Atmakaraka Soul Guide',
    photoUrl: ASSETS.astroPanditKavya,
    expertise: ['Jaimini Astrology', 'Atmakaraka & Darakaraka', 'Life Purpose', 'Education'],
    languages: ['English', 'Tamil', 'Hindi', 'Kannada'],
    experienceYears: 11,
    rating: 4.89,
    reviewsCount: 230,
    consultationsCount: 1840,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 24,
    videoRatePerMinute: 32,
    specialtyTag: 'Jaimini & Soul Path',
    bio: 'Focuses on Jaimini Chara Karakas—specifically Atmakaraka (soul indicator) and Darakaraka (partner indicator)—to illuminate vocation, higher study, and partner traits.',
    availableSlots: ['Today 11:45 AM', 'Today 4:15 PM', 'Tomorrow 1:30 PM'],
    packages: [
      {
        id: 'pkg_nan_15',
        name: '15-Min Atmakaraka & Darakaraka Reading',
        durationMinutes: 15,
        price: 360,
        type: 'chat',
        description: 'Discover your Jaimini soul and partner significators.'
      }
    ]
  },
  {
    id: 'astro_13',
    name: 'Pandit Harshvardhan Tiwari',
    title: 'Shani Sade Sati, Transit & Dasha Advisor',
    photoUrl: ASSETS.astrologerPortraitVedic,
    expertise: ['Planetary Transits', 'Shani Sade Sati', 'Property & Wealth', 'Vedic Remedies'],
    languages: ['Hindi', 'English'],
    experienceYears: 19,
    rating: 4.93,
    reviewsCount: 352,
    consultationsCount: 3120,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 29,
    videoRatePerMinute: 38,
    specialtyTag: 'Transit & Wealth',
    bio: 'Helps clients navigate Saturn, Rahu-Ketu, and Jupiter transits with calm, grounded perspective, practical discipline, and traditional sattvic remedies.',
    availableSlots: ['Today 1:00 PM', 'Today 5:30 PM', 'Tomorrow 11:00 AM'],
    packages: [
      {
        id: 'pkg_har_15',
        name: '15-Min Saturn & Jupiter Transit Review',
        durationMinutes: 15,
        price: 435,
        type: 'chat',
        description: 'Clear, fear-free analysis of your current Gochara (transit) chart.'
      }
    ]
  },
  {
    id: 'astro_14',
    name: 'Acharya Vikramaditya Sen',
    title: 'Business Numerology, Lo Shu Grid & Name Specialist',
    photoUrl: ASSETS.astroAcharyaRohan,
    expertise: ['Lo Shu Grid', 'Business Numerology', 'Wealth Cycles', 'Name Correction'],
    languages: ['English', 'Bengali', 'Hindi'],
    experienceYears: 13,
    rating: 4.87,
    reviewsCount: 278,
    consultationsCount: 2340,
    isOnline: false,
    availabilityStatus: 'offline',
    chatRatePerMinute: 26,
    videoRatePerMinute: 34,
    specialtyTag: 'Numerology & Business',
    bio: 'Combines Vedic Mulank/Bhagyank numerology and Lo Shu Grid analysis with natal planetary periods to guide entrepreneurs, professionals, and families.',
    availableSlots: ['Tomorrow 10:30 AM', 'Tomorrow 3:30 PM', 'Saturday 11:00 AM'],
    packages: [
      {
        id: 'pkg_vik_15',
        name: '15-Min Numerology & Lo Shu Audit',
        durationMinutes: 15,
        price: 390,
        type: 'chat',
        description: 'Personal and business number alignment review.'
      }
    ]
  },
  {
    id: 'astro_15',
    name: 'Dr. Gayatri Kulkarni',
    title: 'Medical & Wellbeing Jyotish, Lunar Cycles & Meditation',
    photoUrl: ASSETS.astrologerPortraitFemale,
    expertise: ['Wellbeing Astrology', 'Moon Phases', 'Ayurvedic Prakruti', 'Mindfulness'],
    languages: ['English', 'Hindi', 'Marathi'],
    experienceYears: 16,
    rating: 4.95,
    reviewsCount: 319,
    consultationsCount: 2690,
    isOnline: true,
    availabilityStatus: 'online',
    chatRatePerMinute: 27,
    videoRatePerMinute: 36,
    specialtyTag: 'Wellbeing & Lunar',
    bio: 'Explores the connection between Chandra (Moon) transits, elemental balance, and daily wellness routines to foster emotional calm and vitality.',
    availableSlots: ['Today 12:00 PM', 'Today 4:45 PM', 'Tomorrow 10:15 AM'],
    packages: [
      {
        id: 'pkg_gay_15',
        name: '15-Min Lunar Wellbeing & Routine Session',
        durationMinutes: 15,
        price: 405,
        type: 'chat',
        description: 'Align your daily habits and rest cycles with your natal Moon.'
      }
    ]
  }
] as Astrologer[]).map((astro) => ({
  ...astro,
  isDemoProfile: true,
  verificationBadge: astro.verificationBadge || 'Demo Profile',
}));

export const INITIAL_LIVE_SESSIONS: LiveStreamSession[] = [
  {
    id: 'live_01',
    astrologerId: 'astro_02',
    astrologerName: 'Dr. Meenakshi Sundaram',
    astrologerTitle: 'Jyotish Ratna',
    astrologerPhoto: ASSETS.astrologerPortraitFemale,
    topic: 'Live Q&A: Saturn’s Retrograde & Career Navigation',
    status: 'live',
    scheduledTime: 'Started 12 mins ago',
    viewerCount: 184,
    streamImage: ASSETS.astroLiveSession,
    chatMessages: [
      { id: 'm1', user: 'Rohan K.', text: 'Namaste Ma’am, how does this affect Gemini ascendants?', time: '2m ago' },
      { id: 'm2', user: 'Deepa V.', text: 'Very clear explanation about 10th house transits!', time: '1m ago', badge: 'Subscriber' },
      { id: 'm3', user: 'Anil Gupta', text: 'Can I book a private consultation for birth chart review?', time: 'Just now' }
    ]
  },
  {
    id: 'live_02',
    astrologerId: 'astro_01',
    astrologerName: 'Acharya Vidyadhar Shastri',
    astrologerTitle: 'Senior Vedic Scholar',
    astrologerPhoto: ASSETS.astrologerPortraitVedic,
    topic: 'Understanding Mahadashas: Navigating Changing Planetary Cycles',
    status: 'upcoming',
    scheduledTime: 'Today at 7:30 PM',
    viewerCount: 65,
    streamImage: ASSETS.astroConsultStudy,
    chatMessages: []
  }
];

export const INITIAL_CONSULTATIONS: ConsultationRecord[] = [
  {
    id: 'cons_req_01',
    astrologerId: 'astro_01',
    astrologerName: 'Acharya Vidyadhar Shastri',
    astrologerPhoto: ASSETS.astrologerPortraitVedic,
    astrologerTitle: 'Senior Vedic Scholar',
    type: 'video',
    scheduledDate: '2026-10-24',
    scheduledTimeSlot: '3:00 PM - 3:30 PM',
    durationMinutes: 30,
    status: 'requested',
    fee: 1200,
    clientEmail: 'sunita.rao@example.com',
    clientPhone: '+91 98201 11223',
    birthDetails: {
      name: 'Sunita Rao',
      dob: '1992-11-14',
      time: '04:15 PM',
      place: 'Bengaluru, Karnataka',
      topic: 'Career transit, promotion timing, and leadership role opportunity'
    }
  },
  {
    id: 'cons_req_02',
    astrologerId: 'astro_01',
    astrologerName: 'Acharya Vidyadhar Shastri',
    astrologerPhoto: ASSETS.astrologerPortraitVedic,
    astrologerTitle: 'Senior Vedic Scholar',
    type: 'chat',
    scheduledDate: '2026-10-25',
    scheduledTimeSlot: '11:00 AM - 11:15 AM',
    durationMinutes: 15,
    status: 'requested',
    fee: 450,
    clientEmail: 'vikas.sharma@example.com',
    clientPhone: '+91 97112 33445',
    birthDetails: {
      name: 'Vikas Sharma',
      dob: '1989-05-20',
      time: '08:30 AM',
      place: 'Delhi, India',
      topic: 'Prashna query on property purchase timing'
    }
  },
  {
    id: 'cons_demo_01',
    astrologerId: 'astro_01',
    astrologerName: 'Acharya Vidyadhar Shastri',
    astrologerPhoto: ASSETS.astrologerPortraitVedic,
    astrologerTitle: 'Senior Vedic Scholar',
    type: 'video',
    scheduledDate: '2026-10-22',
    scheduledTimeSlot: '11:30 AM - 12:00 PM',
    durationMinutes: 30,
    status: 'scheduled',
    fee: 1200,
    birthDetails: {
      name: 'Arjun Mehra',
      dob: '1995-08-24',
      time: '06:45 AM',
      place: 'Mumbai, India',
      topic: 'Career transit and partnership timing review'
    }
  },
  {
    id: 'cons_demo_02',
    astrologerId: 'astro_02',
    astrologerName: 'Dr. Meenakshi Sundaram',
    astrologerPhoto: ASSETS.astrologerPortraitFemale,
    astrologerTitle: 'KP System Specialist',
    type: 'chat',
    scheduledDate: '2026-10-10',
    scheduledTimeSlot: '4:00 PM - 4:15 PM',
    durationMinutes: 15,
    status: 'completed',
    fee: 550,
    birthDetails: {
      name: 'Arjun Mehra',
      dob: '1995-08-24',
      time: '06:45 AM',
      place: 'Mumbai, India',
      topic: 'Prashna on overseas relocation timing'
    },
    summaryNotes: 'Favorable transit through 9th and 11th houses indicates strong window between November 2026 and February 2027. Maintain steady focus without haste.',
    remediesRecommended: [
      'Chant Gayatri Mantra 27 times during morning dawn',
      'Wear light cream or yellow hues on Thursdays'
    ],
    ratingGiven: 5
  }
];

export const ASTROLOGY_PACKAGES: AstrologyPackage[] = [
  {
    id: 'pkg_ast_15',
    name: 'Quick Insight Session',
    durationMinutes: 15,
    price: 450,
    type: 'chat',
    description: 'Instant 15-minute chat consultation with certified scholar for 1-2 focused questions.'
  },
  {
    id: 'pkg_ast_30',
    name: 'In-Depth Natal Consultation',
    durationMinutes: 30,
    price: 850,
    type: 'video',
    description: '30-minute face-to-face video analyzing full planetary dasha chart and life path.',
    savings: 'Most Popular'
  },
  {
    id: 'pkg_ast_60',
    name: 'Annual Master Transit & Remedies',
    durationMinutes: 60,
    price: 1500,
    type: 'video',
    description: 'Comprehensive 1-hour consultation with downloadable birth chart summary and remedies.',
    savings: 'Save ₹300'
  }
];

export const CONNECTION_MEMBERSHIPS: ConnectionMembership[] = [
  {
    tier: 'Silver Classic',
    price: 2999,
    validityMonths: 3,
    requestAllowance: 25,
    requestsUsed: 0,
    benefits: [
      '25 Direct Connection Requests',
      'View phone and email upon mutual consent',
      'Standard match recommendations',
      '30 days profile spotlight'
    ],
    expiresAt: '3 Months from activation'
  },
  {
    tier: 'Gold Preferred',
    price: 4999,
    validityMonths: 6,
    requestAllowance: 50,
    requestsUsed: 0,
    benefits: [
      '50 Direct Connection Requests',
      'Encrypted audio/video calling allowance boost',
      'Top tier profile badge & verified search visibility',
      'Priority customer assistance'
    ],
    expiresAt: '6 Months from activation'
  },
  {
    tier: 'Platinum Elite',
    price: 8999,
    validityMonths: 12,
    requestAllowance: 120,
    requestsUsed: 0,
    benefits: [
      '120 Direct Connection Requests',
      'Unlimited shortlist saves',
      'Complimentary consultation voucher',
      'Dedicated relationship concierge'
    ],
    expiresAt: '12 Months from activation'
  }
];

export const CALLING_PACKAGES: CallingPackage[] = [
  {
    id: 'call_pkg_starter',
    name: 'Starter Talktime',
    minutes: 30,
    price: 499,
    validityDays: 30,
    pricePerMinute: 16.63
  },
  {
    id: 'call_pkg_popular',
    name: 'Value Conversation Bundle',
    minutes: 90,
    price: 1199,
    validityDays: 60,
    pricePerMinute: 13.32,
    popular: true
  },
  {
    id: 'call_pkg_extended',
    name: 'Extended Deep Connection',
    minutes: 200,
    price: 2299,
    validityDays: 90,
    pricePerMinute: 11.49
  }
];

export const PARTNER_CALLING_PACKAGES = CALLING_PACKAGES;

export const INITIAL_CALL_LOGS: CallLog[] = [
  {
    id: 'call_01',
    profileId: 'prof_f_01',
    profileName: 'Ananya Deshmukh',
    profilePhoto: ASSETS.portraitFemale1,
    callType: 'video',
    direction: 'incoming',
    durationSeconds: 120, // 2-min trial completed
    timestamp: '10:45 AM',
    date: 'Yesterday'
  },
  {
    id: 'call_02',
    profileId: 'prof_f_01',
    profileName: 'Ananya Deshmukh',
    profilePhoto: ASSETS.portraitFemale1,
    callType: 'audio',
    direction: 'outgoing',
    durationSeconds: 480, // 8 minutes
    timestamp: '7:15 PM',
    date: '14 Oct 2026'
  }
];

export const INITIAL_MATRIMONIAL_CONVERSATIONS: PartnerConversation[] = [
  {
    id: 'pconv_prof_f_01',
    profileId: 'prof_f_01',
    profile: INITIAL_PROFILES[0],
    unreadCount: 1,
    lastMessage: 'Quite productive! We just finished a brand sprint for our payment app. Would love to have a short video call if you have a moment this weekend.',
    lastMessageTime: '10:14 AM',
    messages: [
      {
        id: 'pm_1',
        sender: 'partner',
        text: 'Hi Arjun! It is truly delightful to connect here. I really enjoyed reading about your interest in sustainable architecture.',
        timestamp: 'Yesterday 8:15 PM'
      },
      {
        id: 'pm_2',
        sender: 'user',
        text: 'Thank you Ananya! I was drawn to your visual design portfolio as well. How has your week been in Mumbai?',
        timestamp: 'Yesterday 8:22 PM'
      },
      {
        id: 'pm_3',
        sender: 'partner',
        text: 'Quite productive! We just finished a brand sprint for our payment app. Would love to have a short video call if you have a moment this weekend.',
        timestamp: 'Today 10:14 AM'
      }
    ]
  }
];

export const INITIAL_ASTROLOGER_CONVERSATIONS: AstrologerConversation[] = [
  {
    id: 'aconv_astro_01',
    astrologerId: 'astro_01',
    astrologer: INITIAL_ASTROLOGERS[0],
    consultationType: 'Vedic Kundli & Dasha Guidance',
    sessionStatus: 'trial_active',
    secondsLeft: 105, // 105 seconds left in 2-min trial
    unreadCount: 1,
    lastMessage: "Jupiter's transit in the 9th house is very promising for your upcoming ventures. I recommend morning Surya Arghya.",
    lastMessageTime: '11:20 AM',
    messages: [
      {
        id: 'am_1',
        sender: 'user',
        text: 'Namaste Acharya ji. I wanted to understand my current planetary transits regarding career stability and upcoming personal milestones.',
        timestamp: '11:15 AM'
      },
      {
        id: 'am_2',
        sender: 'astrologer',
        text: 'Namaste Arjun! Looking at your Simha (Leo) ascendant and current Mahadasha cycle, Saturn is transiting the 7th house while Jupiter aspects your 9th house of fortune.',
        timestamp: '11:17 AM'
      },
      {
        id: 'am_3',
        sender: 'astrologer',
        text: "Jupiter's transit in the 9th house is very promising for your upcoming ventures. I recommend morning Surya Arghya (water offering at sunrise) for mental clarity and stability.",
        timestamp: '11:20 AM',
        isRemedy: true
      }
    ]
  },
  {
    id: 'aconv_astro_02',
    astrologerId: 'astro_02',
    astrologer: INITIAL_ASTROLOGERS[1],
    consultationType: 'KP System Prashna (Horary) Consultation',
    sessionStatus: 'completed',
    unreadCount: 0,
    lastMessage: 'Summary report and ruling planets breakdown generated for your Mumbai chart.',
    lastMessageTime: '10 Oct',
    messages: [
      {
        id: 'am_k1',
        sender: 'user',
        text: 'Hello Dr. Meenakshi, sharing my birth coordinates for a Prashna chart on relocation timing.',
        timestamp: '10 Oct, 4:02 PM'
      },
      {
        id: 'am_k2',
        sender: 'astrologer',
        text: 'Thank you Arjun. The sub-lord of the 12th cusp is strongly connected to the 3rd and 9th houses, confirming favorable travel windows between November and February.',
        timestamp: '10 Oct, 4:08 PM'
      },
      {
        id: 'am_k3',
        sender: 'astrologer',
        text: 'Summary report and ruling planets breakdown generated for your Mumbai chart.',
        timestamp: '10 Oct, 4:15 PM'
      }
    ]
  },
  {
    id: 'aconv_astro_03',
    astrologerId: 'astro_03',
    astrologer: INITIAL_ASTROLOGERS[2],
    consultationType: 'Gemstone & Vastu Harmonization',
    sessionStatus: 'paid_active',
    activePackageName: 'Gemstone Suitability & Vastu Package (15 Mins)',
    unreadCount: 0,
    lastMessage: 'The Emerald recommendation aligns with your Mercury placement in the 2nd house.',
    lastMessageTime: 'Yesterday',
    messages: [
      {
        id: 'am_r1',
        sender: 'user',
        text: 'Pandit ji, I was reviewing the Zambian Emerald in the store. Would it harmonize with my Mercury transit?',
        timestamp: 'Yesterday 3:30 PM'
      },
      {
        id: 'am_r2',
        sender: 'astrologer',
        text: "Yes, Arjun. The Emerald recommendation aligns with your Mercury placement in the 2nd house. Wear it on Wednesday morning after chanting 'Om Budhaya Namaha'.",
        timestamp: 'Yesterday 3:35 PM',
        isRemedy: true
      }
    ]
  }
];

export const INITIAL_MATRIMONIAL_REELS: ReelItem[] = [
  {
    id: 'm_reel_01',
    title: '5 Meaningful Questions Before Saying Yes',
    category: 'matrimonial',
    topic: 'Relationship Guidance',
    authorName: 'Dr. Radhika Sharma',
    authorRole: 'Relationship Counselor',
    authorPhoto: ASSETS.portraitFemale2,
    thumbnailUrl: ASSETS.matrimonialReelAdvice,
    duration: '0:58',
    viewsCount: '18.4K',
    caption: 'Long-term compatibility thrives when values around finances, family independence, emotional communication, and life pace are discussed early with warmth and transparency.',
    ctaText: 'Discover Compatible Matches',
    ctaTab: 'matches',
    tips: [
      'How do you both navigate disagreements and stress?',
      'What are your financial expectations and saving philosophies?',
      'How will personal space and career ambitions coexist?',
      'What are your views on extended family living arrangements?',
      'How do you prioritize spiritual and cultural traditions?'
    ]
  },
  {
    id: 'm_reel_02',
    title: 'Crafting an Authentic Life Partner Profile',
    category: 'matrimonial',
    topic: 'Profile Building Tips',
    authorName: 'Kunal Singhania',
    authorRole: 'Senior Matchmaker',
    authorPhoto: ASSETS.portraitMale2,
    thumbnailUrl: ASSETS.matrimonialStory,
    duration: '1:12',
    viewsCount: '24.1K',
    caption: 'Skip generic bios. Highlight specific passions, favorite weekend routines, and what partnership genuinely looks like in your everyday routine.',
    ctaText: 'Edit Your Profile',
    ctaTab: 'matrimonial',
    tips: [
      'Use natural, smiling portraits with authentic daylight',
      'Share 3 distinct interests that invite genuine conversation',
      'Clearly specify non-negotiable values without being rigid',
      'Undergo identity verification to build mutual trust'
    ]
  },
  {
    id: 'm_reel_03',
    title: 'Navigating Cultural & Career Harmony',
    category: 'matrimonial',
    topic: 'Modern Partnerships',
    authorName: 'Ananya Deshmukh',
    authorRole: 'Creative Director & Member',
    authorPhoto: ASSETS.portraitFemale1,
    thumbnailUrl: ASSETS.portraitFemale2,
    duration: '0:45',
    viewsCount: '15.9K',
    caption: 'Balancing demanding careers with supportive companionship begins with active listening and celebrating each other’s professional milestones.',
    ctaText: 'Start Direct Request',
    ctaTab: 'matches',
    tips: [
      'Discuss work travel and relocation flexibility early',
      'Establish protected quality time during busy work sprints',
      'Encourage continuous learning and individual hobbies'
    ]
  },
  {
    id: 'm_reel_04',
    title: 'Why Mutual Acceptance Protects Privacy',
    category: 'matrimonial',
    topic: 'Safety Invariants',
    authorName: 'Platform Trust Team',
    authorRole: 'Safety & Verification',
    authorPhoto: ASSETS.portraitMale1,
    thumbnailUrl: ASSETS.matrimonialHero,
    duration: '0:50',
    viewsCount: '32.6K',
    caption: 'Our double-opt-in architecture ensures that personal phone numbers and direct video trials are only accessible once both adults mutually accept.',
    ctaText: 'Review Verification Status',
    ctaTab: 'verification',
    tips: [
      'Contact numbers remain masked during initial discovery',
      'Direct messaging activates only upon mutual agreement',
      '2-Minute trial calls let you verify demeanor safely',
      'Instant block and report controls available 24/7'
    ]
  }
];

export const INITIAL_ASTROLOGY_REELS: ReelItem[] = [
  {
    id: 'a_reel_01',
    title: 'Understanding Your Planetary Mahadasha',
    category: 'astrology',
    topic: 'Vedic Astrology 101',
    authorName: 'Acharya Vidyadhar Shastri',
    authorRole: 'Vedic Jyotish Scholar',
    authorPhoto: ASSETS.astrologerPortraitVedic,
    thumbnailUrl: ASSETS.astroReelGuidance,
    duration: '1:15',
    viewsCount: '42.8K',
    caption: 'A Mahadasha is not a fixed fate—it is a planetary seasonal cycle. Learn how Jupiter and Saturn transit windows influence personal growth and career focus.',
    ctaText: 'Book Chart Consultation',
    ctaTab: 'astrologers',
    tips: [
      'Vimshottari Dasha system spans 120 planetary years',
      'Antardasha (sub-period) dictates immediate life themes',
      'Self-discipline and remedial meditation align planetary energies'
    ]
  },
  {
    id: 'a_reel_02',
    title: 'Saturn Transit Myths & Grounded Reality',
    category: 'astrology',
    topic: 'Transit Insights',
    authorName: 'Pandit Rajeshwar Joshi',
    authorRole: 'Vastu & Vedic Astrologer',
    authorPhoto: ASSETS.astroConsultStudy,
    thumbnailUrl: ASSETS.astrologerPortraitVedic,
    duration: '0:55',
    viewsCount: '29.3K',
    caption: 'Shani Sade Sati is often feared, yet traditionally it represents a transformative period of deep maturity, karmic balance, and lasting resilience.',
    ctaText: 'Find an Astrologer',
    ctaTab: 'astrologers',
    tips: [
      'Focus on ethical work practices and humility',
      'Saturday oil lamps (Deepam) foster quiet inner reflection',
      'Transits highlight areas that need organizational restructuring'
    ]
  },
  {
    id: 'a_reel_03',
    title: 'How to Authenticate & Energize Gemstones',
    category: 'astrology',
    topic: 'Remedial Protocol',
    authorName: 'Dr. Meenakshi Sundaram',
    authorRole: 'KP Astrologer & Gemologist',
    authorPhoto: ASSETS.astrologerPortraitFemale,
    thumbnailUrl: ASSETS.astroGemstone,
    duration: '1:04',
    viewsCount: '21.7K',
    caption: 'Natural untreated gemstones carry specific mineral resonance. Learn why certified lab testing and auspicious Pran Pratishtha purification matter.',
    ctaText: 'Explore Certified Store',
    ctaTab: 'astro_store',
    tips: [
      'Always insist on recognized gemological certification',
      'Purify with Gangajal, raw milk, and sacred Tulsi leaves',
      'Wear during the corresponding planetary day at sunrise'
    ]
  },
  {
    id: 'a_reel_04',
    title: 'Horary (Prashna) Astrology for Immediate Choices',
    category: 'astrology',
    topic: 'KP System Precision',
    authorName: 'Dr. Meenakshi Sundaram',
    authorRole: 'KP System Specialist',
    authorPhoto: ASSETS.astrologerPortraitFemale,
    thumbnailUrl: ASSETS.astroLiveSession,
    duration: '0:48',
    viewsCount: '19.2K',
    caption: 'When exact birth time is uncertain, Prashna Kundli maps the cosmic moment of your inquiry to provide clear guidance on business or relocation timing.',
    ctaText: 'Join Live Q&A Stream',
    ctaTab: 'live_sessions',
    tips: [
      'Query must be sincere and focused on one specific question',
      'Sub-lord cuspal analysis reveals time-bound probabilities',
      'Compliments natal chart transits for actionable decisions'
    ]
  }
];

export const DEMO_SUCCESS_STORIES: SuccessStory[] = [
  {
    id: 'story_01',
    coupleNames: 'Rohan & Priya',
    location: 'Mumbai & Bengaluru',
    milestoneDate: 'Connected Oct 2025 · Married Jan 2026',
    image: ASSETS.matrimonialStory,
    storyQuote: 'Our conversation started over a shared reverence for architecture and minimalist design. Mutual acceptance gave us the safety to speak without pressure.',
    fullStory: 'Rohan and Priya connected through curated suggestions after discovering matching lifestyle preferences and mutual respect for family values. After their first 2-minute trial video call, they scheduled weekend video discussions and subsequently introduced their families.',
    isIllustrativeDemo: true
  },
  {
    id: 'story_02',
    coupleNames: 'Aditya & Simran',
    location: 'Delhi NCR · Toronto',
    milestoneDate: 'Connected July 2025 · Engaged Dec 2025',
    image: ASSETS.matrimonialReelAdvice,
    storyQuote: 'Bridging international time zones felt natural thanks to transparent profile details and encrypted evening video calls.',
    fullStory: 'Aditya, a software engineer in Toronto, and Simran, an educator in New Delhi, found alignment through clear partner criteria and verified background checks. Their families appreciated the privacy and dignity upheld throughout the matchmaking process.',
    isIllustrativeDemo: true
  }
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-GIFT-849201',
    date: '16 Oct 2026',
    storeType: 'gifts',
    items: [
      {
        id: 'cart_init_1',
        product: INITIAL_PRODUCTS[0], // Luxury Ecuadorian Rose Presentation Box
        quantity: 1,
        selectedOption: 'Royal Velvet Red',
        giftWrap: true,
        customizationNote: 'With warm compliments on your portfolio milestone'
      }
    ],
    subtotal: 3500,
    shippingFee: 0,
    tax: 175,
    totalAmount: 3675,
    status: 'Shipped',
    trackingNumber: 'TRK-IN-93820194',
    recipientName: 'Ananya Deshmukh',
    deliveryAddress: '402 Sunset Heights, Bandra West, Mumbai - 400050',
    estimatedDeliveryDate: 'In 2 Business Days'
  }
];

export const INITIAL_ASTRO_ORDERS: Order[] = [
  {
    id: 'ORD-ASTRO-392184',
    date: '14 Oct 2026',
    storeType: 'astrology',
    items: [
      {
        id: 'astro_cart_init_1',
        product: INITIAL_PRODUCTS[4], // Certified 5 Mukhi Nepal Rudraksha Mala
        quantity: 1,
        selectedOption: 'Standard Mala (108+1 Beads)',
        customizationNote: 'Sankalpa energization for Brihaspati transit'
      }
    ],
    subtotal: 2850,
    shippingFee: 0,
    tax: 86,
    totalAmount: 2936,
    status: 'Delivered',
    trackingNumber: 'ASTRO-EXP-55920182',
    recipientName: 'Arjun Mehra',
    deliveryAddress: '402 Sunset Heights, Bandra West, Mumbai - 400050',
    estimatedDeliveryDate: 'Delivered (With Vedic Energization Certificate)'
  }
];

// =========================================================================
// ----------------- ASTROLOGER PORTAL INITIAL DATASETS -------------------
// =========================================================================

export const INITIAL_ASTROLOGER_USER: AstrologerUser = {
  id: 'astro_01',
  name: 'Acharya Vidyadhar Shastri',
  email: 'acharya.vidyadhar@astro.example',
  phone: '+91 98201 54321',
  title: 'Senior Vedic Astrologer & Jyotish Acharya',
  photoUrl: ASSETS.astrologerPortraitVedic,
  expertise: ['Vedic Kundli', 'Prashna Jyotish', 'Career Transit', 'Planetary Remedies', 'Muhurata Selection'],
  languages: ['English', 'Hindi', 'Sanskrit'],
  experienceYears: 28,
  bio: 'Gold medalist from Banaras Hindu University with 28+ years of dedicated consultation practice. Focuses on pragmatic, psychology-grounded planetary cycle interpretations rather than fatalistic fear-mongering.',
  chatRatePerMinute: 45,
  videoRatePerMinute: 65,
  isOnline: true,
  availableSlots: ['Today 11:30 AM', 'Today 3:00 PM', 'Today 7:00 PM', 'Tomorrow 10:00 AM'],
  status: 'approved',
  rating: 4.98,
  reviewsCount: 640,
  consultationsCount: 5200,
  specialtyTag: 'Vedic Master',
  appliedDate: '12 Jan 2024',
  approvedDate: '15 Jan 2024',
  idProofType: 'Aadhaar / National ID',
  qualificationProof: 'BHU Jyotish Acharya Degree #JY-98210',
  accountNumber: '•••• •••• •••• 8492',
  ifscCode: 'HDFC0001892',
  bankName: 'HDFC Bank, BKC Branch'
};

export const DEMO_PENDING_APPLICANT: AstrologerUser = {
  id: 'astro_pending_01',
  name: 'Dr. Kavita Radhakrishnan',
  email: 'dr.kavita@astro.example',
  phone: '+91 98332 99881',
  title: 'Vedic Astrologer & Palmistry Researcher',
  photoUrl: ASSETS.astrologerPortraitFemale,
  expertise: ['Vedic Kundli', 'Medical Astrology', 'Palmistry'],
  languages: ['English', 'Hindi', 'Malayalam'],
  experienceYears: 12,
  bio: 'Ph.D. in Sanskrit Literature and researcher in ancient astrological timing systems.',
  chatRatePerMinute: 40,
  videoRatePerMinute: 55,
  isOnline: false,
  availableSlots: ['Tomorrow 2:00 PM'],
  status: 'pending_review',
  rating: 0,
  reviewsCount: 0,
  consultationsCount: 0,
  specialtyTag: 'Applicant',
  appliedDate: '17 Oct 2026',
  idProofType: 'Passport Verification',
  qualificationProof: 'Jyotish Visharad Certificate'
};

export const INITIAL_ASTROLOGER_NOTIFICATIONS: AstrologerNotification[] = [
  {
    id: 'anotif_01',
    type: 'request',
    title: 'New Consultation Request Received',
    message: 'Sunita Rao requested a 30-min Video Consultation on Career transit.',
    timestamp: '15 mins ago',
    read: false,
    actionRoute: '/astrologer/requests'
  },
  {
    id: 'anotif_02',
    type: 'consultation',
    title: 'Upcoming Consultation in 1 Hour',
    message: 'Scheduled Video Session with Arjun Mehra begins at 11:30 AM.',
    timestamp: '45 mins ago',
    read: false,
    actionRoute: '/astrologer/consultations'
  },
  {
    id: 'anotif_03',
    type: 'rating',
    title: 'New 5-Star Client Review',
    message: 'Arjun Mehra left a 5-star review: "Very precise dasha analysis and calming guidance."',
    timestamp: 'Yesterday',
    read: true,
    actionRoute: '/astrologer/profile'
  },
  {
    id: 'anotif_04',
    type: 'payout',
    title: 'Simulated NEFT Payout Processed',
    message: 'Monthly practitioner payout of ₹42,650 sent to your registered HDFC account.',
    timestamp: '3 days ago',
    read: true,
    actionRoute: '/astrologer/earnings'
  }
];

export const INITIAL_ASTROLOGER_EARNINGS: AstrologerEarningRecord[] = [
  {
    id: 'earn_01',
    date: '18 Oct 2026',
    consultationId: 'cons_demo_01',
    clientName: 'Arjun Mehra',
    type: 'video',
    durationMinutes: 30,
    grossFee: 1200,
    practitionerSplit: 1020, // 85%
    platformCommission: 180, // 15%
    payoutStatus: 'available'
  },
  {
    id: 'earn_02',
    date: '17 Oct 2026',
    consultationId: 'cons_demo_prev_1',
    clientName: 'Priya Nambiar',
    type: 'video',
    durationMinutes: 60,
    grossFee: 2200,
    practitionerSplit: 1870,
    platformCommission: 330,
    payoutStatus: 'available'
  },
  {
    id: 'earn_03',
    date: '16 Oct 2026',
    consultationId: 'cons_demo_prev_2',
    clientName: 'Rohan Deshmukh',
    type: 'chat',
    durationMinutes: 15,
    grossFee: 550,
    practitionerSplit: 467,
    platformCommission: 83,
    payoutStatus: 'available'
  },
  {
    id: 'earn_04',
    date: '14 Oct 2026',
    consultationId: 'cons_demo_prev_3',
    clientName: 'Simran Anand',
    type: 'video',
    durationMinutes: 30,
    grossFee: 1200,
    practitionerSplit: 1020,
    platformCommission: 180,
    payoutStatus: 'paid_out'
  },
  {
    id: 'earn_05',
    date: '10 Oct 2026',
    consultationId: 'cons_demo_prev_4',
    clientName: 'Vikramaditya Roy',
    type: 'video',
    durationMinutes: 60,
    grossFee: 2200,
    practitionerSplit: 1870,
    platformCommission: 330,
    payoutStatus: 'paid_out'
  }
];



