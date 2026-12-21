/**
 * ASTRO MILAAN — Dedicated Kundli Matching (Ashtakoota Guna Milan) PDF Generator
 *
 * Reuses the embedded Unicode TrueType font registry (NotoSans + NotoSansDevanagari)
 * from `kundliPdfGenerator.ts` without modifying Free Kundli PDF behavior.
 *
 * Self-contained layout guarantees:
 *  - Exact per-font mixed-script (Latin + Devanagari) word wrapping and pixel-accurate
 *    left/center/right alignment (eliminates PDFKit `continued: true` overlap bugs)
 *  - Missing-glyph sanitization (no tofu boxes for unsupported arrows/symbols)
 *  - True `fillAndStroke` borders on every card, banner, table, and vector D1/D9 chart
 *  - Crisp North Indian diamond & South Indian 4x4 fixed-sign vector charts rendered
 *    directly from canonical `DivisionalChartEntry` data (with non-overlapping Asc mark)
 *  - Independent D1 Lagna vs D9 Navamsa unavailable states & strict unknown-time safeguards
 *  - Orphan-heading prevention, consistent margins, running headers (pages 2+), and footers
 */

import PDFDocument from 'pdfkit';
import { KundliMatchingReport, PartnerSummary } from '../../src/utils/kundli/matchingEngine';
import { DivisionalChartEntry } from '../../src/utils/kundli/types';
import {
  getMatchingUiCopy,
  localizeDoshaStatus,
  localizeGender,
  localizeKootaLevel,
  localizeScoreBandLabel,
} from '../../src/utils/kundli/matchingLocalization';
import { BRAND, FontRegistry, registerPdfFonts } from './kundliPdfGenerator';

export interface KundliMatchingPdfOptions {
  chartStyle?: 'north' | 'south';
  generatedAt?: Date;
}

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const HEADER_H = 40;
const FOOTER_H = 32;
const CONTENT_TOP = 50;
const CONTENT_BOTTOM = PAGE_H - FOOTER_H - 12;

interface TableColumn {
  label: string;
  width: number;
  align?: 'left' | 'center' | 'right';
}

interface ScriptSegment {
  text: string;
  devanagari: boolean;
}

interface MeasuredRun {
  text: string;
  font: string;
  width: number;
  devanagari: boolean;
}

interface WrappedLine {
  runs: MeasuredRun[];
  width: number;
  hasDevanagari: boolean;
}

interface SafeTextOptions {
  size?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  width: number;
  align?: 'left' | 'center' | 'right';
  lineGap?: number;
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

/**
 * Normalizes rare Unicode glyphs missing from bundled NotoSans/NotoSansDevanagari
 * so PDFKit never prints empty tofu rectangles.
 */
function sanitizePdfText(raw: string): string {
  return String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/↔/g, '<->')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/≈/g, '~')
    .replace(/\u200B/g, '');
}

function splitScriptSegments(text: string): ScriptSegment[] {
  const segments: ScriptSegment[] = [];
  let current = '';
  let currentIsDeva: boolean | null = null;

  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    const isDevaChar = code >= 0x0900 && code <= 0x097f;
    const isWhitespace = ch === ' ' || ch === '\t';

    if (isWhitespace && currentIsDeva !== null) {
      current += ch;
      continue;
    }

    if (currentIsDeva === null) {
      currentIsDeva = isDevaChar;
      current = ch;
    } else if (isDevaChar === currentIsDeva) {
      current += ch;
    } else {
      segments.push({ text: current, devanagari: currentIsDeva });
      currentIsDeva = isDevaChar;
      current = ch;
    }
  }

  if (current) {
    segments.push({ text: current, devanagari: currentIsDeva ?? false });
  }
  return segments;
}

function pickFontForRun(
  fonts: FontRegistry,
  devanagari: boolean,
  bold?: boolean,
  italic?: boolean
): string {
  if (devanagari) {
    return bold ? fonts.devaBold : fonts.devaRegular;
  }
  if (bold) return fonts.bold;
  if (italic) return fonts.italic;
  return fonts.regular;
}

function measureRunWidth(
  doc: PDFKit.PDFDocument,
  font: string,
  size: number,
  text: string
): number {
  if (!text) return 0;
  return doc.font(font).fontSize(size).widthOfString(text);
}

/**
 * Splits a single paragraph (no embedded newlines) into wrapped mixed-script lines
 * using exact per-font width measurement. Keeps punctuation attached to words where
 * possible and breaks overlong words safely so nothing overflows its bounding box.
 */
function layoutMixedLines(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  rawText: string,
  maxWidth: number,
  opts: { size: number; bold?: boolean; italic?: boolean }
): WrappedLine[] {
  const safeMaxW = Math.max(12, maxWidth);
  const text = sanitizePdfText(rawText);
  const paragraphs = text.split('\n');
  const allLines: WrappedLine[] = [];

  for (const para of paragraphs) {
    if (!para) {
      allLines.push({ runs: [], width: 0, hasDevanagari: false });
      continue;
    }

    // Tokenize into alternating whitespace and non-whitespace words
    const rawTokens = para.match(/\S+|\s+/g) ?? [];
    let currentRuns: MeasuredRun[] = [];
    let currentWidth = 0;
    let currentHasDeva = false;

    const pushLine = () => {
      // Trim trailing whitespace runs on wrapped lines
      while (currentRuns.length > 0 && /^\s+$/.test(currentRuns[currentRuns.length - 1].text)) {
        const removed = currentRuns.pop()!;
        currentWidth = Math.max(0, currentWidth - removed.width);
      }
      // Merge adjacent runs with the same font for cleaner PDF output & accurate Devanagari shaping
      const merged: MeasuredRun[] = [];
      for (const r of currentRuns) {
        const prev = merged[merged.length - 1];
        if (prev && prev.font === r.font) {
          prev.text += r.text;
          prev.width = measureRunWidth(doc, prev.font, opts.size, prev.text);
        } else {
          merged.push({ ...r });
        }
      }
      const exactW = merged.reduce((sum, r) => sum + r.width, 0);
      allLines.push({
        runs: merged,
        width: exactW,
        hasDevanagari: currentHasDeva,
      });
      currentRuns = [];
      currentWidth = 0;
      currentHasDeva = false;
    };

    const buildWordRuns = (word: string): { runs: MeasuredRun[]; width: number; hasDeva: boolean } => {
      const segs = splitScriptSegments(word);
      const runs: MeasuredRun[] = [];
      let totalW = 0;
      let hasDeva = false;
      for (const seg of segs) {
        const font = pickFontForRun(fonts, seg.devanagari, opts.bold, opts.italic);
        const w = measureRunWidth(doc, font, opts.size, seg.text);
        runs.push({ text: seg.text, font, width: w, devanagari: seg.devanagari });
        totalW += w;
        if (seg.devanagari) hasDeva = true;
      }
      return { runs, width: totalW, hasDeva };
    };

    for (const token of rawTokens) {
      const isSpace = /^\s+$/.test(token);
      if (isSpace) {
        if (currentRuns.length === 0) continue; // skip leading space at line start
        const spaceFont = pickFontForRun(fonts, false, opts.bold, opts.italic);
        const spaceW = measureRunWidth(doc, spaceFont, opts.size, ' ');
        currentRuns.push({ text: ' ', font: spaceFont, width: spaceW, devanagari: false });
        currentWidth += spaceW;
        continue;
      }

      const wordData = buildWordRuns(token);

      if (currentRuns.length > 0 && currentWidth + wordData.width > safeMaxW + 0.5) {
        pushLine();
      }

      if (wordData.width <= safeMaxW + 0.5) {
        currentRuns.push(...wordData.runs);
        currentWidth += wordData.width;
        if (wordData.hasDeva) currentHasDeva = true;
      } else {
        // Hard-wrap an exceptionally long unspaced token safely by grapheme/character chunks
        let chunk = '';
        for (const ch of token) {
          const candidate = chunk + ch;
          const candData = buildWordRuns(candidate);
          if (chunk && currentWidth + candData.width > safeMaxW + 0.5) {
            const committed = buildWordRuns(chunk);
            currentRuns.push(...committed.runs);
            currentWidth += committed.width;
            if (committed.hasDeva) currentHasDeva = true;
            pushLine();
            chunk = ch;
          } else {
            chunk = candidate;
          }
        }
        if (chunk) {
          const committed = buildWordRuns(chunk);
          currentRuns.push(...committed.runs);
          currentWidth += committed.width;
          if (committed.hasDeva) currentHasDeva = true;
        }
      }
    }

    if (currentRuns.length > 0 || allLines.length === 0) {
      pushLine();
    }
  }

  return allLines;
}

function getLineHeight(size: number, hasDevanagari: boolean): number {
  return size * (hasDevanagari ? 1.34 : 1.24);
}

function measureSafeMixedTextHeight(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  text: string,
  width: number,
  opts: { size?: number; bold?: boolean; italic?: boolean; lineGap?: number } = {}
): number {
  const size = opts.size ?? 8.2;
  const lineGap = opts.lineGap ?? 1.6;
  const lines = layoutMixedLines(doc, fonts, text, width, {
    size,
    bold: opts.bold,
    italic: opts.italic,
  });
  if (lines.length === 0) return getLineHeight(size, false);
  let totalH = 0;
  for (let i = 0; i < lines.length; i++) {
    totalH += getLineHeight(size, lines[i].hasDevanagari);
    if (i < lines.length - 1) totalH += lineGap;
  }
  return totalH;
}

