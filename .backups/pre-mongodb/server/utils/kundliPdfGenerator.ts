/**
 * ASTRO MILAAN - Genuine Binary PDF Generator (PDFKit, MIT License)
 * Consumes the exact CanonicalKundliReport object used by the 6-tab screen preview
 * and renders a multi-page, structured, vector-charted PDF document.
 */
import PDFDocument from 'pdfkit';
import { CanonicalKundliReport } from '../../src/utils/kundliEngine';

const COLORS = {
  brown: '#6B2B12',
  gold: '#D98A12',
  creamBg: '#FFF6DF',
  cardBg: '#FFFDF7',
  border: '#E9C77C',
  text: '#3A2A20',
  muted: '#6B5748',
};

function drawSectionHeading(doc: PDFKit.PDFDocument, title: string, subtitle?: string) {
  if (doc.y > 680) doc.addPage();
  doc.moveDown(0.5);
  const y = doc.y;
  doc.save();
  doc.rect(40, y, 515, 22).fill(COLORS.creamBg).stroke(COLORS.border);
  doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(11).text(title, 48, y + 6, { width: 500 });
  doc.restore();
  doc.y = y + 28;
  if (subtitle) {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8.5).text(subtitle, 40, doc.y, { width: 515 });
    doc.moveDown(0.3);
  }
}

function drawKeyValueGrid(
  doc: PDFKit.PDFDocument,
  rows: Array<[string, string]>,
  cols = 2
) {
  const startX = 40;
  const colW = 515 / cols;
  const rowH = 18;

  for (let i = 0; i < rows.length; i += cols) {
    if (doc.y + rowH > 750) doc.addPage();
    const y = doc.y;
    for (let c = 0; c < cols; c++) {
      const entry = rows[i + c];
      if (!entry) continue;
      const x = startX + c * colW;
      doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(8.5).text(`${entry[0]}:`, x, y, { width: colW * 0.44 });
      doc.fillColor(COLORS.text).font('Helvetica').fontSize(8.5).text(entry[1], x + colW * 0.45, y, { width: colW * 0.53 });
    }
    doc.y = y + rowH;
  }
}

function drawSimpleTable(
  doc: PDFKit.PDFDocument,
  headers: string[],
  colWidths: number[],
  rows: string[][]
) {
  const startX = 40;
  const drawHeader = () => {
    const y = doc.y;
    doc.save();
    doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), 18).fill(COLORS.creamBg).stroke(COLORS.border);
    let x = startX + 4;
    doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(8);
    headers.forEach((h, idx) => {
      doc.text(h, x, y + 5, { width: colWidths[idx] - 6 });
      x += colWidths[idx];
    });
    doc.restore();
    doc.y = y + 18;
  };

  if (doc.y > 680) doc.addPage();
  drawHeader();

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (doc.y > 740) {
      doc.addPage();
      drawHeader();
    }
    const y = doc.y;
    const rowH = 16;
    doc.save();
    if (r % 2 === 1) {
      doc.rect(startX, y, colWidths.reduce((a, b) => a + b, 0), rowH).fill('#FFFCF5');
    }
    doc.strokeColor('#F2E0BA').lineWidth(0.5)
      .moveTo(startX, y + rowH)
      .lineTo(startX + colWidths.reduce((a, b) => a + b, 0), y + rowH)
      .stroke();
    let x = startX + 4;
    doc.fillColor(COLORS.text).font('Helvetica').fontSize(7.8);
    row.forEach((cell, idx) => {
      doc.text(cell ?? '—', x, y + 4, { width: colWidths[idx] - 6, ellipsis: true, lineBreak: false });
      x += colWidths[idx];
    });
    doc.restore();
    doc.y = y + rowH;
  }
  doc.moveDown(0.5);
}

/**
 * Draws an authentic North Indian diamond Kundli chart directly into the PDF canvas.
 */
