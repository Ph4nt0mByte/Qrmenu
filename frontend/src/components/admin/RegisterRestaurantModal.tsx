import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { ImageIcon, Loader2, Sparkles, Store, Upload, UserRound, X } from 'lucide-react';
import { ApiError, api, assetUrl } from '../../api/client';
import type { Restaurant } from '../../types';

interface Props {
  open: boolean;
  restaurant?: Restaurant | null;
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  name: string;
  slug: string;
  tagline: string;
  phone: string;
  address: string;
  latitude: string;
  longitude: string;
  logo_url: string;
  delivery_platform_id: string;
  merchantName: string;
  merchantPassword: string;
  is_active: boolean;
}

const emptyForm: FormState = {
  name: '',
  slug: '',
  tagline: '',
  phone: '',
  address: '',
  latitude: '',
  longitude: '',
  logo_url: '',
  delivery_platform_id: '',
  merchantName: '',
  merchantPassword: '',
  is_active: true,
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function randomPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$';
  let out = '';
  for (let i = 0; i < 12; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export default function RegisterRestaurantModal({ open, restaurant, onClose, onSaved }: Props) {
  const editing = Boolean(restaurant);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowPassword(false);
    if (restaurant) {
      setForm({
        name: restaurant.name,
        slug: restaurant.slug,
        tagline: restaurant.tagline ?? '',
        phone: (restaurant.phone ?? '').replace(/^\+?251\s*/, ''),
        address: restaurant.address ?? '',
        latitude: restaurant.latitude != null ? String(restaurant.latitude) : '',
        longitude: restaurant.longitude != null ? String(restaurant.longitude) : '',
        logo_url: restaurant.logo_url ?? '',
        delivery_platform_id: restaurant.delivery_platform_id ?? '',
        merchantName: '',
        merchantPassword: '',
        is_active: restaurant.is_active,
      });
      setSlugTouched(true);
    } else {
      setForm({ ...emptyForm, merchantPassword: randomPassword() });
      setSlugTouched(false);
    }
  }, [open, restaurant]);

  if (!open) return null;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'name' && !editing && !slugTouched) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  async function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError(null);
    try {
      const { url } = await api.admin.upload(file);
      update('logo_url', url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logo upload failed');
    } finally {
      setUploadingLogo(false);
      event.target.value = '';
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      tagline: form.tagline.trim(),
      phone: form.phone.trim() ? `+251 ${form.phone.trim()}` : '',
      address: form.address.trim(),
      latitude: form.latitude.trim() === '' ? null : Number(form.latitude),
      longitude: form.longitude.trim() === '' ? null : Number(form.longitude),
      logo_url: form.logo_url.trim(),
      delivery_platform_id: form.delivery_platform_id.trim(),
    };

    try {
      if (editing && restaurant) {
        payload.is_active = form.is_active;
        await api.admin.updateRestaurant(restaurant.id, payload);
      } else {
        payload.merchantName = form.merchantName.trim();
        payload.merchantPhone = `+251 ${form.phone.trim()}`;
        payload.merchantPassword = form.merchantPassword;
        await api.admin.createRestaurant(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const detail =
          Array.isArray(err.details) && err.details.length > 0
            ? ` (${(err.details as { message: string }[]).map((d) => d.message).join(', ')})`
            : '';
        setError(`${err.message}${detail}`);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to save restaurant');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 backdrop-blur-sm sm:items-center">
      <div className="relative my-4 w-full max-w-xl rounded-2xl bg-white shadow-2xl animate-fade-in dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF5722] text-white">
              <Store size={16} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit restaurant' : 'Register restaurant'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {editing ? 'Update profile & access' : 'Create restaurant and merchant login'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 px-5 py-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
            {form.logo_url ? (
              <img
                src={assetUrl(form.logo_url)}
                alt="Logo"
                className="h-10 w-10 rounded-lg object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                <ImageIcon size={18} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Restaurant logo
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {form.logo_url ? 'Logo uploaded' : 'Optional — converted to WebP'}
              </p>
            </div>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {uploadingLogo ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
              Upload
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Restaurant name" required>
              <input
                required
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                className="input"
                placeholder="Caramel Kitchen"
              />
            </Field>
            <Field label="Public slug" required hint={`/r/${form.slug || 'slug'}`}>
              <input
                required
                value={form.slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  update('slug', slugify(event.target.value));
                }}
                className="input"
                placeholder="caramel-kitchen"
              />
            </Field>
            <Field label="Phone" required={!editing} hint={!editing ? 'Used for login' : undefined}>
              <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 focus-within:border-[#FF5722] focus-within:ring-2 focus-within:ring-[#FF5722]/20 dark:border-slate-700 dark:bg-slate-900">
                <span className="select-none border-r border-slate-200 bg-slate-100 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  +251
                </span>
                <input
                  required={!editing}
                  value={form.phone}
                  onChange={(event) => update('phone', event.target.value.replace(/[^\d\s-]/g, ''))}
                  className="w-full bg-transparent px-2.5 py-2 text-sm outline-none dark:text-slate-100"
                  placeholder="91 234 5678"
                />
              </div>
            </Field>
            <Field label="Tagline" hint="Optional">
              <input
                value={form.tagline}
                onChange={(event) => update('tagline', event.target.value)}
                className="input"
                placeholder="Authentic Ethiopian flavors"
              />
            </Field>
            <Field label="Address">
              <input
                value={form.address}
                onChange={(event) => update('address', event.target.value)}
                className="input"
                placeholder="Bole, Addis Ababa"
              />
            </Field>
            <Field label="Delivery platform ID" hint="Optional (e.g. 42)">
              <input
                value={form.delivery_platform_id}
                onChange={(event) => update('delivery_platform_id', event.target.value)}
                className="input font-mono text-xs"
                placeholder="42"
              />
            </Field>
            <Field label="Latitude" hint="e.g. 9.0192">
              <input
                type="number"
                step="any"
                min={-90}
                max={90}
                value={form.latitude}
                onChange={(event) => update('latitude', event.target.value)}
                className="input font-mono"
                placeholder="9.019200"
              />
            </Field>
            <Field label="Longitude" hint="e.g. 38.7525">
              <input
                type="number"
                step="any"
                min={-180}
                max={180}
                value={form.longitude}
                onChange={(event) => update('longitude', event.target.value)}
                className="input font-mono"
                placeholder="38.752500"
              />
            </Field>
          </div>

          {!editing ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <UserRound size={14} /> Merchant login
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Field label="Contact name" required>
                  <input
                    required
                    value={form.merchantName}
                    onChange={(event) => update('merchantName', event.target.value)}
                    className="input"
                    placeholder="Selam Tadesse"
                  />
                </Field>
                <Field label="Temporary password" required>
                  <div className="flex gap-2">
                    <input
                      required
                      type={showPassword ? 'text' : 'password'}
                      value={form.merchantPassword}
                      onChange={(event) => update('merchantPassword', event.target.value)}
                      className="input font-mono"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        update('merchantPassword', randomPassword());
                        setShowPassword(true);
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Sparkles size={13} /> Gen
                    </button>
                  </div>
                </Field>
              </div>
            </div>
          ) : (
            <label className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-700">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Restaurant is active
              </span>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => update('is_active', event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#FF5722] focus:ring-[#FF5722]"
              />
            </label>
          )}

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/40 dark:text-red-400">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#FF5722] px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#E64A19] disabled:opacity-60"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
              {editing ? 'Save changes' : 'Create restaurant'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
        {required ? <span className="text-red-500">*</span> : null}
        {hint ? <span className="ml-auto text-[10px] font-normal text-slate-400">{hint}</span> : null}
      </span>
      {children}
    </label>
  );
}
