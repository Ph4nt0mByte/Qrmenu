import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, withTransaction } from '../../config/db';
import { processAndSaveImage } from '../../config/upload';
import { ApiError } from '../../middleware/errorHandler';
import { deleteItemFromDelivery, syncItemToDelivery } from '../sync/deliveryDbSync';
import { getDeliveryDiff, importSelectedFromDelivery } from '../../migrations/importFromDelivery';

interface RestaurantRow {
  id: string;
  delivery_platform_id: string | null;
  name: string;
  slug: string;
  tagline: string | null;
  phone: string | null;
  address: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  wifi_name: string | null;
  wifi_password: string | null;
  logo_url: string | null;
  cover_url: string | null;
  theme_id: string;
  accent_color: string;
  default_lang: string;
  delivery_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  item_count?: number;
  merchant_email?: string | null;
}

const nullableString = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((v) => (v === undefined ? undefined : v === '' ? null : v));

const nullableDeliveryId = z
  .union([z.string().trim().max(64), z.number().int().positive(), z.null()])
  .optional()
  .transform((v) => {
    if (v === undefined) return undefined;
    if (v === null) return null;
    const s = String(v).trim();
    return s === '' ? null : s;
  });

const nullableCoord = (min: number, max: number) =>
  z
    .union([z.coerce.number().min(min).max(max), z.literal(''), z.null()])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === '' || v === null ? null : v));

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and dashes');

const createSchema = z.object({
  name: z.string().trim().min(1).max(160),
  slug: slugSchema.optional(),
  tagline: nullableString,
  phone: nullableString,
  address: nullableString,
  latitude: nullableCoord(-90, 90),
  longitude: nullableCoord(-180, 180),
  logo_url: nullableString,
  cover_url: nullableString,
  theme_id: z.string().trim().min(1).max(60).optional(),
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a hex value like #F59E0B')
    .optional(),
  default_lang: z.enum(['en', 'am', 'om']).optional(),
  delivery_platform_id: nullableDeliveryId,
  delivery_url: nullableString,
  merchantName: z.string().trim().min(1).max(160),
  merchantPhone: z.string().trim().min(6).max(30).optional(),
  merchantEmail: z.string().trim().email().optional(),
  merchantPassword: z.string().min(6).max(128),
}).refine((d) => Boolean(d.merchantPhone || d.merchantEmail), {
  message: 'Either merchantPhone or merchantEmail is required',
});

const updateSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  slug: slugSchema.optional(),
  tagline: nullableString,
  phone: nullableString,
  address: nullableString,
  latitude: nullableCoord(-90, 90),
  longitude: nullableCoord(-180, 180),
  wifi_name: nullableString,
  wifi_password: nullableString,
  logo_url: nullableString,
  cover_url: nullableString,
  theme_id: z.string().trim().min(1).max(60).optional(),
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  default_lang: z.enum(['en', 'am', 'om']).optional(),
  delivery_platform_id: nullableDeliveryId,
  delivery_url: nullableString,
  is_active: z.boolean().optional(),
  merchantPassword: z.string().min(6).max(128).optional(),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

async function ensureUniqueSlug(
  client: import('pg').PoolClient,
  base: string,
  excludeId?: string,
): Promise<string> {
  let candidate = base || 'restaurant';
  let attempt = 1;
  for (;;) {
    const res = await client.query<{ id: string }>(
      `SELECT id FROM qr_restaurants WHERE slug = $1 ${excludeId ? 'AND id <> $2' : ''}`,
      excludeId ? [candidate, excludeId] : [candidate],
    );
    if (res.rowCount === 0) {
      return candidate;
    }
    attempt += 1;
    candidate = `${base || 'restaurant'}-${attempt}`;
  }
}

export async function listRestaurants(req: Request, res: Response): Promise<void> {
  const search = String(req.query.search ?? '').trim();
  const status = String(req.query.status ?? '').trim().toLowerCase();

  const result = await query<RestaurantRow>(
    `SELECT r.*,
            COALESCE(COUNT(i.id), 0)::int AS item_count,
            (
              SELECT u.email FROM qr_users u
              WHERE u.restaurant_id = r.id AND u.role = 'MERCHANT'
              ORDER BY u.created_at ASC LIMIT 1
            ) AS merchant_email
     FROM qr_restaurants r
     LEFT JOIN qr_items i ON i.restaurant_id = r.id
     WHERE ($1 = '' OR r.name ILIKE '%' || $1 || '%' OR r.slug ILIKE '%' || $1 || '%')
       AND (
         $2 = ''
         OR ($2 = 'active' AND r.is_active = TRUE)
         OR ($2 = 'suspended' AND r.is_active = FALSE)
       )
     GROUP BY r.id
     ORDER BY r.created_at DESC`,
    [search, status],
  );

  res.json({ restaurants: result.rows });
}

