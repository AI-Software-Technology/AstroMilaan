/**
 * ASTRO MILAAN — Bespoke Heirloom Tarot Card Artwork & Smooth 3D Flippable Card Component
 *
 * - Card Back: Uses ASTRO MILAAN's generated `/images/tarot_card_back.jpg` with an
 *   ornate inline SVG maroon-and-gold celestial fallback underneath (zero broken images).
 * - Card Faces (All 78 Cards): Pure local engraved-parchment SVG illustrations unique
 *   to every Major Arcana archetype and every Minor Arcana suit/rank (Wands, Cups,
 *   Swords, Pentacles, Ace–10 & Page/Knight/Queen/King).
 * - Smooth CSS 3D flip animation (`rotateY`) honoring `prefers-reduced-motion`, plus
 *   authentic 180-degree inner artwork inversion when a card is drawn Reversed.
 */

import React, { useState, useEffect } from 'react';
import {
  TarotCard,
  TarotOrientation,
  TAROT_ARTWORK_PATHS,
} from '../../../data/tarotCardData';
import { getTarotCardImageUrl } from '../../../data/tarot/tarotCardImages';

interface SuitTheme {
  frameBg: string;
  innerBg: string;
  accent: string;
  secondary: string;
  label: string;
}

const SUIT_THEMES: Record<string, SuitTheme> = {
  Major: {
    frameBg: '#F9EBC8',
    innerBg: '#FFFBF0',
    accent: '#8B5A12',
    secondary: '#6B2B12',
    label: 'Major Arcana',
  },
  Wands: {
    frameBg: '#FBE8C5',
    innerBg: '#FFFBF2',
    accent: '#B84A14',
    secondary: '#6B2B12',
    label: 'Fire · Wands',
  },
  Cups: {
    frameBg: '#F1EFE0',
    innerBg: '#FAFBF7',
    accent: '#23666E',
    secondary: '#4E311E',
    label: 'Water · Cups',
  },
  Swords: {
    frameBg: '#EFECE3',
    innerBg: '#FBFBF8',
    accent: '#485A72',
    secondary: '#4B2817',
    label: 'Air · Swords',
  },
  Pentacles: {
    frameBg: '#F4ECCF',
    innerBg: '#FCFBF3',
    accent: '#596B29',
    secondary: '#6B2B12',
    label: 'Earth · Pentacles',
  },
};

