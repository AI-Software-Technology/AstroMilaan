/**
 * ASTRO MILAAN — Numerology PDF Export Generator
 *
 * Generates clean, multi-page A4 PDF reports for both:
 *  1. Full Personal Numerology Profile (Mulank, Bhagyank / Life Path, Sun Number,
 *     Destiny / Expression, Soul Urge, Personality, Master Numbers, Karmic Debt,
 *     Chaldean Compound Meaning, step-by-step arithmetic & letter mapping).
 *  2. Individual Core Number (1–9) or Master Number (11, 22, 33) Detailed Guide.
 *
 * Reuses the shared PDFKit Unicode font registry and ASTRO MILAAN brand palette
 * from `server/utils/kundliPdfGenerator.ts` (zero duplicate PDF engines).
 */

import PDFDocument from 'pdfkit';
import { BRAND, FontRegistry, registerPdfFonts } from './kundliPdfGenerator';
import {
  NumerologyProfileReport,
} from '../../src/utils/numerology/numerologyEngine';
import {
  CORE_NUMBER_MAP,
  KARMIC_DEBT_PROFILES,
  MASTER_NUMBER_MAP,
  NUMEROLOGY_DISCLAIMER,
} from '../../src/data/numerology/numerologyData';

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 40;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const CONTENT_TOP = 54;
const CONTENT_BOTTOM = PAGE_H - 54;

