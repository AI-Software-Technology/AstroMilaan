/**
 * ASTRO MILAAN — Single Source of Truth for AI-Generated Golden Vintage Tarot Card Artwork
 *
 * Maps each Tarot card's canonical slug to its locally saved, optimized portrait WebP artwork
 * inside `/public/images/tarot-cards/<slug>.webp`.
 *
 * STRICT RULE: Only add a slug here AFTER its physical AI-generated image file has been created
 * and verified inside `/public/images/tarot-cards/`. Never duplicate or substitute images.
 */

export const TAROT_CARD_IMAGE_MAP: Readonly<Record<string, string>> = {
  // Batch 1 — Major Arcana (0–V)
  'the-fool': '/images/tarot-cards/the-fool.webp',
  'the-magician': '/images/tarot-cards/the-magician.webp',
  'the-high-priestess': '/images/tarot-cards/the-high-priestess.webp',
  'the-empress': '/images/tarot-cards/the-empress.webp',
  'the-emperor': '/images/tarot-cards/the-emperor.webp',
  'the-hierophant': '/images/tarot-cards/the-hierophant.webp',

  // Batch 2 — Major Arcana (VI–XI)
  'the-lovers': '/images/tarot-cards/the-lovers.webp',
  'the-chariot': '/images/tarot-cards/the-chariot.webp',
  'strength': '/images/tarot-cards/strength.webp',
  'the-hermit': '/images/tarot-cards/the-hermit.webp',
  'wheel-of-fortune': '/images/tarot-cards/wheel-of-fortune.webp',
  'justice': '/images/tarot-cards/justice.webp',

  // Batch 3 — Major Arcana (XII–XVII)
  'the-hanged-man': '/images/tarot-cards/the-hanged-man.webp',
  'death': '/images/tarot-cards/death.webp',
  'temperance': '/images/tarot-cards/temperance.webp',
  'the-devil': '/images/tarot-cards/the-devil.webp',
  'the-tower': '/images/tarot-cards/the-tower.webp',
  'the-star': '/images/tarot-cards/the-star.webp',

  // Batch 4 — Major Arcana (XVIII–XXI) & Minor Arcana Wands (Ace–Two)
  'the-moon': '/images/tarot-cards/the-moon.webp',
  'the-sun': '/images/tarot-cards/the-sun.webp',
  'judgement': '/images/tarot-cards/judgement.webp',
  'the-world': '/images/tarot-cards/the-world.webp',
  'ace-of-wands': '/images/tarot-cards/ace-of-wands.webp',
  'two-of-wands': '/images/tarot-cards/two-of-wands.webp',

  // Batch 5 — Minor Arcana Wands (Three–Eight)
  'three-of-wands': '/images/tarot-cards/three-of-wands.webp',
  'four-of-wands': '/images/tarot-cards/four-of-wands.webp',
  'five-of-wands': '/images/tarot-cards/five-of-wands.webp',
  'six-of-wands': '/images/tarot-cards/six-of-wands.webp',
  'seven-of-wands': '/images/tarot-cards/seven-of-wands.webp',
  'eight-of-wands': '/images/tarot-cards/eight-of-wands.webp',

  // Batch 6 — Minor Arcana Wands (Nine–King — Suit of Wands Complete)
  'nine-of-wands': '/images/tarot-cards/nine-of-wands.webp',
  'ten-of-wands': '/images/tarot-cards/ten-of-wands.webp',
  'page-of-wands': '/images/tarot-cards/page-of-wands.webp',
  'knight-of-wands': '/images/tarot-cards/knight-of-wands.webp',
  'queen-of-wands': '/images/tarot-cards/queen-of-wands.webp',
  'king-of-wands': '/images/tarot-cards/king-of-wands.webp',

  // Batch 7 — Minor Arcana Cups (Ace–Six)
  'ace-of-cups': '/images/tarot-cards/ace-of-cups.webp',
  'two-of-cups': '/images/tarot-cards/two-of-cups.webp',
  'three-of-cups': '/images/tarot-cards/three-of-cups.webp',
  'four-of-cups': '/images/tarot-cards/four-of-cups.webp',
  'five-of-cups': '/images/tarot-cards/five-of-cups.webp',
  'six-of-cups': '/images/tarot-cards/six-of-cups.webp',

  // Batch 8 — Minor Arcana Cups (Seven–Knight)
  'seven-of-cups': '/images/tarot-cards/seven-of-cups.webp',
  'eight-of-cups': '/images/tarot-cards/eight-of-cups.webp',
  'nine-of-cups': '/images/tarot-cards/nine-of-cups.webp',
  'ten-of-cups': '/images/tarot-cards/ten-of-cups.webp',
  'page-of-cups': '/images/tarot-cards/page-of-cups.webp',
  'knight-of-cups': '/images/tarot-cards/knight-of-cups.webp',

  // Batch 9 — Suit of Cups Complete (Queen–King) & Minor Arcana Swords (Ace–Four)
  'queen-of-cups': '/images/tarot-cards/queen-of-cups.webp',
  'king-of-cups': '/images/tarot-cards/king-of-cups.webp',
  'ace-of-swords': '/images/tarot-cards/ace-of-swords.webp',
  'two-of-swords': '/images/tarot-cards/two-of-swords.webp',
  'three-of-swords': '/images/tarot-cards/three-of-swords.webp',
  'four-of-swords': '/images/tarot-cards/four-of-swords.webp',

  // Batch 10 — Minor Arcana Swords (Five–Ten)
  'five-of-swords': '/images/tarot-cards/five-of-swords.webp',
  'six-of-swords': '/images/tarot-cards/six-of-swords.webp',
  'seven-of-swords': '/images/tarot-cards/seven-of-swords.webp',
  'eight-of-swords': '/images/tarot-cards/eight-of-swords.webp',
  'nine-of-swords': '/images/tarot-cards/nine-of-swords.webp',
  'ten-of-swords': '/images/tarot-cards/ten-of-swords.webp',

  // Batch 11 — Suit of Swords Complete (Page–King) & Minor Arcana Pentacles (Ace–Two)
  'page-of-swords': '/images/tarot-cards/page-of-swords.webp',
  'knight-of-swords': '/images/tarot-cards/knight-of-swords.webp',
  'queen-of-swords': '/images/tarot-cards/queen-of-swords.webp',
  'king-of-swords': '/images/tarot-cards/king-of-swords.webp',
  'ace-of-pentacles': '/images/tarot-cards/ace-of-pentacles.webp',
  'two-of-pentacles': '/images/tarot-cards/two-of-pentacles.webp',

  // Batch 12 — Minor Arcana Pentacles (Three–Eight)
  'three-of-pentacles': '/images/tarot-cards/three-of-pentacles.webp',
  'four-of-pentacles': '/images/tarot-cards/four-of-pentacles.webp',
  'five-of-pentacles': '/images/tarot-cards/five-of-pentacles.webp',
  'six-of-pentacles': '/images/tarot-cards/six-of-pentacles.webp',
  'seven-of-pentacles': '/images/tarot-cards/seven-of-pentacles.webp',
  'eight-of-pentacles': '/images/tarot-cards/eight-of-pentacles.webp',

  // Batch 13 — Final Suit of Pentacles Complete (Nine–King — Full 78/78 Deck Complete)
  'nine-of-pentacles': '/images/tarot-cards/nine-of-pentacles.webp',
  'ten-of-pentacles': '/images/tarot-cards/ten-of-pentacles.webp',
  'page-of-pentacles': '/images/tarot-cards/page-of-pentacles.webp',
  'knight-of-pentacles': '/images/tarot-cards/knight-of-pentacles.webp',
  'queen-of-pentacles': '/images/tarot-cards/queen-of-pentacles.webp',
  'king-of-pentacles': '/images/tarot-cards/king-of-pentacles.webp',
};

export const GENERATED_TAROT_CARD_SLUGS: readonly string[] = Object.keys(TAROT_CARD_IMAGE_MAP);

export function getTarotCardImageUrl(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return TAROT_CARD_IMAGE_MAP[slug.trim().toLowerCase()] ?? null;
}
