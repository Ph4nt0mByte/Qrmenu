import { Flame, Leaf, Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  withAlpha,
  type MenuThemeProps,
} from '../../themes/themes';

function Thumb({ item, accent }: { item: MenuItem; accent: string }) {
  const src = assetUrl(item.image_url);
  if (!src) {
    return (
      <div
        className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl text-lg font-semibold"
        style={{ backgroundColor: withAlpha(accent, 0.08), color: accent }}
      >
        {itemName(item, 'en').charAt(0)}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={item.name_en}
      loading="lazy"
      className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover ring-1 ring-stone-200/80"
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
    <div className="min-h-screen bg-[#FAFAF7] text-[#1C1917]">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-stone-200/70 bg-[#FAFAF7]/95 backdrop-blur"
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-white text-lg font-semibold text-[#1C1917]">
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

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[21px] font-semibold leading-tight tracking-[-0.02em] text-[#1C1917]">
              {restaurant.name}
            </h1>
            {metaParts.length > 0 ? (
              <p className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-[0.16em] text-stone-400">
                {metaParts.join(' · ')}
              </p>
            ) : null}
          </div>

          {table ? (
            <span className="shrink-0 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
              Table {table}
            </span>
          ) : null}
        </header>

        {toolbar}
      </div>

      <main className="mx-auto max-w-2xl px-4 pb-24 pt-1">
        {filtered.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-sm text-stone-500">
            No dishes match your search or filters.
          </div>
        ) : (
          <div className="divide-y divide-stone-200/70">
            {filtered.map(({ category, items }, index) => (
              <section
                key={category.id}
                data-category-section={category.id}
                className="py-5 first:pt-4"
              >
                <div className="mb-1 flex items-center gap-3">
                  <span className="text-[10px] font-semibold tabular-nums tracking-[0.12em] text-stone-400">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#1C1917]">
                    {categoryName(category, lang)}
                  </h2>
                  <span className="h-px flex-1 bg-stone-200" />
                  <span className="text-[10px] font-medium tabular-nums text-stone-400">
                    {items.length}
                  </span>
                </div>

                <ul>
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className={`group flex w-full items-center gap-4 py-3.5 text-left transition active:opacity-70 ${
                          item.is_available ? '' : 'opacity-45'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-[15px] font-medium leading-snug text-[#1C1917]">
                              {itemName(item, lang)}
                            </p>
                            {item.is_popular ? (
                              <Star
                                size={11}
                                className="shrink-0"
                                style={{ color: accent }}
                                fill={accent}
                              />
                            ) : null}
                          </div>

                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-stone-500">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}

                          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span
                              className="text-[13px] font-semibold tabular-nums"
                              style={{ color: accent }}
                            >
                              {formatPrice(item.price, item.currency)}
                            </span>
                            {item.is_fasting ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                                <Leaf size={10} /> Fasting
                              </span>
                            ) : null}
                            {item.is_spicy ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-red-600">
                                <Flame size={10} /> Spicy
                              </span>
                            ) : null}
                            {!item.is_available ? (
                              <span className="rounded-full bg-stone-200/70 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                                Sold out
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <Thumb item={item} accent={accent} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
