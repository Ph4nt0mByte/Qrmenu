import { Flame, Leaf, Star } from 'lucide-react';
import { assetUrl } from '../../api/client';
import {
  categoryName,
  formatPrice,
  itemDescription,
  itemName,
  withAlpha,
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
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      <header className="mx-auto max-w-2xl border-b border-white/10 px-4 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {restaurant.logo_url ? (
              <img
                src={assetUrl(restaurant.logo_url)}
                alt={`${restaurant.name} logo`}
                className="h-14 w-14 shrink-0 rounded-2xl border border-white/15 object-cover shadow-lg"
              />
            ) : (
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black text-white shadow-lg"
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
              {table ? (
                <span
                  className="mt-1.5 inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                  style={{
                    borderColor: withAlpha(accent, 0.45),
                    backgroundColor: withAlpha(accent, 0.16),
                    color: accent,
                  }}
                >
                  Table {table}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {toolbar}

      <main className="mx-auto max-w-2xl space-y-6 px-4 pb-24 pt-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-sm text-slate-400">
            No dishes match your search or filters.
          </div>
        ) : (
          filtered.map(({ category, items }) => (
            <section key={category.id}>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-4 w-1 rounded-full" style={{ background: accent }} />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {categoryName(category, lang)}
                </h2>
                <span className="text-xs text-slate-500">({items.length})</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {items.map((item) => {
                  const src = assetUrl(item.image_url);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className={`group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1E1B18] text-left shadow-md transition active:scale-[0.98] ${
                        item.is_available ? 'hover:border-white/25' : 'opacity-55'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-800">
                        {src ? (
                          <img
                            src={src}
                            alt={item.name_en}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-white/5 text-2xl font-black text-white/20">
                            {itemName(item, lang).charAt(0)}
                          </div>
                        )}

                        <div className="absolute left-2 top-2 flex flex-col gap-1">
                          {item.is_fasting ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600/90 px-2 py-0.5 text-[9px] font-bold uppercase text-white shadow">
                              <Leaf size={9} /> Fasting
                            </span>
                          ) : null}
                          {item.is_popular ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/90 px-2 py-0.5 text-[9px] font-bold uppercase text-black shadow">
                              <Star size={9} /> Popular
                            </span>
                          ) : null}
                          {item.is_spicy ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-600/90 px-2 py-0.5 text-[9px] font-bold uppercase text-white shadow">
                              <Flame size={9} /> Spicy
                            </span>
                          ) : null}
                        </div>

                        <span
                          className="absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow"
                          style={{ background: accent }}
                        >
                          {formatPrice(item.price, item.currency)}
                        </span>

                        {!item.is_available ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                            <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                              Sold out
                            </span>
                          </div>
                        ) : null}
                      </div>

                      <div className="flex flex-1 flex-col p-2.5">
                        <p className="line-clamp-1 text-xs font-bold text-white">
                          {itemName(item, lang)}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300/80">
                          {itemDescription(item, lang)}
                        </p>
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
