/**
 * ASTRO MILAAN — Numerology PDF Export API Router
 *
 * Route:
 *   POST /api/numerology/pdf
 *
 * Supports two validated modes:
 *  - mode: 'profile' (default) — Recomputes the full NumerologyProfileReport server-side
 *    from `{ fullName, dateOfBirth, system }` and streams a genuine binary A4 PDF.
 *  - mode: 'numberGuide' — Generates an authoritative A4 guide PDF for Core Numbers 1–9
 *    or Master Numbers 11/22/33 (optionally enriched from server-recomputed profile context).
 *
 * Security:
 *  - Rate-limited via shared `createRateLimiter`
 *  - Zero client-injected raw text trusted for calculations; all arithmetic & meanings come
 *    from ASTRO MILAAN's canonical `numerologyEngine` and `numerologyData`
 *  - Safe sanitized Content-Disposition filename header
 */

import { Router, Request, Response } from 'express';
import { createRateLimiter } from './kundliRoutes';
import {
  NumerologySystemId,
  calculateNumerologyProfile,
  validateNumerologyInputs,
} from '../../src/utils/numerology/numerologyEngine';
import {
  CORE_NUMBER_MAP,
  MASTER_NUMBER_MAP,
} from '../../src/data/numerology/numerologyData';
import {
  buildNumerologyGuidePdfFilename,
  buildNumerologyProfilePdfFilename,
  generateNumerologyGuidePdfBuffer,
  generateNumerologyProfilePdfBuffer,
} from '../utils/numerologyPdfGenerator';

export const numerologyRouter = Router();

const ALLOWED_GUIDE_NUMBERS = new Set<number>([1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33]);
const ALLOWED_CONTEXT_KEYS = new Set<string>([
  'mulank',
  'lifePath',
  'sunNumber',
  'destiny',
  'soulUrge',
  'personality',
]);

