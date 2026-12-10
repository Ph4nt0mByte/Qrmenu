import { Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { withTransaction } from '../../config/db';
import { ApiError } from '../../middleware/errorHandler';

const optionalText = z.string().trim().max(2000).optional().nullable();

const deliveryIdSchema = z.coerce.string().trim().min(1).max(64);

const restaurantSyncSchema = z.object({
  delivery_platform_id: deliveryIdSchema,
  name: z.string().trim().min(1).max(160).optional(),
  tagline: optionalText,
  phone: optionalText,
  address: optionalText,
  delivery_url: optionalText,
  theme_id: z.string().trim().min(1).max(60).optional(),
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

const categorySyncSchema = z.object({
  delivery_platform_id: deliveryIdSchema,
  name_en: z.string().trim().min(1).max(120),
  name_am: optionalText,
  name_om: optionalText,
  sort_order: z.coerce.number().int().optional(),
  is_visible: z.boolean().optional(),
});

const itemSyncSchema = z.object({
  delivery_platform_id: deliveryIdSchema,
  category_delivery_platform_id: deliveryIdSchema,
  name_en: z.string().trim().min(1).max(160),
  name_am: optionalText,
  name_om: optionalText,
  description_en: optionalText,
  description_am: optionalText,
  description_om: optionalText,
  price: z.coerce.number().min(0),
  currency: z.string().trim().min(1).max(8).optional(),
  image_url: optionalText,
  is_fasting: z.boolean().optional(),
  is_spicy: z.boolean().optional(),
  is_popular: z.boolean().optional(),
  is_available: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
});

const syncSchema = z.object({
  restaurant: restaurantSyncSchema,
  categories: z.array(categorySyncSchema).default([]),
  items: z.array(itemSyncSchema).default([]),
});

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100) || 'restaurant'
  );
}

