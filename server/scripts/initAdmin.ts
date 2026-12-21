import dotenv from 'dotenv';
dotenv.config();

import { connectToMongoDB, disconnectFromMongoDB } from '../db/database';
import { AdminUserModel } from '../db/models';
import { hashPassword } from '../auth/adminAuth';

async function run() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD?.trim();

  if (!email || !password) {
    console.error('ERROR: Missing environment variables.');
    console.error('Please set MONGODB_URI, INITIAL_ADMIN_EMAIL, and INITIAL_ADMIN_PASSWORD in your environment or .env file.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ERROR: INITIAL_ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectToMongoDB();

  try {
    const existing = await AdminUserModel.findOne({ email }).lean();
    const now = new Date().toISOString();
    const { hash, salt } = hashPassword(password);

    if (existing) {
      await AdminUserModel.updateOne(
        { id: existing.id },
        {
          $set: {
            password_hash: hash,
            salt,
            role: 'super_admin',
            status: 'active',
            updated_at: now,
          },
        }
      );
      console.log(`[Success] Existing admin user (${email}) updated to Super Admin in MongoDB Atlas.`);
    } else {
      const id = `admin_${Date.now()}`;
      await AdminUserModel.create({
        id,
        email,
        name: 'Super Admin',
        password_hash: hash,
        salt,
        role: 'super_admin',
        status: 'active',
        created_at: now,
      });
      console.log(`[Success] New Super Admin account successfully created in MongoDB Atlas for ${email}.`);
    }

    console.log('Admin Login URL: /admin/login');
  } finally {
    await disconnectFromMongoDB();
  }
}

run().catch((err) => {
  console.error('[initAdmin] Failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
