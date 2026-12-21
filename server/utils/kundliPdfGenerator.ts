/**
 * Canonical ASTRO MILAAN Free Janam Kundli PDF Report Generator.
 *
 * Uses PDFKit with embedded TrueType Unicode fonts (NotoSans + NotoSansDevanagari)
 * so English, Hindi (Devanagari), Sanskrit terms, gemstone names, and astronomical
 * symbols render cleanly without corruption, clipping, or overlapping.
 *
 * Consumes ONLY the single canonical `CanonicalKundliReport` object so screen,
 * print, and downloadable PDF outputs remain 100% consistent.
 */

import fs from 'fs';
import PDFDocument from 'pdfkit';
import { CanonicalKundliReport, DivisionalChartEntry } from '../../src/utils/kundli/types';
import { SHODASHVARGA_DEFS } from '../../src/utils/kundli/vedic';
import { computeSookshmasForPratyantar } from '../../src/utils/kundli/dasha';
import {
  PLANET_ABBR,
  buildMoonChart,
  buildTransitChart,
  buildKpBhavChalitChart,
  buildAshtakvargaCharts,
  AshtakvargaChartDataset,
} from '../../src/utils/kundli/chartHelpers';

export interface KundliPdfOptions {
  chartStyle?: 'north' | 'south';
  generatedAt?: Date;
}

export const BRAND = {
  brown: '#6B2B12',
  brownSoft: '#85420E',
  gold: '#D98A12',
  goldBright: '#FFC43D',
  goldBorder: '#E5BE67',
  cream: '#FFFDF7',
  creamWarm: '#FFF6DF',
  creamAlt: '#FAF2DF',
  text: '#3A281E',
  muted: '#6B5748',
  white: '#FFFFFF',
  green: '#166534',
  greenBg: '#DCFCE7',
  amber: '#92400E',
  amberBg: '#FEF3C7',
  red: '#991B1B',
  rule: '#E6CFA0',
};

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 38;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const HEADER_H = 44;
const FOOTER_H = 36;
const CONTENT_TOP = 54;
const CONTENT_BOTTOM = PAGE_H - FOOTER_H - 12;

const SIGN_SHORT = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

const SOUTH_CELLS: Array<{ signIdx: number; col: number; row: number }> = [
  { signIdx: 11, col: 0, row: 0 },
  { signIdx: 0, col: 1, row: 0 },
  { signIdx: 1, col: 2, row: 0 },
  { signIdx: 2, col: 3, row: 0 },
  { signIdx: 10, col: 0, row: 1 },
  { signIdx: 3, col: 3, row: 1 },
  { signIdx: 9, col: 0, row: 2 },
  { signIdx: 4, col: 3, row: 2 },
  { signIdx: 8, col: 0, row: 3 },
  { signIdx: 7, col: 1, row: 3 },
  { signIdx: 6, col: 2, row: 3 },
  { signIdx: 5, col: 3, row: 3 },
];

export interface FontRegistry {
  regular: string;
  bold: string;
  italic: string;
  devaRegular: string;
  devaBold: string;
  hasUnicodeFonts: boolean;
}

const FONT_CANDIDATES = {
  regular: [
    '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  ],
  bold: [
    '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
  ],
  italic: [
    '/usr/share/fonts/truetype/noto/NotoSans-Italic.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Oblique.ttf',
  ],
  devaRegular: [
    '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf',
    '/usr/share/fonts/truetype/noto/NotoSerifDevanagari-Regular.ttf',
  ],
  devaBold: [
    '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf',
    '/usr/share/fonts/truetype/noto/NotoSerifDevanagari-Bold.ttf',
  ],
};

function findExistingFont(paths: string[]): string | null {
  for (const p of paths) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      // ignore fs access errors
    }
  }
  return null;
}

export function registerPdfFonts(doc: PDFKit.PDFDocument): FontRegistry {
  const regPath = findExistingFont(FONT_CANDIDATES.regular);
  const boldPath = findExistingFont(FONT_CANDIDATES.bold);
  const italicPath = findExistingFont(FONT_CANDIDATES.italic);
  const devaRegPath = findExistingFont(FONT_CANDIDATES.devaRegular);
  const devaBoldPath = findExistingFont(FONT_CANDIDATES.devaBold);

  const regular = regPath ? 'AM-Sans' : 'Helvetica';
  const bold = boldPath ? 'AM-Sans-Bold' : 'Helvetica-Bold';
  const italic = italicPath ? 'AM-Sans-Italic' : 'Helvetica-Oblique';
  const devaRegular = devaRegPath ? 'AM-Deva' : regular;
  const devaBold = devaBoldPath ? 'AM-Deva-Bold' : (devaRegPath ? 'AM-Deva' : bold);

  if (regPath) doc.registerFont('AM-Sans', regPath);
  if (boldPath) doc.registerFont('AM-Sans-Bold', boldPath);
  if (italicPath) doc.registerFont('AM-Sans-Italic', italicPath);
  if (devaRegPath) doc.registerFont('AM-Deva', devaRegPath);
  if (devaBoldPath) doc.registerFont('AM-Deva-Bold', devaBoldPath);

  return {
    regular,
    bold,
    italic,
    devaRegular,
    devaBold,
    hasUnicodeFonts: Boolean(regPath && devaRegPath),
  };
}

const DEVA_REGEX = /[\u0900-\u097F]/;

interface ScriptRun {
  text: string;
  isDeva: boolean;
}

/**
 * Splits a mixed English + Devanagari string into contiguous font runs so
 * NotoSans handles Latin/symbols and NotoSansDevanagari handles Hindi/Sanskrit.
 */
function segmentScriptRuns(raw: string): ScriptRun[] {
  const text = String(raw ?? '');
  if (!text) return [];
  if (!DEVA_REGEX.test(text)) {
    return [{ text, isDeva: false }];
  }

  const runs: ScriptRun[] = [];
  // Group Devanagari characters together with internal spaces between Devanagari words
  const tokenRegex = /([\u0900-\u097F\u200C\u200D]+(?:\s+[\u0900-\u097F\u200C\u200D]+)*)|([^\u0900-\u097F]+)/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match[1]) {
      runs.push({ text: match[1], isDeva: true });
    } else if (match[2]) {
      runs.push({ text: match[2], isDeva: false });
    }
  }
  return runs;
}

interface TextDrawOptions {
  width?: number;
  align?: 'left' | 'center' | 'right' | 'justify';
  bold?: boolean;
  italic?: boolean;
  size?: number;
  color?: string;
  lineGap?: number;
  lineBreak?: boolean;
}

export function drawMixedText(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  rawText: string,
  x: number,
  y: number,
  opts: TextDrawOptions = {}
): number {
  const text = String(rawText ?? '');
  const size = opts.size ?? 8.5;
  const color = opts.color ?? BRAND.text;
  const lineGap = opts.lineGap ?? 1.8;
  const align = opts.align ?? 'left';
  const lineBreak = opts.lineBreak ?? true;

  const latinFont = opts.bold ? fonts.bold : opts.italic ? fonts.italic : fonts.regular;
  const devaFont = opts.bold ? fonts.devaBold : fonts.devaRegular;

  doc.fillColor(color).fontSize(size);

  if (!DEVA_REGEX.test(text)) {
    doc.font(latinFont);
    const pdfOpts: PDFKit.Mixins.TextOptions = {
      align,
      lineGap,
      lineBreak,
    };
    if (opts.width !== undefined) pdfOpts.width = opts.width;
    doc.text(text, x, y, pdfOpts);
    return doc.y;
  }

  const runs = segmentScriptRuns(text);
  if (runs.length === 0) return y;

  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    const isLast = i === runs.length - 1;
    doc.font(run.isDeva ? devaFont : latinFont).fontSize(size).fillColor(color);
    if (i === 0) {
      const pdfOpts: PDFKit.Mixins.TextOptions = {
        align,
        lineGap,
        lineBreak,
        continued: !isLast,
      };
      if (opts.width !== undefined) pdfOpts.width = opts.width;
      doc.text(run.text, x, y, pdfOpts);
    } else {
      doc.text(run.text, {
        align,
        lineGap,
        lineBreak,
        continued: !isLast,
      });
    }
  }
  return doc.y;
}

export function measureMixedTextHeight(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  rawText: string,
  width: number,
  opts: { bold?: boolean; italic?: boolean; size?: number; lineGap?: number } = {}
): number {
  const text = String(rawText ?? '');
  if (!text) return (opts.size ?? 8.5) * 1.25;
  const size = opts.size ?? 8.5;
  const lineGap = opts.lineGap ?? 1.8;
  const hasDeva = DEVA_REGEX.test(text);
  const fontName = hasDeva
    ? (opts.bold ? fonts.devaBold : fonts.devaRegular)
    : (opts.bold ? fonts.bold : opts.italic ? fonts.italic : fonts.regular);

  doc.font(fontName).fontSize(size);
  const measured = doc.heightOfString(text, { width: Math.max(12, width), lineGap });
  // Devanagari diacritics/matras benefit from a modest vertical safety margin
  return hasDeva ? Math.ceil(measured * 1.14) : Math.ceil(measured);
}

function formatPlanetToken(p: string): string {
  if (PLANET_ABBR[p]) return PLANET_ABBR[p];
  if (/^[A-Z][a-z]{1,2}(\(R\)|\[B\d{1,2}\])*$/.test(p)) return p;
  return p.slice(0, 2);
}

function chunkTokens(tokens: string[], perLine: number): string[] {
  const lines: string[] = [];
  for (let i = 0; i < tokens.length; i += perLine) {
    lines.push(tokens.slice(i, i + perLine).join(' '));
  }
  return lines.slice(0, 3);
}