function drawSafeMixedText(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  text: string,
  x: number,
  y: number,
  opts: SafeTextOptions
): number {
  const size = opts.size ?? 8.2;
  const lineGap = opts.lineGap ?? 1.6;
  const align = opts.align ?? 'left';
  const color = opts.color ?? BRAND.text;

  const lines = layoutMixedLines(doc, fonts, text, opts.width, {
    size,
    bold: opts.bold,
    italic: opts.italic,
  });

  doc.save();
  doc.fillColor(color);
  let cursorY = y;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineH = getLineHeight(size, line.hasDevanagari);

    let cursorX = x;
    if (align === 'center') {
      cursorX = x + Math.max(0, (opts.width - line.width) / 2);
    } else if (align === 'right') {
      cursorX = x + Math.max(0, opts.width - line.width);
    }

    for (const run of line.runs) {
      // Exact typographic baseline alignment between NotoSans (ascender=1069)
      // and NotoSansDevanagari (ascender=896): (-0.08 + 1.069) === (+0.093 + 0.896) === 0.989
      const baselineOffset = line.hasDevanagari
        ? run.devanagari
          ? size * 0.093
          : -size * 0.08
        : 0;
      doc
        .font(run.font)
        .fontSize(size)
        .fillColor(color)
        .text(run.text, cursorX, cursorY + baselineOffset, {
          lineBreak: false,
          continued: false,
        });
      cursorX += run.width;
    }

    cursorY += lineH + (i < lines.length - 1 ? lineGap : 0);
  }

  doc.restore();
  return cursorY - y;
}

