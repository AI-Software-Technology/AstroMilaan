import React from 'react';
import { DivisionalChartEntry } from '../../utils/kundliEngine';

interface KundliChartSvgProps {
  chart: DivisionalChartEntry & {
    houseSignNumbers?: Record<number, number>;
    centerLabel?: string;
  };
  style: 'north' | 'south';
  compact?: boolean;
}

const PLANET_ABBR: Record<string, string> = {
  Asc: 'Asc',
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

const SIGN_ABBR = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

function formatPlanetTokens(planets: string[]): string[] {
  return planets.map(p => {
    if (PLANET_ABBR[p]) return PLANET_ABBR[p];
    // Preserve already-abbreviated tokens with annotations like "Ma(R)" or "Su[B4]"
    if (/^[A-Z][a-z]{1,2}(\(R\)|\[B\d{1,2}\])*$/.test(p)) return p;
    return p.slice(0, 2);
  });
}

function chunkTokens(tokens: string[], perLine: number): string[] {
  const lines: string[] = [];
  for (let i = 0; i < tokens.length; i += perLine) {
    lines.push(tokens.slice(i, i + perLine).join(' '));
  }
  return lines.slice(0, 3);
}

/**
 * Renders authentic North Indian Diamond SVG (houses fixed, signs rotate)
 * or South Indian 4x4 Fixed-Sign Grid SVG (signs fixed Aries..Pisces, houses rotate).
 * Honestly falls back to South Indian sign-based grid if birth time is unknown (no Ascendant).
 */
export const KundliChartSvg: React.FC<KundliChartSvgProps> = ({ chart, style, compact = false }) => {
  const hasAscendant = chart.ascendantSignIndex !== null;
  const effectiveStyle: 'north' | 'south' = hasAscendant ? style : 'south';

  if (effectiveStyle === 'north' && hasAscendant) {
    // Standard North Indian 12-house centroid coordinates in 240x240 SVG coordinate space
    const houseMeta: Array<{
      house: number;
      signX: number;
      signY: number;
      textX: number;
      textY: number;
      isDiamond: boolean;
    }> = [
      { house: 1, signX: 120, signY: 98, textX: 120, textY: 54, isDiamond: true },
      { house: 2, signX: 60, signY: 44, textX: 60, textY: 20, isDiamond: false },
      { house: 3, signX: 40, signY: 60, textX: 20, textY: 60, isDiamond: false },
      { house: 4, signX: 98, signY: 120, textX: 54, textY: 120, isDiamond: true },
      { house: 5, signX: 40, signY: 180, textX: 20, textY: 180, isDiamond: false },
      { house: 6, signX: 60, signY: 196, textX: 60, textY: 220, isDiamond: false },
      { house: 7, signX: 120, signY: 146, textX: 120, textY: 186, isDiamond: true },
      { house: 8, signX: 180, signY: 196, textX: 180, textY: 220, isDiamond: false },
      { house: 9, signX: 200, signY: 180, textX: 220, textY: 180, isDiamond: false },
      { house: 10, signX: 142, signY: 120, textX: 186, textY: 120, isDiamond: true },
      { house: 11, signX: 200, signY: 60, textX: 220, textY: 60, isDiamond: false },
      { house: 12, signX: 180, signY: 44, textX: 180, textY: 20, isDiamond: false },
    ];

    return (
      <svg
        viewBox="0 0 240 240"
        className={`w-full h-auto ${compact ? 'max-w-[230px]' : 'max-w-[300px]'} mx-auto select-none`}
        role="img"
        aria-label={`${chart.code} ${chart.name} in North Indian format`}
      >
        <rect x="2" y="2" width="236" height="236" rx="6" fill="#FFFDF7" stroke="#D98A12" strokeWidth="2" />
        {/* Diagonals */}
        <line x1="2" y1="2" x2="238" y2="238" stroke="#D98A12" strokeWidth="1.2" />
        <line x1="238" y1="2" x2="2" y2="238" stroke="#D98A12" strokeWidth="1.2" />
        {/* Inner diamond */}
        <polygon points="120,2 238,120 120,238 2,120" fill="none" stroke="#D98A12" strokeWidth="1.4" />

        {houseMeta.map(hm => {
          const signNum =
            chart.houseSignNumbers?.[hm.house] ??
            ((chart.ascendantSignIndex! + hm.house - 1) % 12) + 1;
          const tokens = formatPlanetTokens(chart.houseMap[hm.house] || []);
          const hasLongTokens = tokens.some(t => t.length > 3);
          const perLine = hm.isDiamond ? (hasLongTokens ? 2 : 3) : (hasLongTokens ? 1 : 2);
          const lines = chunkTokens(tokens, perLine);
          const fontSize = hasLongTokens ? 7.8 : lines.length >= 3 ? 8.2 : 9.2;
          const lineSpacing = fontSize + 1.8;
          const startY = hm.textY - ((lines.length - 1) * lineSpacing) / 2;

          return (
            <g key={hm.house}>
              <text
                x={hm.signX}
                y={hm.signY}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="8.8"
                fontWeight="700"
                fill="#A3620C"
              >
                {signNum}
              </text>
              {lines.map((line, lIdx) => (
                <text
                  key={lIdx}
                  x={hm.textX}
                  y={startY + lIdx * lineSpacing}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={fontSize}
                  fontWeight="700"
                  fill={hm.house === 1 ? '#B91C1C' : '#6B2B12'}
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    );
  }

  // SOUTH INDIAN FIXED-SIGN GRID (Aries = top row col 2, clockwise around 12 outer cells)
  const southCells: Array<{ signIdx: number; col: number; row: number }> = [
    { signIdx: 11, col: 0, row: 0 }, // Pisces
    { signIdx: 0, col: 1, row: 0 },  // Aries
    { signIdx: 1, col: 2, row: 0 },  // Taurus
    { signIdx: 2, col: 3, row: 0 },  // Gemini
    { signIdx: 10, col: 0, row: 1 }, // Aquarius
    { signIdx: 3, col: 3, row: 1 },  // Cancer
    { signIdx: 9, col: 0, row: 2 },  // Capricorn
    { signIdx: 4, col: 3, row: 2 },  // Leo
    { signIdx: 8, col: 0, row: 3 },  // Sagittarius
    { signIdx: 7, col: 1, row: 3 },  // Scorpio
    { signIdx: 6, col: 2, row: 3 },  // Libra
    { signIdx: 5, col: 3, row: 3 },  // Virgo
  ];

  const cellSize = 60;
  const centerPrimary = chart.centerLabel || chart.code;
  const ascPrefix = chart.code === 'MOON' ? 'Mo: ' : 'Asc: ';

  return (
    <div className="space-y-1.5">
      <svg
        viewBox="0 0 240 240"
        className={`w-full h-auto ${compact ? 'max-w-[230px]' : 'max-w-[300px]'} mx-auto select-none`}
        role="img"
        aria-label={`${chart.code} ${chart.name} in South Indian sign-based format`}
      >
        <rect x="2" y="2" width="236" height="236" rx="6" fill="#FFFDF7" stroke="#D98A12" strokeWidth="2" />
        {/* Center Info Box */}
        <rect x="60" y="60" width="120" height="120" fill="#FFF6DF" stroke="#D98A12" strokeWidth="1.2" />
        <text x="120" y="106" textAnchor="middle" fontSize="13" fontWeight="700" fill="#6B2B12">
          {centerPrimary}
        </text>
        <text x="120" y="124" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#85420E">
          {chart.ascendantSign ? `${ascPrefix}${chart.ascendantSign}` : 'Sign-Only (No Asc)'}
        </text>
        <text x="120" y="140" textAnchor="middle" fontSize="7.5" fill="#6B5748">
          South Indian Grid
        </text>

        {southCells.map(cell => {
          const x = cell.col * cellSize;
          const y = cell.row * cellSize;
          const isAscSign = chart.ascendantSignIndex === cell.signIdx;
          const tokens = formatPlanetTokens(chart.signMap[cell.signIdx] || []);
          const hasLongTokens = tokens.some(t => t.length > 3);
          const perLine = hasLongTokens ? 2 : 3;
          const lines = chunkTokens(tokens, perLine);
          const fontSize = hasLongTokens ? 7.5 : 8.8;

          return (
            <g key={cell.signIdx}>
              <rect
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                fill={isAscSign ? '#FEF3C7' : 'transparent'}
                stroke="#D98A12"
                strokeWidth="1"
              />
              {isAscSign && (
                <>
                  <line
                    x1={x + cellSize - 14}
                    y1={y}
                    x2={x + cellSize}
                    y2={y + 14}
                    stroke="#B91C1C"
                    strokeWidth="1.4"
                  />
                  <line
                    x1={x + cellSize - 9}
                    y1={y}
                    x2={x + cellSize}
                    y2={y + 9}
                    stroke="#B91C1C"
                    strokeWidth="1.2"
                  />
                </>
              )}
              <text x={x + 4} y={y + 11} fontSize="7.5" fontWeight="700" fill="#A3620C">
                {SIGN_ABBR[cell.signIdx]}
              </text>
              {lines.map((line, lIdx) => (
                <text
                  key={lIdx}
                  x={x + 30}
                  y={y + 27 + lIdx * 11.5}
                  textAnchor="middle"
                  fontSize={fontSize}
                  fontWeight="700"
                  fill="#6B2B12"
                >
                  {line}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
      {!hasAscendant && style === 'north' && (
        <p className="text-[11px] text-amber-800 text-center">
          Showing fixed-sign South Indian layout because Ascendant/houses require an exact birth time.
        </p>
      )}
    </div>
  );
};
