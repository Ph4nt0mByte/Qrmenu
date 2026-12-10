import bcrypt from 'bcryptjs';
import { pool } from '../config/db';
import { env } from '../config/env';

async function seed(): Promise<void> {
  const { name, email, password } = env.admin;
  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await pool.query<{ id: string }>(
    'SELECT id FROM qr_users WHERE email = $1',
    [email.toLowerCase()],
  );

  if (existing.rowCount && existing.rowCount > 0) {
    console.log(`Super admin already exists: ${email}`);
    return;
  }

  const result = await pool.query<{ id: string }>(
    `INSERT INTO qr_users (name, email, password_hash, role, is_active)
     VALUES ($1, $2, $3, 'SUPER_ADMIN', TRUE)
     RETURNING id`,
    [name, email.toLowerCase(), passwordHash],
  );

  console.log(`Created SUPER_ADMIN ${email} (id: ${result.rows[0].id})`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
