import { Request, Response } from 'express';
import { query } from '../../config/db';
import { ApiError } from '../../middleware/errorHandler';

export async function getPublicMenu(req: Request, res: Response): Promise<void> {
  const { slug } = req.params;

  const restaurantRes = await query(
    `SELECT id, name, slug, tagline, phone, address, wifi_name, wifi_password,
            logo_url, cover_url, theme_id, accent_color, default_lang,
            delivery_url, is_active
     FROM qr_restaurants WHERE slug = $1`,
    [slug],
  );

  const restaurant = restaurantRes.rows[0];
  if (!restaurant) {
    throw new ApiError(404, 'Menu not found');
  }
  if (!restaurant.is_active) {
    throw new ApiError(403, 'This menu is currently unavailable');
  }

  const categoriesRes = await query(
    `SELECT id, name_en, name_am, name_om, sort_order, is_visible
     FROM qr_categories
     WHERE restaurant_id = $1 AND is_visible = TRUE
     ORDER BY sort_order ASC, created_at ASC`,
    [restaurant.id],
  );

  const itemsRes = await query(
    `SELECT i.id, i.category_id, i.name_en, i.name_am, i.name_om,
            i.description_en, i.description_am, i.description_om,
            i.price, i.currency, i.image_url, i.is_fasting, i.is_spicy,
            i.is_popular, i.is_available, i.sort_order
     FROM qr_items i
     JOIN qr_categories c ON c.id = i.category_id
     WHERE i.restaurant_id = $1 AND c.is_visible = TRUE
     ORDER BY c.sort_order ASC, i.sort_order ASC, i.created_at ASC`,
    [restaurant.id],
  );

  res.json({
    restaurant,
    categories: categoriesRes.rows,
    items: itemsRes.rows,
  });
}
