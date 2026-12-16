import { Pool } from 'pg';
import { env } from '../../config/env';
import { query } from '../../config/db';

let deliveryPool: Pool | null = null;

function getDeliveryPool(): Pool | null {
  if (!env.deliveryDatabaseUrl) return null;
  if (!deliveryPool) {
    deliveryPool = new Pool({
      connectionString: env.deliveryDatabaseUrl,
      max: 5,
      idleTimeoutMillis: 30000,
    });
  }
  return deliveryPool;
}

function parseIntId(value: string | null | undefined): number | null {
  if (!value) return null;
  if (!/^\d+$/.test(value.trim())) return null;
  const num = Number.parseInt(value.trim(), 10);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * Syncs a single QR menu item to Delivery_base's `menu_items` table when
 * `DELIVERY_DATABASE_URL` is configured and the restaurant is linked via
 * `delivery_platform_id` (an integer `restaurants.restaurant_id`).
 */
export async function syncItemToDelivery(qrRestaurantId: string, qrItemId: string): Promise<void> {
  const pool = getDeliveryPool();
  if (!pool) return;

  try {
    const res = await query<{
      restaurant_delivery_id: string | null;
      item_delivery_id: string | null;
      name_en: string;
      description_en: string | null;
      category_name: string | null;
      price: string | number;
      image_url: string | null;
      is_available: boolean;
      is_fasting: boolean;
      is_spicy: boolean;
    }>(
      `SELECT r.delivery_platform_id AS restaurant_delivery_id,
              i.delivery_platform_id AS item_delivery_id,
              i.name_en,
              i.description_en,
              c.name_en AS category_name,
              i.price,
              i.image_url,
              i.is_available,
              i.is_fasting,
              i.is_spicy
       FROM qr_items i
       JOIN qr_restaurants r ON r.id = i.restaurant_id
       JOIN qr_categories c ON c.id = i.category_id
       WHERE i.id = $1 AND i.restaurant_id = $2`,
      [qrItemId, qrRestaurantId],
    );

    const row = res.rows[0];
    if (!row) return;

    const deliveryRestaurantId = parseIntId(row.restaurant_delivery_id);
    if (!deliveryRestaurantId) return;

    const deliveryImageUrl =
      row.image_url && row.image_url.startsWith('/')
        ? `${env.publicBaseUrl}${row.image_url}`
        : row.image_url;

    const existingDeliveryItemId = parseIntId(row.item_delivery_id);
    if (existingDeliveryItemId) {
      const updated = await pool.query(
        `UPDATE menu_items
         SET item_name = $1,
             description = $2,
             category = $3,
             price = $4,
             image_url = $5,
             is_available = $6,
             is_vegetarian = $7,
             is_spicy = $8,
             updated_at = NOW()
         WHERE item_id = $9 AND restaurant_id = $10`,
        [
          row.name_en,
          row.description_en,
          row.category_name,
          row.price,
          deliveryImageUrl,
          row.is_available,
          row.is_fasting,
          row.is_spicy,
          existingDeliveryItemId,
          deliveryRestaurantId,
        ],
      );
      if ((updated.rowCount ?? 0) > 0) return;
    }

    const inserted = await pool.query<{ item_id: number }>(
      `INSERT INTO menu_items
        (restaurant_id, item_name, description, category, price, image_url,
         is_available, is_vegetarian, is_spicy)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING item_id`,
      [
        deliveryRestaurantId,
        row.name_en,
        row.description_en,
        row.category_name,
        row.price,
        deliveryImageUrl,
        row.is_available,
        row.is_fasting,
        row.is_spicy,
      ],
    );

    const newId = inserted.rows[0]?.item_id;
    if (newId) {
      await query('UPDATE qr_items SET delivery_platform_id = $1 WHERE id = $2', [
        String(newId),
        qrItemId,
      ]);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[qr-menu] Failed to sync item to delivery DB:', err);
  }
}

export async function deleteItemFromDelivery(
  qrRestaurantId: string,
  itemDeliveryId: string | null | undefined,
): Promise<void> {
  const pool = getDeliveryPool();
  if (!pool) return;

  const deliveryItemId = parseIntId(itemDeliveryId);
  if (!deliveryItemId) return;

  try {
    const res = await query<{ delivery_platform_id: string | null }>(
      'SELECT delivery_platform_id FROM qr_restaurants WHERE id = $1',
      [qrRestaurantId],
    );
    const deliveryRestaurantId = parseIntId(res.rows[0]?.delivery_platform_id);
    if (!deliveryRestaurantId) return;

    await pool.query('DELETE FROM menu_items WHERE item_id = $1 AND restaurant_id = $2', [
      deliveryItemId,
      deliveryRestaurantId,
    ]);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[qr-menu] Failed to delete item from delivery DB:', err);
  }
}

/** Values written to Delivery_base.menu_items for one QR item. */
export interface DeliverySnapshot {
  name: string;
  description: string;
  category: string;
  price: number;
  image_url: string;
  is_available: boolean;
  is_fasting: boolean;
  is_spicy: boolean;
}

export interface DeliveryChanges {
  before: DeliverySnapshot | null;
  after: DeliverySnapshot | null;
}

interface SnapshotSource {
  name_en: string;
  description_en: string | null;
  price: string | number;
  image_url: string | null;
  is_available: boolean;
  is_fasting: boolean;
  is_spicy: boolean;
}

export function buildDeliverySnapshot(
  row: SnapshotSource,
  categoryName: string | null,
): DeliverySnapshot {
  return {
    name: row.name_en,
    description: row.description_en ?? '',
    category: categoryName ?? '',
    price: Number(row.price),
    image_url: row.image_url ?? '',
    is_available: Boolean(row.is_available),
    is_fasting: Boolean(row.is_fasting),
    is_spicy: Boolean(row.is_spicy),
  };
}

export async function queueDeliverySync(params: {
  restaurantId: string;
  itemId: string;
  action: 'UPSERT' | 'DELETE';
  itemName: string;
  price?: string | number | null;
  deliveryItemId?: string | null;
  before?: DeliverySnapshot | null;
  after?: DeliverySnapshot | null;
}): Promise<void> {
  const r = await query<{ delivery_platform_id: string | null }>(
    'SELECT delivery_platform_id FROM qr_restaurants WHERE id = $1',
    [params.restaurantId],
  );
  if (!r.rows[0]?.delivery_platform_id) return;

  // If an earlier edit for this item is still pending, keep its `before`
  // snapshot so the reviewer always sees the change against the live menu.
  const previous = await query<{ before: DeliverySnapshot | null }>(
    `SELECT changes->'before' AS before
     FROM qr_delivery_sync_queue
     WHERE restaurant_id = $1 AND item_id = $2 AND status = 'PENDING'
     ORDER BY created_at DESC
     LIMIT 1`,
    [params.restaurantId, params.itemId],
  );

  await query(
    `DELETE FROM qr_delivery_sync_queue
     WHERE restaurant_id = $1 AND item_id = $2 AND status = 'PENDING'`,
    [params.restaurantId, params.itemId],
  );

  const hadPrevious = (previous.rowCount ?? 0) > 0;
  const before = hadPrevious ? previous.rows[0].before : (params.before ?? null);
  const changes: DeliveryChanges = {
    before,
    after: params.action === 'DELETE' ? null : (params.after ?? null),
  };

  await query(
    `INSERT INTO qr_delivery_sync_queue
      (restaurant_id, item_id, delivery_item_id, action, item_name, price, changes)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      params.restaurantId,
      params.itemId,
      params.deliveryItemId ?? null,
      params.action,
      params.itemName,
      params.price ?? null,
      JSON.stringify(changes),
    ],
  );
}
