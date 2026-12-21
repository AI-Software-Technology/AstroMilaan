export interface AstroGameItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string;
  route: string;
}

export const ASTRO_GAMES: AstroGameItem[] = [
  {
    id: 'love-compatibility',
    slug: 'love-compatibility',
    title: 'Love Compatibility Challenge',
    description: 'Test the cosmic connection between two hearts.',
    imageUrl: 'https://i.ibb.co/TBvJZRGT/01-love-compatibility-hq.png',
    route: '/astrology/games/love-compatibility'
  },
  {
    id: 'zodiac-wheel',
    slug: 'zodiac-wheel',
    title: 'Spin the Zodiac Wheel',
    description: 'Spin and discover what the stars have in store for you.',
    imageUrl: 'https://i.ibb.co/LDxRhnBy/02-zodiac-wheel-hq.png',
    route: '/astrology/games/spin-zodiac-wheel'
  },
  {
    id: 'perfect-match',
    slug: 'perfect-match',
    title: 'Find Your Perfect Match',
    description: 'Discover the zodiac sign that complements you best.',
    imageUrl: 'https://i.ibb.co/XZSVQDG3/03-perfect-match-hq.png',
    route: '/astrology/games/perfect-match'
  },
  {
    id: 'guess-zodiac',
    slug: 'guess-zodiac',
    title: 'Guess Your Zodiac',
    description: 'Can you identify the zodiac sign from the clues?',
    imageUrl: 'https://i.ibb.co/1tLZ7R36/04-guess-zodiac-hq.png',
    route: '/astrology/games/guess-your-zodiac'
  },
  {
    id: 'lucky-card',
    slug: 'lucky-card',
    title: 'Daily Lucky Card',
    description: 'Reveal your lucky card for the day and embrace the guidance.',
    imageUrl: 'https://i.ibb.co/wFLbsJRp/05-lucky-card-hq.png',
    route: '/astrology/games/daily-lucky-card'
  },
  {
    id: 'treasure-hunt',
    slug: 'treasure-hunt',
    title: 'Astro Treasure Hunt',
    description: 'Follow the cosmic clues and find the hidden treasures.',
    imageUrl: 'https://i.ibb.co/S7vQkdgP/06-treasure-hunt-hq.png',
    route: '/astrology/games/astro-treasure-hunt'
  }
];

export const GAMES_PAGE_BACKGROUND = 'https://i.ibb.co/b5mMQCwM/07-background-hq.png';
