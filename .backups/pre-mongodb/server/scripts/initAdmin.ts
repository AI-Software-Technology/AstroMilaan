import dotenv from 'dotenv';
dotenv.config();

import { db } from '../db/database';
import { hashPassword } from '../auth/adminAuth';

function run() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD?.trim();

  if (!email || !password) {
    console.error('ERROR: Missing environment variables.');
    console.error('Please set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD in your environment or .env file.');
    console.error('Example: INITIAL_ADMIN_EMAIL="admin@platform.com" INITIAL_ADMIN_PASSWORD="MyStrongSecretPassword!" npm run admin:init');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ERROR: INITIAL_ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  const existing = db.prepare('SELECT id, email, role FROM admin_users WHERE email = ?').get(email) as any;
  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(password);

  if (existing) {
    db.prepare(`
      UPDATE admin_users
      SET password_hash = ?, salt = ?, role = 'super_admin', status = 'active', updated_at = ?
      WHERE id = ?
    `).run(hash, salt, now, existing.id);
    console.log(`[Success] Existing admin user (${email}) updated to Super Admin with the new password.`);
  } else {
    const id = `admin_${Date.now()}`;
    db.prepare(`
      INSERT INTO admin_users (id, email, name, password_hash, salt, role, status, created_at)
      VALUES (?, ?, ?, ?, ?, 'super_admin', 'active', ?)
    `).run(id, email, 'Super Admin', hash, salt, now);
    console.log(`[Success] New Super Admin account successfully created for ${email}.`);
  }

  console.log(`Admin Login URL: /admin/login`);
  console.log(`You can now log in with email: ${email}`);
}

run();
