import { Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import type { MenuItem } from '../../types';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  readableText,
  withAlpha,
  type MenuThemeProps,
} from '../../themes/themes';

function Thumb({ item, lang, accent }: { item: MenuItem; lang: MenuThemeProps['lang']; accent: string }) {
  const src = assetUrl(item.image_url);
  if (src) {
    return (
      <img
        src={src}
        alt={item.name_en}
        loading="lazy"
        className="h-full w-full object-cover"
      />
    );
  }
  return (
    <div
      className="flex h-full w-full items-center justify-center text-xl font-bold"
      style={{ backgroundColor: withAlpha(accent, 0.18), color: withAlpha(accent, 0.8) }}
    >
      {itemName(item, lang).charAt(0)}
    </div>
  );
}

export default function NightBiteTheme({
  restaurant,
  lang,
  accent,
  table,
  toolbar,
  filtered,
  onSelectItem,
}: MenuThemeProps) {
  const subtitleParts = [restaurant.address, restaurant.tagline].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#18181B] text-zinc-100">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-white/10 bg-[#18181B]/95 backdrop-blur"
      >
        <header className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-3 pt-4">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-white/15 bg-[#232327]">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-lg font-black"
                style={{ color: accent }}
              >
                {restaurant.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[21px] font-extrabold leading-tight text-white">
              {restaurant.name}
            </h1>
            {subtitleParts.length > 0 ? (
              <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                {subtitleParts.join(' · ')}
              </p>
            ) : null}
            {table ? (
              <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-zinc-300">
                <Star size={10} style={{ color: accent }} fill="currentColor" /> Table {table}
              </span>
            ) : null}
          </div>
        </header>

        {toolbar}
      </div>

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#232327] p-8 text-center text-sm text-zinc-400">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center gap-2">
                <h2 className="text-[13px] font-extrabold uppercase tracking-wider text-white">
                  {categoryName(category, lang)}
                </h2>
                <span
                  className="rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                  style={{ backgroundColor: withAlpha(accent, 0.18), color: accent }}
                >
                  {items.length}
                </span>
              </div>

              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`flex w-full items-stretch gap-3 rounded-2xl border border-white/5 bg-[#232327] p-3 text-left transition active:scale-[0.99] ${
                        item.is_available ? 'hover:border-white/15' : 'opacity-55'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[15px] font-bold leading-snug text-white">
                              {itemName(item, lang)}
                            </p>
                            {item.is_popular ? (
                              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                Best Seller
                              </span>
                            ) : null}
                            {item.is_fasting ? (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                                Plant-Based
                              </span>
                            ) : null}
                            {item.is_spicy ? (
                              <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">
                                Spicy
                              </span>
                            ) : null}
                            {!item.is_available ? (
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                                Sold out
                              </span>
                            ) : null}
                          </div>
                          {itemDescription(item, lang) ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                              {itemDescription(item, lang)}
                            </p>
                          ) : null}
                        </div>

                        <p
                          className="mt-2 text-[15px] font-bold tabular-nums"
                          style={{ color: accent }}
                        >
                          {formatPrice(item.price, item.currency)}
                        </p>
                      </div>

                      <div className="relative h-[96px] w-[96px] shrink-0 overflow-hidden rounded-xl bg-[#2C2C31]">
                        <Thumb item={item} lang={lang} accent={accent} />
                        <span
                          className="absolute bottom-1 right-1 rounded-full px-2.5 py-1 text-[10px] font-bold shadow"
                          style={{ backgroundColor: accent, color: readableText(accent) }}
                        >
                          + View
                        </span>
                      </div>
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
