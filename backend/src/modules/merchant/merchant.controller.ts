import { Request, Response } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../../config/db';
import { ApiError } from '../../middleware/errorHandler';
import { processAndSaveImage } from '../../config/upload';
import { buildDeliverySnapshot, queueDeliverySync } from '../sync/deliveryDbSync';

function restaurantIdOf(req: Request): string {
  const id = req.user?.restaurantId;
  if (!id) {
    throw new ApiError(403, 'No restaurant is associated with this account');
  }
  return id;
}

const nullableString = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((v) => (v === undefined ? undefined : v === '' ? null : v));

const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/);

// ---------------------------------------------------------------------------
// Restaurant profile
// ---------------------------------------------------------------------------
const restaurantUpdateSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  tagline: nullableString,
  phone: nullableString,
  address: nullableString,
  wifi_name: nullableString,
  wifi_password: nullableString,
  logo_url: nullableString,
  cover_url: nullableString,
  theme_id: z.string().trim().min(1).max(60).optional(),
  accent_color: hexColor.optional(),
  default_lang: z.enum(['en', 'am', 'om']).optional(),
  delivery_url: nullableString,
});

export async function getRestaurant(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const result = await query('SELECT * FROM qr_restaurants WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Restaurant not found');
  }
  res.json({ restaurant: result.rows[0] });
}