export async function createRestaurant(req: Request, res: Response): Promise<void> {
  const data = createSchema.parse(req.body);

  const restaurant = await withTransaction(async (client) => {
    const baseSlug = slugify(data.slug ?? data.name);
    const slug = await ensureUniqueSlug(client, baseSlug);

    const inserted = await client.query<RestaurantRow>(
      `INSERT INTO qr_restaurants
        (name, slug, tagline, phone, address, latitude, longitude, logo_url, cover_url, theme_id,
         accent_color, default_lang, delivery_platform_id, delivery_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,'midnight-dark'),
               COALESCE($11,'#F59E0B'),COALESCE($12,'en'),$13,$14)
       RETURNING *`,
      [
        data.name,
        slug,
        data.tagline,
        data.phone,
        data.address,
        data.latitude ?? null,
        data.longitude ?? null,
        data.logo_url,
        data.cover_url,
        data.theme_id ?? null,
        data.accent_color ?? null,
        data.default_lang ?? null,
        data.delivery_platform_id,
        data.delivery_url,
      ],
    );

    const restaurantRow = inserted.rows[0];
    const hash = await bcrypt.hash(data.merchantPassword, 10);

    const userRes = await client.query<{ id: string }>(
      `INSERT INTO qr_users (restaurant_id, name, email, phone, password_hash, role, is_active)
       VALUES ($1,$2,$3,$4,$5,'MERCHANT',TRUE)
       RETURNING id`,
      [
        restaurantRow.id,
        data.merchantName,
        data.merchantEmail ? data.merchantEmail.toLowerCase() : null,
        data.merchantPhone ?? null,
        hash,
      ],
    );

    return {
      ...restaurantRow,
      item_count: 0,
      merchant_email: data.merchantEmail ? data.merchantEmail.toLowerCase() : data.merchantPhone ?? null,
      merchant_id: userRes.rows[0].id,
    };
  });

  res.status(201).json({ restaurant });
}

export async function updateRestaurant(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const data = updateSchema.parse(req.body);

  const result = await withTransaction(async (client) => {
    const current = await client.query<RestaurantRow>(
      'SELECT * FROM qr_restaurants WHERE id = $1',
      [id],
    );
    if (current.rowCount === 0) {
      throw new ApiError(404, 'Restaurant not found');
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const set = (column: string, value: unknown): void => {
      fields.push(`${column} = $${idx}`);
      values.push(value);
      idx += 1;
    };

    if (data.name !== undefined) set('name', data.name);
    if (data.slug !== undefined) {
      const slug = await ensureUniqueSlug(client, slugify(data.slug), id);
      set('slug', slug);
    }
    if (data.tagline !== undefined) set('tagline', data.tagline);
    if (data.phone !== undefined) set('phone', data.phone);
    if (data.address !== undefined) set('address', data.address);
    if (data.latitude !== undefined) set('latitude', data.latitude);
    if (data.longitude !== undefined) set('longitude', data.longitude);
    if (data.wifi_name !== undefined) set('wifi_name', data.wifi_name);
    if (data.wifi_password !== undefined) set('wifi_password', data.wifi_password);
    if (data.logo_url !== undefined) set('logo_url', data.logo_url);
    if (data.cover_url !== undefined) set('cover_url', data.cover_url);
    if (data.theme_id !== undefined) set('theme_id', data.theme_id);
    if (data.accent_color !== undefined) set('accent_color', data.accent_color);
    if (data.default_lang !== undefined) set('default_lang', data.default_lang);
    if (data.delivery_platform_id !== undefined) {
      set('delivery_platform_id', data.delivery_platform_id);
    }
    if (data.delivery_url !== undefined) set('delivery_url', data.delivery_url);
    if (data.is_active !== undefined) set('is_active', data.is_active);

    if (fields.length > 0) {
      values.push(id);
      await client.query(
        `UPDATE qr_restaurants SET ${fields.join(', ')} WHERE id = $${idx}`,
        values,
      );
    }

    if (data.merchantPassword) {
      const hash = await bcrypt.hash(data.merchantPassword, 10);
      const updated = await client.query(
        `UPDATE qr_users SET password_hash = $1
         WHERE restaurant_id = $2 AND role = 'MERCHANT'`,
        [hash, id],
      );
      if (updated.rowCount === 0) {
        throw new ApiError(404, 'Merchant account not found for this restaurant');
      }
    }

    const refreshed = await client.query<RestaurantRow>(
      'SELECT * FROM qr_restaurants WHERE id = $1',
      [id],
    );
    return refreshed.rows[0];
  });

  res.json({ restaurant: result });
}

export async function deleteRestaurant(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const soft = String(req.query.soft ?? '').toLowerCase() === 'true';

  if (soft) {
    const result = await query(
      'UPDATE qr_restaurants SET is_active = FALSE WHERE id = $1 RETURNING id',
      [id],
    );
    if (result.rowCount === 0) {
      throw new ApiError(404, 'Restaurant not found');
    }
    res.json({ success: true, softDisabled: true });
    return;
  }

  const result = await query('DELETE FROM qr_restaurants WHERE id = $1 RETURNING id', [id]);
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Restaurant not found');
  }
  res.json({ success: true, deleted: true });
}