function formatPlanetTokens(planets: string[]): string[] {
  return planets.map(p => {
    if (PLANET_ABBR[p]) return PLANET_ABBR[p];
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
 * Draws a crisp vector North Indian Diamond or South Indian 4x4 Fixed-Sign chart
 * using true `fillAndStroke` borders (no missing outer frames or grid lines) and
 * a non-overlapping Ascendant marker in South Indian mode.
 */
function drawMatchingVectorChart(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  chart: DivisionalChartEntry,
  x: number,
  y: number,
  size: number,
  style: 'north' | 'south',
  title: string,
  subtitle: string
): number {
  const titleH = drawSafeMixedText(doc, fonts, title, x, y, {
    bold: true,
    size: 8.6,
    color: BRAND.brown,
    width: size,
    align: 'center',
    lineGap: 1.2,
  });

  const chartTop = y + titleH + 5;
  const hasAsc = chart.ascendantSignIndex !== null && chart.ascendantSignIndex !== undefined;
  const effectiveStyle: 'north' | 'south' = hasAsc ? style : 'south';

  doc.save();
  if (effectiveStyle === 'north' && hasAsc) {
    // Outer square frame (fillAndStroke guarantees visible border!)
    doc
      .lineWidth(1.25)
      .rect(x, chartTop, size, size)
      .fillAndStroke(BRAND.cream, BRAND.gold);

    // Diagonals
    doc
      .lineWidth(0.9)
      .moveTo(x, chartTop)
      .lineTo(x + size, chartTop + size)
      .moveTo(x + size, chartTop)
      .lineTo(x, chartTop + size)
      .stroke(BRAND.gold);

    // Inner diamond
    const half = size / 2;
    doc
      .lineWidth(1.0)
      .moveTo(x + half, chartTop)
      .lineTo(x + size, chartTop + half)
      .lineTo(x + half, chartTop + size)
      .lineTo(x, chartTop + half)
      .closePath()
      .stroke(BRAND.gold);

    const houseMeta = [
      { house: 1, sx: 0.5, sy: 0.405, tx: 0.5, ty: 0.215, isDiamond: true },
      { house: 2, sx: 0.25, sy: 0.178, tx: 0.25, ty: 0.078, isDiamond: false },
      { house: 3, sx: 0.168, sy: 0.25, tx: 0.082, ty: 0.25, isDiamond: false },
      { house: 4, sx: 0.405, sy: 0.5, tx: 0.215, ty: 0.5, isDiamond: true },
      { house: 5, sx: 0.168, sy: 0.75, tx: 0.082, ty: 0.75, isDiamond: false },
      { house: 6, sx: 0.25, sy: 0.822, tx: 0.25, ty: 0.915, isDiamond: false },
      { house: 7, sx: 0.5, sy: 0.6, tx: 0.5, ty: 0.785, isDiamond: true },
      { house: 8, sx: 0.75, sy: 0.822, tx: 0.75, ty: 0.915, isDiamond: false },
      { house: 9, sx: 0.832, sy: 0.75, tx: 0.918, ty: 0.75, isDiamond: false },
      { house: 10, sx: 0.595, sy: 0.5, tx: 0.785, ty: 0.5, isDiamond: true },
      { house: 11, sx: 0.832, sy: 0.25, tx: 0.918, ty: 0.25, isDiamond: false },
      { house: 12, sx: 0.75, sy: 0.178, tx: 0.75, ty: 0.078, isDiamond: false },
    ];

    for (const hm of houseMeta) {
      const signNum = ((chart.ascendantSignIndex! + hm.house - 1) % 12) + 1;
      const signLabel = String(signNum);
      doc.font(fonts.bold).fontSize(7.2).fillColor(BRAND.gold);
      const sw = doc.widthOfString(signLabel);
      doc.text(signLabel, x + size * hm.sx - sw / 2, chartTop + size * hm.sy - 4, {
        lineBreak: false,
      });

      const tokens = formatPlanetTokens(chart.houseMap?.[hm.house] || []);
      if (tokens.length > 0) {
        const lines = chunkTokens(tokens, hm.isDiamond ? 3 : 2);
        const fontSize = lines.length >= 3 ? 6.6 : 7.4;
        const step = fontSize + 1.8;
        const startY = chartTop + size * hm.ty - ((lines.length - 1) * step) / 2 - fontSize / 2;
        doc
          .font(fonts.bold)
          .fontSize(fontSize)
          .fillColor(hm.house === 1 ? BRAND.red : BRAND.brown);
        lines.forEach((ln, idx) => {
          const lw = doc.widthOfString(ln);
          doc.text(ln, x + size * hm.tx - lw / 2, startY + idx * step, { lineBreak: false });
        });
      }
    }
  } else {
    // South Indian 4x4 Fixed-Sign Grid with crisp visible cell borders
    const cell = size / 4;
    const southCells = [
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

    // Base fill
    doc.rect(x, chartTop, size, size).fill(BRAND.cream);

    // 12 outer cells with visible borders via fillAndStroke
    for (const sc of southCells) {
      const cx = x + sc.col * cell;
      const cy = chartTop + sc.row * cell;
      const isAsc = chart.ascendantSignIndex === sc.signIdx;

      doc
        .lineWidth(0.75)
        .rect(cx, cy, cell, cell)
        .fillAndStroke(isAsc ? BRAND.amberBg : BRAND.cream, BRAND.gold);

      // Classical Ascendant double diagonal slash placed cleanly in TOP-RIGHT corner
      // so it NEVER collides with top-left sign abbreviation ("Ar", "Cn", "Vi", "Sg")
      if (isAsc) {
        const m1 = cell * 0.24;
        const m2 = cell * 0.14;
        doc
          .lineWidth(1.1)
          .moveTo(cx + cell - m1, cy)
          .lineTo(cx + cell, cy + m1)
          .moveTo(cx + cell - m2, cy)
          .lineTo(cx + cell, cy + m2)
          .stroke(BRAND.red);
      }

      // Sign abbreviation cleanly in top-left corner
      doc.font(fonts.bold).fontSize(6.6).fillColor(BRAND.gold);
      doc.text(SIGN_ABBR[sc.signIdx], cx + 3.5, cy + 3, { lineBreak: false });

      // Planet tokens centered in cell
      const tokens = formatPlanetTokens(chart.signMap?.[sc.signIdx] || []);
      if (tokens.length > 0) {
        const lines = chunkTokens(tokens, 3);
        const fontSize = lines.length >= 3 ? 6.4 : 7.3;
        const step = fontSize + 1.8;
        const blockH = lines.length * step;
        const startY = cy + Math.max(15, (cell - blockH) / 2 + 4);
        doc
          .font(fonts.bold)
          .fontSize(fontSize)
          .fillColor(isAsc ? BRAND.red : BRAND.brown);
        lines.forEach((ln, idx) => {
          const lw = doc.widthOfString(ln);
          doc.text(ln, cx + (cell - lw) / 2, startY + idx * step, { lineBreak: false });
        });
      }
    }

    // Center 2x2 info box with crisp border
    doc
      .lineWidth(0.9)
      .rect(x + cell, chartTop + cell, cell * 2, cell * 2)
      .fillAndStroke(BRAND.creamWarm, BRAND.gold);

    // Outer thick border around entire 4x4 chart
    doc.lineWidth(1.3).rect(x, chartTop, size, size).stroke(BRAND.gold);

    // Center labels
    const centerCode = chart.code;
    doc.font(fonts.bold).fontSize(11).fillColor(BRAND.brown);
    const codeW = doc.widthOfString(centerCode);
    doc.text(centerCode, x + size / 2 - codeW / 2, chartTop + size / 2 - 15, { lineBreak: false });

    const centerSub = chart.ascendantSign ? `Asc: ${chart.ascendantSign}` : 'Sign-Only (No Asc)';
    doc.font(fonts.bold).fontSize(7.4).fillColor(BRAND.brownSoft);
    const subW = doc.widthOfString(centerSub);
    doc.text(centerSub, x + size / 2 - subW / 2, chartTop + size / 2 + 1, { lineBreak: false });

    const gridTag = 'South Indian Grid';
    doc.font(fonts.regular).fontSize(6.4).fillColor(BRAND.muted);
    const tagW = doc.widthOfString(gridTag);
    doc.text(gridTag, x + size / 2 - tagW / 2, chartTop + size / 2 + 13, { lineBreak: false });
  }
  doc.restore();

  const subH = drawSafeMixedText(doc, fonts, subtitle, x, chartTop + size + 5, {
    size: 7.2,
    color: BRAND.muted,
    width: size,
    align: 'center',
    lineGap: 1.2,
  });

  return chartTop + size + 5 + subH;
}

function drawUnavailableChartPlaceholder(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  x: number,
  y: number,
  size: number,
  title: string,
  noticeTitle: string,
  noticeBody: string,
  subtitle: string
): number {
  const titleH = drawSafeMixedText(doc, fonts, title, x, y, {
    bold: true,
    size: 8.6,
    color: BRAND.brown,
    width: size,
    align: 'center',
    lineGap: 1.2,
  });

  const boxTop = y + titleH + 5;

  doc.save();
  doc
    .lineWidth(1.0)
    .roundedRect(x, boxTop, size, size, 4)
    .fillAndStroke(BRAND.cream, BRAND.gold);

  // Subtle dashed inner frame
  doc
    .lineWidth(0.75)
    .dash(4, { space: 3 })
    .roundedRect(x + 8, boxTop + 8, size - 16, size - 16, 3)
    .stroke(BRAND.goldBorder);
  doc.undash();
  doc.restore();

  const innerPad = 18;
  const innerW = size - innerPad * 2;
  const nTitleH = measureSafeMixedTextHeight(doc, fonts, noticeTitle, innerW, {
    bold: true,
    size: 8.8,
    lineGap: 1.5,
  });
  const nBodyH = measureSafeMixedTextHeight(doc, fonts, noticeBody, innerW, {
    size: 7.5,
    lineGap: 1.7,
  });
  const totalTextH = nTitleH + nBodyH + 8;
  const startTextY = boxTop + Math.max(18, (size - totalTextH) / 2);

  drawSafeMixedText(doc, fonts, noticeTitle, x + innerPad, startTextY, {
    bold: true,
    size: 8.8,
    color: BRAND.amber,
    width: innerW,
    align: 'center',
    lineGap: 1.5,
  });
  drawSafeMixedText(doc, fonts, noticeBody, x + innerPad, startTextY + nTitleH + 8, {
    size: 7.5,
    color: BRAND.muted,
    width: innerW,
    align: 'center',
    lineGap: 1.7,
  });

  const subH = drawSafeMixedText(doc, fonts, subtitle, x, boxTop + size + 5, {
    size: 7.2,
    color: BRAND.muted,
    width: size,
    align: 'center',
    lineGap: 1.2,
  });

  return boxTop + size + 5 + subH;
}

class MatchingPdfComposer {
  doc: PDFKit.PDFDocument;
  fonts: FontRegistry;
  y: number = CONTENT_TOP;

  constructor(doc: PDFKit.PDFDocument, fonts: FontRegistry) {
    this.doc = doc;
    this.fonts = fonts;
  }

  ensureSpace(neededHeight: number): void {
    if (this.y + neededHeight > CONTENT_BOTTOM) {
      this.doc.addPage();
      this.y = CONTENT_TOP;
    }
  }

  drawSectionTitle(title: string, subtitle?: string, minFollowingHeight = 56): void {
    const titleH = measureSafeMixedTextHeight(this.doc, this.fonts, title, CONTENT_W - 18, {
      bold: true,
      size: 9.6,
      lineGap: 1.3,
    });
    const barH = Math.max(19, titleH + 6);
    const subH = subtitle
      ? measureSafeMixedTextHeight(this.doc, this.fonts, subtitle, CONTENT_W, {
          italic: true,
          size: 7.6,
          lineGap: 1.3,
        }) + 4
      : 0;
    // Keep section heading + subtitle attached to at least the first block of content
    this.ensureSpace(barH + subH + minFollowingHeight);

    const x = MARGIN_X;
    this.doc.save();
    this.doc.rect(x, this.y, CONTENT_W, barH).fill(BRAND.creamWarm);
    this.doc.rect(x, this.y, 3.5, barH).fill(BRAND.gold);
    this.doc
      .moveTo(x, this.y + barH)
      .lineTo(x + CONTENT_W, this.y + barH)
      .lineWidth(0.7)
      .stroke(BRAND.goldBorder);
    this.doc.restore();

    drawSafeMixedText(this.doc, this.fonts, title, x + 9, this.y + (barH - titleH) / 2, {
      bold: true,
      size: 9.6,
      color: BRAND.brown,
      width: CONTENT_W - 18,
      lineGap: 1.3,
    });
    this.y += barH + 3;

    if (subtitle) {
      drawSafeMixedText(this.doc, this.fonts, subtitle, x, this.y, {
        italic: true,
        size: 7.6,
        color: BRAND.muted,
        width: CONTENT_W,
        lineGap: 1.3,
      });
      this.y += subH;
    }
  }

  drawParagraph(
    text: string,
    opts: { size?: number; bold?: boolean; italic?: boolean; color?: string; gapAfter?: number } = {}
  ): void {
    const size = opts.size ?? 8.1;
    const h = measureSafeMixedTextHeight(this.doc, this.fonts, text, CONTENT_W, {
      size,
      bold: opts.bold,
      italic: opts.italic,
      lineGap: 1.8,
    });
    this.ensureSpace(h + 4);
    drawSafeMixedText(this.doc, this.fonts, text, MARGIN_X, this.y, {
      size,
      bold: opts.bold,
      italic: opts.italic,
      color: opts.color ?? BRAND.text,
      width: CONTENT_W,
      lineGap: 1.8,
    });
    this.y += h + (opts.gapAfter ?? 5);
  }

  drawAlertBanner(text: string, tone: 'warn' | 'info' = 'warn'): void {
    const padX = 10;
    const padY = 7;
    const innerW = CONTENT_W - padX * 2;
    const textH = measureSafeMixedTextHeight(this.doc, this.fonts, text, innerW, {
      bold: true,
      size: 8,
      lineGap: 1.6,
    });
    const boxH = textH + padY * 2;
    this.ensureSpace(boxH + 8);

    const bg = tone === 'warn' ? BRAND.amberBg : BRAND.creamWarm;
    const border = tone === 'warn' ? BRAND.amber : BRAND.gold;
    const fg = tone === 'warn' ? BRAND.amber : BRAND.brown;

    this.doc.save();
    this.doc
      .lineWidth(0.9)
      .roundedRect(MARGIN_X, this.y, CONTENT_W, boxH, 5)
      .fillAndStroke(bg, border);
    this.doc.restore();

    drawSafeMixedText(this.doc, this.fonts, text, MARGIN_X + padX, this.y + padY, {
      bold: true,
      size: 8,
      color: fg,
      width: innerW,
      lineGap: 1.6,
    });

    this.y += boxH + 8;
  }

  drawInfoCard(
    title: string,
    statusLabel: string,
    statusTone: 'good' | 'warn' | 'alert' | 'neutral',
    lines: Array<{ label: string; value: string }>,
    narrative?: string
  ): void {
    const pad = 8;
    const innerW = CONTENT_W - pad * 2;
    const badgeW = 166;
    const titleW = CONTENT_W - badgeW - pad * 2 - 10;

    const titleH = measureSafeMixedTextHeight(this.doc, this.fonts, title, titleW, {
      bold: true,
      size: 8.6,
      lineGap: 1.2,
    });
    const badgeTextH = measureSafeMixedTextHeight(this.doc, this.fonts, statusLabel, badgeW - 10, {
      bold: true,
      size: 7.0,
      lineGap: 1.15,
    });
    const headerBarH = Math.max(20, Math.max(titleH, badgeTextH + 5) + 6);

    let bodyH = headerBarH + 4;
    for (const ln of lines) {
      const txt = `${ln.label}: ${ln.value}`;
      bodyH += measureSafeMixedTextHeight(this.doc, this.fonts, txt, innerW, { size: 7.65, lineGap: 1.35 }) + 2.2;
    }
    if (narrative) {
      bodyH +=
        3 +
        measureSafeMixedTextHeight(this.doc, this.fonts, narrative, innerW, { size: 7.65, lineGap: 1.45 });
    }
    const cardH = bodyH + pad;
    this.ensureSpace(cardH + 5.5);

    const startY = this.y;
    const toneMap = {
      good: { bg: BRAND.greenBg, fg: BRAND.green, border: '#86EFAC' },
      warn: { bg: BRAND.amberBg, fg: BRAND.amber, border: '#FCD34D' },
      alert: { bg: '#FEE2E2', fg: BRAND.red, border: '#FCA5A5' },
      neutral: { bg: BRAND.creamAlt, fg: BRAND.brown, border: BRAND.goldBorder },
    };
    const tone = toneMap[statusTone];

    // Clip card body so header background respects rounded top corners cleanly
    this.doc.save();
    this.doc.roundedRect(MARGIN_X, startY, CONTENT_W, cardH, 5).clip();
    this.doc.rect(MARGIN_X, startY, CONTENT_W, cardH).fill(BRAND.cream);
    this.doc.rect(MARGIN_X, startY, CONTENT_W, headerBarH).fill(BRAND.creamWarm);
    this.doc
      .moveTo(MARGIN_X, startY + headerBarH)
      .lineTo(MARGIN_X + CONTENT_W, startY + headerBarH)
      .lineWidth(0.55)
      .stroke(BRAND.rule);
    this.doc.restore();

    // Crisp outer rounded border drawn on top
    this.doc.save();
    this.doc
      .lineWidth(0.8)
      .roundedRect(MARGIN_X, startY, CONTENT_W, cardH, 5)
      .stroke(BRAND.goldBorder);
    this.doc.restore();

    drawSafeMixedText(this.doc, this.fonts, title, MARGIN_X + pad, startY + (headerBarH - titleH) / 2, {
      bold: true,
      size: 8.6,
      color: BRAND.brown,
      width: titleW,
      lineGap: 1.2,
    });

    const badgeX = MARGIN_X + CONTENT_W - badgeW - 8;
    const badgeH = Math.max(13.5, badgeTextH + 4.5);
    const badgeY = startY + (headerBarH - badgeH) / 2;
    this.doc.save();
    this.doc
      .lineWidth(0.5)
      .roundedRect(badgeX, badgeY, badgeW, badgeH, 3)
      .fillAndStroke(tone.bg, tone.border);
    this.doc.restore();

    drawSafeMixedText(
      this.doc,
      this.fonts,
      statusLabel,
      badgeX + 5,
      badgeY + (badgeH - badgeTextH) / 2,
      {
        bold: true,
        size: 7.0,
        color: tone.fg,
        width: badgeW - 10,
        align: 'center',
        lineGap: 1.15,
      }
    );

    let cy = startY + headerBarH + 5;
    for (const ln of lines) {
      const txt = `${ln.label}: ${ln.value}`;
      const h = drawSafeMixedText(this.doc, this.fonts, txt, MARGIN_X + pad, cy, {
        size: 7.65,
        color: BRAND.text,
        width: innerW,
        lineGap: 1.35,
      });
      cy += h + 2.2;
    }

    if (narrative) {
      cy += 2.2;
      drawSafeMixedText(this.doc, this.fonts, narrative, MARGIN_X + pad, cy, {
        size: 7.65,
        color: BRAND.muted,
        width: innerW,
        lineGap: 1.45,
      });
    }

    this.y = startY + cardH + 5.5;
  }

  drawTable(
    columns: TableColumn[],
    rows: string[][],
    opts: { fontSize?: number; highlightLastRow?: boolean } = {}
  ): void {
    const fontSize = opts.fontSize ?? 7.4;
    const padX = 4.5;
    const padY = 4;

    const drawHeaderRow = () => {
      let headerH = 20;
      for (const col of columns) {
        const ch = measureSafeMixedTextHeight(this.doc, this.fonts, col.label, col.width - padX * 2, {
          bold: true,
          size: fontSize,
          lineGap: 1.2,
        });
        if (ch + 8 > headerH) headerH = ch + 8;
      }
      this.ensureSpace(headerH + 22);
      let cx = MARGIN_X;
      this.doc.save();
      this.doc
        .lineWidth(0.6)
        .rect(MARGIN_X, this.y, CONTENT_W, headerH)
        .fillAndStroke(BRAND.brown, BRAND.brown);
      this.doc.restore();
      for (const col of columns) {
        const ch = measureSafeMixedTextHeight(this.doc, this.fonts, col.label, col.width - padX * 2, {
          bold: true,
          size: fontSize,
          lineGap: 1.2,
        });
        drawSafeMixedText(this.doc, this.fonts, col.label, cx + padX, this.y + (headerH - ch) / 2, {
          bold: true,
          size: fontSize,
          color: BRAND.white,
          width: col.width - padX * 2,
          align: col.align ?? 'left',
          lineGap: 1.2,
        });
        cx += col.width;
      }
      this.y += headerH;
    };

    drawHeaderRow();

    rows.forEach((row, rIdx) => {
      const isLastHighlight = Boolean(opts.highlightLastRow && rIdx === rows.length - 1);
      let maxH = 15;
      for (let c = 0; c < columns.length; c++) {
        const text = row[c] ?? '';
        const cellH = measureSafeMixedTextHeight(
          this.doc,
          this.fonts,
          text,
          columns[c].width - padX * 2,
          {
            size: fontSize,
            bold: isLastHighlight || c === 0,
            lineGap: 1.35,
          }
        );
        if (cellH + padY * 2 > maxH) maxH = cellH + padY * 2;
      }

      if (this.y + maxH > CONTENT_BOTTOM) {
        this.doc.addPage();
        this.y = CONTENT_TOP;
        drawHeaderRow();
      }

      const bg = isLastHighlight
        ? BRAND.creamWarm
        : rIdx % 2 === 0
          ? BRAND.white
          : BRAND.cream;

      this.doc.save();
      this.doc
        .lineWidth(0.45)
        .rect(MARGIN_X, this.y, CONTENT_W, maxH)
        .fillAndStroke(bg, isLastHighlight ? BRAND.goldBorder : BRAND.rule);
      this.doc.restore();

      let cx = MARGIN_X;
      for (let c = 0; c < columns.length; c++) {
        const col = columns[c];
        drawSafeMixedText(this.doc, this.fonts, row[c] ?? '', cx + padX, this.y + padY, {
          size: fontSize,
          bold: isLastHighlight || c === 0,
          color: isLastHighlight ? BRAND.brown : BRAND.text,
          width: col.width - padX * 2,
          align: col.align ?? 'left',
          lineGap: 1.35,
        });
        cx += col.width;
      }

      this.y += maxH;
    });

    this.y += 8;
  }

  drawBulletList(
    items: string[],
    bulletColor = BRAND.gold,
    opts: { size?: number; itemGap?: number; gapAfter?: number } = {}
  ): void {
    const size = opts.size ?? 7.7;
    const itemGap = opts.itemGap ?? 2.3;
    const gapAfter = opts.gapAfter ?? 3.5;
    for (const item of items) {
      const textW = CONTENT_W - 14;
      const h = measureSafeMixedTextHeight(this.doc, this.fonts, item, textW, {
        size,
        lineGap: 1.4,
      });
      this.ensureSpace(h + itemGap + 1);
      this.doc.save();
      this.doc.circle(MARGIN_X + 4, this.y + size * 0.56, 1.8).fill(bulletColor);
      this.doc.restore();
      drawSafeMixedText(this.doc, this.fonts, item, MARGIN_X + 12, this.y, {
        size,
        color: BRAND.text,
        width: textW,
        lineGap: 1.4,
      });
      this.y += h + itemGap;
    }
    this.y += gapAfter;
  }
}

function formatPartnerTime(p: PartnerSummary, isHi: boolean): string {
  if (p.timeUnknown) {
    return isHi ? 'अज्ञात (दोपहर 12:00 संदर्भ)' : 'Unknown (Noon Date Reference)';
  }
  const sign = p.utcOffsetHours >= 0 ? '+' : '-';
  const abs = Math.abs(p.utcOffsetHours);
  const hh = Math.floor(abs);
  const mm = Math.round((abs - hh) * 60);
  const offset = `UTC${sign}${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  return `${p.tob} (${p.ianaTimezone}, ${offset}${p.isDst ? ', DST' : ''})`;
}

function hasRenderableChart(chart: DivisionalChartEntry | null | undefined): chart is DivisionalChartEntry {
  return Boolean(
    chart &&
      chart.signMap &&
      typeof chart.signMap === 'object' &&
      chart.houseMap &&
      typeof chart.houseMap === 'object'
  );
}

/**
 * Draws a crisp vector circular 36-Guna score gauge on the Cover Page using
 * smooth polyline arc segments (100% compatible across all PDF viewers).
 */
function drawCoverScoreGauge(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  cx: number,
  cy: number,
  radius: number,
  score: number,
  maxScore: number,
  percentage: number,
  isHi: boolean
): void {
  const ratio = Math.max(0, Math.min(1, score / maxScore));
  const accent = score >= 24 ? BRAND.green : score >= 18 ? BRAND.amber : BRAND.red;

  doc.save();
  // Background circle fill + track ring
  doc.circle(cx, cy, radius).fill(BRAND.cream);
  doc.lineWidth(8.5).circle(cx, cy, radius).stroke(BRAND.rule);

  // Progress arc starting from 12 o'clock (-PI/2) clockwise
  if (ratio > 0) {
    const steps = Math.max(24, Math.round(72 * ratio));
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * ratio;
    doc.lineWidth(8.5).lineCap('round');
    for (let i = 0; i <= steps; i++) {
      const angle = startAngle + ((endAngle - startAngle) * i) / steps;
      const px = cx + Math.cos(angle) * radius;
      const py = cy + Math.sin(angle) * radius;
      if (i === 0) doc.moveTo(px, py);
      else doc.lineTo(px, py);
    }
    doc.stroke(accent);
  }
  doc.restore();

  // Center score typography
  const scoreStr = `${score}`;
  drawSafeMixedText(doc, fonts, scoreStr, cx - radius + 8, cy - 22, {
    bold: true,
    size: 23,
    color: BRAND.brown,
    width: (radius - 8) * 2,
    align: 'center',
  });
  drawSafeMixedText(
    doc,
    fonts,
    isHi ? `${maxScore} में से` : `out of ${maxScore}`,
    cx - radius + 8,
    cy + 5,
    {
      bold: true,
      size: 8.2,
      color: BRAND.brownSoft,
      width: (radius - 8) * 2,
      align: 'center',
    }
  );
  drawSafeMixedText(doc, fonts, `${percentage}%`, cx - radius + 8, cy + 18, {
    size: 7.6,
    color: BRAND.muted,
    width: (radius - 8) * 2,
    align: 'center',
  });
}

export async function generateKundliMatchingPdfBuffer(
  report: KundliMatchingReport,
  options: KundliMatchingPdfOptions = {}
): Promise<Buffer> {
  const chartStyle: 'north' | 'south' = options.chartStyle === 'south' ? 'south' : 'north';
  const generatedAt = options.generatedAt ?? new Date(report.generatedAt || Date.now());
  const generatedDateStr = generatedAt.toISOString().slice(0, 10);
  const lang = report.language === 'hi' ? 'hi' : 'en';
  const isHi = lang === 'hi';
  const copy = getMatchingUiCopy(lang);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      bufferPages: true,
      autoFirstPage: true,
      info: {
        Title: `Astro Milaan Kundli Matching Report - ${report.groom.fullName} & ${report.bride.fullName}`,
        Author: 'ASTRO MILAAN',
        Subject: 'Vedic Ashtakoota Guna Milan & Marriage Compatibility Report',
        Keywords: 'Kundli Matching, Ashtakoota, Guna Milan, Vedic Astrology, Astro Milaan',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    const fonts = registerPdfFonts(doc);
    const pdf = new MatchingPdfComposer(doc, fonts);

    // =========================================================================
    // 1. DEDICATED PROFESSIONAL COVER PAGE (PAGE 1 — ASTRO MILAAN CREAM & GOLD)
    // =========================================================================
    const chartStyleLabel =
      chartStyle === 'north'
        ? isHi
          ? 'उत्तर भारतीय (North Indian)'
          : 'North Indian'
        : isHi
          ? 'दक्षिण भारतीय (South Indian)'
          : 'South Indian';
    const metaLine = `${report.metadata.ayanamsha}  |  ${chartStyleLabel}  |  ${isHi ? 'हिन्दी + English' : 'English'}  |  ${generatedDateStr}`;

    // Full-page warm cream canvas & double gold ornamental border frame
    doc.save();
    doc.rect(0, 0, PAGE_W, PAGE_H).fill(BRAND.cream);
    doc
      .lineWidth(1.4)
      .roundedRect(22, 22, PAGE_W - 44, PAGE_H - 58, 10)
      .stroke(BRAND.gold);
    doc
      .lineWidth(0.55)
      .roundedRect(27, 27, PAGE_W - 54, PAGE_H - 68, 7)
      .stroke(BRAND.goldBorder);
    doc.restore();

    // Top ASTRO MILAAN Crest Header Banner
    const bannerY = 40;
    const bannerInnerW = CONTENT_W - 36;
    const bannerTitleH = measureSafeMixedTextHeight(doc, fonts, copy.reportTitle, bannerInnerW, {
      bold: true,
      size: isHi ? 16 : 17.5,
      lineGap: 1.8,
    });
    const coverSubtitle = isHi
      ? 'पारंपरिक 36-गुण अष्टकूट मिलान, दोष विश्लेषण एवं D1/D9 कुंडली तुलना'
      : 'Classical 36-Point Ashtakoota Guna Milan, Dosha Assessment & D1/D9 Chart Comparison';
    const coverSubH = measureSafeMixedTextHeight(doc, fonts, coverSubtitle, bannerInnerW, {
      size: 8.5,
      lineGap: 1.5,
    });
    const bannerH = Math.max(106, 32 + bannerTitleH + 8 + coverSubH + 20);

    doc.save();
    doc.roundedRect(MARGIN_X, bannerY, CONTENT_W, bannerH, 8).fill(BRAND.brown);
    doc
      .lineWidth(1.0)
      .roundedRect(MARGIN_X + 5, bannerY + 5, CONTENT_W - 10, bannerH - 10, 6)
      .stroke(BRAND.goldBright);
    doc.restore();

    drawSafeMixedText(doc, fonts, 'ASTRO MILAAN · VEDIC ASTROLOGY', MARGIN_X + 18, bannerY + 14, {
      bold: true,
      size: 8.8,
      color: BRAND.goldBright,
      width: bannerInnerW,
      align: 'center',
    });
    drawSafeMixedText(doc, fonts, copy.reportTitle, MARGIN_X + 18, bannerY + 31, {
      bold: true,
      size: isHi ? 16 : 17.5,
      color: BRAND.white,
      width: bannerInnerW,
      align: 'center',
      lineGap: 1.8,
    });
    drawSafeMixedText(doc, fonts, coverSubtitle, MARGIN_X + 18, bannerY + 36 + bannerTitleH, {
      size: 8.5,
      color: BRAND.goldBorder,
      width: bannerInnerW,
      align: 'center',
      lineGap: 1.5,
    });

    let coverY = bannerY + bannerH + 18;

    // Couple Title Strip
    const coupleNames = `${report.groom.fullName}   &   ${report.bride.fullName}`;
    const coupleH = drawSafeMixedText(doc, fonts, coupleNames, MARGIN_X, coverY, {
      bold: true,
      size: 16,
      color: BRAND.brown,
      width: CONTENT_W,
      align: 'center',
    });
    coverY += coupleH + 12;

    // Paired Groom & Bride Cover Birth Cards
    const pairGap = 14;
    const pairCardW = (CONTENT_W - pairGap) / 2;
    const buildCoverLines = (p: PartnerSummary) => [
      `${isHi ? 'जन्म तिथि' : 'DOB'}: ${p.dob}  |  ${isHi ? 'लिंग' : 'Gender'}: ${localizeGender(p.gender, lang)}`,
      `${isHi ? 'जन्म समय' : 'Time'}: ${formatPartnerTime(p, isHi)}`,
      `${isHi ? 'स्थान' : 'Place'}: ${p.placeLabel}`,
      `${copy.moonSignLabel}: ${p.moonSign} (${p.moonHindiSign})`,
      `${copy.nakshatraPadaLabel}: ${p.nakshatra} (${isHi ? 'पाद' : 'Pada'} ${p.nakshatraPada})`,
      `${copy.ascendantLabel}: ${p.ascendantSign ? `${p.ascendantSign} (${p.ascendantDegree})` : copy.unavailableTimeUnknown}`,
    ];
    const gCoverLines = buildCoverLines(report.groom);
    const bCoverLines = buildCoverLines(report.bride);

    const measurePartnerCardH = (lines: string[]) => {
      let h = 34;
      for (const ln of lines) {
        h += measureSafeMixedTextHeight(doc, fonts, ln, pairCardW - 20, { size: 7.7, lineGap: 1.4 }) + 3.5;
      }
      return h + 10;
    };
    const pairCardH = Math.max(measurePartnerCardH(gCoverLines), measurePartnerCardH(bCoverLines));

    const drawPartnerCoverCard = (
      x: number,
      kicker: string,
      name: string,
      lines: string[]
    ) => {
      doc.save();
      doc.roundedRect(x, coverY, pairCardW, pairCardH, 6).clip();
      doc.rect(x, coverY, pairCardW, pairCardH).fill(BRAND.white);
      doc.rect(x, coverY, pairCardW, 28).fill(BRAND.creamWarm);
      doc
        .moveTo(x, coverY + 28)
        .lineTo(x + pairCardW, coverY + 28)
        .lineWidth(0.6)
        .stroke(BRAND.goldBorder);
      doc.restore();
      doc.save();
      doc.lineWidth(0.9).roundedRect(x, coverY, pairCardW, pairCardH, 6).stroke(BRAND.gold);
      doc.restore();

      drawSafeMixedText(doc, fonts, `${kicker} — ${name}`, x + 10, coverY + 8, {
        bold: true,
        size: 8.6,
        color: BRAND.brown,
        width: pairCardW - 20,
      });

      let ly = coverY + 34;
      for (const ln of lines) {
        const lh = drawSafeMixedText(doc, fonts, ln, x + 10, ly, {
          size: 7.7,
          color: BRAND.text,
          width: pairCardW - 20,
          lineGap: 1.4,
        });
        ly += lh + 3.5;
      }
    };

    drawPartnerCoverCard(MARGIN_X, copy.groomShort, report.groom.fullName, gCoverLines);
    drawPartnerCoverCard(MARGIN_X + pairCardW + pairGap, copy.brideShort, report.bride.fullName, bCoverLines);
    coverY += pairCardH + 16;

    // Overall 36-Guna Compatibility Score Panel with Vector Circular Gauge + 4-Band Scale
    const gaugePaneW = 148;
    const rightTextX = MARGIN_X + gaugePaneW + 14;
    const rightTextW = CONTENT_W - gaugePaneW - 26;
    const bandHeading = `${copy.scoreBandLabel} (${localizeScoreBandLabel(report.scoreBand, lang)}): ${report.scoreBandTitle}`;
    const bandHeadingH = measureSafeMixedTextHeight(doc, fonts, bandHeading, rightTextW, {
      bold: true,
      size: 10.2,
      lineGap: 1.6,
    });
    const bandDescH = measureSafeMixedTextHeight(doc, fonts, report.scoreBandDescription, rightTextW, {
      size: 8.0,
      lineGap: 1.7,
    });
    const scorePanelH = Math.max(154, bandHeadingH + bandDescH + 66);

    doc.save();
    doc
      .lineWidth(1.1)
      .roundedRect(MARGIN_X, coverY, CONTENT_W, scorePanelH, 8)
      .fillAndStroke(BRAND.creamWarm, BRAND.gold);
    doc.restore();

    drawCoverScoreGauge(
      doc,
      fonts,
      MARGIN_X + gaugePaneW / 2 + 4,
      coverY + scorePanelH / 2,
      46,
      report.totalScore,
      report.maxScore,
      report.percentage,
      isHi
    );

    doc.save();
    doc
      .moveTo(MARGIN_X + gaugePaneW + 2, coverY + 14)
      .lineTo(MARGIN_X + gaugePaneW + 2, coverY + scorePanelH - 14)
      .lineWidth(0.75)
      .stroke(BRAND.goldBorder);
    doc.restore();

    drawSafeMixedText(doc, fonts, bandHeading, rightTextX, coverY + 14, {
      bold: true,
      size: 10.2,
      color: BRAND.brown,
      width: rightTextW,
      lineGap: 1.6,
    });
    drawSafeMixedText(doc, fonts, report.scoreBandDescription, rightTextX, coverY + 19 + bandHeadingH, {
      size: 8.0,
      color: BRAND.text,
      width: rightTextW,
      lineGap: 1.7,
    });

    // 4-Band Visual Reference Strip inside Score Panel
    const bands: Array<'Below 18' | '18 to 23.5' | '24 to 31.5' | '32 to 36'> = [
      'Below 18',
      '18 to 23.5',
      '24 to 31.5',
      '32 to 36',
    ];
    const bandGap = 6;
    const bandW = (rightTextW - bandGap * 3) / 4;
    const bandY = coverY + scorePanelH - 38;
    bands.forEach((b, idx) => {
      const bx = rightTextX + idx * (bandW + bandGap);
      const active = report.scoreBand === b;
      doc.save();
      doc
        .lineWidth(0.7)
        .roundedRect(bx, bandY, bandW, 27, 4)
        .fillAndStroke(active ? BRAND.brown : BRAND.cream, active ? BRAND.brown : BRAND.goldBorder);
      doc.restore();
      drawSafeMixedText(doc, fonts, localizeScoreBandLabel(b, lang), bx + 3, bandY + 4, {
        bold: true,
        size: 6.8,
        color: active ? BRAND.white : BRAND.brown,
        width: bandW - 6,
        align: 'center',
      });
      drawSafeMixedText(doc, fonts, copy.bandShortLabels[b], bx + 3, bandY + 15, {
        size: 6.2,
        color: active ? BRAND.goldBright : BRAND.muted,
        width: bandW - 6,
        align: 'center',
      });
    });

    coverY += scorePanelH + 14;

    // Quick Dosha Compatibility Snapshot Strip (4 Equal Cards)
    const quickItems: Array<{ label: string; value: string; tone: 'good' | 'warn' | 'alert' }> = [
      {
        label: isHi ? 'मांगलिक तुलना' : 'Manglik Check',
        value: localizeDoshaStatus(report.manglikAnalysis.overallStatus, lang),
        tone:
          report.manglikAnalysis.overallStatus === 'Compatible' ||
          report.manglikAnalysis.overallStatus === 'Balanced (Both Active Manglik)'
            ? 'good'
            : report.manglikAnalysis.overallStatus === 'Mismatch Noted'
              ? 'alert'
              : 'warn',
      },
      {
        label: isHi ? `नाड़ी (${report.nadiAnalysis.obtainedPoints}/8)` : `Nadi (${report.nadiAnalysis.obtainedPoints}/8)`,
        value: localizeDoshaStatus(report.nadiAnalysis.doshaStatus, lang),
        tone:
          report.nadiAnalysis.doshaStatus === 'Not Present'
            ? 'good'
            : report.nadiAnalysis.doshaStatus === 'Present'
              ? 'alert'
              : 'warn',
      },
      {
        label: isHi ? `भकूट (${report.bhakootAnalysis.obtainedPoints}/7)` : `Bhakoot (${report.bhakootAnalysis.obtainedPoints}/7)`,
        value: localizeDoshaStatus(report.bhakootAnalysis.doshaStatus, lang),
        tone:
          report.bhakootAnalysis.doshaStatus === 'Not Present'
            ? 'good'
            : report.bhakootAnalysis.doshaStatus === 'Present'
              ? 'alert'
              : 'warn',
      },
      {
        label: isHi ? `गण (${report.ganaAnalysis.obtainedPoints}/6)` : `Gana (${report.ganaAnalysis.obtainedPoints}/6)`,
        value: localizeDoshaStatus(report.ganaAnalysis.doshaStatus, lang),
        tone:
          report.ganaAnalysis.doshaStatus === 'Not Present'
            ? 'good'
            : report.ganaAnalysis.doshaStatus === 'Mild Variance'
              ? 'warn'
              : 'alert',
      },
    ];

    const qGap = 8;
    const qW = (CONTENT_W - qGap * 3) / 4;
    const qH = 44;
    const qToneColors = {
      good: { bg: BRAND.greenBg, fg: BRAND.green, border: '#86EFAC' },
      warn: { bg: BRAND.amberBg, fg: BRAND.amber, border: '#FCD34D' },
      alert: { bg: '#FEE2E2', fg: BRAND.red, border: '#FCA5A5' },
    };
    quickItems.forEach((qi, idx) => {
      const qx = MARGIN_X + idx * (qW + qGap);
      const tc = qToneColors[qi.tone];
      doc.save();
      doc.lineWidth(0.75).roundedRect(qx, coverY, qW, qH, 5).fillAndStroke(tc.bg, tc.border);
      doc.restore();
      drawSafeMixedText(doc, fonts, qi.label, qx + 6, coverY + 6, {
        bold: true,
        size: 7.4,
        color: BRAND.brown,
        width: qW - 12,
        align: 'center',
      });
      drawSafeMixedText(doc, fonts, qi.value, qx + 6, coverY + 20, {
        bold: true,
        size: 6.9,
        color: tc.fg,
        width: qW - 12,
        align: 'center',
        lineGap: 1.2,
      });
    });
    coverY += qH + 14;

    // Prominent Unknown Birth Time Warning on Cover Page (if applicable)
    if (report.unknownTimeNotice) {
      pdf.y = coverY;
      pdf.drawAlertBanner(report.unknownTimeNotice, 'warn');
      coverY = pdf.y + 4;
    }

    // Cover Page Contents & Calculation Metadata Footer Box
    const metaBoxY = Math.max(coverY + 6, PAGE_H - 118);
    doc.save();
    doc
      .lineWidth(0.75)
      .roundedRect(MARGIN_X, metaBoxY, CONTENT_W, 56, 6)
      .fillAndStroke(BRAND.white, BRAND.goldBorder);
    doc.restore();

    drawSafeMixedText(
      doc,
      fonts,
      isHi
        ? 'रिपोर्ट अनुक्रमणिका:  1. जन्म विवरण  ·  2. अष्टकूट 36 गुण  ·  3. दोष विश्लेषण  ·  4. D1 व D9 चार्ट  ·  5. सप्तम भाव व दशा  ·  6. शैक्षिक संदर्भ व सीमाएँ'
        : 'Report Contents:  1. Birth Summary  ·  2. 36-Guna Ashtakoota  ·  3. Dosha Analysis  ·  4. D1 & D9 Charts  ·  5. 7th House & Dasha  ·  6. Guide & Scope',
      MARGIN_X + 12,
      metaBoxY + 10,
      {
        bold: true,
        size: 7.4,
        color: BRAND.brown,
        width: CONTENT_W - 24,
        align: 'center',
        lineGap: 1.4,
      }
    );
    drawSafeMixedText(doc, fonts, metaLine, MARGIN_X + 12, metaBoxY + 34, {
      size: 7.2,
      color: BRAND.muted,
      width: CONTENT_W - 24,
      align: 'center',
    });

    // Advance to Page 2 for Section 1 (Birth Details & Ashtakoota Breakdown)
    doc.addPage();
    pdf.y = CONTENT_TOP;

    // =========================================================================
    // 3. GROOM & BRIDE BIRTH & VEDIC PROFILE COMPARISON
    // =========================================================================
    pdf.drawSectionTitle(copy.pdfSection1Title, copy.pdfSection1Sub, 70);

    const colFieldW = 128;
    const colPartnerW = (CONTENT_W - colFieldW) / 2;

    const formatDashaCell = (p: PartnerSummary): string => {
      if (p.dashaApproximate) {
        return `${p.currentMahadasha} MD (${copy.approximateDashaNote})`;
      }
      return `${p.currentMahadasha} MD / ${p.currentAntardasha} AD`;
    };

    const partnerRows: string[][] = [
      [isHi ? 'पूरा नाम (Full Name)' : 'Full Name', report.groom.fullName, report.bride.fullName],
      [copy.genderLabel, localizeGender(report.groom.gender, lang), localizeGender(report.bride.gender, lang)],
      [isHi ? 'जन्म तिथि (DOB)' : 'Date of Birth', report.groom.dob, report.bride.dob],
      [
        isHi ? 'जन्म समय व टाइमज़ोन' : 'Time & Timezone',
        formatPartnerTime(report.groom, isHi),
        formatPartnerTime(report.bride, isHi),
      ],
      [isHi ? 'जन्म स्थान (Place)' : 'Place of Birth', report.groom.placeLabel, report.bride.placeLabel],
      [
        isHi ? 'निर्देशांक (Coordinates)' : 'Coordinates',
        `${report.groom.lat.toFixed(4)}°, ${report.groom.lng.toFixed(4)}°`,
        `${report.bride.lat.toFixed(4)}°, ${report.bride.lng.toFixed(4)}°`,
      ],
      [
        copy.ascendantLabel,
        report.groom.ascendantSign
          ? `${report.groom.ascendantSign} (${report.groom.ascendantDegree}, ${copy.lordLabel}: ${report.groom.ascendantLord})`
          : copy.unavailableTimeUnknown,
        report.bride.ascendantSign
          ? `${report.bride.ascendantSign} (${report.bride.ascendantDegree}, ${copy.lordLabel}: ${report.bride.ascendantLord})`
          : copy.unavailableTimeUnknown,
      ],
      [
        copy.moonSignLabel,
        `${report.groom.moonSign} (${report.groom.moonHindiSign}) — ${copy.lordLabel}: ${report.groom.moonSignLord}`,
        `${report.bride.moonSign} (${report.bride.moonHindiSign}) — ${copy.lordLabel}: ${report.bride.moonSignLord}`,
      ],
      [copy.sunSignLabel, report.groom.sunSign, report.bride.sunSign],
      [
        copy.nakshatraPadaLabel,
        `${report.groom.nakshatra} (${isHi ? 'पाद' : 'Pada'} ${report.groom.nakshatraPada}, ${copy.lordLabel}: ${report.groom.nakshatraLord})`,
        `${report.bride.nakshatra} (${isHi ? 'पाद' : 'Pada'} ${report.bride.nakshatraPada}, ${copy.lordLabel}: ${report.bride.nakshatraLord})`,
      ],
      [
        copy.ashtakootaTraitsLabel,
        `Varna: ${report.groom.varna} · Vashya: ${report.groom.vashya} · Yoni: ${report.groom.yoni} · Gana: ${report.groom.gana} · Nadi: ${report.groom.nadi}`,
        `Varna: ${report.bride.varna} · Vashya: ${report.bride.vashya} · Yoni: ${report.bride.yoni} · Gana: ${report.bride.gana} · Nadi: ${report.bride.nadi}`,
      ],
      [copy.dashaLabel, formatDashaCell(report.groom), formatDashaCell(report.bride)],
    ];

    pdf.drawTable(
      [
        { label: copy.pdfParamHeader, width: colFieldW },
        { label: `${copy.groomShort} (${report.groom.fullName})`, width: colPartnerW },
        { label: `${copy.brideShort} (${report.bride.fullName})`, width: colPartnerW },
      ],
      partnerRows,
      { fontSize: 7.4 }
    );

    // =========================================================================
    // 4. ASHTAKOOTA 8-KOOTA SCORE TABLE (EXACT 36-POINT BREAKDOWN + SIGNIFICANCE)
    // =========================================================================
    pdf.drawSectionTitle(copy.pdfSection2Title, copy.pdfSection2Sub, 80);

    const kootaRows: string[][] = report.kootas.map(k => [
      `${k.name} (${k.hindiName})`,
      k.groomValue,
      k.brideValue,
      String(k.maxPoints),
      String(k.obtainedPoints),
      localizeKootaLevel(k.compatibilityResult, lang),
      `${k.explanation} [${copy.significanceLabel}: ${k.traditionalSignificance}]${
        k.uncertainDueToTime
          ? isHi
            ? ' (नोट: अज्ञात जन्म समय के कारण चंद्र संक्रमण संभव)'
            : ' (Note: lunar boundary transition detected on unknown-time birth date)'
          : ''
      }`,
    ]);

    kootaRows.push([
      copy.pdfTotalRowLabel,
      '—',
      '—',
      String(report.maxScore),
      String(report.totalScore),
      `${report.percentage}%`,
      `${copy.scoreBandLabel}: ${localizeScoreBandLabel(report.scoreBand, lang)} — ${report.scoreBandTitle}`,
    ]);

    // Tuned widths so Hindi headers ("अधिकतम", "प्राप्तांक") & signs ("Scorpio (वृश्चिक)") fit cleanly
    const colKootaW = 70;
    const colGroomW = 62;
    const colBrideW = 62;
    const colMaxW = isHi ? 38 : 30;
    const colScoreW = isHi ? 40 : 34;
    const colRatingW = isHi ? 66 : 54;
    const colExplainW = CONTENT_W - (colKootaW + colGroomW + colBrideW + colMaxW + colScoreW + colRatingW);

    pdf.drawTable(
      [
        { label: copy.pdfKootaHeader, width: colKootaW },
        { label: isHi ? 'वर' : 'Groom', width: colGroomW },
        { label: isHi ? 'वधू' : 'Bride', width: colBrideW },
        { label: copy.pdfMaxHeader, width: colMaxW, align: 'center' },
        { label: copy.pdfScoreHeader, width: colScoreW, align: 'center' },
        { label: copy.pdfRatingHeader, width: colRatingW, align: 'center' },
        { label: copy.pdfExplanationHeader, width: colExplainW },
      ],
      kootaRows,
      { fontSize: 7.0, highlightLastRow: true }
    );

    // =========================================================================
    // 5. DOSHA & KEY COMPATIBILITY ANALYSES
    // =========================================================================
    pdf.drawSectionTitle(copy.pdfSection3Title, copy.pdfSection3Sub, 90);

    // Nadi Compatibility Card
    pdf.drawInfoCard(
      `${copy.nadiCardTitle} (${report.nadiAnalysis.obtainedPoints} / ${report.nadiAnalysis.maxPoints})`,
      localizeDoshaStatus(report.nadiAnalysis.doshaStatus, lang),
      report.nadiAnalysis.doshaStatus === 'Not Present'
        ? 'good'
        : report.nadiAnalysis.doshaStatus === 'Cancellation Indicated' ||
            report.nadiAnalysis.doshaStatus === 'Requires Astrologer Review'
          ? 'warn'
          : 'alert',
      [
        { label: `${copy.groomShort} Nadi`, value: report.nadiAnalysis.groomNadi },
        { label: `${copy.brideShort} Nadi`, value: report.nadiAnalysis.brideNadi },
        ...(report.nadiAnalysis.cancellationRulesApplied.length > 0
          ? [
              {
                label: isHi ? 'परिहार / समीक्षा नोट्स' : 'Cancellation & Review Checks',
                value: report.nadiAnalysis.cancellationRulesApplied.join(' '),
              },
            ]
          : []),
      ],
      report.nadiAnalysis.explanation
    );

    // Bhakoot Compatibility Card
    pdf.drawInfoCard(
      `${copy.bhakootCardTitle} (${report.bhakootAnalysis.obtainedPoints} / ${report.bhakootAnalysis.maxPoints})`,
      localizeDoshaStatus(report.bhakootAnalysis.doshaStatus, lang),
      report.bhakootAnalysis.doshaStatus === 'Not Present'
        ? 'good'
        : report.bhakootAnalysis.doshaStatus === 'Cancellation Indicated'
          ? 'warn'
          : 'alert',
      [
        {
          label: isHi ? 'चंद्र राशि अक्ष (Moon Sign Axis)' : 'Moon Sign Axis',
          value: `${report.bhakootAnalysis.groomMoonSign} <-> ${report.bhakootAnalysis.brideMoonSign} (${report.bhakootAnalysis.relationshipLabel})`,
        },
        ...(report.bhakootAnalysis.rawScoreRetainedNote
          ? [{ label: isHi ? 'अंक नियम' : 'Score Convention', value: report.bhakootAnalysis.rawScoreRetainedNote }]
          : []),
        ...(report.bhakootAnalysis.cancellationRulesApplied.length > 0
          ? [
              {
                label: isHi ? 'परिहार जांच' : 'Cancellation Checks',
                value: report.bhakootAnalysis.cancellationRulesApplied.join(' '),
              },
            ]
          : []),
      ],
      report.bhakootAnalysis.explanation
    );

    // Manglik Comparison Card (separate Lagna & Moon statuses)
    const manglikTone =
      report.manglikAnalysis.overallStatus === 'Compatible' ||
      report.manglikAnalysis.overallStatus === 'Balanced (Both Active Manglik)'
        ? 'good'
        : report.manglikAnalysis.overallStatus === 'Mitigated' ||
            report.manglikAnalysis.overallStatus === 'Requires Astrologer Review' ||
            report.manglikAnalysis.overallStatus === 'Inconclusive'
          ? 'warn'
          : 'alert';

    const formatManglikPartner = (m: KundliMatchingReport['manglikAnalysis']['groom']) => {
      const lagnaPart =
        m.marsHouseFromLagna !== null
          ? `${copy.fromLagnaLabel}: ${m.marsHouseFromLagna}`
          : copy.unavailableTimeUnknown;
      return `${copy.lagnaManglikLabel}: ${localizeDoshaStatus(m.status, lang)} | ${copy.moonManglikLabel}: ${localizeDoshaStatus(m.moonChartStatus, lang)} — Mars in ${m.marsSign} (${m.marsDegree}), ${lagnaPart}, ${copy.fromMoonLabel}: ${m.marsHouseFromMoon} (${m.marsDignity})`;
    };

    pdf.drawInfoCard(
      copy.manglikTitle,
      localizeDoshaStatus(report.manglikAnalysis.overallStatus, lang),
      manglikTone,
      [
        { label: isHi ? 'भाव नियम (Convention)' : 'House Convention', value: report.manglikAnalysis.houseConvention },
        {
          label: `${copy.groomShort} (${report.manglikAnalysis.groom.fullName})`,
          value: formatManglikPartner(report.manglikAnalysis.groom),
        },
        {
          label: `${copy.brideShort} (${report.manglikAnalysis.bride.fullName})`,
          value: formatManglikPartner(report.manglikAnalysis.bride),
        },
        { label: copy.moonManglikLabel, value: report.manglikAnalysis.moonChartComparisonNote },
        ...(report.manglikAnalysis.cancellationRulesEvaluated.length > 0
          ? [
              {
                label: isHi ? 'परिहार व टिप्पणी' : 'Evaluation Notes & Cancellations',
                value: report.manglikAnalysis.cancellationRulesEvaluated.join(' '),
              },
            ]
          : []),
      ],
      report.manglikAnalysis.summary
    );

    // Gana Analysis Card
    pdf.drawInfoCard(
      `${copy.ganaCardTitle} (${report.ganaAnalysis.obtainedPoints} / ${report.ganaAnalysis.maxPoints})`,
      localizeDoshaStatus(report.ganaAnalysis.doshaStatus, lang),
      report.ganaAnalysis.doshaStatus === 'Not Present'
        ? 'good'
        : report.ganaAnalysis.doshaStatus === 'Mild Variance'
          ? 'warn'
          : 'alert',
      [
        { label: `${copy.groomShort} Gana`, value: report.ganaAnalysis.groomGana },
        { label: `${copy.brideShort} Gana`, value: report.ganaAnalysis.brideGana },
      ],
      report.ganaAnalysis.interpretation
    );

    // =========================================================================
    // 6. VECTOR BIRTH CHARTS (DEDICATED CLEAN PAGE — ALL 4 CHARTS TOGETHER)
    // =========================================================================
    if (pdf.y > CONTENT_TOP + 20) {
      doc.addPage();
      pdf.y = CONTENT_TOP;
    }
    const chartSize = 236;
    const chartBlockNeeded = chartSize + 36;
    pdf.drawSectionTitle(copy.pdfSection4Title, copy.pdfSection4Sub, chartBlockNeeded);

    const colGap = CONTENT_W - chartSize * 2;
    const leftX = MARGIN_X;
    const rightX = MARGIN_X + chartSize + colGap;

    const renderPartnerChartRow = (
      partner: PartnerSummary,
      charts: { D1: DivisionalChartEntry | null | undefined; D9: DivisionalChartEntry | null | undefined }
    ) => {
      pdf.ensureSpace(chartBlockNeeded);
      const rowY = pdf.y;

      const d1Sub = partner.ascendantSign
        ? `Asc: ${partner.ascendantSign} · Moon: ${partner.moonSign}`
        : `${copy.d1SignOnlyLabel} · Moon: ${partner.moonSign}`;

      const d9Sub =
        partner.d9Available && partner.d9MoonSign
          ? `D9 Asc: ${partner.d9AscendantSign ?? '—'} · D9 Moon: ${partner.d9MoonSign}`
          : copy.unavailableTimeUnknown;

      const leftEnd = hasRenderableChart(charts?.D1)
        ? drawMatchingVectorChart(
            doc,
            fonts,
            charts.D1,
            leftX,
            rowY,
            chartSize,
            chartStyle,
            `${partner.fullName} — D1 Lagna`,
            d1Sub
          )
        : drawUnavailableChartPlaceholder(
            doc,
            fonts,
            leftX,
            rowY,
            chartSize,
            `${partner.fullName} — D1 Lagna`,
            copy.d1UnavailableTitle,
            copy.d1UnavailableBody,
            d1Sub
          );

      const rightEnd = hasRenderableChart(charts?.D9)
        ? drawMatchingVectorChart(
            doc,
            fonts,
            charts.D9,
            rightX,
            rowY,
            chartSize,
            chartStyle,
            `${partner.fullName} — D9 Navamsa`,
            d9Sub
          )
        : drawUnavailableChartPlaceholder(
            doc,
            fonts,
            rightX,
            rowY,
            chartSize,
            `${partner.fullName} — D9 Navamsa`,
            copy.d9UnavailableTitle,
            copy.d9UnavailableBody,
            d9Sub
          );

      pdf.y = Math.max(leftEnd, rightEnd) + 14;
    };

    renderPartnerChartRow(report.groom, report.groomCharts);
    renderPartnerChartRow(report.bride, report.brideCharts);

    // =========================================================================
    // 7. ADDITIONAL SUPPORTED CHART DETAILS & COMPATIBILITY INTERPRETATION
    // =========================================================================
    pdf.drawSectionTitle(copy.pdfSection5Title, copy.pdfSection5Sub, 130);

    pdf.drawInfoCard(
      copy.seventhAndNavamsaTitle,
      isHi ? 'उत्तर भारतीय अष्टकूट' : 'North Indian Ashtakoota',
      'neutral',
      [
        { label: copy.seventhHouseLabel, value: report.supportedFactors.seventhHouseSummary },
        { label: copy.navamsaLabel, value: report.supportedFactors.navamsaSummary },
        { label: copy.activeDashaLabel, value: report.supportedFactors.dashaSummary },
        {
          label: copy.kaalSarpLabel,
          value: `${copy.groomShort}: ${localizeDoshaStatus(report.supportedFactors.kaalSarpSeparateCheck.groomStatus, lang)} · ${copy.brideShort}: ${localizeDoshaStatus(report.supportedFactors.kaalSarpSeparateCheck.brideStatus, lang)}. ${report.supportedFactors.kaalSarpSeparateCheck.note}`,
        },
        { label: copy.pitraDoshaLabel, value: report.supportedFactors.pitraDoshaNote },
      ]
    );

    pdf.drawParagraph(copy.detailedSummaryTitle, { bold: true, size: 9.2, color: BRAND.brown, gapAfter: 3 });
    pdf.drawParagraph(report.detailedExplanation, { size: 8.0, gapAfter: 7 });

    if (report.positiveObservations.length > 0) {
      pdf.drawParagraph(copy.positiveObsTitle, { bold: true, size: 8.9, color: BRAND.green, gapAfter: 3 });
      pdf.drawBulletList(report.positiveObservations, BRAND.green);
    }

    if (report.factorsRequiringInterpretation.length > 0) {
      pdf.drawParagraph(copy.factorsReviewTitle, { bold: true, size: 8.9, color: BRAND.amber, gapAfter: 3 });
      pdf.drawBulletList(report.factorsRequiringInterpretation, BRAND.amber);
    }

    // =========================================================================
    // 8. EDUCATIONAL OVERVIEW, METHODOLOGY, LIMITATIONS & DISCLAIMER
    // =========================================================================
    pdf.drawSectionTitle(copy.pdfSection6Title, copy.pdfSection6Sub, 90);

    // Concise Educational Reference matching ASTRO MILAAN on-screen guide
    const eduItems = isHi
      ? [
          'अष्टकूट गुण मिलान (36 गुण): आठ कूटों — वर्ण (1), वश्य (2), तारा (3), योनि (4), ग्रह मैत्री (5), गण (6), भकूट (7) और नाड़ी (8) — का सटीक योग 36 होता है। पारंपरिक रूप से 18+ अंक आधारभूत अनुकूलता और 24+ अंक उत्तम अनुकूलता दर्शाते हैं।',
          'प्रमुख दोषों का संतुलित अर्थ: मांगलिक (कुज), नाड़ी और भकूट दोष अष्टकूट व लग्न-मंगल के विशिष्ट संकेतक हैं; वैदिक परंपरा में इन्हें एकांत में अंतिम निर्णय न मानकर परिहार नियमों, सप्तम भाव, नवांश (D9) और दशा चक्र के साथ देखा जाता है।',
        ]
      : [
          'Understanding 36-Point Ashtakoota: The eight classical Kootas — Varna (1), Vashya (2), Tara (3), Yoni (4), Graha Maitri (5), Gana (6), Bhakoot (7), and Nadi (8) — sum to exactly 36 points. Scores of 18+ meet the traditional baseline and 24+ indicate strong classical alignment.',
          'Balanced Interpretation of Doshas: Manglik (Kuja), Nadi, and Bhakoot Doshas highlight areas for deeper chart review rather than automatic verdicts; classical Jyotish always weighs documented cancellations alongside the 7th house, Navamsa (D9), and Vimshottari Dasha.',
        ];
    pdf.drawParagraph(
      isHi ? 'शैक्षिक संदर्भ — अष्टकूट एवं दोष मार्गदर्शन (Educational Guide)' : 'Educational Guide — Understanding Ashtakoota & Doshas',
      { bold: true, size: 8.3, color: BRAND.brown, gapAfter: 1.5 }
    );
    pdf.drawBulletList(eduItems, BRAND.gold, { size: 7.4, itemGap: 1.8, gapAfter: 2.5 });

    if (report.methodologyNotes.length > 0) {
      pdf.drawParagraph(copy.methodologyNoteTitle, { bold: true, size: 8.3, color: BRAND.brown, gapAfter: 1.5 });
      pdf.drawBulletList(report.methodologyNotes, BRAND.gold, { size: 7.4, itemGap: 1.8, gapAfter: 2.5 });
    }

    pdf.drawBulletList(report.limitations, BRAND.brownSoft, { size: 7.35, itemGap: 1.8, gapAfter: 3 });

    // Dynamic-height Consultation CTA box + Disclaimer kept together cleanly
    const ctaTitleH = measureSafeMixedTextHeight(doc, fonts, copy.pdfCtaTitle, CONTENT_W - 24, {
      bold: true,
      size: 8.8,
      lineGap: 1.4,
    });
    const ctaBodyH = measureSafeMixedTextHeight(doc, fonts, copy.pdfCtaBody, CONTENT_W - 24, {
      size: 7.8,
      lineGap: 1.5,
    });
    const ctaH = ctaTitleH + ctaBodyH + 20;
    const disclaimerText = `${copy.pdfDisclaimerPrefix}: ${report.disclaimer}`;
    const disclaimerH = measureSafeMixedTextHeight(doc, fonts, disclaimerText, CONTENT_W, {
      italic: true,
      size: 7.4,
      lineGap: 1.5,
    });
    pdf.ensureSpace(ctaH + disclaimerH + 14);

    const ctaY = pdf.y;
    doc.save();
    doc
      .lineWidth(0.9)
      .roundedRect(MARGIN_X, ctaY, CONTENT_W, ctaH, 5)
      .fillAndStroke(BRAND.creamWarm, BRAND.gold);
    doc.restore();
    drawSafeMixedText(doc, fonts, copy.pdfCtaTitle, MARGIN_X + 12, ctaY + 8, {
      bold: true,
      size: 8.8,
      color: BRAND.brown,
      width: CONTENT_W - 24,
      lineGap: 1.4,
    });
    drawSafeMixedText(doc, fonts, copy.pdfCtaBody, MARGIN_X + 12, ctaY + 11 + ctaTitleH, {
      size: 7.8,
      color: BRAND.text,
      width: CONTENT_W - 24,
      lineGap: 1.5,
    });
    pdf.y = ctaY + ctaH + 8;

    pdf.drawParagraph(disclaimerText, {
      italic: true,
      size: 7.4,
      color: BRAND.muted,
      gapAfter: 2,
    });

    // =========================================================================
    // 9. RUNNING HEADER (PAGES 2+) & FOOTER (ALL PAGES)
    // =========================================================================
    const range = doc.bufferedPageRange();
    const totalPages = range.count;

    for (let i = 0; i < totalPages; i++) {
      doc.switchToPage(range.start + i);
      const pageNum = i + 1;

      if (pageNum > 1) {
        doc.save();
        doc.rect(0, 0, PAGE_W, HEADER_H - 4).fill(BRAND.creamWarm);
        doc
          .moveTo(MARGIN_X, HEADER_H - 4)
          .lineTo(PAGE_W - MARGIN_X, HEADER_H - 4)
          .lineWidth(0.65)
          .stroke(BRAND.goldBorder);
        doc.restore();

        drawSafeMixedText(doc, fonts, copy.pdfHeaderLeft, MARGIN_X, 13, {
          bold: true,
          size: 8.0,
          color: BRAND.brown,
          width: CONTENT_W * 0.58,
        });
        drawSafeMixedText(
          doc,
          fonts,
          `${report.groom.fullName} & ${report.bride.fullName} (${report.totalScore}/36)`,
          MARGIN_X + CONTENT_W * 0.58,
          13,
          {
            size: 7.8,
            color: BRAND.muted,
            width: CONTENT_W * 0.42,
            align: 'right',
          }
        );
      }

      const footerY = PAGE_H - FOOTER_H + 6;
      doc.save();
      doc
        .moveTo(MARGIN_X, footerY - 5)
        .lineTo(PAGE_W - MARGIN_X, footerY - 5)
        .lineWidth(0.55)
        .stroke(BRAND.rule);
      doc.restore();

      drawSafeMixedText(doc, fonts, copy.pdfFooterLeft, MARGIN_X, footerY, {
        size: 7.0,
        color: BRAND.muted,
        width: CONTENT_W * 0.78,
      });
      drawSafeMixedText(
        doc,
        fonts,
        isHi ? `पृष्ठ ${pageNum} / ${totalPages}` : `Page ${pageNum} of ${totalPages}`,
        MARGIN_X + CONTENT_W * 0.78,
        footerY,
        {
          bold: true,
          size: 7.4,
          color: BRAND.brown,
          width: CONTENT_W * 0.22,
          align: 'right',
        }
      );
    }

    doc.end();
  });
}
