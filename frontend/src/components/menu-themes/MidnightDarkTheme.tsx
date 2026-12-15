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

function Thumb({ item }: { item: MenuItem }) {
  const src = assetUrl(item.image_url);
  if (!src) {
    return (
      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-lg font-bold text-white/35">
        {itemName(item, 'en').charAt(0)}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={item.name_en}
      loading="lazy"
      className="h-20 w-20 shrink-0 rounded-xl border border-white/10 object-cover"
    />
  );
}

export default function MidnightDarkTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const subtitleParts = [restaurant.tagline, restaurant.address].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#09090B] text-slate-100">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-white/10 bg-[#09090B]/95 backdrop-blur"
      >
      <header
        className="relative px-4 pb-3 pt-4"
        style={{
          background: restaurant.cover_url
            ? undefined
            : `radial-gradient(ellipse at 50% 0%, ${withAlpha(accent, 0.22)}, transparent 70%), #09090B`,
        }}
      >
        {restaurant.cover_url ? (
          <>
            <img
              src={assetUrl(restaurant.cover_url)}
              alt={restaurant.name}
              className="absolute inset-0 h-full w-full object-cover opacity-25"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/70 to-transparent" />
          </>
        ) : null}

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-14 w-14 shrink-0 rounded-2xl border border-white/15 object-cover shadow-lg"
              />
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black text-black shadow-lg"
                style={{ background: accent }}
              >
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-white">
                {restaurant.name}
              </h1>
              {subtitleParts.length > 0 ? (
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  {subtitleParts.join(' · ')}
                </p>
              ) : null}
            </div>
          </div>

          {table ? (
            <span
              className="shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
              style={{
                borderColor: withAlpha(accent, 0.45),
                backgroundColor: withAlpha(accent, 0.14),
                color: accent,
              }}
            >
              Table {table}
            </span>
          ) : null}
        </div>
      </header>

      {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#141417] p-8 text-center text-sm text-slate-400">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-4 w-1 rounded-full" style={{ background: accent }} />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-xs text-slate-500">({items.length})</span>
              </div>

              <ul className="space-y-2.5">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-stretch justify-between gap-3 rounded-2xl border border-white/10 bg-[#141417] p-3 text-left transition active:scale-[0.99] ${
                        item.is_available ? 'hover:border-white/20 hover:bg-[#19191d]' : 'opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <p className="text-sm font-bold leading-snug text-white">
                            {itemName(item, lang)}
                          </p>
                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            {item.is_fasting ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-400">
                                <Leaf size={10} /> Fasting
                              </span>
                            ) : null}
                            {item.is_popular ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium"
                                style={{
                                  backgroundColor: withAlpha(accent, 0.14),
                                  color: accent,
                                }}
                              >
                                <Star size={10} /> Popular
                              </span>
                            ) : null}
                            {item.is_spicy ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 font-medium text-red-400">
                                <Flame size={10} /> Spicy
                              </span>
                            ) : null}
                            {!item.is_available ? (
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-slate-400">
                                Sold out
                              </span>
                            ) : null}
                          </div>

                          <span className="shrink-0 text-sm font-bold" style={{ color: accent }}>
                            {formatPrice(item.price, item.currency)}
                          </span>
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