function sanitizeSlug(input: string, fallback: string, maxLen = 36): string {
  const cleaned = (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
  return cleaned || fallback;
}

export function buildNumerologyProfilePdfFilename(report: NumerologyProfileReport): string {
  const safeName = sanitizeSlug(report.fullName, 'Profile', 32);
  const sysSlug = report.system === 'pythagorean' ? 'Pythagorean' : 'Chaldean';
  return `AstroMilaan_Numerology_${safeName}_${sysSlug}_${report.birthDate.isoDate}.pdf`;
}

export function buildNumerologyGuidePdfFilename(params: {
  number: number;
  isMasterNumber: boolean;
  contextLabel?: string;
}): string {
  const prefix = params.isMasterNumber ? `Master_${params.number}` : `Number_${params.number}`;
  const ctx = params.contextLabel ? `_${sanitizeSlug(params.contextLabel, '', 24)}` : '';
  return `AstroMilaan_Numerology_${prefix}${ctx}_Guide.pdf`;
}

class NumerologyPdfLayout {
  doc: PDFKit.PDFDocument;
  fonts: FontRegistry;
  y: number;
  headerLeft: string;

  constructor(doc: PDFKit.PDFDocument, fonts: FontRegistry, headerLeft: string) {
    this.doc = doc;
    this.fonts = fonts;
    this.y = MARGIN_X;
    this.headerLeft = headerLeft;
    this.paintPageBackground();
  }

  paintPageBackground() {
    this.doc.rect(0, 0, PAGE_W, PAGE_H).fill(BRAND.cream);
  }

  addPage() {
    this.doc.addPage({ size: 'A4', margin: 0 });
    this.paintPageBackground();
    this.y = CONTENT_TOP;
  }

  ensureSpace(neededHeight: number) {
    if (this.y + neededHeight > CONTENT_BOTTOM) {
      this.addPage();
    }
  }

  drawHeroBanner(kicker: string, title: string, metaLine: string, subLine?: string) {
    const bannerH = subLine ? 104 : 90;
    const x = MARGIN_X;
    const y = this.y;

    this.doc.roundedRect(x, y, CONTENT_W, bannerH, 10).fill(BRAND.brown);
    this.doc
      .roundedRect(x, y, CONTENT_W, bannerH, 10)
      .lineWidth(1.2)
      .strokeColor(BRAND.goldBright)
      .stroke();

    this.doc
      .font(this.fonts.bold)
      .fontSize(8)
      .fillColor(BRAND.goldBright)
      .text(kicker.toUpperCase(), x + 16, y + 13, {
        width: CONTENT_W - 32,
        characterSpacing: 0.9,
      });

    this.doc
      .font(this.fonts.bold)
      .fontSize(17)
      .fillColor(BRAND.white)
      .text(title, x + 16, y + 27, {
        width: CONTENT_W - 32,
      });

    this.doc
      .font(this.fonts.regular)
      .fontSize(9.2)
      .fillColor('#FCEFD7')
      .text(metaLine, x + 16, y + 54, {
        width: CONTENT_W - 32,
      });

    if (subLine) {
      this.doc
        .font(this.fonts.regular)
        .fontSize(8.2)
        .fillColor('#F5DFB0')
        .text(subLine, x + 16, y + 71, {
          width: CONTENT_W - 32,
        });
    }

    this.y = y + bannerH + 14;
  }

  drawSectionHeading(title: string, subtitle?: string) {
    this.ensureSpace(subtitle ? 44 : 30);

    this.doc
      .font(this.fonts.bold)
      .fontSize(10.8)
      .fillColor(BRAND.brown)
      .text(title.toUpperCase(), MARGIN_X, this.y, {
        width: CONTENT_W,
        characterSpacing: 0.5,
      });

    const ruleY = this.doc.y + 3;
    this.doc
      .moveTo(MARGIN_X, ruleY)
      .lineTo(MARGIN_X + CONTENT_W, ruleY)
      .lineWidth(0.9)
      .strokeColor(BRAND.goldBorder)
      .stroke();

    this.y = ruleY + 6;

    if (subtitle) {
      this.doc
        .font(this.fonts.regular)
        .fontSize(8.4)
        .fillColor(BRAND.muted)
        .text(subtitle, MARGIN_X, this.y, { width: CONTENT_W });
      this.y = this.doc.y + 6;
    }
  }

  drawParagraph(
    text: string,
    opts?: { bold?: boolean; size?: number; color?: string; gapAfter?: number }
  ) {
    const size = opts?.size ?? 8.8;
    const fontName = opts?.bold ? this.fonts.bold : this.fonts.regular;
    this.doc.font(fontName).fontSize(size);
    const measuredH = this.doc.heightOfString(text, { width: CONTENT_W, lineGap: 2 });
    this.ensureSpace(measuredH + (opts?.gapAfter ?? 6));

    this.doc
      .font(fontName)
      .fontSize(size)
      .fillColor(opts?.color ?? BRAND.text)
      .text(text, MARGIN_X, this.y, { width: CONTENT_W, lineGap: 2 });

    this.y = this.doc.y + (opts?.gapAfter ?? 6);
  }

  drawCalloutCard(
    title: string,
    bodyLines: string[],
    opts?: { fill?: string; border?: string; titleColor?: string }
  ) {
    const innerW = CONTENT_W - 24;
    this.doc.font(this.fonts.bold).fontSize(9.5);
    const titleH = this.doc.heightOfString(title, { width: innerW });
    this.doc.font(this.fonts.regular).fontSize(8.4);
    let bodyH = 0;
    for (const line of bodyLines) {
      bodyH += this.doc.heightOfString(line, { width: innerW, lineGap: 1.5 }) + 3;
    }
    const cardH = Math.max(44, 18 + titleH + bodyH);
    this.ensureSpace(cardH + 10);

    const startY = this.y;
    this.doc
      .roundedRect(MARGIN_X, startY, CONTENT_W, cardH, 7)
      .fill(opts?.fill ?? BRAND.creamWarm);
    this.doc
      .roundedRect(MARGIN_X, startY, CONTENT_W, cardH, 7)
      .lineWidth(0.8)
      .strokeColor(opts?.border ?? BRAND.goldBorder)
      .stroke();

    this.doc
      .font(this.fonts.bold)
      .fontSize(9.5)
      .fillColor(opts?.titleColor ?? BRAND.brown)
      .text(title, MARGIN_X + 12, startY + 9, { width: innerW });

    let cursorY = this.doc.y + 4;
    for (const line of bodyLines) {
      this.doc
        .font(this.fonts.regular)
        .fontSize(8.4)
        .fillColor(BRAND.text)
        .text(line, MARGIN_X + 12, cursorY, { width: innerW, lineGap: 1.5 });
      cursorY = this.doc.y + 3;
    }

    this.y = startY + cardH + 10;
  }

  drawBulletList(items: readonly string[], bulletColor: string = BRAND.gold) {
    for (const item of items) {
      this.doc.font(this.fonts.regular).fontSize(8.5);
      const itemH = this.doc.heightOfString(item, { width: CONTENT_W - 14, lineGap: 1.5 });
      this.ensureSpace(itemH + 4);

      const lineY = this.y;
      this.doc
        .font(this.fonts.bold)
        .fontSize(9)
        .fillColor(bulletColor)
        .text('•', MARGIN_X + 2, lineY, { width: 10, lineBreak: false });
      this.doc
        .font(this.fonts.regular)
        .fontSize(8.5)
        .fillColor(BRAND.text)
        .text(item, MARGIN_X + 13, lineY, { width: CONTENT_W - 13, lineGap: 1.5 });
      this.y = this.doc.y + 3;
    }
    this.y += 4;
  }

  drawHeadersAndFooters(generatedLabel: string) {
    const range = this.doc.bufferedPageRange();
    const totalPages = range.count;

    for (let i = 0; i < totalPages; i++) {
      this.doc.switchToPage(range.start + i);

      // Running top header on page 2+
      if (i > 0) {
        this.doc
          .font(this.fonts.bold)
          .fontSize(7.8)
          .fillColor(BRAND.brownSoft)
          .text(this.headerLeft, MARGIN_X, 20, { width: CONTENT_W * 0.7, lineBreak: false });
        this.doc
          .font(this.fonts.regular)
          .fontSize(7.8)
          .fillColor(BRAND.muted)
          .text(`Page ${i + 1} of ${totalPages}`, MARGIN_X + CONTENT_W * 0.7, 20, {
            width: CONTENT_W * 0.3,
            align: 'right',
            lineBreak: false,
          });
        this.doc
          .moveTo(MARGIN_X, 34)
          .lineTo(MARGIN_X + CONTENT_W, 34)
          .lineWidth(0.6)
          .strokeColor(BRAND.rule)
          .stroke();
      }

      // Consistent footer on all pages
      const footerY = PAGE_H - 34;
      this.doc
        .moveTo(MARGIN_X, footerY - 6)
        .lineTo(MARGIN_X + CONTENT_W, footerY - 6)
        .lineWidth(0.6)
        .strokeColor(BRAND.rule)
        .stroke();
      this.doc
        .font(this.fonts.regular)
        .fontSize(7.4)
        .fillColor(BRAND.muted)
        .text(
          'ASTRO MILAAN  |  Traditional Numerology Report (Pythagorean & Chaldean)',
          MARGIN_X,
          footerY,
          { width: CONTENT_W * 0.65, lineBreak: false }
        );
      this.doc
        .font(this.fonts.regular)
        .fontSize(7.4)
        .fillColor(BRAND.muted)
        .text(`Generated ${generatedLabel}  ·  Page ${i + 1} of ${totalPages}`, MARGIN_X + CONTENT_W * 0.65, footerY, {
          width: CONTENT_W * 0.35,
          align: 'right',
          lineBreak: false,
        });
    }
  }
}

function resolveNumberSummary(num: number, baseRoot: number, isMaster: boolean) {
  if (isMaster && (num === 11 || num === 22 || num === 33)) {
    const mp = MASTER_NUMBER_MAP[num];
    return {
      archetype: `Master ${num}: ${mp.title}`,
      planet: `Master Number · Root ${mp.baseRoot} (${CORE_NUMBER_MAP[mp.baseRoot].planetaryAssociation})`,
      meaning: mp.symbolicMeaning,
      strengths: mp.strengths,
      challenges: mp.challenges,
      career: mp.careerTendencies,
      relationships: mp.relationshipTendencies,
      growth: mp.personalGrowthThemes,
    };
  }
  const cp = CORE_NUMBER_MAP[baseRoot] || CORE_NUMBER_MAP[1];
  return {
    archetype: `Number ${cp.number}: ${cp.archetype}`,
    planet: cp.planetaryAssociation,
    meaning: `${cp.introduction} ${cp.traditionalMeaning}`,
    strengths: cp.strengths,
    challenges: cp.challenges,
    career: cp.careerTendencies,
    relationships: cp.relationshipTendencies,
    growth: cp.personalDevelopment,
  };
}

/**
 * Generates a complete multi-page A4 PDF Buffer for a full personal Numerology Profile.
 */
export async function generateNumerologyProfilePdfBuffer(
  report: NumerologyProfileReport,
  generatedAt: Date = new Date()
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      bufferPages: true,
      info: {
        Title: `Numerology Report – ${report.fullName} | ASTRO MILAAN`,
        Author: 'ASTRO MILAAN',
        Subject: `${report.systemLabel} Report for ${report.fullName} (DOB: ${report.birthDate.displayDate})`,
        Keywords: `Numerology, ${report.systemLabel}, Mulank, Life Path, Destiny Number, ASTRO MILAAN`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const fonts = registerPdfFonts(doc);
    const layout = new NumerologyPdfLayout(
      doc,
      fonts,
      `ASTRO MILAAN — Numerology Report (${report.fullName})`
    );
    const generatedLabel = generatedAt.toISOString().slice(0, 10);

    // 1. Branded Header Banner
    layout.drawHeroBanner(
      `ASTRO MILAAN  •  ${report.systemLabel}`,
      `${report.fullName} — Personal Numerology Report`,
      `Date of Birth: ${report.birthDate.displayDate}   |   System: ${
        report.system === 'pythagorean' ? 'Pythagorean (1–9)' : 'Chaldean (1–8)'
      }   |   Normalized Name: ${report.normalizedName}`,
      `Mulank: ${report.birthDateNumbers.mulank.number}  ·  Life Path: ${report.birthDateNumbers.lifePath.number}  ·  Destiny: ${report.nameNumbers.destiny.number}  ·  Soul Urge: ${report.nameNumbers.soulUrge.number}  ·  Personality: ${report.nameNumbers.personality.number}`
    );

    // 2. Core Numbers Dashboard Summary (2x3 Card Grid)
    layout.drawSectionHeading(
      '1. Core Numerology Summary',
      report.systemConventionSummary
    );

    const summaryCards = [
      {
        label: 'Mulank (Birth Number)',
        basis: 'Birth Day Only',
        value: String(report.birthDateNumbers.mulank.number),
        sub: CORE_NUMBER_MAP[report.birthDateNumbers.mulank.number]?.archetype || '',
      },
      {
        label: 'Bhagyank (Life Path)',
        basis: 'Full Birth Date',
        value: String(report.birthDateNumbers.lifePath.number),
        sub: report.birthDateNumbers.lifePath.isMasterNumber
          ? `Master Number (Root ${report.birthDateNumbers.lifePath.baseRoot})`
          : `Compound ${report.birthDateNumbers.lifePath.compoundTotal} → ${report.birthDateNumbers.lifePath.number}`,
      },
      {
        label: 'Sun Number',
        basis: 'Birth Day + Month',
        value: String(report.birthDateNumbers.sunNumber.number),
        sub: CORE_NUMBER_MAP[report.birthDateNumbers.sunNumber.number]?.archetype || '',
      },
      {
        label: 'Destiny / Expression',
        basis: 'All Name Letters',
        value: String(report.nameNumbers.destiny.number),
        sub: `Compound ${report.nameNumbers.destiny.compoundTotal} · ${
          report.nameNumbers.destiny.isMasterNumber
            ? `Master (Root ${report.nameNumbers.destiny.baseRoot})`
            : CORE_NUMBER_MAP[report.nameNumbers.destiny.baseRoot]?.archetype || ''
        }`,
      },
      {
        label: 'Soul Urge Number',
        basis: 'Name Vowels Only',
        value: String(report.nameNumbers.soulUrge.number),
        sub: `Compound ${report.nameNumbers.soulUrge.compoundTotal} · ${
          CORE_NUMBER_MAP[report.nameNumbers.soulUrge.baseRoot]?.archetype || ''
        }`,
      },
      {
        label: 'Personality Number',
        basis: 'Name Consonants Only',
        value: String(report.nameNumbers.personality.number),
        sub: `Compound ${report.nameNumbers.personality.compoundTotal} · ${
          CORE_NUMBER_MAP[report.nameNumbers.personality.baseRoot]?.archetype || ''
        }`,
      },
    ];

    const cols = 3;
    const gap = 8;
    const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
    const cardH = 68;

    for (let row = 0; row < 2; row++) {
      layout.ensureSpace(cardH + 10);
      const rowY = layout.y;
      for (let col = 0; col < cols; col++) {
        const card = summaryCards[row * cols + col];
        const cardX = MARGIN_X + col * (cardW + gap);

        doc.roundedRect(cardX, rowY, cardW, cardH, 7).fill(BRAND.creamWarm);
        doc
          .roundedRect(cardX, rowY, cardW, cardH, 7)
          .lineWidth(0.8)
          .strokeColor(BRAND.goldBorder)
          .stroke();

        // Number badge
        doc.roundedRect(cardX + 9, rowY + 10, 30, 30, 6).fill(BRAND.brown);
        doc
          .font(fonts.bold)
          .fontSize(14)
          .fillColor(BRAND.goldBright)
          .text(card.value, cardX + 9, rowY + 16, { width: 30, align: 'center' });

        doc
          .font(fonts.bold)
          .fontSize(8.5)
          .fillColor(BRAND.brown)
          .text(card.label, cardX + 45, rowY + 10, { width: cardW - 52 });
        doc
          .font(fonts.regular)
          .fontSize(7.2)
          .fillColor(BRAND.brownSoft)
          .text(card.basis, cardX + 45, rowY + 23, { width: cardW - 52 });
        doc
          .font(fonts.regular)
          .fontSize(7.5)
          .fillColor(BRAND.text)
          .text(card.sub, cardX + 9, rowY + 46, { width: cardW - 18, lineBreak: false, ellipsis: true });
      }
      layout.y = rowY + cardH + 8;
    }

    // 3. Special Findings (Master Numbers, Chaldean Compound, Karmic Debt)
    if (report.masterNumbers.length > 0) {
      layout.drawCalloutCard(
        'Master Numbers Detected (Pythagorean Convention)',
        report.masterNumbers.map((m) => {
          const mp = MASTER_NUMBER_MAP[m.number];
          return `Master Number ${m.number} (${mp.title} · Root ${m.baseRoot}) — Found in: ${m.sources.join(', ')}. ${mp.symbolicMeaning}`;
        }),
        { fill: '#FFF5DC', border: BRAND.gold }
      );
    }

    if (report.nameNumbers.destinyCompoundInterpretation) {
      const ci = report.nameNumbers.destinyCompoundInterpretation;
      layout.drawCalloutCard(
        `Chaldean Name Compound ${ci.compound} (Root ${ci.reducedRoot}) — ${ci.title}`,
        [ci.summary],
        { fill: '#FFF5DC', border: BRAND.gold }
      );
    }

    if (report.karmicDebtNumbers.length > 0) {
      layout.drawCalloutCard(
        'Karmic Debt Compound Indicators Detected',
        report.karmicDebtNumbers.map((kd) => {
          const profile = KARMIC_DEBT_PROFILES.find((p) => p.compound === kd.compound);
          return `${profile?.title || `Compound ${kd.compound}/${kd.reducedTo}`} (Appears in: ${kd.sources.join(', ')}) — ${profile?.guidance || ''}`;
        }),
        { fill: BRAND.creamAlt, border: BRAND.goldBorder }
      );
    }

    // 4. Detailed Interpretations for Core Personal Numbers
    layout.drawSectionHeading(
      '2. Detailed Interpretations of Your Core Numbers',
      'Traditional symbolic meanings, strengths, growth challenges, career and relationship themes.'
    );

    const coreHighlights = [
      {
        heading: `Mulank / Birth Number ${report.birthDateNumbers.mulank.number}`,
        info: resolveNumberSummary(
          report.birthDateNumbers.mulank.number,
          report.birthDateNumbers.mulank.number,
          false
        ),
      },
      {
        heading: `Bhagyank / Life Path Number ${report.birthDateNumbers.lifePath.number}`,
        info: resolveNumberSummary(
          report.birthDateNumbers.lifePath.number,
          report.birthDateNumbers.lifePath.baseRoot,
          report.birthDateNumbers.lifePath.isMasterNumber
        ),
      },
      {
        heading: `Destiny / Expression Number ${report.nameNumbers.destiny.number} (${report.systemLabel})`,
        info: resolveNumberSummary(
          report.nameNumbers.destiny.number,
          report.nameNumbers.destiny.baseRoot,
          report.nameNumbers.destiny.isMasterNumber
        ),
      },
    ];

    for (const item of coreHighlights) {
      layout.ensureSpace(95);
      layout.drawParagraph(`${item.heading} — ${item.info.archetype}`, {
        bold: true,
        size: 10,
        color: BRAND.brown,
        gapAfter: 2,
      });
      layout.drawParagraph(item.info.planet, {
        size: 8.1,
        color: BRAND.brownSoft,
        gapAfter: 4,
      });
      layout.drawParagraph(item.info.meaning, { size: 8.5, gapAfter: 5 });
      layout.drawParagraph(`Key Strengths: ${item.info.strengths.join(' · ')}`, {
        size: 8.2,
        color: BRAND.green,
        gapAfter: 3,
      });
      layout.drawParagraph(`Growth Focus: ${item.info.challenges.join(' · ')}`, {
        size: 8.2,
        color: BRAND.amber,
        gapAfter: 4,
      });
      layout.drawParagraph(`Career & Relationships: ${item.info.career} ${item.info.relationships}`, {
        size: 8.2,
        color: BRAND.text,
        gapAfter: 10,
      });
    }

    // 5. Transparent Step-by-Step Arithmetic Breakdown
    layout.drawSectionHeading(
      '3. Step-by-Step Calculation Breakdown',
      'Deterministic arithmetic verification for Birth-Date and Name-Based numbers.'
    );

    layout.drawCalloutCard('Birth-Date Calculations (Mulank, Life Path & Sun Number)', [
      `Mulank (Birth Day ${report.birthDateNumbers.mulank.birthDay}): ${report.birthDateNumbers.mulank.steps.join('  |  ')}`,
      `Life Path (Bhagyank): ${report.birthDateNumbers.lifePath.steps.join('  |  ')}`,
      `Sun Number: ${report.birthDateNumbers.sunNumber.steps.join('  |  ')}`,
    ]);

    layout.drawCalloutCard(`Name Calculations (${report.systemLabel})`, [
      `Destiny / Expression: ${report.nameNumbers.destiny.steps.join('  |  ')}`,
      `Soul Urge (Vowels): ${report.nameNumbers.soulUrge.steps.join('  |  ')}`,
      `Personality (Consonants): ${report.nameNumbers.personality.steps.join('  |  ')}`,
      `Letter Mapping: ${report.rawNameAnalysis.allLetters
        .map((l) => `${l.letter}(${l.value}${l.isVowel ? '·V' : '·C'})`)
        .join(' ')}`,
      `Vowel / Y Convention: ${report.nameNumbers.yRuleExplanation}`,
    ]);

    // 6. Editorial Disclaimer
    layout.drawCalloutCard('Editorial & Educational Note', [NUMEROLOGY_DISCLAIMER], {
      fill: BRAND.creamAlt,
      border: BRAND.rule,
      titleColor: BRAND.brownSoft,
    });

    layout.drawHeadersAndFooters(generatedLabel);
    doc.end();
  });
}