export async function updateRestaurant(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const data = restaurantUpdateSchema.parse(req.body);

  const columnMap: Record<string, unknown> = {
    name: data.name,
    tagline: data.tagline,
    phone: data.phone,
    address: data.address,
    wifi_name: data.wifi_name,
    wifi_password: data.wifi_password,
    logo_url: data.logo_url,
    cover_url: data.cover_url,
    theme_id: data.theme_id,
    accent_color: data.accent_color,
    default_lang: data.default_lang,
    delivery_url: data.delivery_url,
  };

  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  for (const [column, value] of Object.entries(columnMap)) {
    if (value !== undefined) {
      fields.push(`${column} = $${idx}`);
      values.push(value);
      idx += 1;
    }
  }

  if (fields.length === 0) {
    throw new ApiError(400, 'No fields provided to update');
  }

  values.push(id);
  const result = await query(
    `UPDATE qr_restaurants SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values,
  );
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Restaurant not found');
  }
  res.json({ restaurant: result.rows[0] });
}

export async function uploadImage(req: Request, res: Response): Promise<void> {
  restaurantIdOf(req);
  if (!req.file) {
    throw new ApiError(400, 'No file uploaded (expected multipart field "file")');
  }
  const folderRaw = String(req.body?.folder ?? 'items');
  const folder = ['items', 'logos', 'covers'].includes(folderRaw) ? folderRaw : 'items';
  const url = await processAndSaveImage(req.file.buffer, folder);
  res.status(201).json({ url });
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
const categoryCreateSchema = z.object({
  name_en: z.string().trim().min(1).max(120),
  name_am: nullableString,
  name_om: nullableString,
  sort_order: z.coerce.number().int().optional(),
  is_visible: z.boolean().optional(),
});

const categoryUpdateSchema = categoryCreateSchema.partial();

const reorderSchema = z.object({
  order: z
    .array(
      z.object({
        id: z.string().uuid(),
        sort_order: z.coerce.number().int(),
      }),
    )
    .min(1),
});

export async function listCategories(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const result = await query(
    `SELECT * FROM qr_categories WHERE restaurant_id = $1
     ORDER BY sort_order ASC, created_at ASC`,
    [id],
  );
  res.json({ categories: result.rows });
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const data = categoryCreateSchema.parse(req.body);

  let sortOrder = data.sort_order;
  if (sortOrder === undefined) {
    const max = await query<{ max: number | null }>(
      'SELECT MAX(sort_order) AS max FROM qr_categories WHERE restaurant_id = $1',
      [id],
    );
    sortOrder = (max.rows[0]?.max ?? 0) + 1;
  }

  const result = await query(
    `INSERT INTO qr_categories
      (restaurant_id, name_en, name_am, name_om, sort_order, is_visible)
     VALUES ($1,$2,$3,$4,$5,COALESCE($6,TRUE))
     RETURNING *`,
    [id, data.name_en, data.name_am, data.name_om, sortOrder, data.is_visible ?? null],
  );
  res.status(201).json({ category: result.rows[0] });
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const { categoryId } = req.params;
  const data = categoryUpdateSchema.parse(req.body);

  const columnMap: Record<string, unknown> = {
    name_en: data.name_en,
    name_am: data.name_am,
    name_om: data.name_om,
    sort_order: data.sort_order,
    is_visible: data.is_visible,
  };

  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  for (const [column, value] of Object.entries(columnMap)) {
    if (value !== undefined) {
      fields.push(`${column} = $${idx}`);
      values.push(value);
      idx += 1;
    }
  }
  if (fields.length === 0) {
    throw new ApiError(400, 'No fields provided to update');
  }

  values.push(categoryId, id);
  const result = await query(
    `UPDATE qr_categories SET ${fields.join(', ')}
     WHERE id = $${idx} AND restaurant_id = $${idx + 1}
     RETURNING *`,
    values,
  );
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Category not found');
  }
  res.json({ category: result.rows[0] });
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const { categoryId } = req.params;

  const itemsToDelete = await query<{
    id: string;
    name_en: string;
    delivery_platform_id: string | null;
  }>(
    'SELECT id, name_en, delivery_platform_id FROM qr_items WHERE category_id = $1 AND restaurant_id = $2',
    [categoryId, id],
  );

  const result = await query(
    'DELETE FROM qr_categories WHERE id = $1 AND restaurant_id = $2 RETURNING id',
    [categoryId, id],
  );
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Category not found');
  }

  for (const item of itemsToDelete.rows) {
    await queueDeliverySync({
      restaurantId: id,
      itemId: item.id,
      action: 'DELETE',
      itemName: item.name_en,
      deliveryItemId: item.delivery_platform_id,
    });
  }

  res.json({ success: true });
}

export async function reorderCategories(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const { order } = reorderSchema.parse(req.body);

  await withTransaction(async (client) => {
    for (const entry of order) {
      await client.query(
        `UPDATE qr_categories SET sort_order = $1
         WHERE id = $2 AND restaurant_id = $3`,
        [entry.sort_order, entry.id, id],
      );
    }
  });

  res.json({ success: true });
}

// ---------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------
const itemBase = {
  name_en: z.string().trim().min(1).max(160),
  name_am: nullableString,
  name_om: nullableString,
  description_en: nullableString,
  description_am: nullableString,
  description_om: nullableString,
  price: z.coerce.number().min(0).max(9_999_999.99),
  currency: z.string().trim().min(1).max(8).optional(),
  image_url: nullableString,
  is_fasting: z.boolean().optional(),
  is_spicy: z.boolean().optional(),
  is_popular: z.boolean().optional(),
  is_available: z.boolean().optional(),
  sort_order: z.coerce.number().int().optional(),
};

const itemCreateSchema = z.object({
  ...itemBase,
  category_id: z.string().uuid(),
});

const itemUpdateSchema = z
  .object({
    ...itemBase,
    category_id: z.string().uuid().optional(),
  })
  .partial();

function itemColumnMap(data: Record<string, unknown>): Record<string, unknown> {
  return {
    category_id: data.category_id,
    name_en: data.name_en,
    name_am: data.name_am,
    name_om: data.name_om,
    description_en: data.description_en,
    description_am: data.description_am,
    description_om: data.description_om,
    price: data.price,
    currency: data.currency,
    image_url: data.image_url,
    is_fasting: data.is_fasting,
    is_spicy: data.is_spicy,
    is_popular: data.is_popular,
    is_available: data.is_available,
    sort_order: data.sort_order,
  };
}

async function assertCategoryOwned(categoryId: string, restaurantId: string): Promise<void> {
  const res = await query(
    'SELECT id FROM qr_categories WHERE id = $1 AND restaurant_id = $2',
    [categoryId, restaurantId],
  );
  if (res.rowCount === 0) {
    throw new ApiError(400, 'Invalid category for this restaurant');
  }
}

interface ItemDeliveryRow {
  id: string;
  category_id: string;
  name_en: string;
  description_en: string | null;
  price: string | number;
  image_url: string | null;
  is_available: boolean;
  is_fasting: boolean;
  is_spicy: boolean;
  delivery_platform_id: string | null;
}

async function categoryNameOf(categoryId: string, restaurantId: string): Promise<string | null> {
  const res = await query<{ name_en: string }>(
    'SELECT name_en FROM qr_categories WHERE id = $1 AND restaurant_id = $2',
    [categoryId, restaurantId],
  );
  return res.rows[0]?.name_en ?? null;
}

export async function listItems(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const result = await query(
    `SELECT i.* FROM qr_items i
     JOIN qr_categories c ON c.id = i.category_id
     WHERE i.restaurant_id = $1
     ORDER BY c.sort_order ASC, i.sort_order ASC, i.created_at ASC`,
    [id],
  );
  res.json({ items: result.rows });
}

export async function createItem(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const data = itemCreateSchema.parse(req.body);
  await assertCategoryOwned(data.category_id, id);

  let sortOrder = data.sort_order;
  if (sortOrder === undefined) {
    const max = await query<{ max: number | null }>(
      'SELECT MAX(sort_order) AS max FROM qr_items WHERE category_id = $1',
      [data.category_id],
    );
    sortOrder = (max.rows[0]?.max ?? 0) + 1;
  }

  const result = await query(
    `INSERT INTO qr_items
      (category_id, restaurant_id, name_en, name_am, name_om,
       description_en, description_am, description_om, price, currency, image_url,
       is_fasting, is_spicy, is_popular, is_available, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,COALESCE($10,'ETB'),$11,
             COALESCE($12,FALSE),COALESCE($13,FALSE),COALESCE($14,FALSE),
             COALESCE($15,TRUE),$16)
     RETURNING *`,
    [
      data.category_id,
      id,
      data.name_en,
      data.name_am,
      data.name_om,
      data.description_en,
      data.description_am,
      data.description_om,
      data.price,
      data.currency ?? null,
      data.image_url,
      data.is_fasting ?? null,
      data.is_spicy ?? null,
      data.is_popular ?? null,
      data.is_available ?? null,
      sortOrder,
    ],
  );
  const created = result.rows[0] as ItemDeliveryRow;
  const categoryName = await categoryNameOf(created.category_id, id);
  await queueDeliverySync({
    restaurantId: id,
    itemId: created.id,
    action: 'UPSERT',
    itemName: created.name_en,
    price: created.price,
    deliveryItemId: created.delivery_platform_id,
    before: null,
    after: buildDeliverySnapshot(created, categoryName),
  });
  res.status(201).json({ item: created });
}

export async function updateItem(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const { itemId } = req.params;
  const data = itemUpdateSchema.parse(req.body);

  if (data.category_id) {
    await assertCategoryOwned(data.category_id, id);
  }

  const owned = await query<ItemDeliveryRow>(
    'SELECT * FROM qr_items WHERE id = $1 AND restaurant_id = $2',
    [itemId, id],
  );
  if (owned.rowCount === 0) {
    throw new ApiError(404, 'Item not found');
  }
  const ownedRow = owned.rows[0];

  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;
  for (const [column, value] of Object.entries(itemColumnMap(data))) {
    if (value !== undefined) {
      fields.push(`${column} = $${idx}`);
      values.push(value);
      idx += 1;
    }
  }
  if (fields.length === 0) {
    throw new ApiError(400, 'No fields provided to update');
  }

  values.push(itemId, id);
  const result = await query(
    `UPDATE qr_items SET ${fields.join(', ')}
     WHERE id = $${idx} AND restaurant_id = $${idx + 1}
     RETURNING *`,
    values,
  );
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Item not found');
  }
  const updated = result.rows[0] as ItemDeliveryRow;
  const beforeCategory = await categoryNameOf(ownedRow.category_id, id);
  const afterCategory = await categoryNameOf(updated.category_id, id);
  await queueDeliverySync({
    restaurantId: id,
    itemId: updated.id,
    action: 'UPSERT',
    itemName: updated.name_en,
    price: updated.price,
    deliveryItemId: updated.delivery_platform_id,
    before: buildDeliverySnapshot(ownedRow, beforeCategory),
    after: buildDeliverySnapshot(updated, afterCategory),
  });
  res.json({ item: updated });
}

export async function deleteItem(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const { itemId } = req.params;

  const existing = await query<ItemDeliveryRow>(
    'SELECT * FROM qr_items WHERE id = $1 AND restaurant_id = $2',
    [itemId, id],
  );
  if (existing.rowCount === 0) {
    throw new ApiError(404, 'Item not found');
  }
  const beforeCategory = await categoryNameOf(existing.rows[0].category_id, id);
  const before = buildDeliverySnapshot(existing.rows[0], beforeCategory);

  const result = await query<{
    id: string;
    name_en: string;
    delivery_platform_id: string | null;
  }>(
    'DELETE FROM qr_items WHERE id = $1 AND restaurant_id = $2 RETURNING id, name_en, delivery_platform_id',
    [itemId, id],
  );
  if (result.rowCount === 0) {
    throw new ApiError(404, 'Item not found');
  }
  await queueDeliverySync({
    restaurantId: id,
    itemId: result.rows[0].id,
    action: 'DELETE',
    itemName: result.rows[0].name_en,
    deliveryItemId: result.rows[0].delivery_platform_id,
    before,
    after: null,
  });
  res.json({ success: true });
}

export async function reorderItems(req: Request, res: Response): Promise<void> {
  const id = restaurantIdOf(req);
  const { order } = reorderSchema.parse(req.body);

  await withTransaction(async (client) => {
    for (const entry of order) {
      await client.query(
        `UPDATE qr_items SET sort_order = $1
         WHERE id = $2 AND restaurant_id = $3`,
        [entry.sort_order, entry.id, id],
      );
    }
  });

  res.json({ success: true });
}
