export type Role = 'SUPER_ADMIN' | 'MERCHANT';

export type Lang = 'en' | 'am' | 'om';

export type ThemeId =
  | 'midnight-dark'
  | 'clean-minimal'
  | 'photo-grid'
  | 'classic-editorial'
  | 'vibrant-local'
  | 'ember-grill'
  | 'cafe-serif'
  | 'terracotta'
  | 'night-bite'
  | 'emerald-gold'
  | 'warm-bistro'
  | 'amber-noir';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  restaurantId: string | null;
}

export interface Restaurant {
  id: string;
  delivery_platform_id: string | null;
  name: string;
  slug: string;
  tagline: string | null;
  phone: string | null;
  address: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  wifi_name: string | null;
  wifi_password: string | null;
  logo_url: string | null;
  cover_url: string | null;
  theme_id: string;
  accent_color: string;
  default_lang: Lang;
  delivery_url: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
  item_count?: number;
  merchant_email?: string | null;
}

export interface Category {
  id: string;
  restaurant_id?: string;
  delivery_platform_id?: string | null;
  name_en: string;
  name_am: string | null;
  name_om: string | null;
  sort_order: number;
  is_visible: boolean;
  created_at?: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  restaurant_id?: string;
  delivery_platform_id?: string | null;
  name_en: string;
  name_am: string | null;
  name_om: string | null;
  description_en: string | null;
  description_am: string | null;
  description_om: string | null;
  price: string | number;
  currency: string;
  image_url: string | null;
  is_fasting: boolean;
  is_spicy: boolean;
  is_popular: boolean;
  is_available: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface PublicMenuResponse {
  restaurant: Restaurant;
  categories: Category[];
  items: MenuItem[];
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface MeResponse {
  user: User;
  restaurant: Restaurant | null;
}

export interface GroupedCategory {
  category: Category;
  items: MenuItem[];
}

export interface RestaurantListResponse {
  restaurants: Restaurant[];
}