/**
 * Generates an A4 PDF Guide Buffer for a single Core Number (1–9) or Master Number (11, 22, 33),
 * optionally enriched with personal calculation context when opened from the Results Dashboard.
 */
export async function generateNumerologyGuidePdfBuffer(params: {
  number: number;
  baseRoot: number;
  isMasterNumber: boolean;
  title?: string;
  subtitle?: string;
  calculationMethod?: string;
  steps?: string[];
  compoundSummary?: string;
  generatedAt?: Date;
}): Promise<Buffer> {
  const generatedAt = params.generatedAt ?? new Date();
  const info = resolveNumberSummary(params.number, params.baseRoot, params.isMasterNumber);
  const headingTitle = params.title || info.archetype;
  const headingSub = params.subtitle || info.planet;

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      bufferPages: true,
      info: {
        Title: `${headingTitle} | ASTRO MILAAN`,
        Author: 'ASTRO MILAAN',
        Subject: `Numerology Meaning & Guide for ${headingTitle}`,
        Keywords: `Numerology, Number ${params.number}, ASTRO MILAAN`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const fonts = registerPdfFonts(doc);
    const layout = new NumerologyPdfLayout(doc, fonts, `ASTRO MILAAN — ${headingTitle}`);
    const generatedLabel = generatedAt.toISOString().slice(0, 10);

    layout.drawHeroBanner(
      params.isMasterNumber ? 'ASTRO MILAAN  •  MASTER NUMBER GUIDE' : 'ASTRO MILAAN  •  NUMEROLOGY ARCHETYPE GUIDE',
      headingTitle,
      headingSub,
      params.calculationMethod
    );

    if (params.steps && params.steps.length > 0) {
      layout.drawSectionHeading('Calculation Trace');
      layout.drawCalloutCard(
        params.calculationMethod || 'Step-by-Step Reduction',
        params.compoundSummary ? [...params.steps, params.compoundSummary] : params.steps
      );
    }

    layout.drawSectionHeading('Traditional Meaning & Archetype');
    layout.drawParagraph(info.meaning, { size: 9, gapAfter: 8 });

    layout.drawSectionHeading('Core Strengths');
    layout.drawBulletList(info.strengths, BRAND.green);

    layout.drawSectionHeading('Growth Challenges');
    layout.drawBulletList(info.challenges, BRAND.amber);

    layout.drawSectionHeading('Career, Relationships & Personal Growth');
    layout.drawCalloutCard('Career & Work Tendencies', [info.career]);
    layout.drawCalloutCard('Relationship Tendencies', [info.relationships]);
    layout.drawCalloutCard('Personal Development Focus', [info.growth]);

    const coreProfile = CORE_NUMBER_MAP[params.baseRoot];
    if (coreProfile) {
      layout.drawCalloutCard('Traditional Planetary & Related Numbers Note', [
        `Planetary Association: ${coreProfile.planetaryAssociation}`,
        `Traditional Contemplative Note: ${coreProfile.traditionalMantraNote}`,
        `Harmonious / Related Numbers: ${coreProfile.relatedNumbers.join(', ')}`,
      ]);
    }

    layout.drawCalloutCard('Editorial & Educational Note', [NUMEROLOGY_DISCLAIMER], {
      fill: BRAND.creamAlt,
      border: BRAND.rule,
      titleColor: BRAND.brownSoft,
    });

    layout.drawHeadersAndFooters(generatedLabel);
    doc.end();
  });
}
