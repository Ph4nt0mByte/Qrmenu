-- Allow merchant accounts to use phone number instead of email
ALTER TABLE qr_users
  ADD COLUMN IF NOT EXISTS phone TEXT UNIQUE,
  ALTER COLUMN email DROP NOT NULL;
