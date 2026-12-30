import type {
  Category,
  LoginResponse,
  MeResponse,
  MenuItem,
  PublicMenuResponse,
  Restaurant,
  RestaurantListResponse,
  User,
} from '../types';

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
export const API_BASE = RAW_BASE.replace(/\/+$/, '');
const TOKEN_KEY = 'qr_token';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function assetUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return `${API_BASE}${url}`;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  formData?: FormData;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/qr${path}`, {
      method: options.method ?? 'GET',
      headers,
      body,
    });
  } catch {
    throw new ApiError(0, 'Network error - is the API server running?');
  }

  const text = await res.text();
  let payload: unknown = undefined;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!res.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : `Request failed (${res.status})`;
    const details =
      payload && typeof payload === 'object' && 'details' in payload
        ? (payload as { details: unknown }).details
        : undefined;
    throw new ApiError(res.status, message, details);
  }

  return payload as T;
}

type Json = Record<string, unknown>;

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),
    me: () => request<MeResponse>('/auth/me'),
  },

  admin: {
    listRestaurants: (params: { search?: string; status?: string } = {}) => {
      const query = new URLSearchParams();
      if (params.search) query.set('search', params.search);
      if (params.status) query.set('status', params.status);
      const suffix = query.toString() ? `?${query.toString()}` : '';
      return request<RestaurantListResponse>(`/admin/restaurants${suffix}`);
    },
    createRestaurant: (payload: Json) =>
      request<{ restaurant: Restaurant }>('/admin/restaurants', {
        method: 'POST',
        body: payload,
      }),
    updateRestaurant: (id: string, payload: Json) =>
      request<{ restaurant: Restaurant }>(`/admin/restaurants/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    deleteRestaurant: (id: string, soft = false) =>
      request<{ success: boolean }>(`/admin/restaurants/${id}${soft ? '?soft=true' : ''}`, {
        method: 'DELETE',
      }),
    upload: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return request<{ url: string }>('/admin/upload', { method: 'POST', body: form });
    },
    deliveryDiff: () =>
      request<{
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
      }>('/admin/delivery-diff'),
    deliveryImport: (restaurantIds: number[], itemIds: number[]) =>
      request<{ importedRestaurants: number; importedItems: number }>('/admin/delivery-import', {
        method: 'POST',
        body: { restaurantIds, itemIds },
      }),
  },

  merchant: {
    getRestaurant: () => request<{ restaurant: Restaurant }>('/merchant/restaurant'),
    updateRestaurant: (payload: Json) =>
      request<{ restaurant: Restaurant }>('/merchant/restaurant', {
        method: 'PATCH',
        body: payload,
      }),
    upload: (file: File, folder: 'items' | 'logos' | 'covers' = 'items') => {
      const form = new FormData();
      form.append('file', file);
      form.append('folder', folder);
      return request<{ url: string }>('/merchant/upload', { method: 'POST', formData: form });
    },
  },

  categories: {
    list: () => request<{ categories: Category[] }>('/merchant/categories'),
    create: (payload: Json) =>
      request<{ category: Category }>('/merchant/categories', { method: 'POST', body: payload }),
    update: (id: string, payload: Json) =>
      request<{ category: Category }>(`/merchant/categories/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    remove: (id: string) =>
      request<{ success: boolean }>(`/merchant/categories/${id}`, { method: 'DELETE' }),
    reorder: (order: { id: string; sort_order: number }[]) =>
      request<{ success: boolean }>('/merchant/categories/reorder', {
        method: 'PATCH',
        body: { order },
      }),
  },

  items: {
    list: () => request<{ items: MenuItem[] }>('/merchant/items'),
    create: (payload: Json) =>
      request<{ item: MenuItem }>('/merchant/items', { method: 'POST', body: payload }),
    update: (id: string, payload: Json) =>
      request<{ item: MenuItem }>(`/merchant/items/${id}`, { method: 'PATCH', body: payload }),
    remove: (id: string) =>
      request<{ success: boolean }>(`/merchant/items/${id}`, { method: 'DELETE' }),
    reorder: (order: { id: string; sort_order: number }[]) =>
      request<{ success: boolean }>('/merchant/items/reorder', {
        method: 'PATCH',
        body: { order },
      }),
  },

  public: {
    getMenu: (slug: string) =>
      request<PublicMenuResponse>(`/public/menu/${encodeURIComponent(slug)}`),
  },
};

export type Api = typeof api;
export type { User };
