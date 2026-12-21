/**
 * ASTRO MILAAN — Saved Birth Profiles Sync API (`/api/birth-profiles`)
 *
 * Persists signed-in member birth profiles in MongoDB Atlas (`saved_birth_profiles`)
 * and merges browser-saved guest profiles cleanly on login.
 * Rate-limited, strictly validated, `Cache-Control: no-store`.
 */
import { Router, Request, Response } from 'express';
import { SavedBirthProfileModel, type ISavedBirthProfile } from '../db/models';
import { createRateLimiter } from './kundliRoutes';
import {
  MAX_SAVED_BIRTH_PROFILES,
  SavedBirthProfile,
  mergeBirthProfiles,
  normalizeAccountKey,
  normalizeProfileDefaults,
  sanitizeBirthProfileInput,
} from '../../src/utils/calculators/birthProfiles';

export const birthProfilesRouter = Router();

const profilesLimiter = createRateLimiter('birth_profiles', 90, 60_000);

function docToProfile(doc: ISavedBirthProfile): SavedBirthProfile {
  return {
    id: doc.profile_id,
    label: doc.label,
    relation: doc.relation,
    fullName: doc.full_name,
    gender: doc.gender,
    dob: doc.dob,
    tob: doc.tob,
    timeUnknown: Boolean(doc.time_unknown),
    place: doc.place,
    cityName: doc.city_name,
    state: doc.state,
    country: doc.country,
    lat: doc.lat,
    lng: doc.lng,
    timezone: doc.timezone,
    timezoneId: doc.timezone_id,
    isDefault: Boolean(doc.is_default),
    updatedAt: doc.updated_at,
  };
}

function profileToDoc(accountKey: string, p: SavedBirthProfile): ISavedBirthProfile {
  return {
    account_key: accountKey,
    profile_id: p.id,
    label: p.label,
    relation: p.relation,
    full_name: p.fullName,
    gender: p.gender,
    dob: p.dob,
    tob: p.tob,
    time_unknown: p.timeUnknown,
    place: p.place,
    city_name: p.cityName,
    state: p.state,
    country: p.country,
    lat: p.lat,
    lng: p.lng,
    timezone: p.timezone,
    timezone_id: p.timezoneId,
    is_default: p.isDefault,
    updated_at: p.updatedAt,
  };
}

async function listAccountProfiles(accountKey: string): Promise<SavedBirthProfile[]> {
  const docs = await SavedBirthProfileModel.find({ account_key: accountKey })
    .sort({ is_default: -1, updated_at: -1 })
    .limit(MAX_SAVED_BIRTH_PROFILES)
    .lean();
  return normalizeProfileDefaults(docs.map(docToProfile));
}

// GET /api/birth-profiles?accountKey=...
birthProfilesRouter.get('/', profilesLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const accountKey = normalizeAccountKey(req.query.accountKey);
    if (!accountKey) {
      res.status(400).json({ error: 'Valid accountKey is required.' });
      return;
    }
    const profiles = await listAccountProfiles(accountKey);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ profiles });
  } catch (err) {
    console.error('[BirthProfilesAPI] GET failed:', err);
    res.status(500).json({ error: 'Failed to load saved birth profiles.' });
  }
});

// POST /api/birth-profiles/sync — merge guest browser profiles with MongoDB Atlas account profiles
birthProfilesRouter.post('/sync', profilesLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const accountKey = normalizeAccountKey(req.body?.accountKey);
    if (!accountKey) {
      res.status(400).json({ error: 'Valid accountKey is required.' });
      return;
    }

    const rawLocal = Array.isArray(req.body?.localProfiles) ? req.body.localProfiles : [];
    const sanitizedLocal: SavedBirthProfile[] = [];
    for (const item of rawLocal.slice(0, MAX_SAVED_BIRTH_PROFILES)) {
      const clean = sanitizeBirthProfileInput(item);
      if (clean) sanitizedLocal.push(clean);
    }

    const remoteProfiles = await listAccountProfiles(accountKey);
    const merged = mergeBirthProfiles(sanitizedLocal, remoteProfiles);

    if (merged.length > 0) {
      await SavedBirthProfileModel.bulkWrite(
        merged.map((p) => ({
          updateOne: {
            filter: { account_key: accountKey, profile_id: p.id },
            update: { $set: profileToDoc(accountKey, p) },
            upsert: true,
          },
        }))
      );
      const keepIds = merged.map((p) => p.id);
      await SavedBirthProfileModel.deleteMany({
        account_key: accountKey,
        profile_id: { $nin: keepIds },
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ profiles: merged, syncedAt: new Date().toISOString() });
  } catch (err) {
    console.error('[BirthProfilesAPI] POST /sync failed:', err);
    res.status(500).json({ error: 'Failed to sync saved birth profiles.' });
  }
});

