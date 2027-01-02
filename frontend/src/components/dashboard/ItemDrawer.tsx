import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Flame, ImagePlus, Leaf, Loader2, Star, Trash2, Upload, X } from 'lucide-react';
import { ApiError, api, assetUrl } from '../../api/client';
import type { Category, MenuItem } from '../../types';

interface Props {
  open: boolean;
  item: MenuItem | null;
  categories: Category[];
  defaultCategoryId?: string | null;
  onClose: () => void;
  onSaved: () => void;
}

interface FormState {
  category_id: string;
  name_en: string;
  name_am: string;
  name_om: string;
  description_en: string;
  description_am: string;
  description_om: string;
  price: string;
  currency: string;
  image_url: string;
  is_fasting: boolean;
  is_spicy: boolean;
  is_popular: boolean;
  is_available: boolean;
}

export default function ItemDrawer({
  open,
  item,
  categories,
  defaultCategoryId,
  onClose,
  onSaved,
}: Props) {
  const editing = Boolean(item);
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>({
    category_id: '',
    name_en: '',
    name_am: '',
    name_om: '',
    description_en: '',
    description_am: '',
    description_om: '',
    price: '',
    currency: 'ETB',
    image_url: '',
    is_fasting: false,
    is_spicy: false,
    is_popular: false,
    is_available: true,
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (item) {
      setForm({
        category_id: item.category_id,
        name_en: item.name_en,
        name_am: item.name_am ?? '',
        name_om: item.name_om ?? '',
        description_en: item.description_en ?? '',
        description_am: item.description_am ?? '',
        description_om: item.description_om ?? '',
        price: String(item.price),
        currency: item.currency || 'ETB',
        image_url: item.image_url ?? '',
        is_fasting: item.is_fasting,
        is_spicy: item.is_spicy,
        is_popular: item.is_popular,
        is_available: item.is_available,
      });
    } else {
      setForm((prev) => ({
        category_id: defaultCategoryId ?? categories[0]?.id ?? '',
        name_en: '',
        name_am: '',
        name_om: '',
        description_en: '',
        description_am: '',
        description_om: '',
        price: '',
        currency: 'ETB',
        image_url: '',
        is_fasting: false,
        is_spicy: false,
        is_popular: false,
        is_available: true,
      }));
    }
  }, [open, item, defaultCategoryId, categories]);

  if (!open) return null;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await api.merchant.upload(file, 'items');
      update('image_url', res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!form.category_id) {
      setError('Please choose a category first.');
      return;
    }
    setSubmitting(true);

    const payload: Record<string, unknown> = {
      category_id: form.category_id,
      name_en: form.name_en.trim(),
      name_am: form.name_am.trim(),
      name_om: form.name_om.trim(),
      description_en: form.description_en.trim(),
      description_am: form.description_am.trim(),
      description_om: form.description_om.trim(),
      price: Number(form.price) || 0,
      currency: form.currency || 'ETB',
      image_url: form.image_url,
      is_fasting: form.is_fasting,
      is_spicy: form.is_spicy,
      is_popular: form.is_popular,
      is_available: form.is_available,
    };

    try {
      if (editing && item) {
        await api.items.update(item.id, payload);
      } else {
        await api.items.create(payload);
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
        setError(err instanceof Error ? err.message : 'Failed to save item');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!item) return;
    if (!window.confirm(`Delete "${item.name_en}"?`)) return;
    try {
      await api.items.remove(item.id);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-slide-up dark:bg-slate-900 sm:animate-fade-in">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {editing ? 'Edit dish' : 'Add dish'}
            </h2>
            <p className="text-xs text-slate-400">English, Amharic & Afaan Oromoo</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Category
              </span>
              <select
                value={form.category_id}
                onChange={(event) => update('category_id', event.target.value)}
                className="input"
                required
              >
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name_en}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Dish name
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                <LangInput label="EN" value={form.name_en} onChange={(v) => update('name_en', v)} required />
                <LangInput label="AM" value={form.name_am} onChange={(v) => update('name_am', v)} />
                <LangInput label="OM" value={form.name_om} onChange={(v) => update('name_om', v)} />
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Description
              </p>
              <div className="grid gap-2">
                <LangTextarea label="EN" value={form.description_en} onChange={(v) => update('description_en', v)} />
                <LangTextarea label="AM" value={form.description_am} onChange={(v) => update('description_am', v)} />
                <LangTextarea label="OM" value={form.description_om} onChange={(v) => update('description_om', v)} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Price
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={form.price}
                  onChange={(event) => update('price', event.target.value)}
                  className="input"
                  placeholder="0.00"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Currency
                </span>
                <input
                  value={form.currency}
                  onChange={(event) => update('currency', event.target.value.toUpperCase())}
                  className="input"
                  maxLength={8}
                />
              </label>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Photo
              </p>
              <div className="flex items-center gap-3">
                {form.image_url ? (
                  <div className="relative">
                    <img
                      src={assetUrl(form.image_url)}
                      alt="Dish"
                      className="h-20 w-20 rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => update('image_url', '')}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-white"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-dashed border-slate-300 text-slate-300 dark:border-slate-700 dark:text-slate-600">
                    <ImagePlus size={22} />
                  </div>
                )}
                <div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    {uploading ? 'Uploading…' : 'Upload image'}
                  </button>
                  <p className="mt-1 text-[10px] text-slate-400">JPEG, PNG or WebP · max 5MB</p>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tags
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Toggle
                  active={form.is_fasting}
                  onClick={() => update('is_fasting', !form.is_fasting)}
                  icon={<Leaf size={14} />}
                  label="Fasting"
                  activeClass="border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                />
                <Toggle
                  active={form.is_spicy}
                  onClick={() => update('is_spicy', !form.is_spicy)}
                  icon={<Flame size={14} />}
                  label="Spicy"
                  activeClass="border-red-300 bg-red-50 text-red-600 dark:border-red-700 dark:bg-red-950/50 dark:text-red-300"
                />
                <Toggle
                  active={form.is_popular}
                  onClick={() => update('is_popular', !form.is_popular)}
                  icon={<Star size={14} />}
                  label="Popular"
                  activeClass="border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                />
                <Toggle
                  active={form.is_available}
                  onClick={() => update('is_available', !form.is_available)}
                  icon={<UtensilsIcon />}
                  label="Available"
                  activeClass="border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                />
              </div>
            </div>

            {error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/40 dark:text-red-400">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
            {editing ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <Trash2 size={14} /> Delete
              </button>
            ) : null}
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || categories.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[#FF5722] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A19] disabled:opacity-60"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : null}
                {editing ? 'Save dish' : 'Add dish'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function UtensilsIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 2v7c0 1.1.9 2 2 2h0a2 2 0 0 0 2-2V2M5 2v20M17 2c-1.7 0-3 2-3 5s1.3 5 3 5v10" />
    </svg>
  );
}

function LangInput({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className="input"
      />
    </label>
  );
}

function LangTextarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={2}
        className="input resize-none"
      />
    </label>
  );
}

function Toggle({
  active,
  onClick,
  icon,
  label,
  activeClass,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  activeClass: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
        active ? activeClass : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}