function drawNorthIndianChartVector(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number,
  title: string,
  houseMap: Record<number, string[]>,
  ascSignIdx: number | null
) {
  doc.save();
  doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(9.5).text(title, x, y - 14, { width: size, align: 'center' });
  doc.rect(x, y, size, size).fillAndStroke(COLORS.cardBg, COLORS.gold);

  const mid = size / 2;
  // Diagonals
  doc.strokeColor(COLORS.gold).lineWidth(0.9);
  doc.moveTo(x, y).lineTo(x + size, y + size).stroke();
  doc.moveTo(x + size, y).lineTo(x, y + size).stroke();
  // Inner diamond
  doc.moveTo(x + mid, y).lineTo(x + size, y + mid).lineTo(x + mid, y + size).lineTo(x, y + mid).closePath().stroke();

  // Standard North Indian 12-house centroid positions (normalized 0..1)
  const houseCoords: Record<number, [number, number]> = {
    1: [0.5, 0.23],
    2: [0.25, 0.08],
    3: [0.09, 0.25],
    4: [0.25, 0.5],
    5: [0.09, 0.75],
    6: [0.25, 0.91],
    7: [0.5, 0.76],
    8: [0.75, 0.91],
    9: [0.91, 0.75],
    10: [0.75, 0.5],
    11: [0.91, 0.25],
    12: [0.75, 0.08],
  };

  const shortName = (p: string) => (p === 'Asc' ? 'Asc' : p.slice(0, 2));

  for (let h = 1; h <= 12; h++) {
    const [nx, ny] = houseCoords[h];
    const cx = x + nx * size;
    const cy = y + ny * size;
    const signNum = ascSignIdx !== null ? ((ascSignIdx + h - 1) % 12) + 1 : h;
    const items = (houseMap[h] || []).map(shortName).join(' ');

    doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(6.5).text(String(signNum), cx - 18, cy - 10, { width: 36, align: 'center' });
    if (items) {
      doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(7).text(items, cx - 24, cy - 1, { width: 48, align: 'center' });
    }
  }
  doc.restore();
}

/**
 * Generates a genuine binary PDF Buffer from a CanonicalKundliReport.
 */