numerologyRouter.post(
  '/pdf',
  createRateLimiter('numerology_pdf', 30, 60_000),
  async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const mode = body.mode === 'numberGuide' ? 'numberGuide' : 'profile';

      if (mode === 'numberGuide') {
        const rawNumber = Number(body.number);
        if (!Number.isInteger(rawNumber) || !ALLOWED_GUIDE_NUMBERS.has(rawNumber)) {
          res.status(400).json({
            error: 'Please provide a valid Numerology number (1–9 or Master Numbers 11, 22, 33).',
          });
          return;
        }

        const isMaster = rawNumber === 11 || rawNumber === 22 || rawNumber === 33;
        const baseRoot = isMaster
          ? MASTER_NUMBER_MAP[rawNumber as 11 | 22 | 33].baseRoot
          : rawNumber;

        let title: string | undefined;
        let subtitle: string | undefined;
        let calculationMethod: string | undefined;
        let steps: string[] | undefined;
        let compoundSummary: string | undefined;
        let contextLabel: string | undefined;

        // If the user opened a number guide from a computed profile, recompute server-side for trustworthy trace
        const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
        const dateOfBirth = typeof body.dateOfBirth === 'string' ? body.dateOfBirth.trim() : '';
        const system: NumerologySystemId = body.system === 'chaldean' ? 'chaldean' : 'pythagorean';
        const contextKey = typeof body.contextKey === 'string' && ALLOWED_CONTEXT_KEYS.has(body.contextKey)
          ? body.contextKey
          : null;

        if (fullName && dateOfBirth && contextKey) {
          const check = validateNumerologyInputs(fullName, dateOfBirth);
          if (check.valid) {
            const report = calculateNumerologyProfile({ fullName, dateOfBirth, system });
            if (contextKey === 'mulank') {
              contextLabel = 'Mulank';
              title = `Mulank (Birth Number) ${report.birthDateNumbers.mulank.number} — ${report.fullName}`;
              subtitle = `Birth Date: ${report.birthDate.displayDate} · ${CORE_NUMBER_MAP[report.birthDateNumbers.mulank.number]?.planetaryAssociation || ''}`;
              calculationMethod = report.birthDateNumbers.mulank.conventionNote;
              steps = report.birthDateNumbers.mulank.steps;
            } else if (contextKey === 'lifePath') {
              contextLabel = 'Life_Path';
              title = `Bhagyank (Life Path) ${report.birthDateNumbers.lifePath.number} — ${report.fullName}`;
              subtitle = `Birth Date: ${report.birthDate.displayDate} · ${report.systemLabel}`;
              calculationMethod = report.birthDateNumbers.lifePath.conventionNote;
              steps = report.birthDateNumbers.lifePath.steps;
            } else if (contextKey === 'sunNumber') {
              contextLabel = 'Sun_Number';
              title = `Sun Number ${report.birthDateNumbers.sunNumber.number} — ${report.fullName}`;
              subtitle = `Birth Date: ${report.birthDate.displayDate}`;
              calculationMethod = report.birthDateNumbers.sunNumber.conventionNote;
              steps = report.birthDateNumbers.sunNumber.steps;
            } else if (contextKey === 'destiny') {
              contextLabel = 'Destiny';
              title = `Destiny / Expression Number ${report.nameNumbers.destiny.number} — ${report.fullName}`;
              subtitle = `${report.systemLabel} · Compound Total ${report.nameNumbers.destiny.compoundTotal}`;
              calculationMethod = report.nameNumbers.destiny.conventionNote;
              steps = report.nameNumbers.destiny.steps;
              if (report.nameNumbers.destinyCompoundInterpretation) {
                const ci = report.nameNumbers.destinyCompoundInterpretation;
                compoundSummary = `Chaldean Compound ${ci.compound} (${ci.title}): ${ci.summary}`;
              }
            } else if (contextKey === 'soulUrge') {
              contextLabel = 'Soul_Urge';
              title = `Soul Urge Number ${report.nameNumbers.soulUrge.number} — ${report.fullName}`;
              subtitle = `${report.systemLabel} · Compound Total ${report.nameNumbers.soulUrge.compoundTotal}`;
              calculationMethod = report.nameNumbers.soulUrge.conventionNote;
              steps = report.nameNumbers.soulUrge.steps;
            } else if (contextKey === 'personality') {
              contextLabel = 'Personality';
              title = `Personality Number ${report.nameNumbers.personality.number} — ${report.fullName}`;
              subtitle = `${report.systemLabel} · Compound Total ${report.nameNumbers.personality.compoundTotal}`;
              calculationMethod = report.nameNumbers.personality.conventionNote;
              steps = report.nameNumbers.personality.steps;
            }
          }
        }

        const pdfBuffer = await generateNumerologyGuidePdfBuffer({
          number: rawNumber,
          baseRoot,
          isMasterNumber: isMaster,
          title,
          subtitle,
          calculationMethod,
          steps,
          compoundSummary,
        });

        const filename = buildNumerologyGuidePdfFilename({
          number: rawNumber,
          isMasterNumber: isMaster,
          contextLabel,
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', String(pdfBuffer.length));
        res.setHeader('Cache-Control', 'no-store');
        res.send(pdfBuffer);
        return;
      }

      // Full Personal Numerology Profile PDF
      const fullName = typeof body.fullName === 'string' ? body.fullName : '';
      const dateOfBirth = typeof body.dateOfBirth === 'string' ? body.dateOfBirth : '';
      const system: NumerologySystemId = body.system === 'chaldean' ? 'chaldean' : 'pythagorean';

      const validation = validateNumerologyInputs(fullName, dateOfBirth);
      if (!validation.valid) {
        const errorMsg =
          validation.errors.fullName ||
          validation.errors.dateOfBirth ||
          'Please provide a valid full name and date of birth.';
        res.status(400).json({ error: errorMsg });
        return;
      }

      const report = calculateNumerologyProfile({ fullName, dateOfBirth, system });
      const pdfBuffer = await generateNumerologyProfilePdfBuffer(report);
      const filename = buildNumerologyProfilePdfFilename(report);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(pdfBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(pdfBuffer);
    } catch (err) {
      console.error(
        '[NumerologyAPI] Unexpected PDF generation error:',
        err instanceof Error ? err.message : 'Unknown'
      );
      res.status(500).json({
        error: 'Unable to generate the Numerology PDF report right now. Please try again.',
      });
    }
  }
);
