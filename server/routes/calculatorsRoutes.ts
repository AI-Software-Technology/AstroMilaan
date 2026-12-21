/**
 * ASTRO MILAAN — Vedic Calculators Backend API Routes
 * Mounted at `/api/calculators` in `server/routes/api.ts`.
 *
 * Stateless, guest-accessible, strictly validated, rate-limited endpoints
 * reusing `parseAndValidateBirthPayload` and `createRateLimiter` from `kundliRoutes.ts`.
 * Zero PII persistence; `Cache-Control: no-store` on all calculation responses.
 */
import { Router, Request, Response } from 'express';
import {
  createRateLimiter,
  parseAndValidateBirthPayload,
} from './kundliRoutes';
import {
  computeAtmakarakaDarakaraka,
  computeDashaCalculator,
  computeIshtaDevata,
  computeKaalSarpDosh,
  computeMangalDosha,
  computeNakshatraCalculator,
  computeRashiCalculator,
  computeRisingSign,
  computeShaniSadeSati,
  computeTransitChart,
} from '../utils/vedicCalculatorsEngine';

export const calculatorsRouter = Router();

const calcLimiter = createRateLimiter('vedic_calculators', 60, 60_000);

function parseCalculatorBirthBody(body: Record<string, unknown>) {
  // Default fullName cleanly when a Vedic calculator form does not require a personal name
  const normalizedBody = {
    ...body,
    fullName:
      typeof body.fullName === 'string' && body.fullName.trim()
        ? body.fullName.trim()
        : 'ASTRO MILAAN Seeker',
  };
  return parseAndValidateBirthPayload(normalizedBody);
}

calculatorsRouter.post('/atmakaraka-darakaraka', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const details = parseCalculatorBirthBody(body);
    const scheme: '7-planet' | '8-planet' = body.scheme === '8-planet' ? '8-planet' : '7-planet';
    const result = computeAtmakarakaDarakaraka(details, scheme);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Atmakaraka & Darakaraka.' });
  }
});

calculatorsRouter.post('/rising-sign', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeRisingSign(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Rising Sign.' });
  }
});

calculatorsRouter.post('/rashi', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeRashiCalculator(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Rashi.' });
  }
});

calculatorsRouter.post('/dasha', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeDashaCalculator(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Vimshottari Dasha.' });
  }
});

calculatorsRouter.post('/nakshatra', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeNakshatraCalculator(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Nakshatra.' });
  }
});

calculatorsRouter.post('/mangal-dosha', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeMangalDosha(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to evaluate Mangal Dosha.' });
  }
});

calculatorsRouter.post('/shani-sade-sati', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const mode: 'birth' | 'moon-sign' = body.mode === 'moon-sign' ? 'moon-sign' : 'birth';
    if (mode === 'moon-sign') {
      const moonSignIndex = Number(body.moonSignIndex);
      const birthYear = body.birthYear ? Number(body.birthYear) : undefined;
      const result = computeShaniSadeSati({ mode: 'moon-sign', moonSignIndex, birthYear });
      res.setHeader('Cache-Control', 'no-store');
      res.json({ result });
      return;
    }
    const details = parseCalculatorBirthBody(body);
    const result = computeShaniSadeSati({ mode: 'birth', birthDetails: details });
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Shani Sade Sati.' });
  }
});

calculatorsRouter.post('/kaal-sarp-dosh', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeKaalSarpDosh(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to evaluate Kaal Sarp Dosh.' });
  }
});

calculatorsRouter.post('/ishta-devata', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const details = parseCalculatorBirthBody(req.body as Record<string, unknown>);
    const result = computeIshtaDevata(details);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Ishta Devata.' });
  }
});

calculatorsRouter.post('/transit-chart', calcLimiter, (req: Request, res: Response) => {
  try {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const details = parseCalculatorBirthBody(body);
    const transitDate = typeof body.transitDate === 'string' ? body.transitDate.trim() : undefined;
    const result = computeTransitChart(details, transitDate);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ result });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate Transit Chart.' });
  }
});