export function generateKundliPdfBuffer(report: CanonicalKundliReport): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      info: {
        Title: `ASTRO MILAAN Free Kundli Report - ${report.birthDetails.fullName}`,
        Author: 'ASTRO MILAAN Vedic & KP Astrology Engine',
        Subject: 'Vedic Janam Kundli & KP Report',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // PAGE 1: HEADER & BIRTH SUMMARY
    doc.rect(0, 0, 595, 76).fill(COLORS.brown);
    doc.fillColor('#FFC43D').font('Helvetica-Bold').fontSize(18).text('ASTRO MILAAN — VEDIC JANAM KUNDLI & KP REPORT', 40, 22);
    doc.fillColor('#FFF6DF').font('Helvetica').fontSize(9)
      .text(`Canonical Astronomical Report • Ephemeris: ${report.metadata.ephemerisLibrary} (${report.metadata.ephemerisModel})`, 40, 48);

    doc.y = 92;

    if (report.unknownTimeLimitations.isTimeUnknown) {
      doc.save();
      doc.rect(40, doc.y, 515, 42).fill('#FEF3C7').stroke('#F59E0B');
      doc.fillColor('#92400E').font('Helvetica-Bold').fontSize(8.5).text('UNKNOWN BIRTH TIME NOTICE:', 48, doc.y + 6);
      doc.font('Helvetica').fontSize(7.8).text(report.unknownTimeLimitations.explanation, 48, doc.y + 18, { width: 500 });
      doc.restore();
      doc.y += 50;
    }

    drawSectionHeading(doc, '1. BIRTH DETAILS & ASTRONOMICAL SETTINGS');
    drawKeyValueGrid(doc, [
      ['Full Name', report.birthDetails.fullName],
      ['Gender', report.birthDetails.gender ? report.birthDetails.gender.toUpperCase() : 'Not Specified'],
      ['Date of Birth', report.birthDetails.dob],
      ['Time of Birth', report.birthDetails.timeUnknown ? 'Unknown (Not Provided)' : report.birthDetails.tob],
      ['Birthplace', `${report.birthDetails.place}${report.birthDetails.state ? `, ${report.birthDetails.state}` : ''}${report.birthDetails.country ? `, ${report.birthDetails.country}` : ''}`],
      ['Coordinates', `${report.birthDetails.lat.toFixed(4)}° N, ${report.birthDetails.lng.toFixed(4)}° E`],
      ['Historical Timezone', `${report.timeInfo.ianaTimezone} (${report.timeInfo.utcOffsetFormatted}${report.timeInfo.isDst ? ', DST' : ''})`],
      ['UTC Instant / JD', `${report.timeInfo.utcIso.slice(0, 19)}Z | JD ${report.timeInfo.julianDayUT.toFixed(4)}`],
      ['Lahiri Ayanamsha', `${report.metadata.lahiriAyanamshaDeg.toFixed(4)}° (${report.metadata.ayanamsha})`],
      ['KP Ayanamsha', `${report.metadata.kpAyanamshaDeg.toFixed(4)}° (${report.metadata.kpAyanamsha})`],
      ['House Conventions', `Vedic: ${report.metadata.vedicHouseSystem} | KP: ${report.metadata.kpHouseSystem}`],
      ['Node Convention', report.metadata.nodeConvention],
    ]);

    drawSectionHeading(doc, '2. BASIC KUNDLI — PANCHANG & AVAKHADA CHAKRA');
    drawKeyValueGrid(doc, [
      ['Ascendant (Lagna)', report.ascendant.available ? `${report.ascendant.sign} (${report.ascendant.degree}) • Lord: ${report.ascendant.lord}` : 'Unavailable (Birth Time Unknown)'],
      ['Moon Sign (Rashi)', `${report.moonSign} • Sun Sign: ${report.sunSign}`],
      ['Tithi', `${report.panchang.tithi} (#${report.panchang.tithiNumber})`],
      ['Nakshatra / Pada', `${report.panchang.nakshatra} (Pada ${report.panchang.pada}) • Lord: ${report.panchang.nakshatraLord}`],
      ['Yoga / Karana', `${report.panchang.yoga} / ${report.panchang.karana}`],
      ['Vedic Vaara', `${report.panchang.vaara} (Lord: ${report.panchang.vaaraLord})`],
      ['Sunrise / Sunset', `${report.panchang.sunrise} / ${report.panchang.sunset}`],
      ['Varna / Vashya', `${report.avakhada.varna} / ${report.avakhada.vashya}`],
      ['Yoni / Gana / Nadi', `${report.avakhada.yoni} / ${report.avakhada.gana} / ${report.avakhada.nadi}`],
      ['Tatva / Paya / Akshara', `${report.avakhada.tatva} / ${report.avakhada.paya} / ${report.avakhada.nameAlphabet}`],
    ]);

    drawSectionHeading(doc, '3. PLANETARY POSITIONS (VEDIC LAHIRI SIDEREAL)');
    drawSimpleTable(
      doc,
      ['Planet', 'Sign', 'Degree', 'Nakshatra (Pada)', 'Lord', 'House', 'Dignity', 'Motion / State'],
      [52, 65, 52, 100, 50, 38, 68, 90],
      report.planetaryPositions.map(p => [
        p.name,
        p.sign,
        p.degree,
        `${p.nakshatra} (P${p.pada})`,
        p.nakshatraLord,
        p.house !== null ? String(p.house) : 'N/A',
        p.dignity,
        p.state,
      ])
    );

    drawSectionHeading(
      doc,
      `3B. CURRENT PLANETARY TRANSITS (GOCHAR — ${report.metadata.transitDateUsed})`,
      'Real-time sidereal transit longitudes relative to natal Ascendant.'
    );
    drawSimpleTable(
      doc,
      ['Planet', 'Transit Sign', 'Degree', 'Nakshatra (Pada)', 'Natal House', 'Motion'],
      [70, 80, 68, 130, 75, 92],
      report.transitPositions.map(tp => [
        tp.name,
        tp.sign,
        tp.degree,
        `${tp.nakshatra} (P${tp.pada})`,
        tp.house !== null ? `House ${tp.house}` : 'N/A',
        tp.isRetrograde ? 'Retrograde (R)' : 'Direct',
      ])
    );

    // VECTOR CHARTS D1 & D9
    if (report.ascendant.available) {
      if (doc.y > 530) doc.addPage();
      drawSectionHeading(doc, '4. LAGNA (D1) & NAVAMSA (D9) CHARTS');
      const chartY = doc.y + 18;
      drawNorthIndianChartVector(doc, 50, chartY, 210, `D1 Lagna Chart (${report.ascendant.sign})`, report.d1Chart, report.ascendant.signIndex);
      drawNorthIndianChartVector(
        doc,
        320,
        chartY,
        210,
        `D9 Navamsa Chart (${report.divisionalChartDetails.D9.ascendantSign || ''})`,
        report.d9Chart,
        report.divisionalChartDetails.D9.ascendantSignIndex
      );
      doc.y = chartY + 225;
    }

    // PAGE: KP ASTROLOGY
    doc.addPage();
    drawSectionHeading(
      doc,
      '5. KRISHNAMURTI PADDHATI (KP) SYSTEM',
      `KP Ayanamsha: ${report.metadata.kpAyanamshaDeg.toFixed(4)}° | House System: ${report.metadata.kpHouseSystem}`
    );
    drawKeyValueGrid(doc, [
      ['Asc Sign / Star / Sub Lord', `${report.kpRulingPlanets.ascSignLord} / ${report.kpRulingPlanets.ascStarLord} / ${report.kpRulingPlanets.ascSubLord}`],
      ['Moon Sign / Star / Sub Lord', `${report.kpRulingPlanets.moonSignLord} / ${report.kpRulingPlanets.moonStarLord} / ${report.kpRulingPlanets.moonSubLord}`],
      ['Day (Vaara) Lord', report.kpRulingPlanets.dayLord],
      ['KP Cusps Status', report.kpCusps.length === 12 ? '12 Placidus Cusps Computed' : (report.kpUnavailableReason || 'Unavailable')],
    ]);

    drawSimpleTable(
      doc,
      ['Planet', 'KP Sign', 'KP Degree', 'Cusp', 'Sign Lord', 'Star Lord', 'Sub Lord', 'Sub-Sub'],
      [54, 65, 68, 36, 65, 75, 75, 77],
      report.kpPlanets.map(k => [
        k.planet,
        k.sign,
        k.degree,
        k.cusp !== null ? String(k.cusp) : 'N/A',
        k.signLord,
        k.starLord,
        k.subLord,
        k.subSubLord,
      ])
    );

    if (report.kpCusps.length === 12) {
      drawSimpleTable(
        doc,
        ['Cusp', 'Sign', 'Degree', 'Sign Lord', 'Star', 'Star Lord', 'Sub Lord', 'Sub-Sub'],
        [36, 65, 68, 62, 84, 66, 66, 68],
        report.kpCusps.map(c => [
          `H${c.cuspNumber}`,
          c.sign,
          c.degree,
          c.signLord,
          c.star,
          c.starLord,
          c.subLord,
          c.subSubLord,
        ])
      );

      drawSectionHeading(doc, '5B. KP BHAV CHALIT PLACEMENTS');
      drawSimpleTable(
        doc,
        ['Bhav', 'Cusp Sign', 'Cusp Degree', 'Occupying Planets'],
        [55, 85, 85, 290],
        report.bhavChalit.map(row => [
          `Bhav ${row.house}`,
          row.cuspSign,
          row.cuspDegree,
          row.planets.length > 0 ? row.planets.join(', ') : 'None',
        ])
      );

      drawSectionHeading(doc, '5C. KP 4-LEVEL HOUSE SIGNIFICATORS (A–D)');
      drawSimpleTable(
        doc,
        ['House', 'Level A', 'Level B', 'Level C', 'Level D', 'All Significators'],
        [42, 85, 78, 85, 65, 160],
        report.kpSignificators.map(sig => [
          `H${sig.house}`,
          sig.levelA.length > 0 ? sig.levelA.join(', ') : '—',
          sig.levelB.length > 0 ? sig.levelB.join(', ') : '—',
          sig.levelC.length > 0 ? sig.levelC.join(', ') : '—',
          sig.levelD.length > 0 ? sig.levelD.join(', ') : '—',
          sig.allSignificators.length > 0 ? sig.allSignificators.join(', ') : '—',
        ])
      );
    }

    // ASHTAKVARGA (SAV & BAV)
    drawSectionHeading(
      doc,
      '6. ASHTAKVARGA (SARVASHTAKAVARGA & BHINNASHTAKAVARGA)',
      `${report.ashtakvargaMeta.convention} | Total SAV = ${report.savTotal}`
    );
    const colLabel = report.ashtakvargaMeta.includesLagna ? 'H' : 'S';
    const avHeaders = ['Planet', ...Array.from({ length: 12 }, (_, i) => `${colLabel}${i + 1}`), 'Tot'];
    const avWidths = [65, ...Array(12).fill(34), 42];
    const bavRows = Object.entries(report.bavBindus).map(([pl, map]) => [
      pl,
      ...Array.from({ length: 12 }, (_, i) => String(map[i + 1] ?? 0)),
      String(report.bavTotals[pl] ?? 0),
    ]);
    bavRows.push([
      'SAV TOTAL',
      ...Array.from({ length: 12 }, (_, i) => String(report.savBindus[i + 1] ?? 0)),
      String(report.savTotal),
    ]);
    drawSimpleTable(doc, avHeaders, avWidths, bavRows);

    // SHADBALA & BHAVBALA
    drawSectionHeading(doc, '7. SHADBALA & BHAVBALA STRENGTH TABLES');
    if (report.shadbala.length > 0) {
      drawSimpleTable(
        doc,
        ['Planet', 'Sthaana', 'Kaala', 'Dig', 'Cheshta', 'Naisarg', 'Drik', 'Total', 'Rupas', 'Ratio', 'Rank'],
        [52, 46, 46, 42, 46, 46, 44, 52, 46, 45, 50],
        report.shadbala.map(s => [
          s.planet,
          s.sthaanaBala.toFixed(1),
          s.kaalaBala.toFixed(1),
          s.digBala.toFixed(1),
          s.cheshtaBala.toFixed(1),
          s.naisargikaBala.toFixed(1),
          s.drikBala.toFixed(1),
          s.totalShadbala.toFixed(1),
          s.rupas.toFixed(2),
          `${s.ratio.toFixed(2)}x`,
          `#${s.ranking}`,
        ])
      );
      drawSimpleTable(
        doc,
        ['House', 'Sign', 'Lord', 'Adhipati', 'Dig Bala', 'Drishti', 'Total Virupas', 'Rupas', 'Ratio', 'Rank'],
        [44, 62, 54, 54, 52, 52, 62, 45, 45, 45],
        report.bavbala.map(b => [
          `H${b.house}`,
          b.sign,
          b.lord,
          b.bhavadhipatiBala.toFixed(1),
          b.bhavaDigBala.toFixed(1),
          b.bhavaDrishtiBala.toFixed(1),
          b.totalVirupas.toFixed(1),
          b.bhavaBalaRupas.toFixed(2),
          `${b.ratio.toFixed(2)}x`,
          `#${b.ranking}`,
        ])
      );
    } else {
      doc.fillColor(COLORS.muted).font('Helvetica-Oblique').fontSize(8.5)
        .text(report.strengthUnavailableReason || 'Unavailable when birth time is unknown.', 40, doc.y, { width: 515 });
      doc.moveDown(0.5);
    }

    // DIVISIONAL CHARTS D1–D60 SUMMARY TABLE
    doc.addPage();
    drawSectionHeading(doc, '8. SHODASHVARGA DIVISIONAL CHARTS (D1 TO D60)');
    const divCodes = ['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60'];
    drawSimpleTable(
      doc,
      ['Chart', 'Asc', 'Sun', 'Moon', 'Mars', 'Merc', 'Jup', 'Ven', 'Sat', 'Rahu', 'Ketu'],
      [42, 47, 47, 47, 47, 47, 47, 47, 47, 47, 48],
      divCodes.map(code => {
        const entry = report.divisionalChartDetails[code];
        const shortSign = (s?: string | null) => (s ? s.slice(0, 3) : 'N/A');
        return [
          code,
          shortSign(entry?.ascendantSign),
          shortSign(entry?.planetSigns['Sun']?.sign),
          shortSign(entry?.planetSigns['Moon']?.sign),
          shortSign(entry?.planetSigns['Mars']?.sign),
          shortSign(entry?.planetSigns['Mercury']?.sign),
          shortSign(entry?.planetSigns['Jupiter']?.sign),
          shortSign(entry?.planetSigns['Venus']?.sign),
          shortSign(entry?.planetSigns['Saturn']?.sign),
          shortSign(entry?.planetSigns['Rahu']?.sign),
          shortSign(entry?.planetSigns['Ketu']?.sign),
        ];
      })
    );

    // DASHA TIMELINES
    drawSectionHeading(
      doc,
      '9. VIMSHOTTARI & YOGINI DASHA TIMELINES',
      `Balance at Birth: ${report.dasha.dashaBalanceAtBirth}`
    );
    drawSimpleTable(
      doc,
      ['Vimshottari Mahadasha', 'Duration (Yrs)', 'Start Date', 'End Date', 'Status'],
      [140, 85, 100, 100, 90],
      report.mahadashas.map(m => [
        `${m.planet} Mahadasha`,
        String(m.durationYears),
        m.startDate,
        m.endDate,
        m.isCurrent ? 'ACTIVE' : 'Scheduled',
      ])
    );

    const activeMd = report.mahadashas.find(m => m.isCurrent) || report.mahadashas[0];
    if (activeMd && activeMd.antardashas.length > 0) {
      drawSectionHeading(
        doc,
        `9B. ACTIVE VIMSHOTTARI ANTARDASHAS (${activeMd.planet.toUpperCase()} MAHADASHA)`,
        `Sub-period breakdown for ${activeMd.planet} Mahadasha (${activeMd.startDate} to ${activeMd.endDate}).`
      );
      drawSimpleTable(
        doc,
        ['Mahadasha / Antardasha', 'Start Date', 'End Date', 'Duration (Days)', 'Status'],
        [155, 100, 100, 85, 75],
        activeMd.antardashas.map(ad => [
          `${activeMd.planet} / ${ad.planet}`,
          ad.startDate,
          ad.endDate,
          String(ad.durationDays),
          ad.isCurrent ? 'ACTIVE' : 'Scheduled',
        ])
      );
    }

    drawSimpleTable(
      doc,
      ['Yogini Dasha (First 12 Periods)', 'Ruling Planet', 'Years', 'Start Date', 'End Date', 'Status'],
      [135, 80, 50, 90, 90, 70],
      report.yoginiDashas.slice(0, 12).map(y => [
        y.yogini,
        y.rulingPlanet,
        String(y.durationYears),
        y.startDate,
        y.endDate,
        y.isCurrent ? 'ACTIVE' : 'Scheduled',
      ])
    );

    // FREE REPORT (A. GENERAL, B. REMEDIES, C. DOSHA)
    doc.addPage();
    drawSectionHeading(doc, '10. FREE REPORT — A. GENERAL PREDICTIONS');
    const gen = report.freeReport.general;
    const narrativeBlocks: Array<[string, string]> = [
      ['Ascendant Overview', gen.ascendantPredictions],
      ['Personality & Temperament', gen.personality],
      ['Career & Vocation', gen.career],
      ['Finance & Resources', gen.finance],
      ['Marriage & Relationships', gen.marriageAndRelationships],
      ['Education & Learning', gen.education],
      ['Family & Domestic Life', gen.family],
      ['General Well-Being', gen.generalWellBeing],
      ['Active Dasha Interpretation', gen.dashaPredictions],
      ['Yoga Combinations Summary', gen.yogaCombinations],
    ];
    for (const [heading, text] of narrativeBlocks) {
      if (doc.y > 710) doc.addPage();
      doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(9).text(heading, 40, doc.y);
      doc.fillColor(COLORS.text).font('Helvetica').fontSize(8.3).text(text, 40, doc.y + 2, { width: 515 });
      doc.moveDown(0.45);
    }

    drawSectionHeading(doc, '10A-2. PLANETARY PREDICTIONS');
    for (const pp of gen.planetaryPredictions) {
      if (doc.y > 710) doc.addPage();
      doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(8.5).text(`${pp.planet} — ${pp.placement}`, 40, doc.y, { width: 515 });
      doc.fillColor(COLORS.text).font('Helvetica').fontSize(8).text(pp.interpretation, 40, doc.y + 1, { width: 515 });
      doc.moveDown(0.35);
    }

    drawSectionHeading(doc, '10A-3. YOGA COMBINATIONS EVALUATED');
    for (const y of report.yogas) {
      if (doc.y > 700) doc.addPage();
      doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(8.5).text(`${y.name} — Status: ${y.status}`, 40, doc.y, { width: 515 });
      doc.fillColor(COLORS.text).font('Helvetica').fontSize(8).text(y.description, 40, doc.y + 1, { width: 515 });
      doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7.5).text(`Rule: ${y.detectionRule} | Checked: ${y.relevantSignsOrHouses.join('; ')}`, 40, doc.y + 1, { width: 515 });
      doc.moveDown(0.35);
    }

    drawSectionHeading(doc, '10B. REMEDIES (RUDRAKSHA & GEMSTONE ANALYSIS)');
    const rud = report.freeReport.remedies.rudraksha;
    doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(9).text(`Rudraksha: ${rud.mukhi} (${rud.rulingPlanet})`, 40, doc.y);
    doc.fillColor(COLORS.text).font('Helvetica').fontSize(8.2)
      .text(`Basis: ${rud.traditionalBasis} | Wearing: ${rud.howToWear} | Mantra: ${rud.mantra} | Precautions: ${rud.precautions}`, 40, doc.y + 2, { width: 515 });
    doc.moveDown(0.5);

    if (report.freeReport.remedies.unavailableNote) {
      doc.fillColor('#92400E').font('Helvetica-Oblique').fontSize(8.2).text(report.freeReport.remedies.unavailableNote, 40, doc.y, { width: 515 });
      doc.moveDown(0.4);
    }

    drawSimpleTable(
      doc,
      ['Category', 'Gemstone', 'Ruling Planet', 'Traditional Basis / Guidance'],
      [85, 115, 75, 240],
      report.freeReport.remedies.gemstones.map(g => [
        g.category,
        g.gemstone,
        g.rulingPlanet,
        g.traditionalReason,
      ])
    );

    drawSectionHeading(doc, '10C. DOSHA ANALYSIS (MANGLIK, KAAL SARP, SADE SATI)');
    for (const d of report.freeReport.dosha) {
      if (doc.y > 700) doc.addPage();
      doc.fillColor(COLORS.brown).font('Helvetica-Bold').fontSize(9).text(`${d.name} — Status: ${d.status}`, 40, doc.y);
      doc.fillColor(COLORS.text).font('Helvetica').fontSize(8.2)
        .text(`${d.description} Basis: ${d.calculationBasis}`, 40, doc.y + 2, { width: 515 });
      doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7.8)
        .text(`Positions: ${d.relevantPositions.join(' | ')}`, 40, doc.y + 2, { width: 515 });
      doc.moveDown(0.45);
    }

    // DISCLAIMER FOOTER
    if (doc.y > 720) doc.addPage();
    doc.moveDown(0.5);
    doc.rect(40, doc.y, 515, 40).fill('#FFFDF7').stroke(COLORS.border);
    doc.fillColor(COLORS.muted).font('Helvetica-Oblique').fontSize(7.5)
      .text(report.freeReport.disclaimer, 48, doc.y + 7, { width: 499 });

    doc.end();
  });
}
