import React from 'react';
import { AshtakvargaChartDataset } from '../../utils/kundli/chartHelpers';

interface AshtakvargaChartSvgProps {
  dataset: AshtakvargaChartDataset;
  style: 'north' | 'south';
  compact?: boolean;
}

const SIGN_SHORT = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

const SOUTH_CELLS: Array<{ signIdx: number; col: number; row: number }> = [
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

const NORTH_CENTERS: Array<{ house: number; x: number; y: number; signX: number; signY: number }> = [
  { house: 1, x: 150, y: 80, signX: 150, signY: 50 },
  { house: 2, x: 75, y: 40, signX: 75, signY: 20 },
  { house: 3, x: 35, y: 79, signX: 20, signY: 62 },
  { house: 4, x: 78, y: 154, signX: 46, signY: 154 },
  { house: 5, x: 35, y: 229, signX: 20, signY: 212 },
  { house: 6, x: 75, y: 274, signX: 75, signY: 254 },
  { house: 7, x: 150, y: 230, signX: 150, signY: 202 },
  { house: 8, x: 225, y: 274, signX: 225, signY: 254 },
  { house: 9, x: 265, y: 229, signX: 280, signY: 212 },
  { house: 10, x: 222, y: 154, signX: 254, signY: 154 },
  { house: 11, x: 265, y: 79, signX: 280, signY: 62 },
  { house: 12, x: 225, y: 40, signX: 225, signY: 20 },
];

function binduTextColor(value: number, strongThreshold: number, averageThreshold: number): string {
  if (value >= strongThreshold) return '#166534'; // strong green
  if (value >= averageThreshold) return '#6B2B12'; // neutral deep brown
  return '#B45309'; // moderate amber
}

function binduBadgeFill(value: number, strongThreshold: number, averageThreshold: number): string {
  if (value >= strongThreshold) return '#DCFCE7';
  if (value >= averageThreshold) return '#FFF6DF';
  return '#FEF3C7';
}

export const AshtakvargaChartSvg: React.FC<AshtakvargaChartSvgProps> = ({
  dataset,
  style,
  compact = false,
}) => {
  const maxWidthClass = compact ? 'max-w-[235px]' : 'max-w-[300px]';

  // If Lagna is unavailable (birth time unknown), South Indian fixed-sign mode
  // is always accurate because it requires no Ascendant.
  const effectiveStyle: 'north' | 'south' =
    dataset.includesLagna && dataset.ascendantSignIndex !== null ? style : 'south';

  if (effectiveStyle === 'south') {
    const cellSize = 75;
    return (
      <div className={`w-full ${maxWidthClass} mx-auto`}>
        <svg
          viewBox="0 0 300 300"
          className="w-full h-auto drop-shadow-xs select-none"
          role="img"
          aria-label={`${dataset.title} South Indian Ashtakvarga Chart`}
        >
          <rect x="2" y="2" width="296" height="296" fill="#FFFDF7" stroke="#D98A12" strokeWidth="2.5" rx="4" />

          {SOUTH_CELLS.map(({ signIdx, col, row }) => {
            const x = col * cellSize;
            const y = row * cellSize;
            const val = dataset.signBindus[signIdx] ?? 0;
            const isAsc = dataset.ascendantSignIndex === signIdx;
            const fill = binduBadgeFill(val, dataset.strongThreshold, dataset.averageThreshold);
            const textColor = binduTextColor(val, dataset.strongThreshold, dataset.averageThreshold);

            return (
              <g key={signIdx}>
                <rect
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  fill={isAsc ? '#FCEEC5' : fill}
                  stroke="#E9C77C"
                  strokeWidth="1.5"
                />
                {isAsc && (
                  <line x1={x} y1={y + 15} x2={x + 15} y2={y} stroke="#85420E" strokeWidth="1.8" />
                )}
                <text
                  x={x + 6}
                  y={y + 14}
                  fontSize="9.5"
                  fill="#85420E"
                  fontWeight="700"
                >
                  {SIGN_SHORT[signIdx]}
                </text>
                {isAsc && (
                  <text
                    x={x + cellSize - 6}
                    y={y + 14}
                    textAnchor="end"
                    fontSize="8.5"
                    fill="#6B2B12"
                    fontWeight="700"
                  >
                    Lg
                  </text>
                )}
                <text
                  x={x + cellSize / 2}
                  y={y + cellSize / 2 + 9}
                  textAnchor="middle"
                  fontSize={compact ? '20' : '22'}
                  fill={textColor}
                  fontWeight="800"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Center summary block */}
          <rect x="75" y="75" width="150" height="150" fill="#FFFDF7" stroke="#D98A12" strokeWidth="1.8" />
          <text x="150" y="132" textAnchor="middle" fontSize="13" fill="#6B2B12" fontWeight="800">
            {dataset.id === 'SAV' ? 'SAV' : dataset.id.replace('BAV-', '')}
          </text>
          <text x="150" y="152" textAnchor="middle" fontSize="10" fill="#85420E" fontWeight="600">
            {dataset.id === 'SAV' ? 'Sarvashtakavarga' : 'Bhinna Ashtakvarga'}
          </text>
          <text x="150" y="175" textAnchor="middle" fontSize="11.5" fill="#6B2B12" fontWeight="800">
            Total: {dataset.total}
          </text>
          {!dataset.includesLagna && (
            <text x="150" y="193" textAnchor="middle" fontSize="8" fill="#B45309" fontWeight="600">
              Sign-based (No Lagna)
            </text>
          )}
        </svg>
      </div>
    );
  }

  // North Indian diamond layout (Ascendant known)
  const ascIdx = dataset.ascendantSignIndex ?? 0;

  return (
    <div className={`w-full ${maxWidthClass} mx-auto`}>
      <svg
        viewBox="0 0 300 300"
        className="w-full h-auto drop-shadow-xs select-none"
        role="img"
        aria-label={`${dataset.title} North Indian Ashtakvarga Chart`}
      >
        <rect x="2" y="2" width="296" height="296" fill="#FFFDF7" stroke="#D98A12" strokeWidth="2.5" rx="4" />
        {/* Diagonals */}
        <line x1="2" y1="2" x2="298" y2="298" stroke="#D98A12" strokeWidth="1.5" />
        <line x1="298" y1="2" x2="2" y2="298" stroke="#D98A12" strokeWidth="1.5" />
        {/* Inner Diamond */}
        <polygon points="150,2 298,150 150,298 2,150" fill="none" stroke="#D98A12" strokeWidth="1.8" />

        {NORTH_CENTERS.map(c => {
          const signNum = ((ascIdx + c.house - 1) % 12) + 1;
          const val = dataset.houseBindus[c.house] ?? 0;
          const color = binduTextColor(val, dataset.strongThreshold, dataset.averageThreshold);
          return (
            <g key={c.house}>
              <text
                x={c.signX}
                y={c.signY}
                textAnchor="middle"
                fontSize="9.5"
                fill="#85420E"
                fontWeight="700"
              >
                {signNum}
              </text>
              <text
                x={c.x}
                y={c.y}
                textAnchor="middle"
                fontSize={compact ? '15.5' : '17.5'}
                fill={color}
                fontWeight="800"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Subtle center total badge */}
        <rect x="122" y="138" width="56" height="24" rx="5" fill="#FFF6DF" stroke="#D98A12" strokeWidth="1.2" />
        <text x="150" y="154" textAnchor="middle" fontSize="10" fill="#6B2B12" fontWeight="800">
          Σ {dataset.total}
        </text>
      </svg>
    </div>
  );
};
