/**
 * ASTRO MILAAN — Shubh Muhurat 2026–27 PDF Export Generator
 *
 * Generates a clean, authoritative A4 PDF report for any selected Shubh Muhurat
 * using PDFKit and the shared ASTRO MILAAN Unicode font & brand palette
 * from `server/utils/kundliPdfGenerator.ts`.
 */

import PDFDocument from 'pdfkit';
import { BRAND, registerPdfFonts } from './kundliPdfGenerator';
import {
  ShubhMuhuratItem,
  ShubhMuhuratReport,
} from '../../src/utils/panchang/shubhMuhuratEngine';
import { SHUBH_MUHURAT_OCCASION_PROFILES } from '../../src/data/shubhMuhuratContent';

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 40;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_Y = PAGE_H - 38;

function drawSectionHeading(
  doc: PDFKit.PDFDocument,
  title: string,
  y: number,
  boldFont: string
): number {
  doc
    .font(boldFont)
    .fontSize(10.5)
    .fillColor(BRAND.brown)
    .text(title.toUpperCase(), MARGIN_X, y, { width: CONTENT_W, characterSpacing: 0.6 });
  const ruleY = doc.y + 3;
  doc
    .moveTo(MARGIN_X, ruleY)
    .lineTo(MARGIN_X + CONTENT_W, ruleY)
    .lineWidth(0.9)
    .strokeColor(BRAND.goldBorder)
    .stroke();
  return ruleY + 8;
}

function drawFooter(
  doc: PDFKit.PDFDocument,
  regularFont: string,
  generatedLabel: string
) {
  doc
    .moveTo(MARGIN_X, FOOTER_Y - 6)
    .lineTo(MARGIN_X + CONTENT_W, FOOTER_Y - 6)
    .lineWidth(0.6)
    .strokeColor(BRAND.rule)
    .stroke();

  doc
    .font(regularFont)
    .fontSize(7.5)
    .fillColor(BRAND.muted)
    .text(
      'ASTRO MILAAN  |  Shubh Muhurat 2026–27 (Lahiri Sidereal Drik Panchang)',
      MARGIN_X,
      FOOTER_Y,
      { width: CONTENT_W * 0.68, lineBreak: false }
    );

  doc
    .font(regularFont)
    .fontSize(7.5)
    .fillColor(BRAND.muted)
    .text(`Generated ${generatedLabel}`, MARGIN_X + CONTENT_W * 0.68, FOOTER_Y, {
      width: CONTENT_W * 0.32,
      align: 'right',
      lineBreak: false,
    });
}

export function buildShubhMuhuratPdfFilename(
  item: ShubhMuhuratItem,
  location: ShubhMuhuratReport['location']
): string {
  const citySlug = (location.city || 'india')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `astro-milaan-shubh-muhurat-${item.occasion}-${item.date}-${citySlug || 'location'}.pdf`;
}