function formatTimestamp(date: Date): string {
  const iso = date.toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

class PdfLayoutContext {
  public y: number = CONTENT_TOP;

  constructor(
    public readonly doc: PDFKit.PDFDocument,
    public readonly fonts: FontRegistry
  ) {}

  public addPage(): void {
    this.doc.addPage();
    this.y = CONTENT_TOP;
  }

  public ensureSpace(neededHeight: number): void {
    if (this.y + neededHeight > CONTENT_BOTTOM) {
      this.addPage();
    }
  }

  public drawSectionBanner(title: string, subtitle?: string): void {
    const h = subtitle ? 31 : 22;
    this.ensureSpace(h + 36);

    const y = this.y;
    this.doc.save();
    this.doc.roundedRect(MARGIN_X, y, CONTENT_W, h, 4).fill(BRAND.creamWarm);
    this.doc.rect(MARGIN_X, y, 4, h).fill(BRAND.gold);
    this.doc.roundedRect(MARGIN_X, y, CONTENT_W, h, 4).lineWidth(0.6).stroke(BRAND.goldBorder);
    this.doc.restore();

    drawMixedText(this.doc, this.fonts, title, MARGIN_X + 11, y + 5, {
      bold: true,
      size: 10.5,
      color: BRAND.brown,
      width: CONTENT_W - 18,
    });
    if (subtitle) {
      drawMixedText(this.doc, this.fonts, subtitle, MARGIN_X + 11, y + 18, {
        size: 7.4,
        color: BRAND.muted,
        width: CONTENT_W - 18,
      });
    }
    this.y = y + h + 8;
  }

  public drawSubHeading(title: string): void {
    this.ensureSpace(22);
    const y = this.y;
    drawMixedText(this.doc, this.fonts, title, MARGIN_X, y, {
      bold: true,
      size: 9.2,
      color: BRAND.brown,
      width: CONTENT_W,
    });
    this.doc
      .save()
      .moveTo(MARGIN_X, y + 13)
      .lineTo(MARGIN_X + CONTENT_W, y + 13)
      .lineWidth(0.5)
      .stroke(BRAND.rule)
      .restore();
    this.y = y + 17;
  }

  public drawInfoNote(text: string, variant: 'info' | 'warn' = 'info'): void {
    const pad = 7;
    const textH = measureMixedTextHeight(this.doc, this.fonts, text, CONTENT_W - pad * 2 - 4, {
      size: 7.6,
      lineGap: 1.5,
    });
    const boxH = textH + pad * 2;
    this.ensureSpace(boxH + 6);

    const y = this.y;
    this.doc.save();
    this.doc
      .roundedRect(MARGIN_X, y, CONTENT_W, boxH, 4)
      .fill(variant === 'warn' ? BRAND.amberBg : BRAND.creamWarm)
      .lineWidth(0.6)
      .stroke(variant === 'warn' ? '#D97706' : BRAND.goldBorder);
    this.doc.restore();

    drawMixedText(this.doc, this.fonts, text, MARGIN_X + pad, y + pad, {
      size: 7.6,
      color: variant === 'warn' ? BRAND.amber : BRAND.text,
      width: CONTENT_W - pad * 2,
      lineGap: 1.5,
    });
    this.y = y + boxH + 7;
  }

  /**
   * Dynamic-height table renderer:
   * - Measures every wrapped cell so zero text is ever clipped or truncated.
   * - Keeps rows atomic across page breaks and repeats headers automatically.
   */
  public drawTable(
    headers: string[],
    rows: Array<{ cells: string[]; highlight?: boolean; boldRow?: boolean }>,
    colWidths: number[],
    options: {
      fontSize?: number;
      headerFontSize?: number;
      aligns?: Array<'left' | 'center' | 'right'>;
      cellPadX?: number;
      cellPadY?: number;
      startX?: number;
    } = {}
  ): void {
    const fontSize = options.fontSize ?? 7.5;
    const headerFontSize = options.headerFontSize ?? 7.4;
    const aligns = options.aligns ?? headers.map(() => 'left');
    const padX = options.cellPadX ?? 4;
    const padY = options.cellPadY ?? 4;
    const startX = options.startX ?? MARGIN_X;
    const totalW = colWidths.reduce((a, b) => a + b, 0);

    const headerH =
      Math.max(
        13,
        ...headers.map((h, i) =>
          measureMixedTextHeight(this.doc, this.fonts, h, colWidths[i] - padX * 2, {
            bold: true,
            size: headerFontSize,
            lineGap: 1.2,
          })
        )
      ) +
      padY * 2;

    const renderHeader = () => {
      const y = this.y;
      this.doc.save();
      this.doc.rect(startX, y, totalW, headerH).fill(BRAND.brown);
      this.doc.restore();

      let cx = startX;
      headers.forEach((h, i) => {
        drawMixedText(this.doc, this.fonts, h, cx + padX, y + padY, {
          bold: true,
          size: headerFontSize,
          color: BRAND.white,
          width: colWidths[i] - padX * 2,
          align: aligns[i] ?? 'left',
          lineGap: 1.2,
        });
        cx += colWidths[i];
      });
      this.y = y + headerH;
    };

    // Ensure header + at least first row fit on current page
    const firstRowH =
      rows.length > 0
        ? Math.max(
            12,
            ...rows[0].cells.map((c, i) =>
              measureMixedTextHeight(this.doc, this.fonts, c, colWidths[i] - padX * 2, {
                bold: rows[0].boldRow || i === 0,
                size: fontSize,
                lineGap: 1.3,
              })
            )
          ) +
          padY * 2
        : 18;

    this.ensureSpace(headerH + firstRowH + 4);
    renderHeader();

    rows.forEach((row, rIdx) => {
      const cellHeights = row.cells.map((cell, i) =>
        measureMixedTextHeight(this.doc, this.fonts, cell, colWidths[i] - padX * 2, {
          bold: Boolean(row.boldRow || row.highlight || i === 0),
          size: fontSize,
          lineGap: 1.3,
        })
      );
      const rowH = Math.max(12, ...cellHeights) + padY * 2;

      if (this.y + rowH > CONTENT_BOTTOM) {
        this.addPage();
        renderHeader();
      }

      const y = this.y;
      this.doc.save();
      const fill = row.highlight
        ? '#FCEEC5'
        : row.boldRow
        ? BRAND.creamWarm
        : rIdx % 2 === 0
        ? BRAND.cream
        : BRAND.creamAlt;
      this.doc.rect(startX, y, totalW, rowH).fill(fill);
      this.doc
        .rect(startX, y, totalW, rowH)
        .lineWidth(0.35)
        .stroke(BRAND.rule);
      this.doc.restore();

      let cx = startX;
      row.cells.forEach((cell, i) => {
        drawMixedText(this.doc, this.fonts, cell, cx + padX, y + padY, {
          bold: Boolean(row.boldRow || row.highlight || i === 0),
          size: fontSize,
          color: row.highlight || i === 0 ? BRAND.brown : BRAND.text,
          width: colWidths[i] - padX * 2,
          align: aligns[i] ?? 'left',
          lineGap: 1.3,
        });
        cx += colWidths[i];
      });

      this.y = y + rowH;
    });

    this.y += 8;
  }

  public drawTextCard(title: string, body: string, badge?: string): void {
    const pad = 8;
    const innerW = CONTENT_W - pad * 2;
    const titleH = measureMixedTextHeight(this.doc, this.fonts, title, innerW - (badge ? 90 : 0), {
      bold: true,
      size: 8.8,
      lineGap: 1.4,
    });
    const bodyH = measureMixedTextHeight(this.doc, this.fonts, body, innerW, {
      size: 8,
      lineGap: 2,
    });
    const totalH = pad + titleH + 4 + bodyH + pad;

    this.ensureSpace(totalH + 6);
    const y = this.y;

    this.doc.save();
    this.doc
      .roundedRect(MARGIN_X, y, CONTENT_W, totalH, 4)
      .fill(BRAND.cream)
      .lineWidth(0.6)
      .stroke(BRAND.goldBorder);
    this.doc.restore();

    drawMixedText(this.doc, this.fonts, title, MARGIN_X + pad, y + pad, {
      bold: true,
      size: 8.8,
      color: BRAND.brown,
      width: innerW - (badge ? 90 : 0),
      lineGap: 1.4,
    });

    if (badge) {
      drawMixedText(this.doc, this.fonts, badge, MARGIN_X + CONTENT_W - pad - 86, y + pad, {
        bold: true,
        size: 7.2,
        color: BRAND.brownSoft,
        width: 86,
        align: 'right',
      });
    }

    drawMixedText(this.doc, this.fonts, body, MARGIN_X + pad, y + pad + titleH + 3, {
      size: 8,
      color: BRAND.text,
      width: innerW,
      lineGap: 2,
    });

    this.y = y + totalH + 6;
  }
}

/**
 * Vector Kundli Chart Renderer (supports BOTH North Indian diamond and South Indian 4x4 grid).
 * Handles all 16 Shodashvarga divisional charts plus Moon, Transit, and KP Bhav Chalit charts.
 */
export function drawVectorKundliChart(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  chart: DivisionalChartEntry & { houseSignNumbers?: Record<number, number>; centerLabel?: string },
  x: number,
  y: number,
  size: number,
  style: 'north' | 'south',
  captionTitle: string,
  captionSub?: string
): number {
  const hasAsc = chart.ascendantSignIndex !== null;
  const effectiveStyle: 'north' | 'south' = hasAsc ? style : 'south';

  // Title above chart
  drawMixedText(doc, fonts, captionTitle, x, y, {
    bold: true,
    size: 8.2,
    color: BRAND.brown,
    width: size,
    align: 'center',
  });
  const chartTop = y + 12;

  doc.save();
  doc.rect(x, chartTop, size, size).fill(BRAND.cream).lineWidth(1.1).stroke(BRAND.gold);

  if (effectiveStyle === 'north' && hasAsc) {
    // Diagonals
    doc.moveTo(x, chartTop).lineTo(x + size, chartTop + size).lineWidth(0.75).stroke(BRAND.gold);
    doc.moveTo(x + size, chartTop).lineTo(x, chartTop + size).lineWidth(0.75).stroke(BRAND.gold);
    // Inner diamond
    const mid = size / 2;
    doc
      .moveTo(x + mid, chartTop)
      .lineTo(x + size, chartTop + mid)
      .lineTo(x + mid, chartTop + size)
      .lineTo(x, chartTop + mid)
      .closePath()
      .lineWidth(0.95)
      .stroke(BRAND.gold);
    doc.restore();

    const coords: Array<{ h: number; sx: number; sy: number; px: number; py: number; isDiamond: boolean }> = [
      { h: 1, sx: 0.5, sy: 0.40, px: 0.5, py: 0.22, isDiamond: true },
      { h: 2, sx: 0.25, sy: 0.18, px: 0.25, py: 0.08, isDiamond: false },
      { h: 3, sx: 0.17, sy: 0.25, px: 0.085, py: 0.25, isDiamond: false },
      { h: 4, sx: 0.40, sy: 0.5, px: 0.22, py: 0.5, isDiamond: true },
      { h: 5, sx: 0.17, sy: 0.75, px: 0.085, py: 0.75, isDiamond: false },
      { h: 6, sx: 0.25, sy: 0.82, px: 0.25, py: 0.915, isDiamond: false },
      { h: 7, sx: 0.5, sy: 0.60, px: 0.5, py: 0.78, isDiamond: true },
      { h: 8, sx: 0.75, sy: 0.82, px: 0.75, py: 0.915, isDiamond: false },
      { h: 9, sx: 0.83, sy: 0.75, px: 0.915, py: 0.75, isDiamond: false },
      { h: 10, sx: 0.60, sy: 0.5, px: 0.78, py: 0.5, isDiamond: true },
      { h: 11, sx: 0.83, sy: 0.25, px: 0.915, py: 0.25, isDiamond: false },
      { h: 12, sx: 0.75, sy: 0.18, px: 0.75, py: 0.08, isDiamond: false },
    ];

    const signFontSize = Math.max(5.8, size * 0.04);
    for (const c of coords) {
      const signNum =
        chart.houseSignNumbers?.[c.h] ??
        ((chart.ascendantSignIndex! + c.h - 1) % 12) + 1;

      doc
        .font(fonts.bold)
        .fontSize(signFontSize)
        .fillColor(BRAND.gold)
        .text(String(signNum), x + c.sx * size - 10, chartTop + c.sy * size - signFontSize / 2, {
          width: 20,
          align: 'center',
          lineBreak: false,
        });

      const tokens = (chart.houseMap[c.h] || []).map(formatPlanetToken);
      if (tokens.length > 0) {
        const hasLong = tokens.some(t => t.length > 3);
        const perLine = c.isDiamond ? (hasLong ? 2 : 3) : (hasLong ? 1 : 2);
        const lines = chunkTokens(tokens, perLine);
        const pFontSize = Math.max(5.5, size * (hasLong ? 0.036 : lines.length >= 3 ? 0.038 : 0.043));
        const lineStep = pFontSize + 1.4;
        const boxW = c.isDiamond ? size * 0.34 : size * 0.24;
        const blockH = lines.length * lineStep;
        const startY = chartTop + c.py * size - blockH / 2;

        lines.forEach((line, lIdx) => {
          doc
            .font(fonts.bold)
            .fontSize(pFontSize)
            .fillColor(c.h === 1 ? BRAND.red : BRAND.brown)
            .text(line, x + c.px * size - boxW / 2, startY + lIdx * lineStep, {
              width: boxW,
              align: 'center',
              lineBreak: false,
            });
        });
      }
    }
  } else {
    // South Indian 4x4 Fixed-Sign Grid
    const cell = size / 4;
    doc.restore();

    for (const sc of SOUTH_CELLS) {
      const cx = x + sc.col * cell;
      const cy = chartTop + sc.row * cell;
      const isAsc = chart.ascendantSignIndex === sc.signIdx;

      doc.save();
      doc
        .rect(cx, cy, cell, cell)
        .fill(isAsc ? BRAND.amberBg : BRAND.cream)
        .lineWidth(0.65)
        .stroke(BRAND.gold);
      if (isAsc) {
        doc
          .moveTo(cx, cy + cell * 0.24)
          .lineTo(cx + cell * 0.24, cy)
          .lineWidth(1.1)
          .stroke(BRAND.red);
      }
      doc.restore();

      const signFs = Math.max(5.2, cell * 0.14);
      doc
        .font(fonts.bold)
        .fontSize(signFs)
        .fillColor(BRAND.gold)
        .text(SIGN_SHORT[sc.signIdx], cx + 2.5, cy + 2, { lineBreak: false });

      const tokens = (chart.signMap[sc.signIdx] || []).map(formatPlanetToken);
      if (tokens.length > 0) {
        const hasLong = tokens.some(t => t.length > 3);
        const perLine = hasLong ? 2 : 3;
        const lines = chunkTokens(tokens, perLine);
        const pFs = Math.max(5.2, cell * (hasLong ? 0.14 : 0.165));
        const lineStep = pFs + 1.4;
        const startY = cy + cell * 0.34;
        lines.forEach((line, lIdx) => {
          doc
            .font(fonts.bold)
            .fontSize(pFs)
            .fillColor(BRAND.brown)
            .text(line, cx + 1.5, startY + lIdx * lineStep, {
              width: cell - 3,
              align: 'center',
              lineBreak: false,
            });
        });
      }
    }

    // Center info box
    doc.save();
    doc
      .rect(x + cell, chartTop + cell, cell * 2, cell * 2)
      .fill(BRAND.creamWarm)
      .lineWidth(0.8)
      .stroke(BRAND.gold);
    doc.restore();

    const centerCode = chart.centerLabel || chart.code;
    const ascLabel = chart.ascendantSign
      ? `${chart.code === 'MOON' ? 'Mo' : 'Asc'}: ${chart.ascendantSign}`
      : 'Sign-Only';
    doc
      .font(fonts.bold)
      .fontSize(Math.max(7.5, size * 0.055))
      .fillColor(BRAND.brown)
      .text(centerCode, x + cell + 4, chartTop + cell + cell * 0.62, {
        width: cell * 2 - 8,
        align: 'center',
        lineBreak: false,
      });
    doc
      .font(fonts.regular)
      .fontSize(Math.max(5.8, size * 0.036))
      .fillColor(BRAND.brownSoft)
      .text(ascLabel, x + cell + 4, chartTop + cell + cell * 1.05, {
        width: cell * 2 - 8,
        align: 'center',
        lineBreak: false,
      });
  }

  let bottomY = chartTop + size + 3;
  if (captionSub) {
    drawMixedText(doc, fonts, captionSub, x, bottomY, {
      size: 6.5,
      color: BRAND.muted,
      width: size,
      align: 'center',
      lineGap: 1,
    });
    bottomY += measureMixedTextHeight(doc, fonts, captionSub, size, { size: 6.5, lineGap: 1 }) + 2;
  }
  return bottomY;
}

/**
 * Vector Ashtakvarga Bindu Chart Renderer (supports BOTH North Indian and South Indian).
 */
function drawVectorAshtakvargaChart(
  doc: PDFKit.PDFDocument,
  fonts: FontRegistry,
  dataset: AshtakvargaChartDataset,
  x: number,
  y: number,
  size: number,
  style: 'north' | 'south',
  captionTitle: string
): number {
  const effectiveStyle: 'north' | 'south' =
    dataset.includesLagna && dataset.ascendantSignIndex !== null ? style : 'south';

  drawMixedText(doc, fonts, `${captionTitle}  (Σ ${dataset.total})`, x, y, {
    bold: true,
    size: 7.8,
    color: BRAND.brown,
    width: size,
    align: 'center',
  });
  const chartTop = y + 11.5;

  const valueColor = (val: number) =>
    val >= dataset.strongThreshold
      ? BRAND.green
      : val >= dataset.averageThreshold
      ? BRAND.brown
      : BRAND.amber;

  if (effectiveStyle === 'north') {
    const ascIdx = dataset.ascendantSignIndex ?? 0;
    const mid = size / 2;
    doc.save();
    doc.rect(x, chartTop, size, size).fill(BRAND.cream).lineWidth(1).stroke(BRAND.gold);
    doc.moveTo(x, chartTop).lineTo(x + size, chartTop + size).lineWidth(0.7).stroke(BRAND.gold);
    doc.moveTo(x + size, chartTop).lineTo(x, chartTop + size).lineWidth(0.7).stroke(BRAND.gold);
    doc
      .moveTo(x + mid, chartTop)
      .lineTo(x + size, chartTop + mid)
      .lineTo(x + mid, chartTop + size)
      .lineTo(x, chartTop + mid)
      .closePath()
      .lineWidth(0.9)
      .stroke(BRAND.gold);
    doc.restore();

    const coords: Array<{ h: number; sx: number; sy: number; bx: number; by: number }> = [
      { h: 1, sx: 0.5, sy: 0.16, bx: 0.5, by: 0.27 },
      { h: 2, sx: 0.25, sy: 0.06, bx: 0.25, by: 0.13 },
      { h: 3, sx: 0.07, sy: 0.20, bx: 0.12, by: 0.265 },
      { h: 4, sx: 0.14, sy: 0.50, bx: 0.26, by: 0.50 },
      { h: 5, sx: 0.07, sy: 0.70, bx: 0.12, by: 0.765 },
      { h: 6, sx: 0.25, sy: 0.84, bx: 0.25, by: 0.92 },
      { h: 7, sx: 0.5, sy: 0.67, bx: 0.5, by: 0.77 },
      { h: 8, sx: 0.75, sy: 0.84, bx: 0.75, by: 0.92 },
      { h: 9, sx: 0.93, sy: 0.70, bx: 0.88, by: 0.765 },
      { h: 10, sx: 0.86, sy: 0.50, bx: 0.74, by: 0.50 },
      { h: 11, sx: 0.93, sy: 0.20, bx: 0.88, by: 0.265 },
      { h: 12, sx: 0.75, sy: 0.06, bx: 0.75, by: 0.13 },
    ];

    const sFs = Math.max(5.2, size * 0.036);
    const bFs = Math.max(7.5, size * 0.068);
    for (const c of coords) {
      const signNum = ((ascIdx + c.h - 1) % 12) + 1;
      const val = dataset.houseBindus[c.h] ?? 0;

      doc
        .font(fonts.bold)
        .fontSize(sFs)
        .fillColor(BRAND.gold)
        .text(String(signNum), x + c.sx * size - 8, chartTop + c.sy * size - sFs / 2, {
          width: 16,
          align: 'center',
          lineBreak: false,
        });

      doc
        .font(fonts.bold)
        .fontSize(bFs)
        .fillColor(valueColor(val))
        .text(String(val), x + c.bx * size - 14, chartTop + c.by * size - bFs / 2, {
          width: 28,
          align: 'center',
          lineBreak: false,
        });
    }

    // Center Total pill
    const badgeW = Math.max(32, size * 0.22);
    const badgeH = Math.max(13, size * 0.085);
    doc.save();
    doc
      .roundedRect(x + mid - badgeW / 2, chartTop + mid - badgeH / 2, badgeW, badgeH, 3)
      .fill(BRAND.creamWarm)
      .lineWidth(0.7)
      .stroke(BRAND.gold);
    doc.restore();

    doc
      .font(fonts.bold)
      .fontSize(Math.max(5.8, size * 0.038))
      .fillColor(BRAND.brown)
      .text(`Σ ${dataset.total}`, x + mid - badgeW / 2, chartTop + mid - badgeH * 0.34, {
        width: badgeW,
        align: 'center',
        lineBreak: false,
      });
  } else {
    const cell = size / 4;
    for (const sc of SOUTH_CELLS) {
      const cx = x + sc.col * cell;
      const cy = chartTop + sc.row * cell;
      const val = dataset.signBindus[sc.signIdx] ?? 0;
      const isAsc = dataset.ascendantSignIndex === sc.signIdx;
      const fill = isAsc
        ? '#FCEEC5'
        : val >= dataset.strongThreshold
        ? BRAND.greenBg
        : val >= dataset.averageThreshold
        ? BRAND.creamWarm
        : BRAND.amberBg;

      doc.save();
      doc.rect(cx, cy, cell, cell).fill(fill).lineWidth(0.65).stroke(BRAND.gold);
      if (isAsc) {
        doc.moveTo(cx, cy + cell * 0.24).lineTo(cx + cell * 0.24, cy).lineWidth(1).stroke(BRAND.red);
      }
      doc.restore();

      doc
        .font(fonts.bold)
        .fontSize(Math.max(5, cell * 0.14))
        .fillColor(BRAND.brownSoft)
        .text(SIGN_SHORT[sc.signIdx], cx + 2.5, cy + 2, { lineBreak: false });

      const vFs = Math.max(8, cell * 0.32);
      doc
        .font(fonts.bold)
        .fontSize(vFs)
        .fillColor(valueColor(val))
        .text(String(val), cx, cy + cell * 0.36, {
          width: cell,
          align: 'center',
          lineBreak: false,
        });
    }

    // Center block
    doc.save();
    doc
      .rect(x + cell, chartTop + cell, cell * 2, cell * 2)
      .fill(BRAND.cream)
      .lineWidth(0.8)
      .stroke(BRAND.gold);
    doc.restore();

    doc
      .font(fonts.bold)
      .fontSize(Math.max(7.2, size * 0.05))
      .fillColor(BRAND.brown)
      .text(
        dataset.id === 'SAV' ? 'SAV' : dataset.id.replace('BAV-', ''),
        x + cell + 4,
        chartTop + cell + cell * 0.6,
        { width: cell * 2 - 8, align: 'center', lineBreak: false }
      );
    doc
      .font(fonts.bold)
      .fontSize(Math.max(6, size * 0.038))
      .fillColor(BRAND.brownSoft)
      .text(`Total: ${dataset.total}`, x + cell + 4, chartTop + cell + cell * 1.08, {
        width: cell * 2 - 8,
        align: 'center',
        lineBreak: false,
      });
  }

  return chartTop + size + 5;
}

/**
 * Generates the official ASTRO MILAAN Free Janam Kundli binary PDF buffer
 * directly from the canonical server-computed `CanonicalKundliReport`.
 */
export async function generateKundliPdfBuffer(
  report: CanonicalKundliReport,
  options: KundliPdfOptions = {}
): Promise<Buffer> {
  const chartStyle: 'north' | 'south' = options.chartStyle === 'south' ? 'south' : 'north';
  const generatedAt = options.generatedAt ?? new Date();
  const generatedAtStr = formatTimestamp(generatedAt);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: CONTENT_TOP, bottom: FOOTER_H, left: MARGIN_X, right: MARGIN_X },
      bufferPages: true,
      info: {
        Title: `ASTRO MILAAN Janam Kundli — ${report.birthDetails.fullName}`,
        Author: 'ASTRO MILAAN',
        Subject: 'Vedic Lahiri & KP Janam Kundli Astrological Report',
        Creator: 'ASTRO MILAAN Ephemeris & PDF Engine',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const fonts = registerPdfFonts(doc);
    const ctx = new PdfLayoutContext(doc, fonts);

    const isHi = report.birthDetails.language === 'hi';
    const moonPos = report.planetaryPositions.find(p => p.name === 'Moon');
    const moonChart = buildMoonChart(report);
    const transitChart = buildTransitChart(report);
    const kpBhavChart = buildKpBhavChalitChart(report);
    const ashtakvarga = buildAshtakvargaCharts(report);

    const activeMd = report.mahadashas.find(m => m.isCurrent) ?? null;
    const activeAd = activeMd?.antardashas.find(a => a.isCurrent) ?? null;
    const activePd = activeAd?.pratyantars.find(p => p.isCurrent) ?? null;
    const activeSookshmas = activePd
      ? activePd.sookshmas && activePd.sookshmas.length > 0
        ? activePd.sookshmas
        : computeSookshmasForPratyantar(
            activePd.planet,
            new Date(`${activePd.startIso}T00:00:00Z`).getTime(),
            new Date(`${activePd.endIso}T00:00:00Z`).getTime(),
            generatedAt.getTime()
          )
      : [];
    const activeSookshma = activeSookshmas.find(s => s.isCurrent) ?? null;
    const activeYogini = report.yoginiDashas.find(y => y.isCurrent) ?? null;
    const activeYoginiAd = activeYogini?.antardashas.find(ya => ya.isCurrent) ?? null;

    // =========================================================================
    // PAGE 1: PROFESSIONAL COVER & EXECUTIVE SUMMARY
    // =========================================================================
    const coverTop = 26;
    doc.save();
    doc.roundedRect(MARGIN_X, coverTop, CONTENT_W, 82, 8).fill(BRAND.brown);
    doc.rect(MARGIN_X, coverTop + 76, CONTENT_W, 6).fill(BRAND.goldBright);
    doc.restore();

    drawMixedText(doc, fonts, 'ASTRO MILAAN', MARGIN_X + 18, coverTop + 14, {
      bold: true,
      size: 22,
      color: BRAND.goldBright,
      width: CONTENT_W - 36,
    });
    drawMixedText(
      doc,
      fonts,
      isHi
        ? 'वैदिक जन्म कुंडली एवं केपी ज्योतिष रिपोर्ट — Official Janam Kundli & KP Report'
        : 'Official Vedic Janam Kundli & KP Astrological Report',
      MARGIN_X + 18,
      coverTop + 42,
      {
        bold: true,
        size: 10,
        color: BRAND.white,
        width: CONTENT_W - 36,
      }
    );
    drawMixedText(
      doc,
      fonts,
      `Report Generated: ${generatedAtStr}  •  Chart Style: ${chartStyle === 'north' ? 'North Indian' : 'South Indian'}  •  VSOP87 Geocentric Ephemeris`,
      MARGIN_X + 18,
      coverTop + 58,
      {
        size: 7.5,
        color: '#F5DFB5',
        width: CONTENT_W - 36,
      }
    );

    ctx.y = coverTop + 94;

    // Native Birth Profile & Astronomical Metadata (2-column card)
    const placeLabel = [report.birthDetails.place, report.birthDetails.state, report.birthDetails.country]
      .filter(Boolean)
      .join(', ');
    const tzOffset = report.metadata.timeZoneUsed;
    const birthTimeLabel = report.birthDetails.timeUnknown
      ? 'Unknown (Time-dependent houses withheld)'
      : `${report.birthDetails.tob} (${report.metadata.ianaTimezone}, UTC${tzOffset >= 0 ? '+' : ''}${tzOffset}${report.timeInfo.isDst ? ' DST' : ''})`;

    ctx.drawTable(
      ['Native Birth Profile', 'Details', 'Astronomical Conventions', 'Value'],
      [
        {
          cells: [
            'Full Name',
            report.birthDetails.fullName,
            'Lahiri Ayanamsha',
            `${report.metadata.lahiriAyanamshaDeg.toFixed(4)}° (${report.metadata.ayanamsha})`,
          ],
        },
        {
          cells: [
            'Date of Birth',
            `${report.birthDetails.dob}${report.birthDetails.gender ? ` (${report.birthDetails.gender})` : ''}`,
            'KP Ayanamsha',
            `${report.metadata.kpAyanamshaDeg.toFixed(4)}° (${report.metadata.kpHouseSystem})`,
          ],
        },
        {
          cells: [
            'Time of Birth',
            birthTimeLabel,
            'Julian Day (UT)',
            `${report.metadata.julianDay.toFixed(5)}`,
          ],
        },
        {
          cells: [
            'Place of Birth',
            `${placeLabel} (${report.birthDetails.lat.toFixed(4)}°N, ${report.birthDetails.lng.toFixed(4)}°E)`,
            'Vedic Houses / Node',
            `${report.metadata.vedicHouseSystem} • ${report.metadata.nodeConvention}`,
          ],
        },
        {
          cells: [
            'Report Language',
            isHi ? 'Hindi + English (हिन्दी)' : 'English',
            'Transit (Gochar) Date',
            report.metadata.transitDateUsed,
          ],
        },
      ],
      [88, 174, 108, 145],
      { fontSize: 7.3, headerFontSize: 7.4 }
    );

    if (report.unknownTimeLimitations.isTimeUnknown) {
      ctx.drawInfoNote(
        `Birth Time Unknown Notice: ${report.unknownTimeLimitations.explanation} (${report.unknownTimeLimitations.unavailableFeatures.join(', ')}).`,
        'warn'
      );
    }

    // Executive Snapshot
    ctx.drawSubHeading('Executive Chart Snapshot');
    ctx.drawTable(
      ['Lagna (Ascendant)', 'Moon Sign (Rashi)', 'Birth Nakshatra', 'Active Vimshottari Dasha', 'SAV Total'],
      [
        {
          cells: [
            report.ascendant.available
              ? `${report.ascendant.sign} (${report.ascendant.hindiSign})\n${report.ascendant.degree} • Lord: ${report.ascendant.lord}`
              : 'Unavailable\n(Time Unknown)',
            `${report.moonSign}${moonPos ? ` (${moonPos.hindiSign})` : ''}\nLord: ${report.avakhada.rashiLord}`,
            `${report.panchang.nakshatra}\nPada ${report.panchang.pada} • Lord: ${report.panchang.nakshatraLord}`,
            `${report.currentMahadasha} / ${report.currentAntardasha}${activePd ? ` / ${activePd.planet}` : ''}${activeSookshma ? ` / ${activeSookshma.planet}` : ''}`,
            `${report.savTotal} Bindus\n(${report.ashtakvargaMeta.includesLagna ? 'With Lagna' : 'No Lagna'})`,
          ],
          highlight: true,
        },
      ],
      [108, 100, 106, 128, 73],
      { fontSize: 7.3 }
    );

    // Primary Showcase Charts on Page 1 (D1 Lagna & D9 Navamsa)
    ctx.drawSubHeading(`Primary Birth Charts (${chartStyle === 'north' ? 'North Indian' : 'South Indian'} Style)`);
    const primarySize = 205;
    const primaryGap = 32;
    const primaryStartX = MARGIN_X + (CONTENT_W - (primarySize * 2 + primaryGap)) / 2;
    ctx.ensureSpace(primarySize + 36);
    const p1Y = ctx.y;
    const b1 = drawVectorKundliChart(
      doc,
      fonts,
      report.divisionalChartDetails.D1,
      primaryStartX,
      p1Y,
      primarySize,
      chartStyle,
      'D1 — Lagna / Rashi Chart',
      report.ascendant.available
        ? `Lagna: ${report.ascendant.sign} ${report.ascendant.degree}`
        : 'Sign-only layout (birth time unknown)'
    );
    const b2 = drawVectorKundliChart(
      doc,
      fonts,
      report.divisionalChartDetails.D9,
      primaryStartX + primarySize + primaryGap,
      p1Y,
      primarySize,
      chartStyle,
      'D9 — Navamsa Chart',
      report.divisionalChartDetails.D9.ascendantSign
        ? `Navamsa Lagna: ${report.divisionalChartDetails.D9.ascendantSign}`
        : 'Divisional Lagna unavailable'
    );
    ctx.y = Math.max(b1, b2) + 6;

    // =========================================================================
    // SECTION 1: BASIC KUNDLI, PANCHANG & AVAKHADA CHAKRA
    // =========================================================================
    ctx.addPage();
    ctx.drawSectionBanner(
      '1. BASIC KUNDLI, PANCHANG & AVAKHADA CHAKRA',
      'Astronomical Panchang computations and traditional Avakhada birth attributes'
    );

    ctx.drawTable(
      ['Panchang Attribute', 'Calculated Value', 'Avakhada & Core Identity', 'Calculated Value'],
      [
        {
          cells: [
            'Tithi (Lunar Day)',
            report.panchang.tithi,
            'Lagna & Lagna Lord',
            report.ascendant.available
              ? `${report.ascendant.sign} (${report.ascendant.hindiSign}) ${report.ascendant.degree} • ${report.ascendant.lord}`
              : 'Unavailable (Time Unknown)',
          ],
        },
        {
          cells: [
            'Yoga (Nitya Yoga)',
            report.panchang.yoga,
            'Moon Sign & Sign Lord',
            `${report.moonSign}${moonPos ? ` (${moonPos.hindiSign})` : ''} • ${report.avakhada.rashiLord}`,
          ],
        },
        {
          cells: [
            'Karana',
            report.panchang.karana,
            'Varna / Vashya',
            `${report.avakhada.varna} / ${report.avakhada.vashya}`,
          ],
        },
        {
          cells: [
            'Nakshatra & Pada',
            `${report.panchang.nakshatra} (Pada ${report.panchang.pada})`,
            'Yoni / Gana',
            `${report.avakhada.yoni} / ${report.avakhada.gana}`,
          ],
        },
        {
          cells: [
            'Nakshatra Lord',
            report.panchang.nakshatraLord,
            'Nadi / Tatva',
            `${report.avakhada.nadi} / ${report.avakhada.tatva}`,
          ],
        },
        {
          cells: [
            'Vedic Vaara (Day & Lord)',
            `${report.panchang.vaara} (${report.panchang.vaaraLord})`,
            'Paya / Yunja',
            `${report.avakhada.paya} / ${report.avakhada.yunja}`,
          ],
        },
        {
          cells: [
            'Sunrise',
            report.panchang.sunrise,
            'Charan (Pada)',
            `Charan ${report.avakhada.charan}`,
          ],
        },
        {
          cells: [
            'Sunset',
            report.panchang.sunset,
            'Name Alphabet (Akshara)',
            report.avakhada.nameAlphabet,
          ],
        },
      ],
      [108, 145, 114, 148],
      { fontSize: 7.4 }
    );

    // Moon Chart & Transit Chart Side-by-Side
    ctx.drawSubHeading('Moon Chart (Chandra Lagna) & Current Transit Chart (Gochar)');
    const pairSize = 188;
    const pairGap = 32;
    const pairStartX = MARGIN_X + (CONTENT_W - (pairSize * 2 + pairGap)) / 2;
    ctx.ensureSpace(pairSize + 36);
    const pairY = ctx.y;
    const mBottom = drawVectorKundliChart(
      doc,
      fonts,
      moonChart,
      pairStartX,
      pairY,
      pairSize,
      chartStyle,
      'Moon Chart (Chandra Lagna)',
      moonChart.subtitle
    );
    const tBottom = drawVectorKundliChart(
      doc,
      fonts,
      transitChart,
      pairStartX + pairSize + pairGap,
      pairY,
      pairSize,
      chartStyle,
      `Transit Chart (Gochar • ${report.metadata.transitDateUsed})`,
      transitChart.subtitle
    );
    ctx.y = Math.max(mBottom, tBottom) + 8;

    // Natal Planetary Positions Table
    ctx.drawSubHeading('Natal Planetary Positions (Lahiri Sidereal)');
    ctx.drawTable(
      ['Planet', 'Sign (Rashi)', 'Degree', 'Nakshatra (Pada)', 'Lord', 'House', 'Dignity', 'Motion / State'],
      report.planetaryPositions.map(p => ({
        cells: [
          `${p.name} (${p.hindiName})`,
          `${p.sign} (${p.hindiSign})`,
          p.degree,
          `${p.nakshatra} (P${p.pada})`,
          p.nakshatraLord,
          p.house !== null ? String(p.house) : '—',
          p.dignity,
          `${p.isRetrograde ? 'Retrograde (R)' : 'Direct'}${p.isCombust ? ', Combust' : ''}`,
        ],
      })),
      [74, 80, 52, 86, 46, 32, 68, 77],
      { fontSize: 7.1, aligns: ['left', 'left', 'left', 'left', 'left', 'center', 'left', 'left'] }
    );

    // Current Planetary Transits (Gochar) Table
    ctx.drawSubHeading(`Current Planetary Transits (Gochar on ${report.metadata.transitDateUsed})`);
    ctx.drawTable(
      ['Planet', 'Transit Sign', 'Degree', 'Nakshatra (Pada)', 'Natal House', 'Motion'],
      report.transitPositions.map(tp => ({
        cells: [
          `${tp.name} (${tp.hindiName})`,
          `${tp.sign} (${tp.hindiSign})`,
          tp.degree,
          `${tp.nakshatra} (P${tp.pada})`,
          tp.house !== null ? `House ${tp.house}` : '—',
          tp.isRetrograde ? 'Retrograde (R)' : 'Direct',
        ],
      })),
      [88, 96, 62, 118, 68, 83],
      { fontSize: 7.2, aligns: ['left', 'left', 'left', 'left', 'center', 'left'] }
    );

    // =========================================================================
    // SECTION 2: SHADBALA & BHAVBALA
    // =========================================================================
    ctx.drawSectionBanner(
      '2. SHADBALA & BHAVBALA (PLANETARY & HOUSE STRENGTH)',
      'BPHS six-fold planetary strength in Virupas/Rupas (1 Rupa = 60 Virupas) and 12-house Bhavbala'
    );

    if (report.shadbala.length > 0) {
      ctx.drawSubHeading('Shadbala (Six-Fold Planetary Strength — Ratio ≥ 1.00× Meets Classical Requirement)');
      ctx.drawTable(
        [
          'Planet',
          'Sthaana',
          'Kaala',
          'Dig',
          'Cheshta',
          'Naisarg.',
          'Drik',
          'Total',
          'Rupas',
          'Req.',
          'Ratio',
          'Rank',
          'Ishta',
        ],
        report.shadbala.map(s => ({
          cells: [
            s.planet,
            s.sthaanaBala.toFixed(1),
            s.kaalaBala.toFixed(1),
            s.digBala.toFixed(1),
            s.cheshtaBala.toFixed(1),
            s.naisargikaBala.toFixed(1),
            s.drikBala.toFixed(1),
            s.totalShadbala.toFixed(1),
            s.rupas.toFixed(2),
            s.requiredRupas.toFixed(1),
            `${s.ratio.toFixed(2)}×`,
            `#${s.ranking}`,
            s.ishtaPhala.toFixed(1),
          ],
          highlight: s.ranking === 1,
        })),
        [50, 41, 38, 34, 41, 41, 35, 42, 39, 34, 41, 34, 45],
        {
          fontSize: 6.9,
          headerFontSize: 6.7,
          cellPadX: 2.5,
          aligns: ['left', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'center', 'right'],
        }
      );

      ctx.drawSubHeading('Bhavbala (12-House Strength Components)');
      ctx.drawTable(
        ['House', 'Sign (Lord)', 'Bhavadhipati', 'Bhava Dig', 'Bhava Drishti', 'Total Virupas', 'Rupas', 'Ratio', 'Rank'],
        report.bavbala.map(b => ({
          cells: [
            `House ${b.house}`,
            `${b.sign} (${b.lord})`,
            b.bhavadhipatiBala.toFixed(1),
            b.bhavaDigBala.toFixed(1),
            b.bhavaDrishtiBala.toFixed(1),
            b.totalVirupas.toFixed(1),
            b.bhavaBalaRupas.toFixed(2),
            `${b.ratio.toFixed(2)}×`,
            `#${b.ranking}`,
          ],
          highlight: b.ranking === 1,
        })),
        [48, 92, 62, 54, 62, 64, 48, 45, 40],
        {
          fontSize: 7.1,
          aligns: ['left', 'left', 'right', 'right', 'right', 'right', 'right', 'right', 'center'],
        }
      );
    } else {
      ctx.drawInfoNote(
        report.strengthUnavailableReason || 'Shadbala and Bhavbala require an exact birth time and are withheld.',
        'warn'
      );
    }

    // =========================================================================
    // SECTION 3: KP ASTROLOGY (KRISHNAMURTI PADDHATI)
    // =========================================================================
    ctx.drawSectionBanner(
      '3. KP ASTROLOGY (KRISHNAMURTI PADDHATI)',
      `Separate KP Ayanamsha (${report.metadata.kpAyanamshaDeg.toFixed(4)}°) • ${report.metadata.kpHouseSystem} • Vimshottari Sub-Lords`
    );

    ctx.drawTable(
      ['Asc Sign Lord', 'Asc Star Lord', 'Asc Sub Lord', 'Moon Sign Lord', 'Moon Star Lord', 'Moon Sub Lord', 'Day Lord'],
      [
        {
          cells: [
            report.kpRulingPlanets.ascSignLord,
            report.kpRulingPlanets.ascStarLord,
            report.kpRulingPlanets.ascSubLord,
            report.kpRulingPlanets.moonSignLord,
            report.kpRulingPlanets.moonStarLord,
            report.kpRulingPlanets.moonSubLord,
            report.kpRulingPlanets.dayLord,
          ],
        },
      ],
      [73, 73, 73, 76, 76, 76, 68],
      { fontSize: 7.3, headerFontSize: 7.1, aligns: ['center', 'center', 'center', 'center', 'center', 'center', 'center'] }
    );

    if (report.kpUnavailableReason) {
      ctx.drawInfoNote(report.kpUnavailableReason, 'warn');
    }

    ctx.drawSubHeading('KP Planetary Positions & Sub-Lords');
    ctx.drawTable(
      ['Planet', 'Bhav', 'KP Sign', 'Degree', 'Sign Lord', 'Star (Lord)', 'Sub Lord', 'Sub-Sub'],
      report.kpPlanets.map(kp => ({
        cells: [
          `${kp.planet}${kp.isRetrograde ? ' (R)' : ''}`,
          kp.cusp !== null ? String(kp.cusp) : '—',
          kp.sign,
          kp.degree,
          kp.signLord,
          `${kp.star} (${kp.starLord})`,
          kp.subLord,
          kp.subSubLord,
        ],
      })),
      [62, 32, 64, 54, 56, 127, 60, 60],
      { fontSize: 7.1, aligns: ['left', 'center', 'left', 'left', 'left', 'left', 'left', 'left'] }
    );

    if (report.kpCusps.length === 12) {
      ctx.drawSubHeading('12 KP Placidus House Cusps');
      ctx.drawTable(
        ['Cusp', 'Sign', 'Degree', 'Sign Lord', 'Star (Lord)', 'Sub Lord', 'Sub-Sub'],
        report.kpCusps.map(c => ({
          cells: [
            `Cusp ${c.cuspNumber}`,
            c.sign,
            c.degree,
            c.signLord,
            `${c.star} (${c.starLord})`,
            c.subLord,
            c.subSubLord,
          ],
        })),
        [48, 66, 56, 60, 145, 70, 70],
        { fontSize: 7.1 }
      );

      // Graphical KP Bhav Chalit Chart + Placement Table
      if (kpBhavChart) {
        ctx.drawSubHeading('KP Bhav Chalit Chart & House Placements');
        const kpSize = 188;
        ctx.ensureSpace(kpSize + 36);
        const startY = ctx.y;
        const chartBottom = drawVectorKundliChart(
          doc,
          fonts,
          kpBhavChart,
          MARGIN_X,
          startY,
          kpSize,
          chartStyle,
          'KP Bhav Chalit Chart',
          kpBhavChart.subtitle
        );

        // Place Bhav Chalit compact table beside the chart
        const tableX = MARGIN_X + kpSize + 14;
        const tableW = CONTENT_W - kpSize - 14;
        const savedY = ctx.y;
        ctx.y = startY + 12;
        ctx.drawTable(
          ['Bhav', 'Cusp Sign & Deg', 'Planets Occupying Bhav'],
          report.bhavChalit.map(row => ({
            cells: [
              `Bhav ${row.house}`,
              `${row.cuspSign} ${row.cuspDegree}`,
              row.planets.length > 0 ? row.planets.join(', ') : '—',
            ],
          })),
          [44, 106, tableW - 150],
          { fontSize: 6.8, headerFontSize: 6.9, cellPadY: 2.5, startX: tableX }
        );
        ctx.y = Math.max(chartBottom, ctx.y, savedY) + 6;
      }

      ctx.drawSubHeading('KP House Significators (Levels A–D)');
      ctx.drawTable(
        ['House', 'All Significators (A–D)', 'House', 'All Significators (A–D)'],
        Array.from({ length: 6 }, (_, i) => {
          const left = report.kpSignificators[i];
          const right = report.kpSignificators[i + 6];
          return {
            cells: [
              `House ${left.house}`,
              left.allSignificators.join(', ') || '—',
              `House ${right.house}`,
              right.allSignificators.join(', ') || '—',
            ],
          };
        }),
        [52, 205, 52, 206],
        { fontSize: 7.1 }
      );
    }

    // =========================================================================
    // SECTION 4: ASHTAKVARGA (GRAPHICAL SAV + 7 BAV CHARTS + MATRIX TABLE)
    // =========================================================================
    ctx.addPage();
    ctx.drawSectionBanner(
      '4. ASHTAKVARGA (SARVASHTAKAVARGA & BHINNA ASHTAKAVARGA)',
      report.ashtakvargaMeta.convention
    );

    if (report.ashtakvargaMeta.note) {
      ctx.drawInfoNote(report.ashtakvargaMeta.note, 'warn');
    }

    // Large SAV graphical chart + House Bindu Summary side-by-side
    const savSize = 196;
    ctx.ensureSpace(savSize + 32);
    const savStartY = ctx.y;
    const savBottom = drawVectorAshtakvargaChart(
      doc,
      fonts,
      ashtakvarga.sav,
      MARGIN_X,
      savStartY,
      savSize,
      chartStyle,
      'Sarvashtakavarga (SAV)'
    );

    const savTableX = MARGIN_X + savSize + 14;
    const savTableW = CONTENT_W - savSize - 14;
    ctx.y = savStartY + 11;
    const colPrefix = report.ashtakvargaMeta.includesLagna ? 'House' : 'Sign';
    ctx.drawTable(
      [`${colPrefix} 1–6`, 'Bindus', 'Strength', `${colPrefix} 7–12`, 'Bindus', 'Strength'],
      Array.from({ length: 6 }, (_, i) => {
        const hL = i + 1;
        const hR = i + 7;
        const vL = report.savBindus[hL] ?? 0;
        const vR = report.savBindus[hR] ?? 0;
        const strength = (v: number) => (v >= 28 ? 'Strong' : v >= 25 ? 'Average' : 'Moderate');
        return {
          cells: [
            `${colPrefix} ${hL}`,
            String(vL),
            strength(vL),
            `${colPrefix} ${hR}`,
            String(vR),
            strength(vR),
          ],
        };
      }),
      [54, 40, (savTableW - 188) / 2, 54, 40, (savTableW - 188) / 2],
      {
        fontSize: 7.2,
        headerFontSize: 7,
        startX: savTableX,
        aligns: ['left', 'center', 'center', 'left', 'center', 'center'],
      }
    );
    drawMixedText(
      doc,
      fonts,
      `Legend: Green ≥ 28 Strong • Brown 25–27 Average • Amber < 25 Moderate • Total SAV = ${report.savTotal} Bindus.`,
      savTableX,
      ctx.y - 2,
      { size: 6.8, color: BRAND.muted, width: savTableW }
    );
    ctx.y = Math.max(savBottom, ctx.y + 14) + 6;

    // 7 Individual Bhinna Ashtakavarga (BAV) Graphical Charts
    ctx.drawSubHeading('Bhinna Ashtakavarga (BAV) — Individual Planetary Bindu Charts (Sun to Saturn)');
    const bavSize = 158;
    const bavGapX = 18;
    const bavStartX = MARGIN_X + (CONTENT_W - (bavSize * 3 + bavGapX * 2)) / 2;

    for (let i = 0; i < ashtakvarga.bavList.length; i += 3) {
      const rowItems = ashtakvarga.bavList.slice(i, i + 3);
      ctx.ensureSpace(bavSize + 24);
      const rowY = ctx.y;
      let rowBottom = rowY;
      const rowOffsetX =
        rowItems.length === 1
          ? MARGIN_X + (CONTENT_W - bavSize) / 2
          : rowItems.length === 2
          ? MARGIN_X + (CONTENT_W - (bavSize * 2 + bavGapX)) / 2
          : bavStartX;

      rowItems.forEach((bav, colIdx) => {
        const bx = rowOffsetX + colIdx * (bavSize + bavGapX);
        const endY = drawVectorAshtakvargaChart(
          doc,
          fonts,
          bav,
          bx,
          rowY,
          bavSize,
          chartStyle,
          `${bav.id.replace('BAV-', '')} BAV`
        );
        if (endY > rowBottom) rowBottom = endY;
      });
      ctx.y = rowBottom + 6;
    }

    // Full Ashtakvarga Summary Table
    ctx.drawSubHeading('Complete Ashtakvarga Matrix Table (BAV & SAV Bindus)');
    const hPrefix = report.ashtakvargaMeta.includesLagna ? 'H' : 'S';
    const ashHeaders = ['Planet', ...Array.from({ length: 12 }, (_, i) => `${hPrefix}${i + 1}`), 'Total'];
    const ashColW = [65, ...Array.from({ length: 12 }, () => 33.5), 48];
    const ashAligns: Array<'left' | 'center' | 'right'> = [
      'left',
      ...Array.from({ length: 12 }, () => 'center' as const),
      'center',
    ];
    const ashRows = [
      ...Object.entries(report.bavBindus).map(([planet, houses]) => ({
        cells: [
          planet,
          ...Array.from({ length: 12 }, (_, idx) => String(houses[idx + 1] ?? 0)),
          String(report.bavTotals[planet] ?? 0),
        ],
      })),
      {
        cells: [
          'SAV Sum',
          ...Array.from({ length: 12 }, (_, idx) => String(report.savBindus[idx + 1] ?? 0)),
          String(report.savTotal),
        ],
        boldRow: true,
        highlight: true,
      },
    ];
    ctx.drawTable(ashHeaders, ashRows, ashColW, {
      fontSize: 7.2,
      headerFontSize: 7.1,
      cellPadX: 2,
      aligns: ashAligns,
    });

    // =========================================================================
    // SECTION 5: ALL 16 SHODASHVARGA DIVISIONAL CHARTS (D1 TO D60)
    // =========================================================================
    ctx.addPage();
    ctx.drawSectionBanner(
      '5. SHODASHVARGA DIVISIONAL CHARTS (ALL 16 CHARTS: D1 – D60)',
      `Classical Parashari divisional charts in ${chartStyle === 'north' ? 'North Indian' : 'South Indian'} format calculated from sidereal longitudes`
    );

    const divSize = 162;
    const divGapX = 16;
    const divStartX = MARGIN_X + (CONTENT_W - (divSize * 3 + divGapX * 2)) / 2;

    for (let i = 0; i < SHODASHVARGA_DEFS.length; i += 3) {
      const rowDefs = SHODASHVARGA_DEFS.slice(i, i + 3);
      ctx.ensureSpace(divSize + 40);
      const rowY = ctx.y;
      let rowBottom = rowY;

      const rowX0 =
        rowDefs.length === 1
          ? MARGIN_X + (CONTENT_W - divSize) / 2
          : rowDefs.length === 2
          ? MARGIN_X + (CONTENT_W - (divSize * 2 + divGapX)) / 2
          : divStartX;

      rowDefs.forEach((def, colIdx) => {
        const entry = report.divisionalChartDetails[def.code];
        if (!entry) return;
        const cx = rowX0 + colIdx * (divSize + divGapX);
        const ascCaption = entry.ascendantSign
          ? `${def.purpose} • Asc: ${entry.ascendantSign}`
          : `${def.purpose} • Asc: Unavailable`;
        const endY = drawVectorKundliChart(
          doc,
          fonts,
          entry,
          cx,
          rowY,
          divSize,
          chartStyle,
          `${def.code} — ${def.name}`,
          ascCaption
        );
        if (endY > rowBottom) rowBottom = endY;
      });
      ctx.y = rowBottom + 8;
    }

    // =========================================================================
    // SECTION 6: PLANETARY DASHA TIMELINES (VIMSHOTTARI 4-LEVEL & YOGINI)
    // =========================================================================
    ctx.addPage();
    ctx.drawSectionBanner(
      '6. VIMSHOTTARI & YOGINI DASHA TIMELINES',
      report.dasha.dashaBalanceAtBirth
    );

    if (report.dasha.approximateDueToUnknownTime && report.dasha.note) {
      ctx.drawInfoNote(`Time-Sensitive Caution: ${report.dasha.note}`, 'warn');
    }

    // Active Hierarchy Summary Table
    ctx.drawSubHeading(`Currently Active Dasha Hierarchy (as of ${report.metadata.transitDateUsed})`);
    ctx.drawTable(
      ['Dasha Level', 'Active Period', 'Start Date', 'End Date'],
      [
        {
          cells: [
            'Vimshottari Mahadasha',
            activeMd ? `${activeMd.planet} (${activeMd.hindiPlanet})` : report.currentMahadasha,
            activeMd?.startDate ?? '—',
            activeMd?.endDate ?? '—',
          ],
          highlight: true,
        },
        {
          cells: [
            'Vimshottari Antardasha',
            activeAd ? `${activeMd?.planet} / ${activeAd.planet}` : report.currentAntardasha,
            activeAd?.startDate ?? '—',
            activeAd?.endDate ?? '—',
          ],
          highlight: true,
        },
        {
          cells: [
            'Vimshottari Pratyantar Dasha',
            activePd ? `${activeMd?.planet} / ${activeAd?.planet} / ${activePd.planet}` : '—',
            activePd?.startDate ?? '—',
            activePd?.endDate ?? '—',
          ],
          highlight: true,
        },
        {
          cells: [
            'Vimshottari Sookshma Dasha',
            activeSookshma ? `${activePd?.planet} → ${activeSookshma.planet}` : '—',
            activeSookshma?.startDate ?? '—',
            activeSookshma?.endDate ?? '—',
          ],
          highlight: true,
        },
        {
          cells: [
            'Yogini Mahadasha / Antardasha',
            activeYogini
              ? `${activeYogini.yogini} (${activeYogini.rulingPlanet})${activeYoginiAd ? ` → ${activeYoginiAd.yogini} (${activeYoginiAd.rulingPlanet})` : ''}`
              : '—',
            activeYoginiAd?.startDate ?? activeYogini?.startDate ?? '—',
            activeYoginiAd?.endDate ?? activeYogini?.endDate ?? '—',
          ],
        },
      ],
      [148, 195, 86, 86],
      { fontSize: 7.3 }
    );

    // Vimshottari Mahadasha Table
    ctx.drawSubHeading('Vimshottari Mahadasha (120-Year Classical Cycle)');
    ctx.drawTable(
      ['Mahadasha Planet', 'Duration', 'Start Date', 'End Date', 'Status'],
      report.mahadashas.map(md => ({
        cells: [
          `${md.planet} (${md.hindiPlanet})`,
          `${md.durationYears} yrs`,
          md.startDate,
          md.endDate,
          md.isCurrent ? 'ACTIVE' : '—',
        ],
        highlight: md.isCurrent,
      })),
      [155, 72, 104, 104, 80],
      { fontSize: 7.3, aligns: ['left', 'center', 'center', 'center', 'center'] }
    );

    // Active Antardasha Table
    if (activeMd && activeMd.antardashas.length > 0) {
      ctx.drawSubHeading(`Antardasha Periods — ${activeMd.planet} Mahadasha`);
      ctx.drawTable(
        ['Mahadasha / Antardasha', 'Start Date', 'End Date', 'Status'],
        activeMd.antardashas.map(ad => ({
          cells: [
            `${activeMd.planet} / ${ad.planet}`,
            ad.startDate,
            ad.endDate,
            ad.isCurrent ? 'ACTIVE' : '—',
          ],
          highlight: ad.isCurrent,
        })),
        [205, 110, 110, 90],
        { fontSize: 7.2, aligns: ['left', 'center', 'center', 'center'] }
      );
    }

    // Active Pratyantar Table
    if (activeMd && activeAd && activeAd.pratyantars.length > 0) {
      ctx.drawSubHeading(`Pratyantar Dasha Periods — ${activeMd.planet} / ${activeAd.planet}`);
      ctx.drawTable(
        ['MD / AD / Pratyantar', 'Start Date', 'End Date', 'Status'],
        activeAd.pratyantars.map(pd => ({
          cells: [
            `${activeMd.planet} / ${activeAd.planet} / ${pd.planet}`,
            pd.startDate,
            pd.endDate,
            pd.isCurrent ? 'ACTIVE' : '—',
          ],
          highlight: pd.isCurrent,
        })),
        [205, 110, 110, 90],
        { fontSize: 7.2, aligns: ['left', 'center', 'center', 'center'] }
      );
    }

    // Active Sookshma Table
    if (activeMd && activeAd && activePd && activeSookshmas.length > 0) {
      ctx.drawSubHeading(`Sookshma Dasha Periods — ${activeMd.planet} / ${activeAd.planet} / ${activePd.planet}`);
      ctx.drawTable(
        ['Sookshma Planet', 'Start Date', 'End Date', 'Status'],
        activeSookshmas.map(sk => ({
          cells: [
            `${activePd.planet} → ${sk.planet}`,
            sk.startDate,
            sk.endDate,
            sk.isCurrent ? 'ACTIVE' : '—',
          ],
          highlight: sk.isCurrent,
        })),
        [205, 110, 110, 90],
        { fontSize: 7.2, aligns: ['left', 'center', 'center', 'center'] }
      );
    }

    // Yogini Dasha Table
    ctx.drawSubHeading('Yogini Dasha (36-Year 8-Yogini Cycle — Mahadasha & Active Antardasha)');
    ctx.drawInfoNote(
      'Yogini Mahadasha and Antardasha dates are computed directly from natal Moon Nakshatra balance. Yogini Pratyantar and Sookshma sub-levels are not computed by the current engine and are intentionally omitted.'
    );
    ctx.drawTable(
      ['Yogini', 'Ruling Planet', 'Duration', 'Start Date', 'End Date', 'Status'],
      report.yoginiDashas.slice(0, 16).map(y => ({
        cells: [
          `${y.yogini} (${y.hindiName})`,
          y.rulingPlanet,
          `${y.durationYears} yr`,
          y.startDate,
          y.endDate,
          y.isCurrent ? 'ACTIVE' : '—',
        ],
        highlight: y.isCurrent,
      })),
      [135, 86, 56, 86, 86, 66],
      { fontSize: 7.1, aligns: ['left', 'left', 'center', 'center', 'center', 'center'] }
    );

    if (activeYogini && activeYogini.antardashas.length > 0) {
      ctx.drawSubHeading(`Active Yogini Antardashas — ${activeYogini.yogini} (${activeYogini.rulingPlanet})`);
      ctx.drawTable(
        ['Yogini Antardasha', 'Ruling Planet', 'Start Date', 'End Date', 'Status'],
        activeYogini.antardashas.map(ya => ({
          cells: [
            `${activeYogini.yogini} / ${ya.yogini}`,
            ya.rulingPlanet,
            ya.startDate,
            ya.endDate,
            ya.isCurrent ? 'ACTIVE' : '—',
          ],
          highlight: ya.isCurrent,
        })),
        [155, 92, 96, 96, 76],
        { fontSize: 7.1, aligns: ['left', 'left', 'center', 'center', 'center'] }
      );
    }

    // =========================================================================
    // SECTION 7: COMPREHENSIVE FREE ASTROLOGICAL REPORT (ALL 13 SECTIONS)
    // =========================================================================
    ctx.addPage();
    ctx.drawSectionBanner(
      '7. FREE ASTROLOGICAL REPORT & TRADITIONAL INTERPRETATIONS',
      'Traditional Vedic interpretations derived from your astronomical placements — clearly distinguished from ephemeris data'
    );

    ctx.drawInfoNote(`Astronomical vs. Traditional Note: ${report.freeReport.disclaimer}`);

    const generalSections: Array<[string, string]> = [
      ['7.1 Ascendant Overview', report.freeReport.general.ascendantPredictions],
      ['7.2 Personality and Temperament', report.freeReport.general.personality],
      ['7.3 Career and Vocation', report.freeReport.general.career],
      ['7.4 Finance and Resources', report.freeReport.general.finance],
      ['7.5 Marriage and Relationships', report.freeReport.general.marriageAndRelationships],
      ['7.6 Education and Learning', report.freeReport.general.education],
      ['7.7 Family and Domestic Life', report.freeReport.general.family],
      ['7.8 General Well-being', report.freeReport.general.generalWellBeing],
      ['7.9 Active Dasha Interpretation', report.freeReport.general.dashaPredictions],
    ];

    for (const [heading, body] of generalSections) {
      ctx.drawTextCard(heading, body, 'Traditional Vedic');
    }

    // 7.10 Planetary Predictions
    ctx.drawSubHeading('7.10 Planetary Predictions (All Nine Grahas)');
    ctx.drawTable(
      ['Planet', 'Astronomical Placement', 'Traditional Vedic Interpretation'],
      report.freeReport.general.planetaryPredictions.map(pp => ({
        cells: [pp.planet, pp.placement, pp.interpretation],
      })),
      [88, 128, 299],
      { fontSize: 7.2 }
    );

    // 7.11 Yoga Analysis
    ctx.drawSubHeading('7.11 Yoga Analysis');
    ctx.drawInfoNote(report.freeReport.general.yogaCombinations);
    ctx.drawTable(
      ['Yoga Name', 'Status', 'Astronomical Rule & Checked Placements', 'Traditional Significance'],
      report.yogas.map(y => ({
        cells: [
          `${y.name}\n(${y.hindiName})`,
          y.status,
          `${y.detectionRule}\nChecked: ${y.relevantSignsOrHouses.join('; ')}`,
          y.description,
        ],
        highlight: y.status === 'Present',
      })),
      [104, 56, 165, 190],
      { fontSize: 7.0, aligns: ['left', 'center', 'left', 'left'] }
    );

    // 7.12 Rudraksha & Gemstone Analysis
    ctx.drawSubHeading('7.12 Rudraksha and Gemstone Analysis (Traditional Remedies)');
    const rud = report.freeReport.remedies.rudraksha;
    ctx.drawTextCard(
      `Rudraksha Recommendation: ${rud.mukhi} (Ruling Planet: ${rud.rulingPlanet})`,
      `Traditional Basis: ${rud.traditionalBasis}\nHow to Wear: ${rud.howToWear}\nMantra: ${rud.mantra}\nPrecautions: ${rud.precautions}`,
      'Traditional Belief'
    );

    if (report.freeReport.remedies.unavailableNote) {
      ctx.drawInfoNote(report.freeReport.remedies.unavailableNote, 'warn');
    }

    ctx.drawTable(
      ['Category', 'Gemstone (Hindi)', 'Planet', 'Traditional Basis & Wearing Guidance'],
      report.freeReport.remedies.gemstones.map(g => ({
        cells: [
          g.category,
          `${g.gemstone}\n(${g.hindiName})`,
          g.rulingPlanet,
          `${g.traditionalReason}\nWearing: ${g.wearingMethod}\nCaution: ${g.caution}`,
        ],
      })),
      [84, 96, 56, 279],
      { fontSize: 7.0 }
    );

    // 7.13 Dosha Analysis
    ctx.drawSubHeading('7.13 Dosha Analysis (Manglik, Kaal Sarp & Sade Sati)');
    for (const d of report.freeReport.dosha) {
      const detailsText = [
        d.description,
        `Astronomical Calculation Basis: ${d.calculationBasis}`,
        `Relevant Positions: ${d.relevantPositions.join(' • ')}`,
        `Cancellation / Modulating Factors: ${d.cancellationFactors.join(' • ')}`,
      ].join('\n');
      ctx.drawTextCard(`${d.name} (${d.hindiName})`, detailsText, `Status: ${d.status}`);
    }

    // =========================================================================
    // SECTION 8: CONSULTATION CTA & OFFICIAL DISCLAIMER
    // =========================================================================
    const ctaBoxH = 74;
    const discH = measureMixedTextHeight(doc, fonts, report.freeReport.disclaimer, CONTENT_W - 20, {
      size: 7.2,
      lineGap: 1.5,
    }) + 28;
    ctx.ensureSpace(ctaBoxH + discH + 18);

    // Consultation CTA Box
    const ctaY = ctx.y;
    doc.save();
    doc.roundedRect(MARGIN_X, ctaY, CONTENT_W, ctaBoxH, 6).fill(BRAND.creamWarm);
    doc.roundedRect(MARGIN_X, ctaY, CONTENT_W, ctaBoxH, 6).lineWidth(1.2).stroke(BRAND.gold);
    doc.restore();

    drawMixedText(doc, fonts, 'Talk to Kundli & Birth Chart Experts', MARGIN_X + 14, ctaY + 11, {
      bold: true,
      size: 11.5,
      color: BRAND.brown,
      width: CONTENT_W - 165,
    });
    drawMixedText(
      doc,
      fonts,
      'Get personalized one-on-one guidance from verified Vedic scholars and KP specialists on your divisional charts, active Dasha periods, Yogas, Doshas, and life questions through the ASTRO MILAAN Consultation Portal.',
      MARGIN_X + 14,
      ctaY + 28,
      {
        size: 7.6,
        color: BRAND.text,
        width: CONTENT_W - 168,
        lineGap: 1.6,
      }
    );

    // Styled CTA Button Graphic
    const btnW = 132;
    const btnH = 26;
    const btnX = MARGIN_X + CONTENT_W - btnW - 14;
    const btnY = ctaY + (ctaBoxH - btnH) / 2;
    doc.save();
    doc.roundedRect(btnX, btnY, btnW, btnH, 13).fill(BRAND.gold);
    doc.restore();
    drawMixedText(doc, fonts, 'Talk to an Astrologer', btnX, btnY + 8, {
      bold: true,
      size: 8.5,
      color: BRAND.white,
      width: btnW,
      align: 'center',
      lineBreak: false,
    });

    ctx.y = ctaY + ctaBoxH + 10;

    // Official Disclaimer Box
    const discY = ctx.y;
    doc.save();
    doc
      .roundedRect(MARGIN_X, discY, CONTENT_W, discH, 4)
      .fill(BRAND.cream)
      .lineWidth(0.6)
      .stroke(BRAND.rule);
    doc.restore();

    drawMixedText(doc, fonts, 'OFFICIAL DISCLAIMER & REPORT VERIFICATION', MARGIN_X + 10, discY + 7, {
      bold: true,
      size: 7.6,
      color: BRAND.brown,
      width: CONTENT_W - 20,
    });
    drawMixedText(
      doc,
      fonts,
      `${report.freeReport.disclaimer} Generated on ${generatedAtStr} by ASTRO MILAAN using deterministic VSOP87 astronomical calculations. Planetary positions, Ayanamshas, and house cusps are astronomical computations; interpretive texts, Yogas, Doshas, and remedies represent traditional Indian astrological beliefs and are not guaranteed predictions or substitutes for medical, legal, or financial advice.`,
      MARGIN_X + 10,
      discY + 19,
      {
        size: 7.0,
        color: BRAND.muted,
        width: CONTENT_W - 20,
        lineGap: 1.5,
      }
    );

    // =========================================================================
    // RUNNING HEADER & FOOTER STAMP PASS (ALL PAGES, ZERO BLANK PAGES)
    // =========================================================================
    const range = doc.bufferedPageRange();
    const totalPages = range.count;

    for (let i = range.start; i < range.start + totalPages; i++) {
      doc.switchToPage(i);
      const pageNum = i - range.start + 1;

      // Temporarily zero top/bottom margins so PDFKit never spawns extra blank pages
      const origTop = doc.page.margins.top;
      const origBottom = doc.page.margins.bottom;
      doc.page.margins.top = 0;
      doc.page.margins.bottom = 0;

      // Running header on content pages (Pages 2..N)
      if (pageNum > 1) {
        drawMixedText(doc, fonts, 'ASTRO MILAAN  •  Free Janam Kundli Report', MARGIN_X, 18, {
          bold: true,
          size: 7.8,
          color: BRAND.brown,
          width: CONTENT_W * 0.55,
          lineBreak: false,
        });
        drawMixedText(
          doc,
          fonts,
          `${report.birthDetails.fullName}  •  DOB: ${report.birthDetails.dob}`,
          MARGIN_X + CONTENT_W * 0.55,
          18,
          {
            size: 7.4,
            color: BRAND.muted,
            width: CONTENT_W * 0.45,
            align: 'right',
            lineBreak: false,
          }
        );
        doc
          .save()
          .moveTo(MARGIN_X, 34)
          .lineTo(MARGIN_X + CONTENT_W, 34)
          .lineWidth(0.6)
          .stroke(BRAND.goldBorder)
          .restore();
      }

      // Consistent running footer on EVERY page
      const footerRuleY = PAGE_H - FOOTER_H + 4;
      doc
        .save()
        .moveTo(MARGIN_X, footerRuleY)
        .lineTo(MARGIN_X + CONTENT_W, footerRuleY)
        .lineWidth(0.5)
        .stroke(BRAND.rule)
        .restore();

      drawMixedText(
        doc,
        fonts,
        `ASTRO MILAAN • Generated ${generatedAtStr} • Lahiri ${report.metadata.lahiriAyanamshaDeg.toFixed(2)}° / KP ${report.metadata.kpAyanamshaDeg.toFixed(2)}°`,
        MARGIN_X,
        footerRuleY + 7,
        {
          size: 6.9,
          color: BRAND.muted,
          width: CONTENT_W * 0.72,
          lineBreak: false,
        }
      );

      drawMixedText(
        doc,
        fonts,
        `Page ${pageNum} of ${totalPages}`,
        MARGIN_X + CONTENT_W * 0.72,
        footerRuleY + 7,
        {
          bold: true,
          size: 7.2,
          color: BRAND.brown,
          width: CONTENT_W * 0.28,
          align: 'right',
          lineBreak: false,
        }
      );

      doc.page.margins.top = origTop;
      doc.page.margins.bottom = origBottom;
    }

    doc.end();
  });
}
