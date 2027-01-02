import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  ImageIcon,
  Loader2,
  MapPin,
  Phone,
  Save,
  Upload,
  Wifi,
} from 'lucide-react';
import { api, assetUrl } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { LANGUAGES, THEMES } from '../../themes/themes';
import type { Lang, Restaurant } from '../../types';
import MobilePreview from './MobilePreview';

interface FormState {
  name: string;
  tagline: string;
  phone: string;
  address: string;
  wifi_name: string;
  wifi_password: string;
  logo_url: string;
  cover_url: string;
  theme_id: string;
  accent_color: string;
  default_lang: Lang;
  delivery_url: string;
}

export default function AppearanceEditor() {
  const { restaurant, setRestaurant } = useAuth();
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'cover' | null>(null);

  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!restaurant) return;
    setForm({
      name: restaurant.name,
      tagline: restaurant.tagline ?? '',
      phone: restaurant.phone ?? '',
      address: restaurant.address ?? '',
      wifi_name: restaurant.wifi_name ?? '',
      wifi_password: restaurant.wifi_password ?? '',
      logo_url: restaurant.logo_url ?? '',
      cover_url: restaurant.cover_url ?? '',
      theme_id: restaurant.theme_id || 'midnight-dark',
      accent_color: restaurant.accent_color || '#F59E0B',
      default_lang: (restaurant.default_lang as Lang) || 'en',
      delivery_url: restaurant.delivery_url ?? '',
    });
  }, [restaurant]);

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2500);
    return () => window.clearTimeout(timer);
  }, [saved]);

  if (!restaurant || !form) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
        Loading restaurant…
      </div>
    );
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSaved(false);
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>, kind: 'logo' | 'cover') {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(kind);
    setError(null);
    try {
      const res = await api.merchant.upload(file, kind === 'logo' ? 'logos' : 'covers');
      update(kind === 'logo' ? 'logo_url' : 'cover_url', res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(null);
      event.target.value = '';
    }
  }

  async function handleSave() {
    if (!form) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.merchant.updateRestaurant({
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        wifi_name: form.wifi_name.trim(),
        wifi_password: form.wifi_password.trim(),
        logo_url: form.logo_url,
        cover_url: form.cover_url,
        theme_id: form.theme_id,
        accent_color: form.accent_color,
        default_lang: form.default_lang,
        delivery_url: form.delivery_url.trim(),
      });
      setRestaurant(res.restaurant);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save appearance');
    } finally {
      setSaving(false);
    }
  }

  const previewRestaurant: Restaurant = {
    ...restaurant,
    name: form.name || restaurant.name,
    tagline: form.tagline,
    phone: form.phone,
    address: form.address,
    logo_url: form.logo_url || null,
    cover_url: form.cover_url || null,
    theme_id: form.theme_id,
    accent_color: form.accent_color,
    default_lang: form.default_lang,
    delivery_url: form.delivery_url || null,
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Appearance</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a theme, tune your accent and preview it live on mobile.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5722] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E64A19] disabled:opacity-60"
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : saved ? <Check size={15} /> : <Save size={15} />}
          {saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      ) : null}

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white">Theme</h2>
            <p className="text-xs text-slate-400">Pick the look that fits your restaurant.</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {THEMES.map((theme) => {
                const active = form.theme_id === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => update('theme_id', theme.id)}
                    className={`rounded-xl border-2 p-3 text-left transition ${
                      active
                        ? 'border-[#FF5722] bg-[#FFF3E0]/60 dark:bg-[#FF5722]/10'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-800/40 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {theme.name}
                      </span>
                      {active ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF5722] text-white">
                          <Check size={12} />
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {theme.description}
                    </p>
                    <div className="mt-2 flex gap-1">
                      {theme.swatches.map((color) => (
                        <span
                          key={color}
                          className="h-4 w-4 rounded-full border border-black/10 dark:border-white/15"
                          style={{ background: color }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white">Brand</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">Logo</p>
                <div className="flex items-center gap-3">
                  {form.logo_url ? (
                    <img
                      src={assetUrl(form.logo_url)}
                      alt="Logo"
                      className="h-14 w-14 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-300 dark:border-slate-700 dark:text-slate-600">
                      <ImageIcon size={20} />
                    </div>
                  )}
                  <input
                    ref={logoRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => handleUpload(event, 'logo')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoRef.current?.click()}
                    disabled={uploading === 'logo'}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {uploading === 'logo' ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Upload size={13} />
                    )}
                    Upload
                  </button>
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Cover image
                </p>
                <div className="flex items-center gap-3">
                  {form.cover_url ? (
                    <img
                      src={assetUrl(form.cover_url)}
                      alt="Cover"
                      className="h-14 w-24 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-24 items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-300 dark:border-slate-700 dark:text-slate-600">
                      <ImageIcon size={20} />
                    </div>
                  )}
                  <input
                    ref={coverRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => handleUpload(event, 'cover')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => coverRef.current?.click()}
                    disabled={uploading === 'cover'}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {uploading === 'cover' ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Upload size={13} />
                    )}
                    Upload
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Accent color
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="color"
                  value={form.accent_color}
                  onChange={(event) => update('accent_color', event.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  value={form.accent_color}
                  onChange={(event) => update('accent_color', event.target.value)}
                  className="input w-28 font-mono text-xs"
                />
                {['#F59E0B', '#F97316', '#16A34A', '#0EA5E9', '#8B5E34', '#E11D48', '#7C3AED'].map(
                  (color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => update('accent_color', color)}
                      className={`h-7 w-7 rounded-full border-2 ${
                        form.accent_color.toLowerCase() === color.toLowerCase()
                          ? 'border-slate-900 dark:border-white'
                          : 'border-white shadow dark:border-slate-800'
                      }`}
                      style={{ background: color }}
                      title={color}
                    />
                  ),
                )}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Restaurant name
                </span>
                <input
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Tagline
                </span>
                <input
                  value={form.tagline}
                  onChange={(event) => update('tagline', event.target.value)}
                  className="input"
                />
              </label>
            </div>

            <label className="mt-3 block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Default language
              </span>
              <select
                value={form.default_lang}
                onChange={(event) => update('default_lang', event.target.value as Lang)}
                className="input"
              >
                {LANGUAGES.map((language) => (
                  <option key={language.id} value={language.id}>
                    {language.label}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white">
              Contact & Guest Wi-Fi
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Phone size={12} /> Phone
                </span>
                <input
                  value={form.phone}
                  onChange={(event) => update('phone', event.target.value)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <MapPin size={12} /> Address
                </span>
                <input
                  value={form.address}
                  onChange={(event) => update('address', event.target.value)}
                  className="input"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Wifi size={12} /> Wi-Fi network
                </span>
                <input
                  value={form.wifi_name}
                  onChange={(event) => update('wifi_name', event.target.value)}
                  className="input"
                  placeholder="Guest_WiFi"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Wifi size={12} /> Wi-Fi password
                </span>
                <input
                  value={form.wifi_password}
                  onChange={(event) => update('wifi_password', event.target.value)}
                  className="input"
                  placeholder="welcome123"
                />
              </label>
            </div>
            <label className="mt-3 block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Delivery URL (adds an “Order Delivery” button)
              </span>
              <input
                value={form.delivery_url}
                onChange={(event) => update('delivery_url', event.target.value)}
                className="input"
                placeholder="https://delivery.example.com/restaurant"
              />
            </label>
          </section>
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <MobilePreview restaurant={previewRestaurant} />
        </div>
      </div>
    </div>
  );
}
