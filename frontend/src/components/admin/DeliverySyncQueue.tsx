import { useCallback, useEffect, useState } from 'react';
import { Check, Loader2, RefreshCw, X } from 'lucide-react';
import { api } from '../../api/client';

interface SyncItem {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  delivery_platform_id: string | null;
  item_id: string | null;
  action: 'UPSERT' | 'DELETE';
  item_name: string;
  price: string | number | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
}

export default function DeliverySyncQueue({ onCountChange }: { onCountChange?: (n: number) => void }) {
  const [items, setItems] = useState<SyncItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.admin.listSyncQueue('PENDING');
      setItems(res.items);
      onCountChange?.(res.items.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sync queue');
    } finally {
      setLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAction(id: string, kind: 'approve' | 'reject') {
    setBusyId(id);
    setError(null);
    try {
      if (kind === 'approve') {
        await api.admin.approveSync(id);
      } else {
        await api.admin.rejectSync(id);
      }
      setItems((prev) => {
        const next = prev.filter((item) => item.id !== id);
        onCountChange?.(next.length);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${kind}`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Pending Delivery Syncs</h2>
          <p className="text-xs text-slate-500">
            Approve restaurant menu changes to push them live to Cibet Delivery.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {error ? (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-slate-400">
          <Loader2 size={20} className="animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-400">
          No pending menu changes to review.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      item.action === 'DELETE'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.action === 'DELETE' ? 'Delete' : 'Add / Edit'}
                  </span>
                  <p className="truncate text-sm font-semibold text-slate-900">{item.item_name}</p>
                  {item.price != null ? (
                    <span className="text-xs font-semibold text-slate-500">
                      ETB {Number(item.price).toFixed(2)}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {item.restaurant_name} · Delivery ID #{item.delivery_platform_id} ·{' '}
                  {new Date(item.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleAction(item.id, 'reject')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <X size={13} /> Reject
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleAction(item.id, 'approve')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {busyId === item.id ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Check size={13} />
                  )}
                  Approve
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
