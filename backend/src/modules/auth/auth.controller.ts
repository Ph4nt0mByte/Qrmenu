import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query } from '../../config/db';
import { ApiError } from '../../middleware/errorHandler';
import { Role, signToken } from '../../middleware/auth';

interface UserRow {
  id: string;
  restaurant_id: string | null;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  is_active: boolean;
}

const loginSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function login(req: Request, res: Response): Promise<void> {
  const { email: identifier, password } = loginSchema.parse(req.body);
  const stripped = identifier.replace(/[\s-]+/g, '');
  let normalizedPhone = stripped;
  if (/^0\d{9}$/.test(stripped)) {
    normalizedPhone = `+251${stripped.slice(1)}`;
  } else if (/^251\d{9}$/.test(stripped)) {
    normalizedPhone = `+${stripped}`;
  }

  const result = await query<UserRow>(
    `SELECT id, restaurant_id, name, email, password_hash, role, is_active
     FROM qr_users
     WHERE LOWER(email) = LOWER($1)
        OR REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', '') = $2`,
    [identifier, normalizedPhone],
  );

  const user = result.rows[0];
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.is_active) {
    throw new ApiError(403, 'This account has been disabled');
  }

  const token = signToken({
    id: user.id,
    role: user.role,
    restaurantId: user.restaurant_id,
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurant_id,
    },
  });
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required');
  }

  const result = await query<UserRow>(
    `SELECT id, restaurant_id, name, email, password_hash, role, is_active
     FROM qr_users WHERE id = $1`,
    [req.user.id],
  );

  const user = result.rows[0];
  if (!user || !user.is_active) {
    throw new ApiError(401, 'Account is no longer available');
  }

  let restaurant = null;
  if (user.restaurant_id) {
    const r = await query(
      `SELECT id, name, slug, tagline, phone, address, wifi_name, wifi_password,
              logo_url, cover_url, theme_id, accent_color, default_lang,
              delivery_url, is_active
       FROM qr_restaurants WHERE id = $1`,
      [user.restaurant_id],
    );
    restaurant = r.rows[0] ?? null;
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      restaurantId: user.restaurant_id,
    },
    restaurant,
  });
}