export async function syncFromDelivery(req: Request, res: Response): Promise<void> {
  const key = req.header('X-Internal-Key');
  if (!key) {
    throw new ApiError(401, 'Missing X-Internal-Key header');
  }

  const data = syncSchema.parse(req.body);

  const summary = await withTransaction(async (client) => {
    // --- Resolve / create restaurant ---------------------------------------
    const restaurantRes = await client.query<{ id: string }>(
      'SELECT id FROM qr_restaurants WHERE delivery_platform_id = $1',
      [data.restaurant.delivery_platform_id],
    );

    let restaurantId: string;
    if (restaurantRes.rowCount && restaurantRes.rows[0]) {
      restaurantId = restaurantRes.rows[0].id;
      await client.query(
        `UPDATE qr_restaurants SET
           name = COALESCE($2, name),
           tagline = COALESCE($3, tagline),
           phone = COALESCE($4, phone),
           address = COALESCE($5, address),
           delivery_url = COALESCE($6, delivery_url),
           theme_id = COALESCE($7, theme_id),
           accent_color = COALESCE($8, accent_color)
         WHERE id = $1`,
        [
          restaurantId,
          data.restaurant.name ?? null,
          data.restaurant.tagline ?? null,
          data.restaurant.phone ?? null,
          data.restaurant.address ?? null,
          data.restaurant.delivery_url ?? null,
          data.restaurant.theme_id ?? null,
          data.restaurant.accent_color ?? null,
        ],
      );
    } else {
      if (!data.restaurant.name) {
        throw new ApiError(400, 'Restaurant name is required to create a new record');
      }
      const base = slugify(data.restaurant.name);
      const slug = `${base}-${crypto.randomUUID().slice(0, 6)}`;
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO qr_restaurants
          (delivery_platform_id, name, slug, tagline, phone, address,
           delivery_url, theme_id, accent_color)
         VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8,'midnight-dark'),
                 COALESCE($9,'#F59E0B'))
         RETURNING id`,
        [
          data.restaurant.delivery_platform_id,
          data.restaurant.name,
          slug,
          data.restaurant.tagline ?? null,
          data.restaurant.phone ?? null,
          data.restaurant.address ?? null,
          data.restaurant.delivery_url ?? null,
          data.restaurant.theme_id ?? null,
          data.restaurant.accent_color ?? null,
        ],
      );
      restaurantId = inserted.rows[0].id;
    }

    // --- Upsert categories -------------------------------------------------
    const categoryIdByDelivery = new Map<string, string>();

    for (const cat of data.categories) {
      const existing = await client.query<{ id: string }>(
        `SELECT id FROM qr_categories
         WHERE restaurant_id = $1 AND delivery_platform_id = $2`,
        [restaurantId, cat.delivery_platform_id],
      );

      if (existing.rowCount && existing.rows[0]) {
        const id = existing.rows[0].id;
        await client.query(
          `UPDATE qr_categories SET
             name_en = $2,
             name_am = COALESCE($3, name_am),
             name_om = COALESCE($4, name_om),
             sort_order = COALESCE($5, sort_order),
             is_visible = COALESCE($6, is_visible)
           WHERE id = $1`,
          [
            id,
            cat.name_en,
            cat.name_am ?? null,
            cat.name_om ?? null,
            cat.sort_order ?? null,
            cat.is_visible ?? null,
          ],
        );
        categoryIdByDelivery.set(cat.delivery_platform_id, id);
      } else {
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO qr_categories
            (restaurant_id, delivery_platform_id, name_en, name_am, name_om,
             sort_order, is_visible)
           VALUES ($1,$2,$3,$4,$5,COALESCE($6,0),COALESCE($7,TRUE))
           RETURNING id`,
          [
            restaurantId,
            cat.delivery_platform_id,
            cat.name_en,
            cat.name_am ?? null,
            cat.name_om ?? null,
            cat.sort_order ?? null,
            cat.is_visible ?? null,
          ],
        );
        categoryIdByDelivery.set(cat.delivery_platform_id, inserted.rows[0].id);
      }
    }

    // --- Upsert items ------------------------------------------------------
    let itemsUpserted = 0;
    let itemsSkipped = 0;

    for (const item of data.items) {
      const categoryId = categoryIdByDelivery.get(item.category_delivery_platform_id);
      if (!categoryId) {
        itemsSkipped += 1;
        continue;
      }

      const existing = await client.query<{ id: string }>(
        `SELECT id FROM qr_items
         WHERE restaurant_id = $1 AND delivery_platform_id = $2`,
        [restaurantId, item.delivery_platform_id],
      );

      if (existing.rowCount && existing.rows[0]) {
        await client.query(
          `UPDATE qr_items SET
             category_id = $2,
             name_en = $3,
             name_am = COALESCE($4, name_am),
             name_om = COALESCE($5, name_om),
             description_en = COALESCE($6, description_en),
             description_am = COALESCE($7, description_am),
             description_om = COALESCE($8, description_om),
             price = $9,
             currency = COALESCE($10, currency),
             image_url = COALESCE($11, image_url),
             is_fasting = COALESCE($12, is_fasting),
             is_spicy = COALESCE($13, is_spicy),
             is_popular = COALESCE($14, is_popular),
             is_available = COALESCE($15, is_available),
             sort_order = COALESCE($16, sort_order)
           WHERE id = $1`,
          [
            existing.rows[0].id,
            categoryId,
            item.name_en,
            item.name_am ?? null,
            item.name_om ?? null,
            item.description_en ?? null,
            item.description_am ?? null,
            item.description_om ?? null,
            item.price,
            item.currency ?? null,
            item.image_url ?? null,
            item.is_fasting ?? null,
            item.is_spicy ?? null,
            item.is_popular ?? null,
            item.is_available ?? null,
            item.sort_order ?? null,
          ],
        );
      } else {
        await client.query(
          `INSERT INTO qr_items
            (category_id, restaurant_id, delivery_platform_id, name_en, name_am, name_om,
             description_en, description_am, description_om, price, currency, image_url,
             is_fasting, is_spicy, is_popular, is_available, sort_order)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,COALESCE($11,'ETB'),$12,
                   COALESCE($13,FALSE),COALESCE($14,FALSE),COALESCE($15,FALSE),
                   COALESCE($16,TRUE),COALESCE($17,0))`,
          [
            categoryId,
            restaurantId,
            item.delivery_platform_id,
            item.name_en,
            item.name_am ?? null,
            item.name_om ?? null,
            item.description_en ?? null,
            item.description_am ?? null,
            item.description_om ?? null,
            item.price,
            item.currency ?? null,
            item.image_url ?? null,
            item.is_fasting ?? null,
            item.is_spicy ?? null,
            item.is_popular ?? null,
            item.is_available ?? null,
            item.sort_order ?? null,
          ],
        );
      }
      itemsUpserted += 1;
    }

    return {
      restaurantId,
      categoriesUpserted: data.categories.length,
      itemsUpserted,
      itemsSkipped,
    };
  });

  res.json({ success: true, ...summary });
}
