import { Flame, Leaf, Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  readableText,
  type MenuThemeProps,
} from '../../themes/themes';

export default function PhotoGridTheme({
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
    <div className="min-h-screen bg-[#F4F4F5] text-zinc-900">
      <div
        data-sticky-header
        className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur"
      >
      <header className="mx-auto max-w-2xl bg-white px-4 pb-3 pt-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-12 w-12 shrink-0 rounded-2xl border border-zinc-200 object-cover"
              />
            ) : (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-black text-white"
                style={{ background: accent }}
              >
                {restaurant.name.charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-zinc-900">
                {restaurant.name}
              </h1>
              {subtitleParts.length > 0 ? (
                <p className="mt-0.5 truncate text-xs text-zinc-500">
                  {subtitleParts.join(' · ')}
                </p>
              ) : null}
            </div>
          </div>

          {table ? (
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold text-white"
              style={{ background: accent }}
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
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-zinc-500 shadow-sm">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id} data-category-section={category.id}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold tracking-tight text-zinc-900">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-xs font-medium text-zinc-400">{items.length}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {items.map((item) => {
                  const src = assetUrl(item.image_url);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`group flex flex-col overflow-hidden rounded-2xl bg-white text-left shadow-sm ring-1 ring-zinc-200/80 transition active:scale-[0.98] ${
                        item.is_available ? 'hover:shadow-md' : 'opacity-55'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                        {src ? (
                          <img
                            src={src}
                            alt={item.name_en}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-2xl font-black text-zinc-300">
                            {itemName(item, lang).charAt(0)}
                          </div>
                        )}

                        <div className="absolute left-2 top-2 flex flex-col gap-1">
                          {item.is_fasting ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-bold uppercase text-white shadow">
                              <Leaf size={9} /> Fasting
                            </span>
                          ) : null}
                          {item.is_popular ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[9px] font-bold uppercase text-black shadow">
                              <Star size={9} /> Popular
                            </span>
                          ) : null}
                          {item.is_spicy ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-600 px-2 py-0.5 text-[9px] font-bold uppercase text-white shadow">
                              <Flame size={9} /> Spicy
                            </span>
                          ) : null}
                        </div>

                        <span
                          className="absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow"
                          style={{ background: accent, color: readableText(accent) }}
                        >
                          {formatPrice(item.price, item.currency)}
                        </span>

                        {!item.is_available ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                            <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase text-zinc-900">
                              Sold out
                            </span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-1 flex-col p-2.5">
                        <p className="line-clamp-1 text-xs font-bold text-zinc-900">
                          {itemName(item, lang)}
                        </p>
                        {itemDescription(item, lang) ? (
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-zinc-500">
                            {itemDescription(item, lang)}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
