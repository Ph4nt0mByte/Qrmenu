import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Eye,
  KeyRound,
  Pencil,
  Power,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { assetUrl } from '../../api/client';
import type { Restaurant } from '../../types';

interface Props {
  restaurants: Restaurant[];
  onEdit: (restaurant: Restaurant) => void;
  onToggle: (restaurant: Restaurant) => void;
  onResetPassword: (restaurant: Restaurant) => void;
  onDelete: (restaurant: Restaurant) => void;
}

function Logo({ restaurant }: { restaurant: Restaurant }) {
  if (restaurant.logo_url) {
    return (
      <img
        src={assetUrl(restaurant.logo_url)}
        alt={restaurant.name}
        className="h-10 w-10 rounded-lg object-cover"
      />
    );
  }
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-amber-400">
      {restaurant.name.charAt(0)}
    </div>
  );
}

function DeliveryBadge({ id }: { id: string | null }) {
  if (!id) {
    return <span className="text-xs text-slate-400">—</span>;
  }
  return (
    <span
      className="inline-flex max-w-[9rem] items-center truncate rounded-md bg-indigo-50 px-2 py-1 font-mono text-[10px] text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300"
      title={id}
    >
      {id.slice(0, 8)}…
    </span>
  );
}

function ActionIcon({
  title,
  onClick,
  children,
  danger,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
        danger
          ? 'border-red-100 text-red-500 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40'
          : 'border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

export default function RestaurantTable({
  restaurants,
  onEdit,
  onToggle,
  onResetPassword,
  onDelete,
}: Props) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Restaurant</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Dishes</th>
              <th className="px-4 py-3 font-semibold">Delivery</th>
              <th className="px-4 py-3 font-semibold">Merchant</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {restaurants.map((restaurant) => (
              <tr key={restaurant.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Logo restaurant={restaurant} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {restaurant.name}
                      </p>
                      <Link
                        to={`/r/${restaurant.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-[#FF5722]"
                      >
                        /r/{restaurant.slug}
                        <ExternalLink size={10} />
                      </Link>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onToggle(restaurant)}
                    className="inline-flex items-center gap-1.5"
                    title="Toggle active status"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        restaurant.is_active ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                    />
                    <span
                      className={`text-xs font-medium ${
                        restaurant.is_active
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {restaurant.is_active ? 'Active' : 'Suspended'}
                    </span>
                  </button>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-1 text-xs font-semibold text-[#FF5722] dark:bg-[#FF5722]/15 dark:text-orange-300">
                    <UtensilsCrossed size={11} /> {restaurant.item_count ?? 0}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <DeliveryBadge id={restaurant.delivery_platform_id} />
                </td>
                <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                  {restaurant.merchant_email ?? '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      to={`/r/${restaurant.slug}`}
                      target="_blank"
                      title="Preview menu"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    >
                      <Eye size={15} />
                    </Link>
                    <ActionIcon title="Edit" onClick={() => onEdit(restaurant)}>
                      <Pencil size={15} />
                    </ActionIcon>
                    <ActionIcon title="Reset password" onClick={() => onResetPassword(restaurant)}>
                      <KeyRound size={15} />
                    </ActionIcon>
                    <ActionIcon title="Toggle active" onClick={() => onToggle(restaurant)}>
                      <Power size={15} />
                    </ActionIcon>
                    <ActionIcon title="Delete" onClick={() => onDelete(restaurant)} danger>
                      <Trash2 size={15} />
                    </ActionIcon>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="grid gap-3 lg:hidden">
        {restaurants.map((restaurant) => (
          <div
            key={restaurant.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start gap-3">
              <Logo restaurant={restaurant} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                  {restaurant.name}
                </p>
                <Link
                  to={`/r/${restaurant.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs text-slate-400"
                >
                  /r/{restaurant.slug} <ExternalLink size={10} />
                </Link>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  restaurant.is_active
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {restaurant.is_active ? 'Active' : 'Suspended'}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-1 font-semibold text-[#FF5722] dark:bg-[#FF5722]/15 dark:text-orange-300">
                <UtensilsCrossed size={11} /> {restaurant.item_count ?? 0} dishes
              </span>
              {restaurant.delivery_platform_id ? (
                <span className="rounded-md bg-indigo-50 px-2 py-1 font-mono text-[10px] text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300">
                  {restaurant.delivery_platform_id.slice(0, 8)}…
                </span>
              ) : null}
              {restaurant.merchant_email ? (
                <span className="truncate">{restaurant.merchant_email}</span>
              ) : null}
            </div>

            <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <ActionIcon title="Edit" onClick={() => onEdit(restaurant)}>
                <Pencil size={15} />
              </ActionIcon>
              <ActionIcon title="Reset password" onClick={() => onResetPassword(restaurant)}>
                <KeyRound size={15} />
              </ActionIcon>
              <ActionIcon title="Toggle active" onClick={() => onToggle(restaurant)}>
                <Power size={15} />
              </ActionIcon>
              <ActionIcon title="Delete" onClick={() => onDelete(restaurant)} danger>
                <Trash2 size={15} />
              </ActionIcon>
              <Link
                to={`/r/${restaurant.slug}`}
                target="_blank"
                className="ml-auto inline-flex items-center gap-1 rounded-lg bg-[#FF5722] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E64A19]"
              >
                <Eye size={14} /> Preview
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
