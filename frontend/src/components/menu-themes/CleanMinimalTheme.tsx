import { Flame, Leaf, Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  type MenuThemeProps,
} from '../../themes/themes';

function Thumb({ item }: { item: MenuItem }) {
  const src = assetUrl(item.image_url);
  if (!src) {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-stone-100 text-base font-semibold text-stone-400">
        {itemName(item, 'en').charAt(0)}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={item.name_en}
      loading="lazy"
      className="h-16 w-16 shrink-0 rounded-xl border border-stone-200 object-cover"
    />
  );
}

export default function CleanMinimalTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const metaParts = [restaurant.tagline, restaurant.address].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917]">
      <header className="mx-auto max-w-2xl px-4 pb-4 pt-7 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-stone-200 bg-white text-lg font-bold text-[#1C1917] shadow-sm">
          {restaurant.logo_url ? (
            <img
              src={assetUrl(restaurant.logo_url)}
              alt={`${restaurant.name} logo`}
              className="h-full w-full object-cover"
            />
          ) : (
            restaurant.name.charAt(0).toUpperCase()
          )}
        </div>

        <h1 className="text-xl font-bold tracking-tight text-[#1C1917]">{restaurant.name}</h1>
        {metaParts.length > 0 ? (
          <p className="mt-1 text-xs text-stone-500">{metaParts.join(' · ')}</p>
        ) : null}
        {table ? (
          <span className="mt-2 inline-block rounded-full border border-stone-200 bg-white px-3 py-0.5 text-[11px] font-medium text-stone-600">
            Table {table}
          </span>
        ) : null}
      </header>

      {toolbar}

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id}>
              <div className="mb-2.5 flex items-baseline justify-between">
                <h2 className="text-sm font-bold tracking-tight text-[#1C1917]">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-xs text-stone-400">{items.length}</span>
              </div>

              <ul className="space-y-2.5">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E7E5E4] bg-white p-3.5 text-left transition active:scale-[0.99] ${
                        item.is_available ? 'hover:border-stone-300' : 'opacity-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-[#1C1917]">
                            {itemName(item, lang)}
                          </p>
                          {item.is_popular ? (
                            <Star size={12} className="shrink-0" style={{ color: accent }} />
                          ) : null}
                        </div>

                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500">
                          {itemDescription(item, lang)}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold tabular-nums text-[#1C1917]">
                            {formatPrice(item.price, item.currency)}
                          </span>
                          {item.is_fasting ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                              <Leaf size={10} /> Fasting
                            </span>
                          ) : null}
                          {item.is_spicy ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-600">
                              <Flame size={10} /> Spicy
                            </span>
                          ) : null}
                          {!item.is_available ? (
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-500">
                              Sold out
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <Thumb item={item} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
