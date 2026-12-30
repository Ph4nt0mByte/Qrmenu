import crypto from 'crypto';
import { Pool } from 'pg';
import { env } from '../config/env';
import { pool, withTransaction } from '../config/db';

interface DeliveryRestaurant {
  restaurant_id: number;
  restaurant_name: string;
  phone_number: string | null;
  password_hash: string | null;
  street_address: string | null;
  city: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  logo_url: string | null;
  cover_image_url: string | null;
  description: string | null;
  is_active: boolean;
}

interface DeliveryMenuItem {
  item_id: number;
  restaurant_id: number;
  item_name: string;
  description: string | null;
  category: string | null;
  price: string | number;
  image_url: string | null;
  is_available: boolean;
  is_vegetarian: boolean;
  is_spicy: boolean;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90) || 'restaurant'
  );
}

export async function importAllFromDelivery(): Promise<{
  restaurants: number;
  items: number;
}> {
  if (!env.deliveryDatabaseUrl) {
    throw new Error('DELIVERY_DATABASE_URL is not set in .env');
  }

  const deliveryPool = new Pool({ connectionString: env.deliveryDatabaseUrl });

  try {
    const { rows: restaurants } = await deliveryPool.query<DeliveryRestaurant>(
      `SELECT restaurant_id, restaurant_name, phone_number, password_hash,
              street_address, city, latitude, longitude, logo_url,
              cover_image_url, description, is_active
       FROM restaurants
       ORDER BY restaurant_id ASC`,
    );

    const { rows: allItems } = await deliveryPool.query<DeliveryMenuItem>(
      `SELECT item_id, restaurant_id, item_name, description, category,
              price, image_url, is_available, is_vegetarian, is_spicy
       FROM menu_items
       ORDER BY item_id ASC`,
    );

    const itemsByRestaurant = new Map<number, DeliveryMenuItem[]>();
    for (const item of allItems) {
      const list = itemsByRestaurant.get(item.restaurant_id) ?? [];
      list.push(item);
      itemsByRestaurant.set(item.restaurant_id, list);
    }

    let importedRestaurants = 0;
    let importedItems = 0;

    for (const r of restaurants) {
      const deliveryId = String(r.restaurant_id);
      const address = [r.street_address, r.city].filter(Boolean).join(', ') || null;

      await withTransaction(async (client) => {
        const existing = await client.query<{ id: string }>(
          'SELECT id FROM qr_restaurants WHERE delivery_platform_id = $1',
          [deliveryId],
        );

        let qrRestaurantId: string;
        if (existing.rowCount && existing.rows[0]) {
          qrRestaurantId = existing.rows[0].id;
          await client.query(
            `UPDATE qr_restaurants
             SET name = $2, phone = COALESCE($3, phone), address = COALESCE($4, address),
                 latitude = COALESCE($5, latitude), longitude = COALESCE($6, longitude),
                 logo_url = COALESCE($7, logo_url), cover_url = COALESCE($8, cover_url),
                 tagline = COALESCE($9, tagline), is_active = $10
             WHERE id = $1`,
            [
              qrRestaurantId,
              r.restaurant_name,
              r.phone_number,
              address,
              r.latitude,
              r.longitude,
              r.logo_url,
              r.cover_image_url,
              r.description ? r.description.slice(0, 200) : null,
              r.is_active,
            ],
          );
        } else {
          const baseSlug = slugify(r.restaurant_name);
          const slugCheck = await client.query('SELECT 1 FROM qr_restaurants WHERE slug = $1', [
            baseSlug,
          ]);
          const slug =
            (slugCheck.rowCount ?? 0) === 0 ? baseSlug : `${baseSlug}-${r.restaurant_id}`;

          const inserted = await client.query<{ id: string }>(
            `INSERT INTO qr_restaurants
              (delivery_platform_id, name, slug, tagline, phone, address, latitude, longitude,
               logo_url, cover_url, is_active)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
             RETURNING id`,
            [
              deliveryId,
              r.restaurant_name,
              slug,
              r.description ? r.description.slice(0, 200) : null,
              r.phone_number,
              address,
              r.latitude,
              r.longitude,
              r.logo_url,
              r.cover_image_url,
              r.is_active,
            ],
          );
          qrRestaurantId = inserted.rows[0].id;
        }

        // Ensure a MERCHANT user exists for this restaurant
        if (r.phone_number && r.password_hash) {
          const userExists = await client.query(
            'SELECT 1 FROM qr_users WHERE restaurant_id = $1 AND role = $2',
            [qrRestaurantId, 'MERCHANT'],
          );
          if ((userExists.rowCount ?? 0) === 0) {
            await client.query(
              `INSERT INTO qr_users (restaurant_id, name, phone, password_hash, role, is_active)
               VALUES ($1, $2, $3, $4, 'MERCHANT', $5)
               ON CONFLICT (phone) DO NOTHING`,
              [qrRestaurantId, r.restaurant_name, r.phone_number, r.password_hash, r.is_active],
            );
          }
        }

        // Import categories & items
        const items = itemsByRestaurant.get(r.restaurant_id) ?? [];
        const categoryMap = new Map<string, string>();

        for (const item of items) {
          const catName = item.category?.trim() || 'Menu';
          let catId = categoryMap.get(catName);

          if (!catId) {
            const catRes = await client.query<{ id: string }>(
              'SELECT id FROM qr_categories WHERE restaurant_id = $1 AND LOWER(name_en) = LOWER($2)',
              [qrRestaurantId, catName],
            );
            if (catRes.rowCount && catRes.rows[0]) {
              catId = catRes.rows[0].id;
            } else {
              const insCat = await client.query<{ id: string }>(
                `INSERT INTO qr_categories (restaurant_id, name_en, sort_order, is_visible)
                 VALUES ($1, $2, $3, TRUE)
                 RETURNING id`,
                [qrRestaurantId, catName, categoryMap.size + 1],
              );
              catId = insCat.rows[0].id;
            }
            categoryMap.set(catName, catId);
          }

          const itemDeliveryId = String(item.item_id);
          const existingItem = await client.query<{ id: string }>(
            'SELECT id FROM qr_items WHERE restaurant_id = $1 AND delivery_platform_id = $2',
            [qrRestaurantId, itemDeliveryId],
          );

          if (existingItem.rowCount && existingItem.rows[0]) {
            await client.query(
              `UPDATE qr_items
               SET category_id = $2, name_en = $3, description_en = $4, price = $5,
                   image_url = $6, is_available = $7, is_fasting = $8, is_spicy = $9
               WHERE id = $1`,
              [
                existingItem.rows[0].id,
                catId,
                item.item_name,
                item.description,
                item.price,
                item.image_url,
                item.is_available,
                item.is_vegetarian,
                item.is_spicy,
              ],
            );
          } else {
            await client.query(
              `INSERT INTO qr_items
                (category_id, restaurant_id, delivery_platform_id, name_en, description_en,
                 price, image_url, is_available, is_fasting, is_spicy)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
              [
                catId,
                qrRestaurantId,
                itemDeliveryId,
                item.item_name,
                item.description,
                item.price,
                item.image_url,
                item.is_available,
                item.is_vegetarian,
                item.is_spicy,
              ],
            );
          }
          importedItems += 1;
        }
      });

      importedRestaurants += 1;
    }

    // eslint-disable-next-line no-console
    console.log(
      `Imported ${importedRestaurants} restaurants and ${importedItems} menu items from Delivery_base (ref: ${crypto.randomUUID().slice(0, 6)}).`,
    );
    return { restaurants: importedRestaurants, items: importedItems };
  } finally {
    await deliveryPool.end();
  }
}

export interface DeliveryDiff {
  missingRestaurants: Array<{
    restaurant_id: number;
    restaurant_name: string;
    phone_number: string | null;
    city: string | null;
    is_active: boolean;
    item_count: number;
  }>;
  missingItems: Array<{
    item_id: number;
    restaurant_id: number;
    restaurant_name: string;
    item_name: string;
    category: string | null;
    price: string | number;
  }>;
}

export async function getDeliveryDiff(): Promise<DeliveryDiff> {
  if (!env.deliveryDatabaseUrl) {
    throw new Error('DELIVERY_DATABASE_URL is not set in .env');
  }

  const deliveryPool = new Pool({ connectionString: env.deliveryDatabaseUrl });
  try {
    const [delRestaurants, delItems, qrRestaurants, qrItems] = await Promise.all([
      deliveryPool.query<{
        restaurant_id: number;
        restaurant_name: string;
        phone_number: string | null;
        city: string | null;
        is_active: boolean;
      }>(
        `SELECT restaurant_id, restaurant_name, phone_number, city, is_active
         FROM restaurants ORDER BY restaurant_id ASC`,
      ),
      deliveryPool.query<{
        item_id: number;
        restaurant_id: number;
        item_name: string;
        category: string | null;
        price: string | number;
      }>(
        `SELECT item_id, restaurant_id, item_name, category, price
         FROM menu_items ORDER BY item_id ASC`,
      ),
      pool.query<{ delivery_platform_id: string }>(
        'SELECT delivery_platform_id FROM qr_restaurants WHERE delivery_platform_id IS NOT NULL',
      ),
      pool.query<{ delivery_platform_id: string }>(
        'SELECT delivery_platform_id FROM qr_items WHERE delivery_platform_id IS NOT NULL',
      ),
    ]);

    const existingRestaurantIds = new Set(qrRestaurants.rows.map((r) => r.delivery_platform_id));
    const existingItemIds = new Set(qrItems.rows.map((i) => i.delivery_platform_id));

    const itemCountByRest = new Map<number, number>();
    const restNameById = new Map<number, string>();
    for (const r of delRestaurants.rows) {
      restNameById.set(r.restaurant_id, r.restaurant_name);
    }
    for (const item of delItems.rows) {
      itemCountByRest.set(item.restaurant_id, (itemCountByRest.get(item.restaurant_id) ?? 0) + 1);
    }

    const missingRestaurants = delRestaurants.rows
      .filter((r) => !existingRestaurantIds.has(String(r.restaurant_id)))
      .map((r) => ({
        ...r,
        item_count: itemCountByRest.get(r.restaurant_id) ?? 0,
      }));

    const missingItems = delItems.rows
      .filter(
        (i) =>
          existingRestaurantIds.has(String(i.restaurant_id)) &&
          !existingItemIds.has(String(i.item_id)),
      )
      .map((i) => ({
        ...i,
        restaurant_name: restNameById.get(i.restaurant_id) ?? `Restaurant #${i.restaurant_id}`,
      }));

    return { missingRestaurants, missingItems };
  } finally {
    await deliveryPool.end();
  }
}

export async function importSelectedFromDelivery(
  restaurantIds: number[],
  itemIds: number[],
): Promise<{ importedRestaurants: number; importedItems: number }> {
  if (!env.deliveryDatabaseUrl) {
    throw new Error('DELIVERY_DATABASE_URL is not set in .env');
  }
  if (restaurantIds.length === 0 && itemIds.length === 0) {
    return { importedRestaurants: 0, importedItems: 0 };
  }

  const deliveryPool = new Pool({ connectionString: env.deliveryDatabaseUrl });
  let importedRestaurants = 0;
  let importedItems = 0;

  try {
    if (restaurantIds.length > 0) {
      const { rows: restaurants } = await deliveryPool.query<DeliveryRestaurant>(
        `SELECT restaurant_id, restaurant_name, phone_number, password_hash,
                street_address, city, latitude, longitude, logo_url,
                cover_image_url, description, is_active
         FROM restaurants WHERE restaurant_id = ANY($1::int[])`,
        [restaurantIds],
      );
      const { rows: items } = await deliveryPool.query<DeliveryMenuItem>(
        `SELECT item_id, restaurant_id, item_name, description, category,
                price, image_url, is_available, is_vegetarian, is_spicy
         FROM menu_items WHERE restaurant_id = ANY($1::int[])`,
        [restaurantIds],
      );

      const itemsByRest = new Map<number, DeliveryMenuItem[]>();
      for (const item of items) {
        const list = itemsByRest.get(item.restaurant_id) ?? [];
        list.push(item);
        itemsByRest.set(item.restaurant_id, list);
      }

      for (const r of restaurants) {
        const deliveryId = String(r.restaurant_id);
        const address = [r.street_address, r.city].filter(Boolean).join(', ') || null;

        await withTransaction(async (client) => {
          const existing = await client.query<{ id: string }>(
            'SELECT id FROM qr_restaurants WHERE delivery_platform_id = $1',
            [deliveryId],
          );
          let qrRestaurantId: string;
          if (existing.rowCount && existing.rows[0]) {
            qrRestaurantId = existing.rows[0].id;
          } else {
            const baseSlug = slugify(r.restaurant_name);
            const slugCheck = await client.query('SELECT 1 FROM qr_restaurants WHERE slug = $1', [
              baseSlug,
            ]);
            const slug =
              (slugCheck.rowCount ?? 0) === 0 ? baseSlug : `${baseSlug}-${r.restaurant_id}`;

            const inserted = await client.query<{ id: string }>(
              `INSERT INTO qr_restaurants
                (delivery_platform_id, name, slug, tagline, phone, address, latitude, longitude,
                 logo_url, cover_url, is_active)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
               RETURNING id`,
              [
                deliveryId,
                r.restaurant_name,
                slug,
                r.description ? r.description.slice(0, 200) : null,
                r.phone_number,
                address,
                r.latitude,
                r.longitude,
                r.logo_url,
                r.cover_image_url,
                r.is_active,
              ],
            );
            qrRestaurantId = inserted.rows[0].id;
            importedRestaurants += 1;
          }

          if (r.phone_number && r.password_hash) {
            const userExists = await client.query(
              'SELECT 1 FROM qr_users WHERE restaurant_id = $1 AND role = $2',
              [qrRestaurantId, 'MERCHANT'],
            );
            if ((userExists.rowCount ?? 0) === 0) {
              await client.query(
                `INSERT INTO qr_users (restaurant_id, name, phone, password_hash, role, is_active)
                 VALUES ($1, $2, $3, $4, 'MERCHANT', $5)
                 ON CONFLICT (phone) DO NOTHING`,
                [qrRestaurantId, r.restaurant_name, r.phone_number, r.password_hash, r.is_active],
              );
            }
          }

          const restItems = itemsByRest.get(r.restaurant_id) ?? [];
          for (const item of restItems) {
            const catName = item.category?.trim() || 'Menu';
            let catId: string;
            const catRes = await client.query<{ id: string }>(
              'SELECT id FROM qr_categories WHERE restaurant_id = $1 AND LOWER(name_en) = LOWER($2)',
              [qrRestaurantId, catName],
            );
            if (catRes.rowCount && catRes.rows[0]) {
              catId = catRes.rows[0].id;
            } else {
              const insCat = await client.query<{ id: string }>(
                `INSERT INTO qr_categories (restaurant_id, name_en, sort_order, is_visible)
                 VALUES ($1, $2, 1, TRUE) RETURNING id`,
                [qrRestaurantId, catName],
              );
              catId = insCat.rows[0].id;
            }

            await client.query(
              `INSERT INTO qr_items
                (category_id, restaurant_id, delivery_platform_id, name_en, description_en,
                 price, image_url, is_available, is_fasting, is_spicy)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
               ON CONFLICT (restaurant_id, delivery_platform_id) WHERE delivery_platform_id IS NOT NULL DO NOTHING`,
              [
                catId,
                qrRestaurantId,
                String(item.item_id),
                item.item_name,
                item.description,
                item.price,
                item.image_url,
                item.is_available,
                item.is_vegetarian,
                item.is_spicy,
              ],
            );
            importedItems += 1;
          }
        });
      }
    }

    if (itemIds.length > 0) {
      const { rows: items } = await deliveryPool.query<DeliveryMenuItem>(
        `SELECT item_id, restaurant_id, item_name, description, category,
                price, image_url, is_available, is_vegetarian, is_spicy
         FROM menu_items WHERE item_id = ANY($1::int[])`,
        [itemIds],
      );

      for (const item of items) {
        await withTransaction(async (client) => {
          const restRes = await client.query<{ id: string }>(
            'SELECT id FROM qr_restaurants WHERE delivery_platform_id = $1',
            [String(item.restaurant_id)],
          );
          const qrRestaurantId = restRes.rows[0]?.id;
          if (!qrRestaurantId) return;

          const catName = item.category?.trim() || 'Menu';
          let catId: string;
          const catRes = await client.query<{ id: string }>(
            'SELECT id FROM qr_categories WHERE restaurant_id = $1 AND LOWER(name_en) = LOWER($2)',
            [qrRestaurantId, catName],
          );
          if (catRes.rowCount && catRes.rows[0]) {
            catId = catRes.rows[0].id;
          } else {
            const insCat = await client.query<{ id: string }>(
              `INSERT INTO qr_categories (restaurant_id, name_en, sort_order, is_visible)
               VALUES ($1, $2, 1, TRUE) RETURNING id`,
              [qrRestaurantId, catName],
            );
            catId = insCat.rows[0].id;
          }

          await client.query(
            `INSERT INTO qr_items
              (category_id, restaurant_id, delivery_platform_id, name_en, description_en,
               price, image_url, is_available, is_fasting, is_spicy)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
             ON CONFLICT (restaurant_id, delivery_platform_id) WHERE delivery_platform_id IS NOT NULL DO NOTHING`,
            [
              catId,
              qrRestaurantId,
              String(item.item_id),
              item.item_name,
              item.description,
              item.price,
              item.image_url,
              item.is_available,
              item.is_vegetarian,
              item.is_spicy,
            ],
          );
          importedItems += 1;
        });
      }
    }

    return { importedRestaurants, importedItems };
  } finally {
    await deliveryPool.end();
  }
}

if (require.main === module) {
  importAllFromDelivery()
    .then(() => pool.end())
    .catch(async (err) => {
      // eslint-disable-next-line no-console
      console.error('Import failed:', err);
      await pool.end().catch(() => {});
      process.exit(1);
    });
}
