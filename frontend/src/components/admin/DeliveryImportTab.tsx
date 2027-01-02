import { useState } from 'react';
import { Check, Download, Loader2, RefreshCw, Store, UtensilsCrossed } from 'lucide-react';
import { api } from '../../api/client';

interface MissingRestaurant {
  restaurant_id: number;
  restaurant_name: string;
  phone_number: string | null;
  city: string | null;
  is_active: boolean;
  item_count: number;
}

interface MissingItem {
  item_id: number;
  restaurant_id: number;
  restaurant_name: string;
  item_name: string;
  category: string | null;
  price: string | number;
}

export default function DeliveryImportTab({ onImported }: { onImported: () => void }) {
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [restaurants, setRestaurants] = useState<MissingRestaurant[]>([]);
  const [items, setItems] = useState<MissingItem[]>([]);
  const [selectedRests, setSelectedRests] = useState<Set<number>>(new Set());
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  async function checkDiff() {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.admin.deliveryDiff();
      setRestaurants(res.missingRestaurants);
      setItems(res.missingItems);
      setSelectedRests(new Set(res.missingRestaurants.map((r) => r.restaurant_id)));
      setSelectedItems(new Set(res.missingItems.map((i) => i.item_id)));
      setChecked(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check delivery platform');
    } finally {
      setLoading(false);
    }
  }

  function toggleRest(id: number) {
    setSelectedRests((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleItem(id: number) {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleImport() {
    setImporting(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.admin.deliveryImport(
        Array.from(selectedRests),
        Array.from(selectedItems),
      );
      setNotice(
        `Imported ${res.importedRestaurants} restaurant(s) and ${res.importedItems} menu item(s).`,
      );
      onImported();
      await checkDiff();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import selected items');
    } finally {
      setImporting(false);
    }
  }

  const totalSelected = selectedRests.size + selectedItems.size;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Sync from Cibet Delivery
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Scan Cibet Delivery for new restaurants or dishes not yet in QR Menu, and choose which ones to add.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {checked && totalSelected > 0 ? (
            <button
              type="button"
              disabled={importing}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {importing ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              Add Selected ({totalSelected})
            </button>
          ) : null}
          <button
            type="button"
            disabled={loading}
            onClick={checkDiff}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5722] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E64A19] disabled:opacity-50"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            {checked ? 'Re-scan Delivery' : 'Scan Delivery Platform'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg bg-red-50 px-4 py-2.5 text-xs font-medium text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      ) : null}

      {checked && restaurants.length === 0 && items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          Everything in Cibet Delivery is already in QR Menu.
        </div>
      ) : null}

      {restaurants.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2">
            <Store size={16} className="text-[#FF5722]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              New Restaurants ({restaurants.length})
            </h3>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {restaurants.map((r) => {
              const selected = selectedRests.has(r.restaurant_id);
              return (
                <li key={r.restaurant_id} className="flex items-center justify-between gap-3 py-2.5">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleRest(r.restaurant_id)}
                      className="h-4 w-4 rounded border-slate-300 text-[#FF5722] focus:ring-[#FF5722]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {r.restaurant_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ID #{r.restaurant_id} · {r.item_count} dish(es) · {r.phone_number || 'No phone'}
                      </p>
                    </div>
                  </label>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {selected ? <Check size={11} className="text-emerald-500" /> : null}
                    {selected ? 'Will add' : 'Skip'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2">
            <UtensilsCrossed size={16} className="text-[#FF5722]" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              New Dishes for Existing Restaurants ({items.length})
            </h3>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => {
              const selected = selectedItems.has(item.item_id);
              return (
                <li key={item.item_id} className="flex items-center justify-between gap-3 py-2.5">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleItem(item.item_id)}
                      className="h-4 w-4 rounded border-slate-300 text-[#FF5722] focus:ring-[#FF5722]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.item_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {item.restaurant_name} · {item.category || 'Menu'} · ETB{' '}
                        {Number(item.price).toFixed(2)}
                      </p>
                    </div>
                  </label>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {selected ? <Check size={11} className="text-emerald-500" /> : null}
                    {selected ? 'Will add' : 'Skip'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