export async function uploadAdminLogo(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new ApiError(400, 'Image file is required');
  }
  const url = await processAndSaveImage(req.file.buffer, 'logos');
  res.status(201).json({ url });
}

export async function listSyncQueue(req: Request, res: Response): Promise<void> {
  const status = String(req.query.status ?? 'PENDING').toUpperCase();
  const result = await query(
    `SELECT q.*, r.name AS restaurant_name, r.delivery_platform_id
     FROM qr_delivery_sync_queue q
     JOIN qr_restaurants r ON r.id = q.restaurant_id
     WHERE ($1 = 'ALL' OR q.status = $1)
     ORDER BY q.created_at DESC
     LIMIT 100`,
    [status],
  );
  res.json({ items: result.rows });
}

export async function approveSyncQueueItem(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const resQ = await query<{
    id: string;
    restaurant_id: string;
    item_id: string | null;
    delivery_item_id: string | null;
    action: 'UPSERT' | 'DELETE';
    status: string;
  }>('SELECT * FROM qr_delivery_sync_queue WHERE id = $1', [id]);

  const entry = resQ.rows[0];
  if (!entry) throw new ApiError(404, 'Sync queue entry not found');
  if (entry.status !== 'PENDING') throw new ApiError(400, 'Entry already reviewed');

  if (entry.action === 'UPSERT' && entry.item_id) {
    await syncItemToDelivery(entry.restaurant_id, entry.item_id);
  } else if (entry.action === 'DELETE') {
    await deleteItemFromDelivery(entry.restaurant_id, entry.delivery_item_id);
  }

  await query(
    `UPDATE qr_delivery_sync_queue SET status = 'APPROVED', reviewed_at = NOW() WHERE id = $1`,
    [id],
  );
  res.json({ success: true });
}

export async function rejectSyncQueueItem(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const result = await query(
    `UPDATE qr_delivery_sync_queue
     SET status = 'REJECTED', reviewed_at = NOW()
     WHERE id = $1 AND status = 'PENDING'
     RETURNING id`,
    [id],
  );
  if (result.rowCount === 0) throw new ApiError(404, 'Pending sync queue entry not found');
  res.json({ success: true });
}

export async function deliveryDiff(_req: Request, res: Response): Promise<void> {
  const diff = await getDeliveryDiff();
  res.json(diff);
}

const deliveryImportSchema = z.object({
  restaurantIds: z.array(z.coerce.number().int().positive()).default([]),
  itemIds: z.array(z.coerce.number().int().positive()).default([]),
});

export async function deliveryImport(req: Request, res: Response): Promise<void> {
  const { restaurantIds, itemIds } = deliveryImportSchema.parse(req.body);
  const summary = await importSelectedFromDelivery(restaurantIds, itemIds);
  res.json(summary);
}