function renderSuitEmblem(suit: string, cx: number, cy: number, scale: number, accent: string, key: string) {
  if (suit === 'Wands') {
    return (
      <g key={key} transform={`translate(${cx} ${cy}) scale(${scale})`}>
        <line x1="0" y1="-16" x2="0" y2="16" stroke="#6B2B12" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M0 -8 C6 -12, 9 -10, 7 -4 C4 -4, 1 -5, 0 -8 Z" fill={accent} />
        <path d="M0 1 C-6 -3, -9 -1, -7 5 C-4 5, -1 4, 0 1 Z" fill="#C98A1B" />
        <circle cx="0" cy="-17" r="2.2" fill="#D99B26" />
      </g>
    );
  }
  if (suit === 'Cups') {
    return (
      <g key={key} transform={`translate(${cx} ${cy}) scale(${scale})`}>
        <path
          d="M-10 -12 H10 C10 -1, 6 4, 0 5 C-6 4, -10 -1, -10 -12 Z"
          fill="#F5D37A"
          stroke={accent}
          strokeWidth="1.8"
        />
        <line x1="0" y1="5" x2="0" y2="13" stroke={accent} strokeWidth="2.2" />
        <path d="M-7 14 H7" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M-6 -8 H6" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.7" />
      </g>
    );
  }
  if (suit === 'Swords') {
    return (
      <g key={key} transform={`translate(${cx} ${cy}) scale(${scale})`}>
        <path d="M0 -18 L2.6 5 L0 8 L-2.6 5 Z" fill="#DDE4EC" stroke={accent} strokeWidth="1.4" />
        <line x1="0" y1="-15" x2="0" y2="6" stroke={accent} strokeWidth="0.9" />
        <path d="M-8 6 H8" stroke="#9A6820" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="0" y1="6" x2="0" y2="14" stroke="#6B2B12" strokeWidth="2.4" />
        <circle cx="0" cy="15.5" r="2.1" fill="#D99B26" />
      </g>
    );
  }
  // Pentacles
  return (
    <g key={key} transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <circle cx="0" cy="0" r="12" fill="#F8D87C" stroke="#7A4C10" strokeWidth="1.8" />
      <circle cx="0" cy="0" r="9.5" fill="none" stroke={accent} strokeWidth="0.8" />
      <polygon
        points="0,-8.5 2.4,-2.4 8.5,-2.4 3.5,1.5 5.3,7.6 0,3.8 -5.3,7.6 -3.5,1.5 -8.5,-2.4 -2.4,-2.4"
        fill="none"
        stroke="#6B2B12"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * Generates balanced pip coordinates for Minor Arcana ranks 1..10.
 */
function getPipCoords(rank: number): Array<[number, number, number]> {
  switch (rank) {
    case 1:
      return [[100, 148, 2.2]];
    case 2:
      return [[100, 108, 1.35], [100, 188, 1.35]];
    case 3:
      return [[100, 96, 1.15], [70, 178, 1.15], [130, 178, 1.15]];
    case 4:
      return [[68, 108, 1.05], [132, 108, 1.05], [68, 188, 1.05], [132, 188, 1.05]];
    case 5:
      return [[66, 102, 1], [134, 102, 1], [100, 148, 1.08], [66, 194, 1], [134, 194, 1]];
    case 6:
      return [
        [68, 96, 0.94], [132, 96, 0.94],
        [68, 148, 0.94], [132, 148, 0.94],
        [68, 200, 0.94], [132, 200, 0.94],
      ];
    case 7:
      return [
        [100, 86, 0.88],
        [66, 126, 0.88], [134, 126, 0.88],
        [66, 168, 0.88], [134, 168, 0.88],
        [66, 208, 0.88], [134, 208, 0.88],
      ];
    case 8:
      return [
        [66, 86, 0.82], [134, 86, 0.82],
        [66, 128, 0.82], [134, 128, 0.82],
        [66, 170, 0.82], [134, 170, 0.82],
        [66, 212, 0.82], [134, 212, 0.82],
      ];
    case 9:
      return [
        [62, 86, 0.78], [138, 86, 0.78],
        [62, 126, 0.78], [138, 126, 0.78],
        [100, 148, 0.9],
        [62, 170, 0.78], [138, 170, 0.78],
        [62, 210, 0.78], [138, 210, 0.78],
      ];
    case 10:
      return [
        [100, 80, 0.74],
        [62, 108, 0.74], [138, 108, 0.74],
        [62, 142, 0.74], [138, 142, 0.74],
        [100, 152, 0.78],
        [62, 178, 0.74], [138, 178, 0.74],
        [62, 212, 0.74], [138, 212, 0.74],
      ];
    default:
      return [[100, 148, 1.8]];
  }
}

function renderCourtCrown(rank: number, accent: string) {
  // 11 Page (feather/laurel), 12 Knight (winged crest), 13 Queen (floral diadem), 14 King (solar crown)
  if (rank === 11) {
    return (
      <g transform="translate(100 94)">
        <path d="M-24 10 Q0 -16 24 10" fill="none" stroke={accent} strokeWidth="2" />
        <path d="M0 -14 C6 -6, 6 2, 0 8 C-6 2, -6 -6, 0 -14 Z" fill="#F4C753" stroke="#6B2B12" strokeWidth="1.2" />
      </g>
    );
  }
  if (rank === 12) {
    return (
      <g transform="translate(100 94)">
        <path d="M-28 8 L-14 -12 L0 4 L14 -12 L28 8" fill="none" stroke="#6B2B12" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="0" cy="-12" r="4" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.2" />
      </g>
    );
  }
  if (rank === 13) {
    return (
      <g transform="translate(100 94)">
        <path d="M-26 10 L-18 -8 L-6 2 L0 -14 L6 2 L18 -8 L26 10 Z" fill="#F8D26A" stroke="#6B2B12" strokeWidth="1.5" />
        <circle cx="0" cy="-16" r="3" fill={accent} />
      </g>
    );
  }
  return (
    <g transform="translate(100 94)">
      <path d="M-30 12 L-24 -10 L-10 2 L0 -16 L10 2 L24 -10 L30 12 Z" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.7" />
      <rect x="-30" y="12" width="60" height="6" rx="2" fill={accent} />
      <circle cx="-14" cy="15" r="1.6" fill="#FFFDF7" />
      <circle cx="0" cy="15" r="1.6" fill="#FFFDF7" />
      <circle cx="14" cy="15" r="1.6" fill="#FFFDF7" />
    </g>
  );
}

/**
 * Distinct engraved centerpiece artwork for each of the 22 Major Arcana cards.
 */
function renderMajorArcanaMotif(card: TarotCard, accent: string) {
  const num = card.number;
  return (
    <g>
      {/* Subtle celestial halo & horizon */}
      <circle cx="100" cy="146" r="56" fill="#FFF4D4" fillOpacity="0.7" stroke="#D9A84E" strokeWidth="1.1" strokeDasharray="3 3" />
      <circle cx="100" cy="146" r="44" fill="none" stroke={accent} strokeWidth="1.2" strokeOpacity="0.65" />

      {num === 0 && (
        /* The Fool: Sun, ridge, rose */
        <g>
          <circle cx="136" cy="100" r="14" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.4" />
          <path d="M40 206 L95 162 L130 184 L162 206" fill="#EBD2A0" stroke="#6B2B12" strokeWidth="1.5" />
          <circle cx="100" cy="142" r="14" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.5" />
          <path d="M100 128 V156 M86 142 H114" stroke="#B87D14" strokeWidth="1.4" />
        </g>
      )}
      {num === 1 && (
        /* The Magician: Infinity & 4 elemental marks */
        <g>
          <path d="M74 114 C74 102, 92 102, 100 114 C108 126, 126 126, 126 114 C126 102, 108 102, 100 114 C92 126, 74 126, 74 114 Z" fill="none" stroke="#6B2B12" strokeWidth="2.4" />
          <line x1="100" y1="132" x2="100" y2="190" stroke="#B87D14" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="72" cy="166" r="7" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.3" />
          <polygon points="128,158 136,173 120,173" fill="#E6A942" stroke="#6B2B12" strokeWidth="1.3" />
        </g>
      )}
      {num === 2 && (
        /* The High Priestess: Twin pillars & crescent moon */
        <g>
          <rect x="52" y="100" width="16" height="100" rx="2" fill="#6B2B12" />
          <rect x="132" y="100" width="16" height="100" rx="2" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.6" />
          <path d="M108 124 A20 20 0 1 0 108 166 A15 15 0 1 1 108 124 Z" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.4" />
          <circle cx="100" cy="184" r="10" fill="none" stroke="#6B2B12" strokeWidth="1.4" />
        </g>
      )}
      {num === 3 && (
        /* The Empress: Venus crown & botanical wheat/lotus */
        <g>
          <circle cx="100" cy="134" r="20" fill="#FDE4A3" stroke="#6B2B12" strokeWidth="1.8" />
          <line x1="100" y1="154" x2="100" y2="196" stroke="#6B2B12" strokeWidth="2.2" />
          <line x1="84" y1="176" x2="116" y2="176" stroke="#6B2B12" strokeWidth="2.2" />
          <path d="M74 108 Q100 90 126 108" fill="none" stroke="#B87D14" strokeWidth="2" strokeDasharray="4 4" />
        </g>
      )}
      {num === 4 && (
        /* The Emperor: Geometric stone throne & scepter */
        <g>
          <rect x="64" y="114" width="72" height="74" rx="4" fill="#F5DFB0" stroke="#6B2B12" strokeWidth="2" />
          <path d="M78 134 H122 M100 118 V184" stroke="#6B2B12" strokeWidth="1.8" />
          <circle cx="100" cy="134" r="10" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          <path d="M64 114 L78 98 H122 L136 114" fill="none" stroke="#6B2B12" strokeWidth="1.8" />
        </g>
      )}
      {num === 5 && (
        /* The Hierophant: Crossed sacred keys & pillars */
        <g>
          <line x1="72" y1="114" x2="128" y2="180" stroke="#6B2B12" strokeWidth="3" strokeLinecap="round" />
          <line x1="128" y1="114" x2="72" y2="180" stroke="#B87D14" strokeWidth="3" strokeLinecap="round" />
          <circle cx="72" cy="114" r="10" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="2" />
          <circle cx="128" cy="114" r="10" fill="#FFC43D" stroke="#6B2B12" strokeWidth="2" />
          <circle cx="100" cy="147" r="7" fill="#6B2B12" />
        </g>
      )}
      {num === 6 && (
        /* The Lovers: Twin circles joined under golden sun */
        <g>
          <circle cx="100" cy="106" r="14" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          <circle cx="84" cy="158" r="24" fill="#FFFDF7" fillOpacity="0.8" stroke="#6B2B12" strokeWidth="1.8" />
          <circle cx="116" cy="158" r="24" fill="#FBE4AA" fillOpacity="0.65" stroke="#B87D14" strokeWidth="1.8" />
          <circle cx="100" cy="158" r="5" fill="#6B2B12" />
        </g>
      )}
      {num === 7 && (
        /* The Chariot: Starlit wheel & forward chevron */
        <g>
          <polygon points="100,98 140,148 100,198 60,148" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.8" />
          <circle cx="100" cy="148" r="18" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.6" />
          <path d="M100 112 V184 M64 148 H136" stroke="#6B2B12" strokeWidth="1.2" />
        </g>
      )}
      {num === 8 && (
        /* Strength: Golden solar heart + infinity crown */
        <g>
          <path d="M74 106 C74 96, 92 96, 100 106 C108 116, 126 116, 126 106 C126 96, 108 96, 100 106 C92 116, 74 116, 74 106 Z" fill="none" stroke="#B87D14" strokeWidth="2.2" />
          <circle cx="100" cy="156" r="26" fill="#FBD67C" stroke="#6B2B12" strokeWidth="1.8" />
          <polygon points="100,136 107,151 122,151 110,160 114,175 100,166 86,175 90,160 78,151 93,151" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.2" />
        </g>
      )}
      {num === 9 && (
        /* The Hermit: Six-pointed star lantern */
        <g>
          <rect x="78" y="114" width="44" height="66" rx="8" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="2" />
          <polygon points="100,124 116,154 84,154" fill="none" stroke="#B87D14" strokeWidth="1.8" />
          <polygon points="100,164 116,134 84,134" fill="none" stroke="#6B2B12" strokeWidth="1.8" />
          <path d="M88 114 Q100 96 112 114" fill="none" stroke="#6B2B12" strokeWidth="2" />
        </g>
      )}
      {num === 10 && (
        /* Wheel of Fortune: 8-spoked cosmic wheel */
        <g>
          <circle cx="100" cy="148" r="42" fill="#FBE5AE" stroke="#6B2B12" strokeWidth="2.2" />
          <circle cx="100" cy="148" r="26" fill="#FFFDF7" stroke="#B87D14" strokeWidth="1.4" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
            <line
              key={deg}
              x1="100"
              y1="106"
              x2="100"
              y2="190"
              stroke="#6B2B12"
              strokeWidth="1.2"
              transform={`rotate(${deg} 100 148)`}
            />
          ))}
          <circle cx="100" cy="148" r="8" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.6" />
        </g>
      )}
      {num === 11 && (
        /* Justice: Scales & vertical sword */
        <g>
          <line x1="100" y1="98" x2="100" y2="198" stroke="#6B2B12" strokeWidth="2.6" />
          <line x1="60" y1="126" x2="140" y2="126" stroke="#6B2B12" strokeWidth="2.2" />
          <path d="M60 126 L50 158 H70 Z" fill="none" stroke="#B87D14" strokeWidth="1.5" />
          <path d="M140 126 L130 158 H150 Z" fill="none" stroke="#B87D14" strokeWidth="1.5" />
          <path d="M48 158 Q60 168 72 158 Z" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.3" />
          <path d="M128 158 Q140 168 152 158 Z" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.3" />
        </g>
      )}
      {num === 12 && (
        /* The Hanged Man: Inverted luminous triangle & halo */
        <g>
          <line x1="56" y1="106" x2="144" y2="106" stroke="#6B2B12" strokeWidth="3" strokeLinecap="round" />
          <line x1="100" y1="106" x2="100" y2="150" stroke="#6B2B12" strokeWidth="2" />
          <polygon points="78,136 122,136 100,174" fill="#FFFDF7" stroke="#6B2B12" strokeWidth="1.8" />
          <circle cx="100" cy="182" r="14" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
        </g>
      )}
      {num === 13 && (
        /* Death: Five-petaled white rose over rising dawn */
        <g>
          <path d="M52 184 H148" stroke="#6B2B12" strokeWidth="1.8" />
          <path d="M74 184 A26 26 0 0 1 126 184" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          {[0, 72, 144, 216, 288].map(deg => (
            <ellipse
              key={deg}
              cx="100"
              cy="118"
              rx="8"
              ry="15"
              fill="#FFFDF7"
              stroke="#6B2B12"
              strokeWidth="1.3"
              transform={`rotate(${deg} 100 132)`}
            />
          ))}
          <circle cx="100" cy="132" r="7" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.3" />
        </g>
      )}
      {num === 14 && (
        /* Temperance: Two chalices with flowing golden stream */
        <g>
          <path d="M62 114 H82 L77 132 H67 Z" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          <path d="M118 164 H138 L133 182 H123 Z" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          <path d="M78 124 C96 126, 102 154, 122 170" fill="none" stroke="#2D747A" strokeWidth="3" strokeLinecap="round" />
          <path d="M74 128 C92 134, 98 160, 118 174" fill="none" stroke="#D99B26" strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      )}
      {num === 15 && (
        /* The Devil: Pentagram & unclasped open ring */
        <g>
          <circle cx="100" cy="144" r="34" fill="#5A210D" fillOpacity="0.1" stroke="#6B2B12" strokeWidth="1.8" />
          <path d="M76 164 A16 16 0 1 1 92 178" fill="none" stroke="#6B2B12" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M124 164 A16 16 0 1 0 108 178" fill="none" stroke="#B87D14" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="100,118 118,150 82,150" fill="none" stroke="#6B2B12" strokeWidth="1.8" />
        </g>
      )}
      {num === 16 && (
        /* The Tower: Stone spire & golden lightning bolt */
        <g>
          <rect x="82" y="128" width="36" height="68" fill="#E9D09D" stroke="#6B2B12" strokeWidth="1.8" />
          <path d="M78 124 L88 112 L100 120 L112 112 L122 124" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          <polyline points="142,96 112,126 126,130 96,162" fill="none" stroke="#B84A14" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {num === 17 && (
        /* The Star: Luminous 8-pointed star & 7 small stars */
        <g>
          <polygon
            points="100,104 108,136 140,144 108,152 100,184 92,152 60,144 92,136"
            fill="#FFC43D"
            stroke="#6B2B12"
            strokeWidth="1.6"
          />
          {[[66, 108], [134, 108], [58, 174], [142, 174], [82, 188], [118, 188], [100, 92]].map(([sx, sy], idx) => (
            <circle key={idx} cx={sx} cy={sy} r="2.6" fill="#6B2B12" />
          ))}
        </g>
      )}
      {num === 18 && (
        /* The Moon: Crescent moon, twin towers & winding path */
        <g>
          <circle cx="100" cy="118" r="22" fill="#FDE4A3" stroke="#6B2B12" strokeWidth="1.5" />
          <path d="M108 100 A18 18 0 1 0 108 136 A14 14 0 1 1 108 100 Z" fill="#6B2B12" fillOpacity="0.2" />
          <rect x="54" y="146" width="16" height="44" fill="#EBD2A0" stroke="#6B2B12" strokeWidth="1.4" />
          <rect x="130" y="146" width="16" height="44" fill="#EBD2A0" stroke="#6B2B12" strokeWidth="1.4" />
          <path d="M100 198 C86 180, 114 166, 100 148" fill="none" stroke="#6B2B12" strokeWidth="2" />
        </g>
      )}
      {num === 19 && (
        /* The Sun: Radiant 16-ray solar disk */
        <g>
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
            <line
              key={deg}
              x1="100"
              y1="100"
              x2="100"
              y2="114"
              stroke="#B87D14"
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${deg} 100 148)`}
            />
          ))}
          <circle cx="100" cy="148" r="28" fill="#FFC43D" stroke="#6B2B12" strokeWidth="2" />
          <circle cx="100" cy="148" r="14" fill="#FFF6DF" stroke="#6B2B12" strokeWidth="1.2" />
        </g>
      )}
      {num === 20 && (
        /* Judgement: Ascending horn & radiant rays */
        <g>
          <polygon points="100,104 114,166 86,166" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.6" />
          <path d="M60 184 Q100 156 140 184" fill="none" stroke="#6B2B12" strokeWidth="2" />
          <line x1="68" y1="114" x2="88" y2="132" stroke="#B87D14" strokeWidth="1.6" />
          <line x1="132" y1="114" x2="112" y2="132" stroke="#B87D14" strokeWidth="1.6" />
        </g>
      )}
      {num === 21 && (
        /* The World: Oval evergreen & golden laurel wreath */
        <g>
          <ellipse cx="100" cy="148" rx="34" ry="48" fill="#FFFDF7" stroke="#596B29" strokeWidth="4" strokeDasharray="7 3" />
          <ellipse cx="100" cy="148" rx="26" ry="38" fill="none" stroke="#D99B26" strokeWidth="1.4" />
          <circle cx="100" cy="148" r="10" fill="#FFC43D" stroke="#6B2B12" strokeWidth="1.5" />
          {[[60, 106], [140, 106], [60, 190], [140, 190]].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="4.5" fill="#6B2B12" />
          ))}
        </g>
      )}
    </g>
  );
}

/**
 * Engraved Vertical Tarot Card Face (works cleanly at thumbnail, reading, and detail sizes).
 */
export const TarotCardFace: React.FC<{
  card: TarotCard;
  orientation?: TarotOrientation;
  compact?: boolean;
  className?: string;
}> = ({ card, orientation = 'upright', compact = false, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [card.slug]);
  const theme = card.suit ? SUIT_THEMES[card.suit] : SUIT_THEMES.Major;
  const isReversed = orientation === 'reversed';
  const isCourt = card.arcana === 'Minor Arcana' && card.number >= 11;
  const generatedImageUrl = getTarotCardImageUrl(card.slug);

  if (generatedImageUrl && !imgFailed) {
    return (
      <div
        className={`relative rounded-xl overflow-hidden border border-[#C99B3B] bg-[#F6E9C9] select-none shadow-sm ${className}`}
        style={{ aspectRatio: '2 / 3' }}
      >
        <img
          src={generatedImageUrl}
          alt={`${card.name} Tarot card (${isReversed ? 'Reversed' : 'Upright'})`}
          referrerPolicy="no-referrer"
          loading={compact ? 'lazy' : 'eager'}
          decoding="async"
          onError={() => setImgFailed(true)}
          className={`w-full h-full object-cover block transition-transform duration-300 ${
            isReversed ? 'rotate-180' : ''
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-xl overflow-hidden border border-[#C99B3B] bg-[#FFFDF7] select-none shadow-sm ${className}`}
      style={{ aspectRatio: '2 / 3' }}
    >
      <svg
        viewBox="0 0 200 300"
        className="w-full h-full block"
        role="img"
        aria-label={`${card.name} Tarot card (${orientation === 'reversed' ? 'Reversed' : 'Upright'})`}
      >
        {/* Parchment Frame */}
        <rect x="0" y="0" width="200" height="300" fill={theme.frameBg} />
        <rect x="8" y="8" width="184" height="284" rx="7" fill={theme.innerBg} stroke="#C99B3B" strokeWidth="1.4" />
        <rect x="13" y="13" width="174" height="274" rx="5" fill="none" stroke={theme.secondary} strokeWidth="0.7" strokeOpacity="0.4" />

        {/* Corner filigree dots */}
        {[[20, 20], [180, 20], [20, 280], [180, 280]].map(([x, y], idx) => (
          <circle key={idx} cx={x} cy={y} r="2.2" fill="#C99B3B" />
        ))}

        {/* Top numeral / court ribbon (remains legible upright) */}
        <text
          x="100"
          y="36"
          textAnchor="middle"
          fill={theme.secondary}
          fontSize="13"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          letterSpacing="1.6"
        >
          {card.romanNumeral.toUpperCase()}
        </text>
        <line x1="68" y1="44" x2="132" y2="44" stroke="#D9B15F" strokeWidth="0.9" />

        {/* Central Symbolic Illustration (rotates 180deg cleanly around center when Reversed) */}
        <g transform={isReversed ? 'rotate(180 100 148)' : undefined}>
          {card.arcana === 'Major Arcana' ? (
            renderMajorArcanaMotif(card, theme.accent)
          ) : isCourt && card.suit ? (
            <g>
              <circle cx="100" cy="154" r="46" fill="#FFF4D8" stroke="#D9A84E" strokeWidth="1.2" strokeDasharray="3 3" />
              {renderCourtCrown(card.number, theme.accent)}
              {renderSuitEmblem(card.suit, 100, 158, 2.0, theme.accent, 'court-emblem')}
            </g>
          ) : card.suit ? (
            <g>
              {getPipCoords(card.number).map(([px, py, sc], i) =>
                renderSuitEmblem(card.suit!, px, py, sc, theme.accent, `pip-${i}`)
              )}
            </g>
          ) : null}
        </g>

        {/* Subtle elemental & orientation footer cue (remains crisp and unclipped) */}
        <line x1="56" y1="242" x2="144" y2="242" stroke="#D9B15F" strokeWidth="0.8" />
        <text
          x="100"
          y="256"
          textAnchor="middle"
          fill={theme.accent}
          fontSize="8.2"
          fontFamily="system-ui, sans-serif"
          fontWeight="600"
          letterSpacing="1.1"
        >
          {card.element.toUpperCase()} · {card.suit ? card.suit.toUpperCase() : 'MAJOR'}
          {isReversed ? ' · REVERSED' : ''}
        </text>

        {/* Bottom readable card title bar (stays upright for legibility) */}
        <rect x="14" y="264" width="172" height="23" rx="3" fill={theme.secondary} />
        <text
          x="100"
          y="279"
          textAnchor="middle"
          fill="#FFF6DF"
          fontSize={compact ? '10' : '10.8'}
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          letterSpacing="0.5"
        >
          {card.name}
        </text>
      </svg>
    </div>
  );
};

/**
 * Heirloom Tarot Card Back using generated artwork + resilient SVG fallback underneath.
 */
export const TarotCardBack: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`relative rounded-xl overflow-hidden border border-[#D4A23C] bg-[#4C1C0B] select-none shadow-sm ${className}`}
      style={{ aspectRatio: '2 / 3' }}
    >
      {/* Inline SVG heirloom card-back fallback (instant render, zero blank flash) */}
      <svg
        viewBox="0 0 200 300"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="200" height="300" fill="#4E1D0C" />
        <rect x="9" y="9" width="182" height="282" rx="6" fill="none" stroke="#E5B74F" strokeWidth="1.6" />
        <rect x="15" y="15" width="170" height="270" rx="4" fill="none" stroke="#E5B74F" strokeWidth="0.7" strokeOpacity="0.65" />
        <circle cx="100" cy="150" r="54" fill="none" stroke="#FFC43D" strokeWidth="1.2" strokeDasharray="3 3" />
        <circle cx="100" cy="150" r="36" fill="none" stroke="#FFC43D" strokeWidth="1.4" />
        <polygon
          points="100,104 109,141 146,150 109,159 100,196 91,159 54,150 91,141"
          fill="#FFC43D"
          fillOpacity="0.88"
        />
        <path d="M92 54 A16 16 0 1 0 108 54 A12 12 0 1 1 92 54 Z" fill="#FFC43D" />
        <path d="M92 246 A16 16 0 1 1 108 246 A12 12 0 1 0 92 246 Z" fill="#FFC43D" />
      </svg>

      {!imgFailed && (
        <img
          src={TAROT_ARTWORK_PATHS.cardBack}
          alt="ASTRO MILAAN ornate gold and maroon Tarot card back"
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={e => {
            if (e.currentTarget.naturalWidth > 0) setImgLoaded(true);
          }}
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};

/**
 * Interactive 3D Flippable Tarot Card (smooth compositor-only rotateY transform).
 */
export const FlippableTarotCard: React.FC<{
  card: TarotCard | null;
  orientation?: TarotOrientation;
  revealed: boolean;
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
  sizeClass?: string;
}> = ({
  card,
  orientation = 'upright',
  revealed,
  onClick,
  disabled = false,
  label,
  sizeClass = 'w-40 sm:w-48',
}) => {
  const interactive = Boolean(onClick) && !disabled;

  return (
    <div className="flex flex-col items-center gap-2.5">
      {label && (
        <p className="text-xs font-semibold tracking-wide text-[#8B5A19] text-center">
          {label}
        </p>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || !onClick}
        aria-label={
          revealed && card
            ? `${card.name} (${orientation === 'reversed' ? 'Reversed' : 'Upright'})`
            : label
            ? `Reveal ${label} Tarot card`
            : 'Draw and reveal Tarot card'
        }
        className={`group relative ${sizeClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC43D] rounded-xl ${
          interactive ? 'cursor-pointer' : 'cursor-default'
        }`}
        style={{ perspective: '1200px', aspectRatio: '2 / 3' }}
      >
        <div
          className={`relative w-full h-full transition-transform duration-700 motion-reduce:duration-150 ${
            interactive && !revealed ? 'group-hover:-translate-y-1.5' : ''
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Back Face */}
          <div
            className="absolute inset-0 w-full h-full rounded-xl"
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
          >
            <TarotCardBack className="w-full h-full" />
          </div>

          {/* Front Face */}
          <div
            className="absolute inset-0 w-full h-full rounded-xl"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            {card ? (
              <TarotCardFace card={card} orientation={orientation} className="w-full h-full" />
            ) : (
              <TarotCardBack className="w-full h-full" />
            )}
          </div>
        </div>
      </button>
    </div>
  );
};