export async function generateShubhMuhuratPdfBuffer(params: {
  item: ShubhMuhuratItem;
  report: ShubhMuhuratReport;
  generatedAt?: Date;
}): Promise<Buffer> {
  const { item, report } = params;
  const generatedAt = params.generatedAt ?? new Date();
  const profile = SHUBH_MUHURAT_OCCASION_PROFILES.find((p) => p.id === item.occasion);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `${item.occasionLabel} – ${item.civilDateFormatted} | ASTRO MILAAN`,
        Author: 'ASTRO MILAAN',
        Subject: `Shubh Muhurat details for ${item.occasionLabel} on ${item.date} in ${report.location.city}`,
        Keywords: `Shubh Muhurat, ${item.occasionLabel}, Vedic Panchang, ${report.location.city}, ASTRO MILAAN`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const fonts = registerPdfFonts(doc);
    const generatedLabel = generatedAt.toISOString().slice(0, 10);

    // Subtle warm page background
    doc.rect(0, 0, PAGE_W, PAGE_H).fill(BRAND.cream);

    // Top Brand Header Banner
    doc.rect(0, 0, PAGE_W, 74).fill(BRAND.brown);
    doc.rect(0, 74, PAGE_W, 3).fill(BRAND.goldBright);

    doc
      .font(fonts.bold)
      .fontSize(17)
      .fillColor(BRAND.goldBright)
      .text('ASTRO MILAAN', MARGIN_X, 18, { characterSpacing: 1.4 });

    doc
      .font(fonts.regular)
      .fontSize(8.5)
      .fillColor(BRAND.creamWarm)
      .text('VEDIC ASTROLOGY  •  SHUBH MUHURAT 2026–27 REPORT', MARGIN_X, 41, {
        characterSpacing: 0.6,
      });

    doc
      .font(fonts.bold)
      .fontSize(9.5)
      .fillColor(BRAND.white)
      .text(item.occasionLabel, MARGIN_X + CONTENT_W * 0.5, 22, {
        width: CONTENT_W * 0.5,
        align: 'right',
      });

    const locLine = [report.location.city, report.location.state, report.location.country]
      .filter(Boolean)
      .join(', ');

    doc
      .font(fonts.regular)
      .fontSize(8)
      .fillColor(BRAND.creamWarm)
      .text(locLine, MARGIN_X + CONTENT_W * 0.5, 38, {
        width: CONTENT_W * 0.5,
        align: 'right',
      });

    doc
      .font(fonts.regular)
      .fontSize(7.5)
      .fillColor(BRAND.goldBorder)
      .text(
        `${report.location.lat.toFixed(2)}°N, ${report.location.lng.toFixed(2)}°E  •  ${report.location.timezoneId} (${report.location.utcOffsetFormatted})`,
        MARGIN_X + CONTENT_W * 0.45,
        51,
        { width: CONTENT_W * 0.55, align: 'right' }
      );

    let y = 94;

    // Primary Auspicious Muhurat Summary Card
    const heroBoxH = 104;
    doc
      .roundedRect(MARGIN_X, y, CONTENT_W, heroBoxH, 8)
      .fillAndStroke(BRAND.creamWarm, BRAND.goldBorder);

    doc
      .font(fonts.bold)
      .fontSize(8)
      .fillColor(BRAND.brownSoft)
      .text('SELECTED AUSPICIOUS DATE & MUHURAT WINDOW', MARGIN_X + 16, y + 12, {
        characterSpacing: 0.5,
      });

    doc
      .font(fonts.bold)
      .fontSize(15)
      .fillColor(BRAND.brown)
      .text(item.civilDateFormatted, MARGIN_X + 16, y + 26, { width: CONTENT_W * 0.58 });

    doc
      .font(fonts.regular)
      .fontSize(9)
      .fillColor(BRAND.muted)
      .text(
        `${item.hinduVaar} (${item.weekday})  •  ${item.hinduMaas}  •  Vikram Samvat ${item.vikramSamvat}`,
        MARGIN_X + 16,
        y + 47,
        { width: CONTENT_W * 0.58 }
      );

    doc
      .font(fonts.bold)
      .fontSize(15.5)
      .fillColor(BRAND.brownSoft)
      .text(`${item.muhuratStartFormatted} – ${item.muhuratEndFormatted}`, MARGIN_X + CONTENT_W * 0.56, y + 24, {
        width: CONTENT_W * 0.44 - 16,
        align: 'right',
      });

    doc
      .font(fonts.regular)
      .fontSize(8.5)
      .fillColor(BRAND.text)
      .text(`Duration: ${item.durationFormatted}`, MARGIN_X + CONTENT_W * 0.56, y + 46, {
        width: CONTENT_W * 0.44 - 16,
        align: 'right',
      });

    // Divider inside hero card for Sunrise / Sunset / Abhijit
    doc
      .moveTo(MARGIN_X + 16, y + 70)
      .lineTo(MARGIN_X + CONTENT_W - 16, y + 70)
      .lineWidth(0.6)
      .strokeColor(BRAND.goldBorder)
      .stroke();

    const sunLine = `Sunrise: ${item.sunriseFormatted}    •    Sunset: ${item.sunsetFormatted}${
      item.overlapsAbhijit && item.abhijitMuhuratFormatted
        ? `    •    Includes Abhijit Muhurat (${item.abhijitMuhuratFormatted})`
        : ''
    }`;
    doc
      .font(fonts.bold)
      .fontSize(8.5)
      .fillColor(BRAND.text)
      .text(sunLine, MARGIN_X + 16, y + 80, { width: CONTENT_W - 32 });

    y += heroBoxH + 18;

    // Complete Panchang Elements Grid (3 columns x 2 rows)
    y = drawSectionHeading(doc, 'Panchang Elements Active During This Muhurat', y, fonts.bold);

    const panchangCells = [
      {
        label: 'TITHI & PAKSHA',
        value: item.tithi,
        sub: `${item.paksha}  •  Ends ${item.tithiEndFormatted}`,
      },
      {
        label: 'NAKSHATRA',
        value: item.nakshatra,
        sub: `Ends ${item.nakshatraEndFormatted}`,
      },
      {
        label: 'VAAR (HINDU WEEKDAY)',
        value: `${item.hinduVaar}`,
        sub: `${item.weekday}  •  Lord: ${item.hinduVaarLord}`,
      },
      {
        label: 'YOGA',
        value: item.yoga,
        sub: 'Luni-solar combination',
      },
      {
        label: 'KARANA',
        value: item.karana,
        sub: 'Half-Tithi division',
      },
      {
        label: 'HINDU MAAS & AYAN',
        value: item.hinduMaas,
        sub: `${item.ayan}  •  VS ${item.vikramSamvat}`,
      },
    ];

    const colGap = 10;
    const cellW = (CONTENT_W - colGap * 2) / 3;
    const cellH = 48;

    panchangCells.forEach((cell, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = MARGIN_X + col * (cellW + colGap);
      const cy = y + row * (cellH + 8);

      doc
        .roundedRect(cx, cy, cellW, cellH, 5)
        .fillAndStroke(BRAND.white, BRAND.rule);

      doc
        .font(fonts.bold)
        .fontSize(7)
        .fillColor(BRAND.brownSoft)
        .text(cell.label, cx + 10, cy + 7, { width: cellW - 20 });

      doc
        .font(fonts.bold)
        .fontSize(10)
        .fillColor(BRAND.brown)
        .text(cell.value, cx + 10, cy + 18, { width: cellW - 20, ellipsis: true, lineBreak: false });

      doc
        .font(fonts.regular)
        .fontSize(7.5)
        .fillColor(BRAND.muted)
        .text(cell.sub, cx + 10, cy + 33, { width: cellW - 20, ellipsis: true, lineBreak: false });
    });

    y += cellH * 2 + 24;

    // Excluded Inauspicious Timings Section
    y = drawSectionHeading(
      doc,
      `Inauspicious Timings Automatically Excluded on ${item.date}`,
      y,
      fonts.bold
    );

    const exColGap = 10;
    const exW = (CONTENT_W - exColGap) / 2;
    const exH = 38;
    const exclusions = item.inauspiciousExclusions.slice(0, 4);

    exclusions.forEach((ex, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const exX = MARGIN_X + col * (exW + exColGap);
      const exY = y + row * (exH + 8);

      doc
        .roundedRect(exX, exY, exW, exH, 5)
        .fillAndStroke(BRAND.white, BRAND.rule);

      doc
        .font(fonts.bold)
        .fontSize(8.5)
        .fillColor(BRAND.brown)
        .text(ex.name, exX + 10, exY + 7, { width: exW * 0.48, lineBreak: false });

      doc
        .font(fonts.bold)
        .fontSize(8.5)
        .fillColor(BRAND.brownSoft)
        .text(`${ex.startFormatted} – ${ex.endFormatted}`, exX + exW * 0.48, exY + 7, {
          width: exW * 0.52 - 10,
          align: 'right',
          lineBreak: false,
        });

      doc
        .font(fonts.regular)
        .fontSize(7.2)
        .fillColor(BRAND.muted)
        .text(ex.reason, exX + 10, exY + 21, { width: exW - 20, ellipsis: true, lineBreak: false });
    });

    const exRows = Math.max(1, Math.ceil(exclusions.length / 2));
    y += exRows * (exH + 8) + 12;

    // Suitability & Traditional Guidance
    y = drawSectionHeading(doc, 'Suitability & Traditional Guidance', y, fonts.bold);

    doc
      .font(fonts.bold)
      .fontSize(8.5)
      .fillColor(BRAND.brown)
      .text('Why This Period Is Considered Suitable:', MARGIN_X, y, { width: CONTENT_W });
    y = doc.y + 2;

    doc
      .font(fonts.regular)
      .fontSize(8.5)
      .fillColor(BRAND.text)
      .text(item.suitabilityReason, MARGIN_X, y, { width: CONTENT_W, lineGap: 2 });
    y = doc.y + 8;

    if (profile?.traditionalGuidance) {
      doc
        .font(fonts.bold)
        .fontSize(8.5)
        .fillColor(BRAND.brown)
        .text('Traditional Observance Guidance:', MARGIN_X, y, { width: CONTENT_W });
      y = doc.y + 2;

      doc
        .font(fonts.regular)
        .fontSize(8.5)
        .fillColor(BRAND.text)
        .text(profile.traditionalGuidance, MARGIN_X, y, { width: CONTENT_W, lineGap: 2 });
      y = doc.y + 10;
    }

    // Methodology summary
    doc
      .font(fonts.bold)
      .fontSize(8)
      .fillColor(BRAND.brownSoft)
      .text(`Calculation Methodology: `, MARGIN_X, y, { continued: true, width: CONTENT_W })
      .font(fonts.regular)
      .fillColor(BRAND.muted)
      .text(report.occasion.methodologySummary, { lineGap: 1.5 });
    y = doc.y + 14;

    // General vs Personalised Muhurat Disclosure Box (anchor safely above footer)
    const disclosureH = 98;
    if (y + disclosureH > FOOTER_Y - 14) {
      drawFooter(doc, fonts.regular, generatedLabel);
      doc.addPage({ size: 'A4', margin: 0 });
      doc.rect(0, 0, PAGE_W, PAGE_H).fill(BRAND.cream);
      y = 44;
    }

    doc
      .roundedRect(MARGIN_X, y, CONTENT_W, disclosureH, 7)
      .fillAndStroke(BRAND.creamWarm, BRAND.goldBorder);

    doc
      .font(fonts.bold)
      .fontSize(8.8)
      .fillColor(BRAND.brown)
      .text(
        'General Panchang-Based vs. Personalised Kundali-Based Muhurat',
        MARGIN_X + 14,
        y + 10,
        { width: CONTENT_W - 28 }
      );

    doc
      .font(fonts.bold)
      .fontSize(7.8)
      .fillColor(BRAND.brownSoft)
      .text('1. General Panchang-Based Muhurat: ', MARGIN_X + 14, y + 26, {
        continued: true,
        width: CONTENT_W - 28,
      })
      .font(fonts.regular)
      .fillColor(BRAND.text)
      .text(
        `Calculated dynamically for ${report.location.city} using astronomical sunrise/sunset, Tithi, Nakshatra, Vaar, Yoga, Karana, lunar month, planetary visibility, and Rahu Kaal/Yamaganda/Gulika/Bhadra exclusions.`,
        { lineGap: 1.4 }
      );

    doc
      .font(fonts.bold)
      .fontSize(7.8)
      .fillColor(BRAND.brownSoft)
      .text('2. Personalised Kundali-Based Muhurat: ', MARGIN_X + 14, doc.y + 4, {
        continued: true,
        width: CONTENT_W - 28,
      })
      .font(fonts.regular)
      .fillColor(BRAND.text)
      .text(item.personalisedNote, { lineGap: 1.4 });

    doc
      .font(fonts.italic)
      .fontSize(7.2)
      .fillColor(BRAND.muted)
      .text(
        'Note: General Panchang calculations offer traditional cultural guidance and do not guarantee specific life outcomes.',
        MARGIN_X + 14,
        y + disclosureH - 16,
        { width: CONTENT_W - 28 }
      );

    drawFooter(doc, fonts.regular, generatedLabel);
    doc.end();
  });
}
