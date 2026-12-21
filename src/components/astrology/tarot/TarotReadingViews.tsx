/**
 * ASTRO MILAAN — Interactive Tarot Reading Spread Views (Phases 3, 4, 5, 6)
 *
 * Implements all four dedicated Tarot experiences:
 *   1. OneCardReadingView   (`/tarot/one-card-reading`)
 *   2. ThreeCardReadingView (`/tarot/three-card-reading`)
 *   3. LoveReadingView      (`/tarot/love-reading`)
 *   4. YesNoReadingView     (`/tarot/yes-no-reading`)
 */

import React, { useState, useMemo } from 'react';
import {
  RotateCcw,
  ArrowRight,
  Heart,
  Briefcase,
  Coins,
  Compass,
  CheckCircle2,
  XCircle,
  Clock,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import {
  TarotCard,
  TarotOrientation,
  LOVE_QUESTION_CATEGORIES,
  LoveQuestionCategory,
  YesNoAnswer,
} from '../../../data/tarotCardData';
import {
  createShuffledDeck,
  pickCardOrientation,
  buildOneCardReading,
  buildThreeCardReading,
  buildLoveReading,
  buildYesNoReading,
  getCardOrientationLabel,
} from '../../../utils/tarotReadingEngine';
import { FlippableTarotCard } from './TarotCardArtwork';
import {
  TarotBreadcrumb,
  TarotDeckPicker,
  TarotShareButton,
  TarotAstrologerCtaBanner,
  TarotRelatedServicesSection,
} from './TarotSharedComponents';

interface ReadingNavProps {
  onGoHome: () => void;
  onGoAstrology: () => void;
  onNavigateTarot: (path: string) => void;
}

/* ============================================================================
 * 1. ONE CARD READING (`/tarot/one-card-reading`) — Phase 3
 * ============================================================================ */
export const OneCardReadingView: React.FC<ReadingNavProps> = ({
  onGoHome,
  onGoAstrology,
  onNavigateTarot,
}) => {
  const [question, setQuestion] = useState('');
  const [deck, setDeck] = useState<TarotCard[]>(() => createShuffledDeck());
  const [shuffling, setShuffling] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [orientation, setOrientation] = useState<TarotOrientation>('upright');
  const [revealed, setRevealed] = useState(false);

  const selectedCard = selectedIndex !== null ? deck[selectedIndex] : null;

  const result = useMemo(() => {
    if (!selectedCard || !revealed) return null;
    return buildOneCardReading(selectedCard, orientation, question);
  }, [selectedCard, orientation, question, revealed]);

  const handlePickCard = (idx: number) => {
    if (selectedIndex !== null) return;
    setSelectedIndex(idx);
    setOrientation(pickCardOrientation());
    setRevealed(false);
    window.setTimeout(() => setRevealed(true), 140);
  };

  const handleDrawAgain = () => {
    setRevealed(false);
    setSelectedIndex(null);
    setShuffling(true);
    window.setTimeout(() => {
      setDeck(createShuffledDeck());
      setShuffling(false);
    }, 260);
  };

  return (
    <div className="space-y-10">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot', href: '/tarot', onClick: () => onNavigateTarot('/tarot') },
          { label: 'One Card Reading', href: '/tarot/one-card-reading' },
        ]}
      />

      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#8B5A19]">
          One Card Spread · 78-Card Traditional Deck · Instant Reflection
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]">
          One Card Tarot Reading
        </h1>
        <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
          Welcome. Take a calm breath, focus gently on a question or situation that matters to you
          today, and select a single card from the shuffled 78-card deck below.
        </p>
      </header>

      {/* Optional Focus Question */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-5 sm:p-6 space-y-2.5">
        <label htmlFor="one-card-question" className="block text-sm font-semibold text-[#6B2B12]">
          Your Question or Situation (Optional)
        </label>
        <input
          id="one-card-question"
          type="text"
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="e.g., What mindset or perspective will serve me best today?"
          maxLength={200}
          className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5CFA0] text-sm text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
        />
        <p className="text-xs text-[#7A543E]">
          Open, reflective questions unlock richer insight. Leave blank for a general daily theme.
        </p>
      </section>

      {/* Interactive 78-Card Shuffled Deck */}
      {!result && (
        <TarotDeckPicker
          deck={deck}
          selectedIndices={selectedIndex !== null ? [selectedIndex] : []}
          maxSelections={1}
          onPickIndex={handlePickCard}
          onReshuffle={handleDrawAgain}
          shuffling={shuffling}
          promptLabel="Focus on your intention and tap any card from the 78-card deck to draw."
        />
      )}

      {/* Selected Card & Reveal Animation + Interpretation */}
      {selectedCard && (
        <section
          id="one-card-result"
          aria-live="polite"
          className="rounded-2xl bg-[#FFFDF7] border border-[#D9A234] p-6 sm:p-8 space-y-8"
        >
          <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-8 items-start">
            <div className="flex flex-col items-center gap-3">
              <FlippableTarotCard
                card={selectedCard}
                orientation={orientation}
                revealed={revealed}
                sizeClass="w-48 sm:w-52"
                label={revealed ? `${selectedCard.arcana} · ${selectedCard.element}` : 'Revealing Card...'}
              />
              {revealed && (
                <button
                  type="button"
                  onClick={() => onNavigateTarot(`/tarot/cards/${selectedCard.slug}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2B12] hover:text-[#9A4218] hover:underline underline-offset-4 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Full {selectedCard.name} Guide
                </button>
              )}
            </div>

            {result && (
              <div className="space-y-5">
                <div className="space-y-2 pb-4 border-b border-[#F0D9A3]">
                  <p className="text-xs font-medium text-[#8B5A19]">
                    {selectedCard.arcana}
                    {selectedCard.suit ? ` · Suit of ${selectedCard.suit}` : ''} ·{' '}
                    {getCardOrientationLabel(orientation)} · {selectedCard.astrologyAssociation}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]">
                    {selectedCard.name}{' '}
                    <span className="text-lg font-normal text-[#8B5A19]">
                      ({getCardOrientationLabel(orientation)})
                    </span>
                  </h2>
                  {result.question && (
                    <p className="text-sm italic text-[#6E4D3B]">Focus: &ldquo;{result.question}&rdquo;</p>
                  )}
                  <p className="text-xs sm:text-sm text-[#7A543E]">
                    Key Themes: {result.keywords.join(' · ')}
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-serif font-bold text-[#6B2B12]">General Guidance</h3>
                  <p className="text-sm sm:text-[15px] text-[#4E311E] leading-relaxed">
                    {result.generalGuidance}
                  </p>
                </div>

                <div className="rounded-xl bg-[#FFF6DF] border border-[#EED9A9] p-4 space-y-1.5">
                  <p className="text-xs font-semibold text-[#8B5A19]">Reflection Question</p>
                  <p className="text-sm sm:text-base font-serif italic text-[#6B2B12]">
                    &ldquo;{result.reflectionQuestion}&rdquo;
                  </p>
                </div>
              </div>
            )}
          </div>

          {result && (
            <>
              {/* Four Domain Interpretations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#F0D9A3]">
                <article className="p-5 rounded-xl bg-[#FFF9EB] border border-[#F0D9A3] space-y-2">
                  <h3 className="text-base font-serif font-bold text-[#6B2B12] flex items-center gap-2">
                    <Heart className="w-4 h-4 text-[#B84A14]" aria-hidden="true" />
                    Love &amp; Relationships
                  </h3>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{result.loveInterpretation}</p>
                </article>

                <article className="p-5 rounded-xl bg-[#FFF9EB] border border-[#F0D9A3] space-y-2">
                  <h3 className="text-base font-serif font-bold text-[#6B2B12] flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#8B5A12]" aria-hidden="true" />
                    Career &amp; Craft
                  </h3>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{result.careerInterpretation}</p>
                </article>

                <article className="p-5 rounded-xl bg-[#FFF9EB] border border-[#F0D9A3] space-y-2">
                  <h3 className="text-base font-serif font-bold text-[#6B2B12] flex items-center gap-2">
                    <Coins className="w-4 h-4 text-[#596B29]" aria-hidden="true" />
                    Finances &amp; Stewardship
                  </h3>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{result.financeInterpretation}</p>
                </article>

                <article className="p-5 rounded-xl bg-[#FFF9EB] border border-[#F0D9A3] space-y-2">
                  <h3 className="text-base font-serif font-bold text-[#6B2B12] flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#23666E]" aria-hidden="true" />
                    Personal Growth
                  </h3>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{result.personalGrowth}</p>
                </article>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0D9A3]">
                <p className="text-xs text-[#7A543E] max-w-xl">
                  Tarot readings offer contemplative perspective—not guaranteed predictions or
                  substitutes for medical, legal, or financial counsel.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <TarotShareButton shareText={result.shareText} />
                  <button
                    type="button"
                    onClick={handleDrawAgain}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Draw Again
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      <TarotAstrologerCtaBanner />
      <TarotRelatedServicesSection />
    </div>
  );
};

/* ============================================================================
 * 2. THREE CARD READING (`/tarot/three-card-reading`) — Phase 4
 * ============================================================================ */
export const ThreeCardReadingView: React.FC<ReadingNavProps> = ({
  onGoHome,
  onGoAstrology,
  onNavigateTarot,
}) => {
  const [question, setQuestion] = useState('');
  const [deck, setDeck] = useState<TarotCard[]>(() => createShuffledDeck());
  const [shuffling, setShuffling] = useState(false);
  const [picks, setPicks] = useState<Array<{ deckIndex: number; orientation: TarotOrientation }>>([]);
  const [revealedCount, setRevealedCount] = useState(0);

  const positions = ['Past', 'Present', 'Future'] as const;

  const handlePickIndex = (deckIndex: number) => {
    if (picks.length >= 3 || picks.some(p => p.deckIndex === deckIndex)) return;
    const nextPicks = [...picks, { deckIndex, orientation: pickCardOrientation() }];
    setPicks(nextPicks);

    if (nextPicks.length === 3) {
      // Smooth staggered reveal for all 3 spread cards
      window.setTimeout(() => setRevealedCount(1), 160);
      window.setTimeout(() => setRevealedCount(2), 420);
      window.setTimeout(() => setRevealedCount(3), 680);
    }
  };

  const handleQuickDrawThree = () => {
    const chosen: Array<{ deckIndex: number; orientation: TarotOrientation }> = [];
    const used = new Set(picks.map(p => p.deckIndex));
    for (let i = 0; i < deck.length && chosen.length + picks.length < 3; i++) {
      if (!used.has(i)) {
        used.add(i);
        chosen.push({ deckIndex: i, orientation: pickCardOrientation() });
      }
    }
    const nextPicks = [...picks, ...chosen].slice(0, 3);
    setPicks(nextPicks);
    window.setTimeout(() => setRevealedCount(1), 160);
    window.setTimeout(() => setRevealedCount(2), 420);
    window.setTimeout(() => setRevealedCount(3), 680);
  };

  const handleDrawAgain = () => {
    setRevealedCount(0);
    setPicks([]);
    setShuffling(true);
    window.setTimeout(() => {
      setDeck(createShuffledDeck());
      setShuffling(false);
    }, 260);
  };

  const result = useMemo(() => {
    if (picks.length !== 3 || revealedCount < 3) return null;
    return buildThreeCardReading(
      [
        { card: deck[picks[0].deckIndex], orientation: picks[0].orientation },
        { card: deck[picks[1].deckIndex], orientation: picks[1].orientation },
        { card: deck[picks[2].deckIndex], orientation: picks[2].orientation },
      ],
      question
    );
  }, [picks, revealedCount, deck, question]);

  return (
    <div className="space-y-10">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot', href: '/tarot', onClick: () => onNavigateTarot('/tarot') },
          { label: 'Three Card Reading', href: '/tarot/three-card-reading' },
        ]}
      />

      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#8B5A19]">
          Three Card Spread · Past · Present · Future
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]">
          Three Card Tarot Reading
        </h1>
        <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
          Reflect on a situation unfolding over time. Draw three distinct cards to examine what
          shaped this moment, what asks for attention now, and which possibilities lie ahead.
        </p>
      </header>

      {/* Optional Question */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-5 sm:p-6 space-y-2.5">
        <label htmlFor="three-card-question" className="block text-sm font-semibold text-[#6B2B12]">
          Your Situation or Question (Optional)
        </label>
        <input
          id="three-card-question"
          type="text"
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="e.g., How is my current career transition evolving over the coming months?"
          maxLength={200}
          className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5CFA0] text-sm text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
        />
      </section>

      {/* Three Face-Down Spread Slots */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#6B2B12]">
              Your Past, Present &amp; Future Spread
            </h2>
            <p className="text-xs sm:text-sm text-[#6E4D3B] mt-0.5">
              {picks.length < 3
                ? `Select ${3 - picks.length} more ${3 - picks.length === 1 ? 'card' : 'cards'} from the shuffled deck below, or draw automatically.`
                : 'All three cards have been drawn from the 78-card deck.'}
            </p>
          </div>
          {picks.length < 3 && (
            <button
              type="button"
              onClick={handleQuickDrawThree}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2B12]"
            >
              Draw Remaining Cards
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 justify-items-center py-2">
          {positions.map((posLabel, slotIdx) => {
            const pick = picks[slotIdx];
            const cardObj = pick ? deck[pick.deckIndex] : null;
            const isRevealed = revealedCount > slotIdx && Boolean(cardObj);

            return (
              <div key={posLabel} className="flex flex-col items-center gap-2.5 text-center">
                <FlippableTarotCard
                  card={cardObj}
                  orientation={pick?.orientation ?? 'upright'}
                  revealed={isRevealed}
                  onClick={picks.length < 3 && !pick ? handleQuickDrawThree : undefined}
                  sizeClass="w-40 sm:w-44"
                  label={`${slotIdx + 1}. ${posLabel}`}
                />
                {isRevealed && cardObj ? (
                  <div className="space-y-0.5">
                    <p className="text-sm font-serif font-bold text-[#6B2B12]">{cardObj.name}</p>
                    <p className="text-xs text-[#8B5A19]">
                      {getCardOrientationLabel(pick.orientation)} · {cardObj.element}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#8E6A4E]">
                    {pick ? 'Selected · Waiting to reveal' : 'Face-down position'}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {picks.length < 3 && (
        <TarotDeckPicker
          deck={deck}
          selectedIndices={picks.map(p => p.deckIndex)}
          maxSelections={3}
          onPickIndex={handlePickIndex}
          onReshuffle={handleDrawAgain}
          shuffling={shuffling}
          promptLabel={`Choose card ${picks.length + 1} of 3 (${positions[picks.length]} position) from the 78-card deck.`}
        />
      )}

      {/* Full Combined Reading */}
      {result && (
        <section
          id="three-card-result"
          aria-live="polite"
          className="rounded-2xl bg-[#FFFDF7] border border-[#D9A234] p-6 sm:p-8 space-y-8"
        >
          <div className="space-y-2 pb-5 border-b border-[#F0D9A3]">
            <p className="text-xs font-medium text-[#8B5A19]">Combined Three-Card Synthesis</p>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]">
              Overall Reading &amp; Trajectory
            </h2>
            {result.question && (
              <p className="text-sm italic text-[#6E4D3B]">Focus: &ldquo;{result.question}&rdquo;</p>
            )}
            <p className="text-sm sm:text-[15px] text-[#4E311E] leading-relaxed pt-1">
              {result.overallGuidance}
            </p>
            <p className="text-xs sm:text-sm text-[#6E4D3B] leading-relaxed pt-1">
              {result.elementalTheme}
            </p>
          </div>

          {/* Individual Position Deep-Dives */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {[
              { title: '1. Past — What Shaped the Situation', text: result.whatShaped, item: result.cards[0] },
              { title: '2. Present — What Is Happening Now', text: result.happeningNow, item: result.cards[1] },
              { title: '3. Future — Direction & Possibility Ahead', text: result.directionAhead, item: result.cards[2] },
            ].map(col => (
              <article
                key={col.title}
                className="p-5 rounded-xl bg-[#FFF9EB] border border-[#F0D9A3] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#8B5A19]">{col.title}</p>
                  <h3 className="text-lg font-serif font-bold text-[#6B2B12]">
                    {col.item.card.name} ({getCardOrientationLabel(col.item.orientation)})
                  </h3>
                  <p className="text-xs text-[#7A543E]">
                    {col.item.card.keywords[col.item.orientation].slice(0, 3).join(' · ')}
                  </p>
                  <p className="text-sm text-[#5C4030] leading-relaxed">{col.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTarot(`/tarot/cards/${col.item.card.slug}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2B12] hover:text-[#9A4218] hover:underline underline-offset-4 cursor-pointer self-start"
                >
                  Read {col.item.card.name} Guide
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>

          {/* Reflection Questions */}
          <div className="rounded-xl bg-[#FFF6DF] border border-[#EED9A9] p-5 space-y-3">
            <h3 className="text-base font-serif font-bold text-[#6B2B12]">
              Reflection Questions to Journal With
            </h3>
            <ul className="space-y-2 text-sm text-[#5C4030] leading-relaxed list-disc pl-5">
              {result.reflectionQuestions.map(q => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0D9A3]">
            <p className="text-xs text-[#7A543E] max-w-xl">{result.futureDisclaimer}</p>
            <div className="flex flex-wrap items-center gap-3">
              <TarotShareButton shareText={result.shareText} />
              <button
                type="button"
                onClick={handleDrawAgain}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Draw Again
              </button>
            </div>
          </div>
        </section>
      )}

      <TarotAstrologerCtaBanner />
      <TarotRelatedServicesSection />
    </div>
  );
};

/* ============================================================================
 * 3. LOVE CARD READING (`/tarot/love-reading`) — Phase 5
 * ============================================================================ */
export const LoveReadingView: React.FC<ReadingNavProps> = ({
  onGoHome,
  onGoAstrology,
  onNavigateTarot,
}) => {
  const [category, setCategory] = useState<LoveQuestionCategory>('Current Relationship');
  const [question, setQuestion] = useState('');
  const [deck, setDeck] = useState<TarotCard[]>(() => createShuffledDeck());
  const [shuffling, setShuffling] = useState(false);
  const [picks, setPicks] = useState<Array<{ deckIndex: number; orientation: TarotOrientation }>>([]);
  const [revealedCount, setRevealedCount] = useState(0);

  const lovePositions = [
    'Your Emotional Energy',
    'Relationship or Love Situation',
    'Guidance for Your Next Step',
  ] as const;

  const handlePickIndex = (deckIndex: number) => {
    if (picks.length >= 3 || picks.some(p => p.deckIndex === deckIndex)) return;
    const nextPicks = [...picks, { deckIndex, orientation: pickCardOrientation() }];
    setPicks(nextPicks);

    if (nextPicks.length === 3) {
      window.setTimeout(() => setRevealedCount(1), 160);
      window.setTimeout(() => setRevealedCount(2), 420);
      window.setTimeout(() => setRevealedCount(3), 680);
    }
  };

  const handleQuickDrawLove = () => {
    const chosen: Array<{ deckIndex: number; orientation: TarotOrientation }> = [];
    const used = new Set(picks.map(p => p.deckIndex));
    for (let i = 0; i < deck.length && chosen.length + picks.length < 3; i++) {
      if (!used.has(i)) {
        used.add(i);
        chosen.push({ deckIndex: i, orientation: pickCardOrientation() });
      }
    }
    const nextPicks = [...picks, ...chosen].slice(0, 3);
    setPicks(nextPicks);
    window.setTimeout(() => setRevealedCount(1), 160);
    window.setTimeout(() => setRevealedCount(2), 420);
    window.setTimeout(() => setRevealedCount(3), 680);
  };

  const handleDrawAgain = () => {
    setRevealedCount(0);
    setPicks([]);
    setShuffling(true);
    window.setTimeout(() => {
      setDeck(createShuffledDeck());
      setShuffling(false);
    }, 260);
  };

  const result = useMemo(() => {
    if (picks.length !== 3 || revealedCount < 3) return null;
    return buildLoveReading(
      [
        { card: deck[picks[0].deckIndex], orientation: picks[0].orientation },
        { card: deck[picks[1].deckIndex], orientation: picks[1].orientation },
        { card: deck[picks[2].deckIndex], orientation: picks[2].orientation },
      ],
      category,
      question
    );
  }, [picks, revealedCount, deck, category, question]);

  return (
    <div className="space-y-10">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot', href: '/tarot', onClick: () => onNavigateTarot('/tarot') },
          { label: 'Love Card Reading', href: '/tarot/love-reading' },
        ]}
      />

      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#8B5A19]">
          Three-Card Heart Spread · Emotional Clarity &amp; Communication
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]">
          Love Tarot Card Reading
        </h1>
        <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
          Choose an optional love focus below and draw three cards to reflect on your emotional
          energy, the core relational dynamic, and constructive guidance for your next step.
        </p>
      </header>

      {/* Optional Category Selector + Focus Input */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-5 sm:p-6 space-y-4">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#6B2B12]">Select a Love Focus (Optional)</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Love reading category">
            {LOVE_QUESTION_CATEGORIES.map(cat => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] ${
                    active
                      ? 'bg-[#6B2B12] text-[#FFFDF7]'
                      : 'bg-[#FFF6DF] text-[#5C4030] border border-[#E9C97E] hover:bg-[#FFEDBE]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="love-card-question" className="block text-sm font-semibold text-[#6B2B12]">
            Your Love Question (Optional)
          </label>
          <input
            id="love-card-question"
            type="text"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            placeholder="e.g., How can I communicate my emotional needs more warmly right now?"
            maxLength={200}
            className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5CFA0] text-sm text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D]"
          />
        </div>
      </section>

      {/* Three-Card Heart Spread Board */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#E9C97E] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#6B2B12]">
              Three-Card Love Spread · {category}
            </h2>
            <p className="text-xs sm:text-sm text-[#6E4D3B] mt-0.5">
              {picks.length < 3
                ? `Pick ${3 - picks.length} more ${3 - picks.length === 1 ? 'card' : 'cards'} from the shuffled deck below.`
                : 'Your three love cards have been revealed.'}
            </p>
          </div>
          {picks.length < 3 && (
            <button
              type="button"
              onClick={handleQuickDrawLove}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FFC43D] hover:bg-[#F3B52A] text-[#3F1A0B] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Draw Love Cards
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 justify-items-center py-2">
          {lovePositions.map((posLabel, slotIdx) => {
            const pick = picks[slotIdx];
            const cardObj = pick ? deck[pick.deckIndex] : null;
            const isRevealed = revealedCount > slotIdx && Boolean(cardObj);

            return (
              <div key={posLabel} className="flex flex-col items-center gap-2.5 text-center max-w-[220px]">
                <FlippableTarotCard
                  card={cardObj}
                  orientation={pick?.orientation ?? 'upright'}
                  revealed={isRevealed}
                  onClick={picks.length < 3 && !pick ? handleQuickDrawLove : undefined}
                  sizeClass="w-40 sm:w-44"
                  label={`${slotIdx + 1}. ${posLabel}`}
                />
                {isRevealed && cardObj ? (
                  <div className="space-y-0.5">
                    <p className="text-sm font-serif font-bold text-[#6B2B12]">{cardObj.name}</p>
                    <p className="text-xs text-[#8B5A19]">
                      {getCardOrientationLabel(pick.orientation)} · {cardObj.element}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#8E6A4E]">Face-down love slot</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {picks.length < 3 && (
        <TarotDeckPicker
          deck={deck}
          selectedIndices={picks.map(p => p.deckIndex)}
          maxSelections={3}
          onPickIndex={handlePickIndex}
          onReshuffle={handleDrawAgain}
          shuffling={shuffling}
          promptLabel={`Choose card ${picks.length + 1} of 3 (${lovePositions[picks.length]}) from the 78-card deck.`}
        />
      )}

      {/* Love Reading Results */}
      {result && (
        <section
          id="love-reading-result"
          aria-live="polite"
          className="rounded-2xl bg-[#FFFDF7] border border-[#D9A234] p-6 sm:p-8 space-y-8"
        >
          <div className="space-y-2 pb-5 border-b border-[#F0D9A3]">
            <p className="text-xs font-medium text-[#8B5A19]">
              Combined Love Reflection · {result.category}
            </p>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]">
              Your Love Reading Synthesis
            </h2>
            {result.question && (
              <p className="text-sm italic text-[#6E4D3B]">Question: &ldquo;{result.question}&rdquo;</p>
            )}
            <p className="text-sm sm:text-[15px] text-[#4E311E] leading-relaxed pt-1">
              {result.combinedReading}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {result.cards.map((drawn, idx) => (
              <article
                key={drawn.positionKey}
                className="p-5 rounded-xl bg-[#FFF9EB] border border-[#F0D9A3] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#8B5A19]">
                    {idx + 1}. {drawn.positionTitle}
                  </p>
                  <h3 className="text-lg font-serif font-bold text-[#6B2B12]">
                    {drawn.card.name} ({getCardOrientationLabel(drawn.orientation)})
                  </h3>
                  <p className="text-sm text-[#5C4030] leading-relaxed">
                    {result.individualInsights[idx]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTarot(`/tarot/cards/${drawn.card.slug}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2B12] hover:text-[#9A4218] hover:underline underline-offset-4 cursor-pointer self-start"
                >
                  Explore {drawn.card.name}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-xl bg-[#FFF6DF] border border-[#EED9A9] p-5 space-y-2.5">
              <h3 className="text-base font-serif font-bold text-[#6B2B12]">
                Practical Communication Guidance
              </h3>
              <ul className="space-y-2 text-sm text-[#5C4030] leading-relaxed list-disc pl-5">
                {result.communicationGuidance.map(tip => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[#FFF6DF] border border-[#EED9A9] p-5 space-y-2.5">
              <h3 className="text-base font-serif font-bold text-[#6B2B12]">
                Heart Reflection Questions
              </h3>
              <ul className="space-y-2 text-sm text-[#5C4030] leading-relaxed list-disc pl-5">
                {result.reflectionQuestions.map(q => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0D9A3]">
            <p className="text-xs text-[#7A543E] max-w-xl">{result.ethicalReminder}</p>
            <div className="flex flex-wrap items-center gap-3">
              <TarotShareButton shareText={result.shareText} />
              <button
                type="button"
                onClick={handleDrawAgain}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Draw Again
              </button>
            </div>
          </div>
        </section>
      )}

      <TarotAstrologerCtaBanner
        heading="Explore Relationship Depth With a Verified Astrologer"
        description="Pair your Love Tarot reflection with Kundli Matching, Zodiac Compatibility, or a compassionate one-on-one astrology session."
      />
      <TarotRelatedServicesSection />
    </div>
  );
};

/* ============================================================================
 * 4. YES / NO TAROT READING (`/tarot/yes-no-reading`) — Phase 6
 * ============================================================================ */
function getYesNoPresentation(answer: YesNoAnswer): {
  icon: React.FC<{ className?: string }>;
  surfaceClass: string;
  labelClass: string;
} {
  switch (answer) {
    case 'Yes':
      return {
        icon: CheckCircle2,
        surfaceClass: 'bg-emerald-50 border-emerald-200',
        labelClass: 'text-emerald-900',
      };
    case 'No':
      return {
        icon: XCircle,
        surfaceClass: 'bg-rose-50 border-rose-200',
        labelClass: 'text-rose-900',
      };
    case 'Maybe / Wait':
      return {
        icon: Clock,
        surfaceClass: 'bg-amber-50 border-amber-300',
        labelClass: 'text-amber-950',
      };
    default:
      return {
        icon: HelpCircle,
        surfaceClass: 'bg-[#FFF6DF] border-[#D9A234]',
        labelClass: 'text-[#6B2B12]',
      };
  }
}

export const YesNoReadingView: React.FC<ReadingNavProps> = ({
  onGoHome,
  onGoAstrology,
  onNavigateTarot,
}) => {
  const [question, setQuestion] = useState('');
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [deck, setDeck] = useState<TarotCard[]>(() => createShuffledDeck());
  const [shuffling, setShuffling] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [orientation, setOrientation] = useState<TarotOrientation>('upright');
  const [revealed, setRevealed] = useState(false);

  const selectedCard = selectedIndex !== null ? deck[selectedIndex] : null;

  const result = useMemo(() => {
    if (!selectedCard || !revealed) return null;
    return buildYesNoReading(selectedCard, orientation, question);
  }, [selectedCard, orientation, question, revealed]);

  const handlePickCard = (idx: number) => {
    if (selectedIndex !== null) return;
    if (!question.trim()) {
      setQuestionError('Please enter a specific Yes/No question first so your reflection stays focused.');
      return;
    }
    setQuestionError(null);
    setSelectedIndex(idx);
    setOrientation(pickCardOrientation());
    setRevealed(false);
    window.setTimeout(() => setRevealed(true), 140);
  };

  const handleQuickDraw = () => {
    handlePickCard(0);
  };

  const handleDrawAgain = () => {
    setRevealed(false);
    setSelectedIndex(null);
    setQuestionError(null);
    setShuffling(true);
    window.setTimeout(() => {
      setDeck(createShuffledDeck());
      setShuffling(false);
    }, 260);
  };

  const yesNoStyle = result ? getYesNoPresentation(result.answer) : null;
  const AnswerIcon = yesNoStyle?.icon ?? HelpCircle;

  return (
    <div className="space-y-10">
      <TarotBreadcrumb
        items={[
          { label: 'Home', href: '/', onClick: onGoHome },
          { label: 'Astrology', href: '/astrology', onClick: onGoAstrology },
          { label: 'Tarot', href: '/tarot', onClick: () => onNavigateTarot('/tarot') },
          { label: 'Yes/No Reading', href: '/tarot/yes-no-reading' },
        ]}
      />

      <header className="max-w-3xl space-y-3">
        <p className="text-xs font-medium text-[#8B5A19]">
          Curated 78-Card Yes/No Matrix · Upright &amp; Reversed Nuance
        </p>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#6B2B12] [text-wrap:balance]">
          Yes / No Tarot Reading
        </h1>
        <p className="text-sm sm:text-base text-[#5C4030] leading-relaxed">
          Enter one specific question and draw a Tarot card. Unlike oversimplified tools that treat
          every upright card as Yes, ASTRO MILAAN evaluates each of the 78 cards individually into
          Yes, No, Maybe / Wait, or Unclear – Reflect Further with a transparent rationale.
        </p>
      </header>

      {/* Required Question Form */}
      <section className="rounded-2xl bg-[#FFFDF7] border border-[#F0D9A3] p-5 sm:p-6 space-y-3">
        <label htmlFor="yes-no-question" className="block text-sm font-semibold text-[#6B2B12]">
          Enter Your Specific Question *
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="yes-no-question"
            type="text"
            value={question}
            onChange={e => {
              setQuestion(e.target.value);
              if (questionError) setQuestionError(null);
            }}
            placeholder="e.g., Is this a constructive time to apply for the new leadership role?"
            maxLength={200}
            className={`flex-1 px-4 py-2.5 rounded-xl bg-white border text-sm text-[#3F1A0B] focus:outline-none focus:ring-2 focus:ring-[#FFC43D] ${
              questionError ? 'border-red-500' : 'border-[#E5CFA0]'
            }`}
          />
          {!result && (
            <button
              type="button"
              onClick={handleQuickDraw}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D]"
            >
              Draw Yes/No Card
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {questionError && (
          <p role="alert" className="text-xs text-red-700 font-medium">
            {questionError}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#7A543E]">
          <span>Sample prompts:</span>
          {[
            'Should I initiate this conversation this week?',
            'Is now a steady time to start this new project?',
            'Will taking a pause serve my clarity right now?',
          ].map(sample => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setQuestion(sample);
                setQuestionError(null);
              }}
              className="underline underline-offset-2 hover:text-[#6B2B12] cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>
      </section>

      {!result && (
        <TarotDeckPicker
          deck={deck}
          selectedIndices={selectedIndex !== null ? [selectedIndex] : []}
          maxSelections={1}
          onPickIndex={handlePickCard}
          onReshuffle={handleDrawAgain}
          shuffling={shuffling}
          promptLabel="Hold your specific question clearly in mind and tap any card from the 78-card deck."
        />
      )}

      {/* Yes/No Result Panel */}
      {selectedCard && (
        <section
          id="yes-no-result"
          aria-live="polite"
          className="rounded-2xl bg-[#FFFDF7] border border-[#D9A234] p-6 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-8 items-start">
            <div className="flex flex-col items-center gap-3">
              <FlippableTarotCard
                card={selectedCard}
                orientation={orientation}
                revealed={revealed}
                sizeClass="w-48 sm:w-52"
                label={revealed ? `${selectedCard.name}` : 'Revealing Card...'}
              />
              {revealed && (
                <button
                  type="button"
                  onClick={() => onNavigateTarot(`/tarot/cards/${selectedCard.slug}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2B12] hover:text-[#9A4218] hover:underline underline-offset-4 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  Full {selectedCard.name} Meaning
                </button>
              )}
            </div>

            {result && yesNoStyle && (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#8B5A19]">
                    Question: &ldquo;{result.question}&rdquo;
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#6B2B12]">
                    {selectedCard.name} · {getCardOrientationLabel(orientation)}
                  </h2>
                </div>

                {/* Curated Yes/No Outcome Banner (Explicit icon + text, never hue-only) */}
                <div className={`rounded-xl border p-5 space-y-2 ${yesNoStyle.surfaceClass}`}>
                  <div className={`flex items-center gap-2.5 text-xl sm:text-2xl font-serif font-bold ${yesNoStyle.labelClass}`}>
                    <AnswerIcon className="w-6 h-6 shrink-0" aria-hidden="true" />
                    <span>Guidance Signal: {result.answer}</span>
                  </div>
                  <p className="text-sm sm:text-[15px] text-[#3F1A0B] leading-relaxed">
                    <strong>Why this card maps here:</strong> {result.reason}
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base font-serif font-bold text-[#6B2B12]">
                    Additional Reflective Guidance
                  </h3>
                  <p className="text-sm sm:text-[15px] text-[#4E311E] leading-relaxed">
                    {result.additionalGuidance}
                  </p>
                </div>

                <div className="rounded-xl bg-[#FFF6DF] border border-[#EED9A9] p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#8B5A19]">Reflection Prompt</p>
                  <p className="text-sm font-serif italic text-[#6B2B12]">
                    &ldquo;{result.reflectionQuestion}&rdquo;
                  </p>
                </div>
              </div>
            )}
          </div>

          {result && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0D9A3]">
              <p className="text-xs text-[#7A543E] max-w-xl">{result.reflectiveReminder}</p>
              <div className="flex flex-wrap items-center gap-3">
                <TarotShareButton shareText={result.shareText} />
                <button
                  type="button"
                  onClick={handleDrawAgain}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#6B2B12] hover:bg-[#53200C] text-[#FFFDF7] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Ask Another Question
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <TarotAstrologerCtaBanner />
      <TarotRelatedServicesSection />
    </div>
  );
};
