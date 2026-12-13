import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Loader2,
  LogOut,
  Plus,
  QrCode,
  Search,
  Store,
  UtensilsCrossed,
} from 'lucide-react';
import { api } from '../api/client';
import DeliverySyncQueue from '../components/admin/DeliverySyncQueue';
import RegisterRestaurantModal from '../components/admin/RegisterRestaurantModal';
import RestaurantTable from '../components/admin/RestaurantTable';
import { useAuth } from '../context/AuthContext';
import type { Restaurant } from '../types';

export default function AdminPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'suspended'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Restaurant | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<'restaurants' | 'sync'>('restaurants');
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.admin.listRestaurants();
      setRestaurants(data.restaurants);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load restaurants');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    api.admin
      .listSyncQueue('PENDING')
      .then((res) => setPendingSyncCount(res.items.length))
      .catch(() => {});
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return restaurants.filter((restaurant) => {
      const matchesQuery =
        !query ||
        restaurant.name.toLowerCase().includes(query) ||
        restaurant.slug.toLowerCase().includes(query) ||
        (restaurant.merchant_email ?? '').toLowerCase().includes(query);
      const matchesStatus =
        status === 'all' ||
        (status === 'active' && restaurant.is_active) ||
        (status === 'suspended' && !restaurant.is_active);
      return matchesQuery && matchesStatus;
    });
  }, [restaurants, search, status]);

  const metrics = useMemo(() => {
    const total = restaurants.length;
    const active = restaurants.filter((restaurant) => restaurant.is_active).length;
    const dishes = restaurants.reduce((sum, restaurant) => sum + (restaurant.item_count ?? 0), 0);
    const delivery = restaurants.filter((restaurant) => restaurant.delivery_platform_id).length;
    return { total, active, dishes, delivery };
  }, [restaurants]);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(restaurant: Restaurant) {
    setEditing(restaurant);
    setModalOpen(true);
  }

  async function toggleActive(restaurant: Restaurant) {
    try {
      await api.admin.updateRestaurant(restaurant.id, { is_active: !restaurant.is_active });
      setNotice(restaurant.is_active ? 'Restaurant suspended' : 'Restaurant activated');
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Update failed');
    }
  }

  async function resetPassword(restaurant: Restaurant) {
    const next = window.prompt(
      `Set a new password for ${restaurant.name} (min 6 characters):`,
      '',
    );
    if (next === null) return;
    if (next.length < 6) {
      setNotice('Password must be at least 6 characters');
      return;
    }
    try {
      await api.admin.updateRestaurant(restaurant.id, { merchantPassword: next });
      setNotice('Merchant password updated');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Password reset failed');
    }
  }

  async function removeRestaurant(restaurant: Restaurant) {
    const confirmed = window.confirm(
      `Delete "${restaurant.name}" permanently? This removes all menu data and the merchant account.`,
    );
    if (!confirmed) return;
    try {
      await api.admin.deleteRestaurant(restaurant.id);
      setNotice('Restaurant deleted');
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const cards = [
    { label: 'Total Restaurants', value: metrics.total, icon: Store, color: 'bg-slate-900 text-amber-400' },
    { label: 'Active Menus', value: metrics.active, icon: Activity, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Total Dishes', value: metrics.dishes, icon: UtensilsCrossed, color: 'bg-amber-50 text-amber-600' },
    { label: 'Delivery Linked', value: metrics.delivery, icon: QrCode, color: 'bg-indigo-50 text-indigo-600' },
  ];

  return (
    <div className="min-h-screen bg-slate-100/70">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
            <QrCode size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">QR Menu</p>
            <p className="text-[11px] text-slate-400">Super Admin</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold text-slate-700">{user?.name}</p>
              <p className="text-[11px] text-slate-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Restaurants</h1>
            <p className="text-xs text-slate-500">Manage tenants, menus and delivery bridges.</p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <Plus size={16} /> Register restaurant
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.color}`}>
                <card.icon size={17} />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{card.value}</p>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                {card.label}
              </p>
            </div>
          ))}
        </div>

        {notice ? (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
            {notice}
          </div>
        ) : null}

        <div className="mt-5 flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setTab('restaurants')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'restaurants'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Restaurants ({restaurants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sync')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === 'sync'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Delivery Sync
            {pendingSyncCount > 0 ? (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-black">
                {pendingSyncCount}
              </span>
            ) : null}
          </button>
        </div>

        {tab === 'sync' ? (
          <div className="mt-4">
            <DeliverySyncQueue onCountChange={setPendingSyncCount} />
          </div>
        ) : (
          <>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
            <Search size={15} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, slug or merchant email…"
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            {(['all', 'active', 'suspended'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatus(option)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  status === option
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-20 text-slate-400">
              <Loader2 size={20} className="mr-2 animate-spin" /> Loading restaurants…
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-600">
              {error}
              <button
                type="button"
                onClick={load}
                className="ml-2 font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center">
              <Store size={28} className="mx-auto text-slate-300" />
              <p className="mt-3 text-sm font-semibold text-slate-600">No restaurants found</p>
              <p className="mt-1 text-xs text-slate-400">
                {restaurants.length === 0
                  ? 'Register your first restaurant to get started.'
                  : 'Try adjusting your search or status filter.'}
              </p>
            </div>
          ) : (
            <RestaurantTable
              restaurants={filtered}
              onEdit={openEdit}
              onToggle={toggleActive}
              onResetPassword={resetPassword}
              onDelete={removeRestaurant}
            />
          )}
        </div>
          </>
        )}
      </main>

      <RegisterRestaurantModal
        open={modalOpen}
        restaurant={editing}
        onClose={() => setModalOpen(false)}
        onSaved={load}
      />
    </div>
  );
}