// POST /api/birth-profiles — create or update a single profile
birthProfilesRouter.post('/', profilesLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const accountKey = normalizeAccountKey(req.body?.accountKey);
    if (!accountKey) {
      res.status(400).json({ error: 'Valid accountKey is required.' });
      return;
    }

    const clean = sanitizeBirthProfileInput(req.body?.profile);
    if (!clean) {
      res.status(400).json({ error: 'Please provide valid profile name, date of birth, and birth place.' });
      return;
    }

    const existingCount = await SavedBirthProfileModel.countDocuments({ account_key: accountKey });
    const existingDoc = await SavedBirthProfileModel.findOne({
      account_key: accountKey,
      profile_id: clean.id,
    }).lean();

    if (!existingDoc && existingCount >= MAX_SAVED_BIRTH_PROFILES) {
      res.status(400).json({
        error: `Maximum of ${MAX_SAVED_BIRTH_PROFILES} saved birth profiles reached. Please delete an older profile first.`,
      });
      return;
    }

    const shouldBeDefault = clean.isDefault || existingCount === 0;
    if (shouldBeDefault) {
      await SavedBirthProfileModel.updateMany(
        { account_key: accountKey },
        { $set: { is_default: false } }
      );
    }

    const finalProfile: SavedBirthProfile = {
      ...clean,
      isDefault: shouldBeDefault,
      updatedAt: new Date().toISOString(),
    };

    await SavedBirthProfileModel.updateOne(
      { account_key: accountKey, profile_id: finalProfile.id },
      { $set: profileToDoc(accountKey, finalProfile) },
      { upsert: true }
    );

    const profiles = await listAccountProfiles(accountKey);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ profile: finalProfile, profiles });
  } catch (err) {
    console.error('[BirthProfilesAPI] POST failed:', err);
    res.status(500).json({ error: 'Failed to save birth profile.' });
  }
});

// PATCH /api/birth-profiles/:id/default — mark one profile as default
birthProfilesRouter.patch('/:id/default', profilesLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const accountKey = normalizeAccountKey(req.body?.accountKey);
    const profileId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!accountKey || !profileId || !/^[a-zA-Z0-9_-]+$/.test(profileId)) {
      res.status(400).json({ error: 'Valid accountKey and profile ID are required.' });
      return;
    }

    const exists = await SavedBirthProfileModel.findOne({
      account_key: accountKey,
      profile_id: profileId,
    }).lean();
    if (!exists) {
      res.status(404).json({ error: 'Birth profile not found.' });
      return;
    }

    await SavedBirthProfileModel.updateMany(
      { account_key: accountKey },
      { $set: { is_default: false } }
    );
    await SavedBirthProfileModel.updateOne(
      { account_key: accountKey, profile_id: profileId },
      { $set: { is_default: true, updated_at: new Date().toISOString() } }
    );

    const profiles = await listAccountProfiles(accountKey);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ profiles });
  } catch (err) {
    console.error('[BirthProfilesAPI] PATCH /default failed:', err);
    res.status(500).json({ error: 'Failed to update default birth profile.' });
  }
});

// DELETE /api/birth-profiles/:id?accountKey=...
birthProfilesRouter.delete('/:id', profilesLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const accountKey = normalizeAccountKey(req.query.accountKey ?? req.body?.accountKey);
    const profileId = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!accountKey || !profileId || !/^[a-zA-Z0-9_-]+$/.test(profileId)) {
      res.status(400).json({ error: 'Valid accountKey and profile ID are required.' });
      return;
    }

    await SavedBirthProfileModel.deleteOne({
      account_key: accountKey,
      profile_id: profileId,
    });

    const profiles = await listAccountProfiles(accountKey);
    // Ensure a remaining profile is marked default in DB if the deleted one was default
    if (profiles.length > 0 && profiles[0].isDefault) {
      await SavedBirthProfileModel.updateOne(
        { account_key: accountKey, profile_id: profiles[0].id },
        { $set: { is_default: true } }
      );
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json({ profiles });
  } catch (err) {
    console.error('[BirthProfilesAPI] DELETE failed:', err);
    res.status(500).json({ error: 'Failed to delete birth profile.' });
  }
});
