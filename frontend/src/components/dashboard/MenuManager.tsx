import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  Eye,
  EyeOff,
  Flame,
  Leaf,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { api, assetUrl } from '../../api/client';
import ItemDrawer from './ItemDrawer';
import type { Category, MenuItem } from '../../types';

interface CategoryForm {
  name_en: string;
  name_am: string;
  name_om: string;
  is_visible: boolean;
}

const emptyCategory: CategoryForm = { name_en: '', name_am: '', name_om: '', is_visible: true };

export default function MenuManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [positionDrafts, setPositionDrafts] = useState<Record<string, string>>({});

  const [categoryModal, setCategoryModal] = useState<{ open: boolean; editing: Category | null }>({
    open: false,
    editing: null,
  });
  const [itemDrawer, setItemDrawer] = useState<{
    open: boolean;
    item: MenuItem | null;
    categoryId: string | null;
  }>({ open: false, item: null, categoryId: null });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, itemRes] = await Promise.all([api.categories.list(), api.items.list()]);
      setCategories(catRes.categories);
      setItems(itemRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load menu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const grouped = useMemo(
    () =>
      categories.map((category) => ({
        category,
        items: items.filter((item) => item.category_id === category.id),
      })),
    [categories, items],
  );

  async function persistOrder(next: Category[]) {
    const reindexed = next.map((category, idx) => ({ ...category, sort_order: idx }));
    setCategories(reindexed);
    try {
      await api.categories.reorder(
        reindexed.map((category) => ({ id: category.id, sort_order: category.sort_order })),
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Reorder failed');
      await load();
    }
  }

  async function moveCategory(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    [next[index], next[target]] = [next[target], next[index]];
    setPositionDrafts({});
    await persistOrder(next);
  }

  async function moveCategoryToPosition(categoryId: string, index: number) {
    const raw = (positionDrafts[categoryId] ?? '').trim();
    const targetNumber = Number(raw);

    if (!raw || !Number.isInteger(targetNumber)) {
      setNotice('Type a position number first.');
      return;
    }
    if (targetNumber < 1 || targetNumber > categories.length) {
      setNotice(`Choose a position between 1 and ${categories.length}.`);
      return;
    }

    const targetIndex = targetNumber - 1;
    setPositionDrafts((prev) => ({ ...prev, [categoryId]: '' }));

    if (targetIndex === index) return;

    const next = [...categories];
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    await persistOrder(next);
  }

  async function toggleCategoryVisibility(category: Category) {
    try {
      setCategories((prev) =>
        prev.map((c) => (c.id === category.id ? { ...c, is_visible: !c.is_visible } : c)),
      );
      await api.categories.update(category.id, { is_visible: !category.is_visible });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Update failed');
      await load();
    }
  }

  async function toggleAvailability(item: MenuItem) {
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, is_available: !i.is_available } : i)),
    );
    try {
      await api.items.update(item.id, { is_available: !item.is_available });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Update failed');
      await load();
    }
  }

  async function deleteCategory(category: Category) {
    if (
      !window.confirm(
        `Delete category "${category.name_en}" and all of its dishes? This cannot be undone.`,
      )
    ) {
      return;
    }
    try {
      await api.categories.remove(category.id);
      setNotice('Category deleted');
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Menu</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organise categories and dishes. Changes go live instantly.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryModal({ open: true, editing: null })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus size={15} /> Add category
          </button>
          <button
            type="button"
            onClick={() =>
              setItemDrawer({
                open: true,
                item: null,
                categoryId: categories[0]?.id ?? null,
              })
            }
            disabled={categories.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5722] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E64A19] disabled:opacity-50"
          >
            <Plus size={15} /> Add dish
          </button>
        </div>
      </div>

      {notice ? (
        <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 px-4 py-2.5 text-xs font-medium text-orange-800 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-300">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
          {error}
          <button type="button" onClick={load} className="ml-2 font-semibold underline">
            Retry
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <UtensilsCrossed size={30} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
            Your menu is empty
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Start by adding a category like “Starters” or “Main dishes”.
          </p>
          <button
            type="button"
            onClick={() => setCategoryModal({ open: true, editing: null })}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#FF5722] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A19]"
          >
            <Plus size={14} /> Add your first category
          </button>
        </div>
      ) : (
        <>
          <p className="mt-4 flex items-start gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <CornerDownLeft size={12} className="mt-0.5 shrink-0" />
            Type a category&apos;s target position number and press Enter to swap the two
            categories. The arrows still move a category one step.
          </p>
          <div className="mt-3 space-y-5">
          {grouped.map(({ category, items: catItems }, index) => (
            <section
              key={category.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 border-b border-slate-100 px-3 py-3 dark:border-slate-800 sm:px-4">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF5722] text-[11px] font-bold text-white"
                  title={`Position ${index + 1} of ${grouped.length}`}
                >
                  {index + 1}
                </span>
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => moveCategory(index, -1)}
                    disabled={index === 0}
                    className="text-slate-300 hover:text-slate-600 disabled:opacity-30"
                    title="Move up one"
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCategory(index, 1)}
                    disabled={index === grouped.length - 1}
                    className="text-slate-300 hover:text-slate-600 disabled:opacity-30"
                    title="Move down one"
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                    {category.name_en}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {catItems.length} {catItems.length === 1 ? 'dish' : 'dishes'}
                    {!category.is_visible ? ' · hidden' : ''}
                  </p>
                </div>
                <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
                  <div
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-slate-700 dark:bg-slate-800"
                    title={`Type a position from 1 to ${grouped.length} and press Enter`}
                  >
                    <label
                      htmlFor={`category-position-${category.id}`}
                      className="text-[10px] font-semibold uppercase tracking-wide text-slate-400"
                    >
                      Move to
                    </label>
                    <input
                      id={`category-position-${category.id}`}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={grouped.length}
                      value={positionDrafts[category.id] ?? ''}
                      onChange={(event) =>
                        setPositionDrafts((prev) => ({
                          ...prev,
                          [category.id]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          void moveCategoryToPosition(category.id, index);
                        }
                      }}
                      placeholder={`1-${grouped.length}`}
                      aria-label={`Move ${category.name_en} to position`}
                      className="w-12 rounded-md border-0 bg-white px-1 py-0.5 text-center text-xs font-semibold text-slate-700 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-[#FF5722] dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => void moveCategoryToPosition(category.id, index)}
                      title="Move to this position (Enter)"
                      className="flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-white hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                    >
                      <CornerDownLeft size={12} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCategoryVisibility(category)}
                    title={category.is_visible ? 'Hide category' : 'Show category'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {category.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryModal({ open: true, editing: category })}
                    title="Edit category"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(category)}
                    title="Delete category"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-100 text-red-500 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setItemDrawer({ open: true, item: null, categoryId: category.id })
                    }
                    className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Plus size={13} /> Dish
                  </button>
                </div>
              </div>

              {catItems.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-400">
                  No dishes in this category yet.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {catItems.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                      {item.image_url ? (
                        <img
                          src={assetUrl(item.image_url)}
                          alt={item.name_en}
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                          {item.name_en.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {item.name_en}
                          </p>
                          {item.is_popular ? (
                            <Star size={11} className="text-amber-500" fill="#F59E0B" />
                          ) : null}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            {item.currency} {Number(item.price).toFixed(2)}
                          </span>
                          {item.is_fasting ? (
                            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                              <Leaf size={9} /> Fasting
                            </span>
                          ) : null}
                          {item.is_spicy ? (
                            <span className="inline-flex items-center gap-0.5 text-red-500 dark:text-red-400">
                              <Flame size={9} /> Spicy
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleAvailability(item)}
                          title={item.is_available ? 'Mark sold out' : 'Mark available'}
                          className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                            item.is_available ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                              item.is_available ? 'left-[22px]' : 'left-0.5'
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setItemDrawer({ open: true, item, categoryId: item.category_id })
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          title="Edit dish"
                        >
                          <Pencil size={14} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          </div>
        </>
      )}

      {categoryModal.open ? (
        <CategoryModal
          editing={categoryModal.editing}
          onClose={() => setCategoryModal({ open: false, editing: null })}
          onSaved={async () => {
            setCategoryModal({ open: false, editing: null });
            setNotice('Category saved');
            await load();
          }}
        />
      ) : null}

      <ItemDrawer
        open={itemDrawer.open}
        item={itemDrawer.item}
        categories={categories}
        defaultCategoryId={itemDrawer.categoryId}
        onClose={() => setItemDrawer({ open: false, item: null, categoryId: null })}
        onSaved={async () => {
          setNotice('Dish saved');
          await load();
        }}
      />
    </div>
  );
}

function CategoryModal({
  editing,
  onClose,
  onSaved,
}: {
  editing: Category | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<CategoryForm>(
    editing
      ? {
          name_en: editing.name_en,
          name_am: editing.name_am ?? '',
          name_om: editing.name_om ?? '',
          is_visible: editing.is_visible,
        }
      : emptyCategory,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const payload = {
      name_en: form.name_en.trim(),
      name_am: form.name_am.trim(),
      name_om: form.name_om.trim(),
      is_visible: form.is_visible,
    };
    try {
      if (editing) {
        await api.categories.update(editing.id, payload);
      } else {
        await api.categories.create(payload);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-fade-in dark:border dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          {editing ? 'Edit category' : 'New category'}
        </h2>
        <p className="text-xs text-slate-400">Names are shown in the selected language.</p>

        <div className="mt-4 space-y-2.5">
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase text-slate-400">
              English
            </span>
            <input
              required
              autoFocus
              value={form.name_en}
              onChange={(event) => setForm((prev) => ({ ...prev, name_en: event.target.value }))}
              className="input"
              placeholder="Main dishes"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase text-slate-400">
              Amharic
            </span>
            <input
              value={form.name_am}
              onChange={(event) => setForm((prev) => ({ ...prev, name_am: event.target.value }))}
              className="input"
              placeholder="ዋና ምግቦች"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase text-slate-400">
              Afaan Oromoo
            </span>
            <input
              value={form.name_om}
              onChange={(event) => setForm((prev) => ({ ...prev, name_om: event.target.value }))}
              className="input"
              placeholder="Nyaata guddaa"
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Visible on public menu
            </span>
            <input
              type="checkbox"
              checked={form.is_visible}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, is_visible: event.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-[#FF5722] focus:ring-[#FF5722]"
            />
          </label>
        </div>

        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/40 dark:text-red-400">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5722] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A19] disabled:opacity-60"
          >
            {submitting ? <Loader2 size={13} className="animate-spin" /> : null}
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
